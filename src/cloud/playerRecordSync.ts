import { useCallback, useEffect, useRef, useState } from 'react';
import {
  emptyPlayerRecords, mergePlayerRecords, normalizeExactScore, recordsForSaveUpdate, type PlayerRecords,
} from '../game/playerRecords';
import type { PortableRunSnapshot, RunRepository } from '../game/runRepository';
import { sharedChunkCount } from './saveTransfer';
import { browserPlayerRecordApi, type PlayerRecordApi } from './cloudApi';

export const GUEST_PLAYER_RECORDS_KEY = 'roll-call:player-records:guest';
export const PLAYER_RECORD_CLAIMS_KEY = 'roll-call:player-records:claims';
export const playerRecordAccountKey = (accountId: string) =>
  `roll-call:player-records:account:${encodeURIComponent(accountId)}`;

type RecordStorage = Pick<Storage, 'getItem' | 'setItem'>;
interface Claim { accountId: string; value: string | number }
interface Claims { version: 1; highestScore?: Claim; furthestRoundReached?: Claim }

function load(storage: RecordStorage, key: string): PlayerRecords {
  try {
    const value = JSON.parse(storage.getItem(key) ?? '') as Partial<PlayerRecords>;
    return { highestScore: normalizeExactScore(value.highestScore),
      furthestRoundReached: Number.isSafeInteger(value.furthestRoundReached) && value.furthestRoundReached! >= 1
        ? value.furthestRoundReached! : null };
  }
  catch { return emptyPlayerRecords(); }
}
function save(storage: RecordStorage, key: string, records: PlayerRecords): void {
  storage.setItem(key, JSON.stringify(records));
}
function claims(storage: RecordStorage): Claims {
  try {
    const value = JSON.parse(storage.getItem(PLAYER_RECORD_CLAIMS_KEY) ?? '') as Claims;
    if (value.version !== 1) return { version: 1 };
    const highestScore = value.highestScore && typeof value.highestScore.accountId === 'string'
      && normalizeExactScore(value.highestScore.value) !== null ? value.highestScore : undefined;
    const furthestRoundReached = value.furthestRoundReached
      && typeof value.furthestRoundReached.accountId === 'string'
      && Number.isSafeInteger(value.furthestRoundReached.value)
      && Number(value.furthestRoundReached.value) >= 1 ? value.furthestRoundReached : undefined;
    return { version: 1, ...(highestScore ? { highestScore } : {}),
      ...(furthestRoundReached ? { furthestRoundReached } : {}) };
  } catch { return { version: 1 }; }
}

export class PlayerRecordCoordinator {
  private records: PlayerRecords;
  private accountId: string | null = null;
  private generation = 0;
  private previous?: { snapshot: PortableRunSnapshot; events: PlayerRecords };
  private abortController = new AbortController();
  private syncing = false;
  private syncRequested = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelay = 1_000;
  private readonly listeners = new Set<(records: PlayerRecords) => void>();

  constructor(private readonly storage: RecordStorage, private readonly api: PlayerRecordApi,
    private readonly repository: RunRepository) {
    this.records = load(storage, GUEST_PLAYER_RECORDS_KEY);
  }

  get snapshot(): PlayerRecords { return this.records; }
  subscribe(listener: (records: PlayerRecords) => void): () => void {
    this.listeners.add(listener); listener(this.records); return () => this.listeners.delete(listener);
  }

  bindAccount(accountId: string | null): void {
    if (this.accountId === accountId) return;
    this.generation++;
    this.previous = undefined;
    this.abortController.abort(); this.abortController = new AbortController();
    this.clearRetry(); this.accountId = accountId; this.syncing = false; this.syncRequested = false;
    if (!accountId) { this.publish(load(this.storage, GUEST_PLAYER_RECORDS_KEY)); return; }
    const guest = load(this.storage, GUEST_PLAYER_RECORDS_KEY);
    const ownership = claims(this.storage);
    const eligible = emptyPlayerRecords();
    if (guest.highestScore !== null && (!ownership.highestScore
      || ownership.highestScore.accountId === accountId
      || BigInt(guest.highestScore) > BigInt(String(ownership.highestScore.value)))) {
      ownership.highestScore = { accountId, value: guest.highestScore };
      eligible.highestScore = guest.highestScore;
    }
    if (guest.furthestRoundReached !== null && (!ownership.furthestRoundReached
      || ownership.furthestRoundReached.accountId === accountId
      || guest.furthestRoundReached > Number(ownership.furthestRoundReached.value))) {
      ownership.furthestRoundReached = { accountId, value: guest.furthestRoundReached };
      eligible.furthestRoundReached = guest.furthestRoundReached;
    }
    this.storage.setItem(PLAYER_RECORD_CLAIMS_KEY, JSON.stringify(ownership));
    const local = mergePlayerRecords(load(this.storage, playerRecordAccountKey(accountId)), eligible);
    save(this.storage, playerRecordAccountKey(accountId), local); this.publish(local); this.requestSync();
  }

  async committed(): Promise<void> {
    const generation = this.generation;
    const snapshot = await this.repository.exportSnapshot('normal', { reuseHistory: true });
    if (!snapshot || generation !== this.generation) return;
    const previous = this.previous;
    const reuse = previous && sharedChunkCount(snapshot, previous.snapshot) === previous.snapshot.chunks.length;
    const { progress: candidate, eventRecords } = recordsForSaveUpdate(snapshot,
      reuse ? previous.snapshot.chunks.length : 0, reuse ? previous.events : undefined);
    this.previous = { snapshot, events: eventRecords };
    const key = this.accountId ? playerRecordAccountKey(this.accountId) : GUEST_PLAYER_RECORDS_KEY;
    const next = mergePlayerRecords(load(this.storage, key), candidate);
    save(this.storage, key, next); this.publish(next);
    if (this.accountId) this.requestSync();
  }

  retry(): void { if (this.accountId) this.requestSync(); }
  dispose(): void { this.generation++; this.abortController.abort(); this.clearRetry(); this.listeners.clear(); }

  private requestSync(): void { this.syncRequested = true; if (!this.syncing) void this.synchronize(); }
  private async synchronize(): Promise<void> {
    const accountId = this.accountId;
    if (!accountId || this.syncing) return;
    const generation = this.generation; this.syncing = true;
    try {
      while (this.syncRequested && this.current(generation, accountId)) {
        this.syncRequested = false;
        const remote = await this.api.getRecords(accountId, this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        const key = playerRecordAccountKey(accountId);
        const merged = mergePlayerRecords(load(this.storage, key), remote);
        save(this.storage, key, merged); this.publish(merged);
        const stored = await this.api.mergeRecords(accountId, merged, this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        const latest = mergePlayerRecords(load(this.storage, key), stored);
        save(this.storage, key, latest); this.publish(latest);
        this.retryDelay = 1_000; this.clearRetry();
      }
    } catch (error) {
      if (this.current(generation, accountId) && !(error instanceof DOMException && error.name === 'AbortError'))
        this.scheduleRetry(generation, accountId);
    } finally {
      if (this.current(generation, accountId)) {
        this.syncing = false;
        if (this.syncRequested && !this.retryTimer) void this.synchronize();
      }
    }
  }
  private scheduleRetry(generation: number, accountId: string): void {
    if (this.retryTimer) return;
    const delay = this.retryDelay; this.retryDelay = Math.min(30_000, this.retryDelay * 2);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.current(generation, accountId)) return;
      this.syncRequested = true; if (!this.syncing) void this.synchronize();
    }, delay);
  }
  private clearRetry(): void { if (this.retryTimer) clearTimeout(this.retryTimer); this.retryTimer = null; }
  private current(generation: number, accountId: string): boolean {
    return this.generation === generation && this.accountId === accountId;
  }
  private publish(records: PlayerRecords): void {
    this.records = records; for (const listener of this.listeners) listener(records);
  }
}

export function usePlayerRecordSync(repository: RunRepository, accountId: string | null, repositoryReady: boolean) {
  const [coordinator] = useState(() => new PlayerRecordCoordinator(window.localStorage,
    browserPlayerRecordApi, repository));
  const [records, setRecords] = useState(coordinator.snapshot);
  const initialized = useRef(false);
  useEffect(() => coordinator.subscribe(setRecords), [coordinator]);
  useEffect(() => { if (repositoryReady) coordinator.bindAccount(accountId); },
    [accountId, coordinator, repositoryReady]);
  useEffect(() => {
    if (!repositoryReady || initialized.current) return;
    initialized.current = true;
    void coordinator.committed();
  }, [coordinator, repositoryReady]);
  useEffect(() => {
    const online = () => coordinator.retry(); window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [coordinator]);
  useEffect(() => () => coordinator.dispose(), [coordinator]);
  return { records, notifyCommitted: useCallback(() => { void coordinator.committed(); }, [coordinator]) };
}
