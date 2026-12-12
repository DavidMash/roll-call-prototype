import { useCallback, useEffect, useState } from 'react';
import { TIPS_ENABLED_STORAGE_KEY } from '../uiSettings';
import {
  claimGuestTipSeen, loadTipSeen, mergeTipSeen, saveTipSeen, tipGuestClaimedBy,
  tipsAccountEnabledDirtyKey, tipsAccountEnabledKey, tipsAccountProgressKey, TIPS_PROGRESS_STORAGE_KEY,
} from '../tips/persistence';
import { browserTipProgressApi, type TipProgressApi } from './cloudApi';

type TipStorage = Pick<Storage, 'getItem' | 'setItem'>;
export interface TipProgressSnapshot { seen: ReadonlySet<string>; enabled: boolean; ready: boolean }

function loadEnabled(storage: TipStorage, key: string): boolean | null {
  try {
    const value = storage.getItem(key);
    return value === 'true' ? true : value === 'false' ? false : null;
  } catch { return null; }
}
function saveEnabled(storage: TipStorage, key: string, enabled: boolean): void {
  try { storage.setItem(key, String(enabled)); } catch { /* Preference remains usable in memory. */ }
}

export class TipProgressCoordinator {
  private accountId: string | null = null;
  private snapshotValue: TipProgressSnapshot;
  private generation = 0;
  private abortController = new AbortController();
  private syncing = false;
  private syncRequested = false;
  private enabledDirty = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelay = 1_000;
  private readonly listeners = new Set<(snapshot: TipProgressSnapshot) => void>();

  constructor(private readonly storage: TipStorage, private readonly api: TipProgressApi) {
    this.snapshotValue = { seen: new Set(loadTipSeen(storage)),
      enabled: loadEnabled(storage, TIPS_ENABLED_STORAGE_KEY) ?? true, ready: true };
  }

  get snapshot(): TipProgressSnapshot { return this.snapshotValue; }
  subscribe(listener: (snapshot: TipProgressSnapshot) => void): () => void {
    this.listeners.add(listener); listener(this.snapshotValue); return () => this.listeners.delete(listener);
  }

  bindAccount(accountId: string | null): void {
    if (this.accountId === accountId) {
      if (accountId && !this.snapshotValue.ready) this.requestSync();
      return;
    }
    this.generation++;
    this.abortController.abort(); this.abortController = new AbortController();
    this.clearRetry(); this.syncing = false; this.syncRequested = false; this.enabledDirty = false;
    this.accountId = accountId;
    if (!accountId) {
      this.publish({ seen: new Set(loadTipSeen(this.storage)),
        enabled: loadEnabled(this.storage, TIPS_ENABLED_STORAGE_KEY) ?? true, ready: true });
      return;
    }
    const claimedBy = tipGuestClaimedBy(this.storage);
    const seen = claimGuestTipSeen(this.storage, accountId);
    this.enabledDirty = loadEnabled(this.storage, tipsAccountEnabledDirtyKey(accountId)) === true;
    const enabledKey = tipsAccountEnabledKey(accountId);
    let enabled = loadEnabled(this.storage, enabledKey);
    if (enabled === null) {
      enabled = claimedBy === null || claimedBy === accountId
        ? loadEnabled(this.storage, TIPS_ENABLED_STORAGE_KEY) ?? true : true;
      saveEnabled(this.storage, enabledKey, enabled);
    }
    this.publish({ seen: new Set(seen), enabled, ready: false });
    this.requestSync();
  }

  markSeen(key: string): void {
    if (this.snapshotValue.seen.has(key)) return;
    const seen = new Set(mergeTipSeen(this.snapshotValue.seen, loadTipSeen(this.storage, this.progressKey), [key]));
    this.persistSeen(seen); this.publish({ ...this.snapshotValue, seen });
    if (this.accountId) this.requestSync();
  }

  setEnabled(enabled: boolean): void {
    if (this.snapshotValue.enabled === enabled) return;
    saveEnabled(this.storage, this.accountId ? tipsAccountEnabledKey(this.accountId) : TIPS_ENABLED_STORAGE_KEY, enabled);
    this.publish({ ...this.snapshotValue, enabled });
    if (this.accountId) {
      this.enabledDirty = true;
      saveEnabled(this.storage, tipsAccountEnabledDirtyKey(this.accountId), true);
      this.requestSync();
    }
  }

  retry(): void { if (this.accountId) this.requestSync(); }
  dispose(): void { this.generation++; this.abortController.abort(); this.clearRetry(); this.listeners.clear(); }

  private get progressKey() {
    return this.accountId ? tipsAccountProgressKey(this.accountId) : TIPS_PROGRESS_STORAGE_KEY;
  }
  storageChanged(key: string | null) {
    if (key !== this.progressKey) return;
    const stored = loadTipSeen(this.storage, key);
    const seen = mergeTipSeen(this.snapshotValue.seen, stored);
    if (seen.length !== stored.length) this.persistSeen(seen);
    if (seen.length === this.snapshotValue.seen.size) return;
    this.publish({ ...this.snapshotValue, seen: new Set(seen) });
    if (this.accountId) this.requestSync();
  }
  private persistSeen(seen: Iterable<string>): void {
    saveTipSeen(this.storage, seen, this.progressKey);
  }
  private requestSync(): void { this.syncRequested = true; if (!this.syncing) void this.synchronize(); }
  private async synchronize(): Promise<void> {
    const accountId = this.accountId;
    if (!accountId || this.syncing) return;
    const generation = this.generation; this.syncing = true;
    try {
      while (this.syncRequested && this.current(generation, accountId)) {
        this.syncRequested = false;
        const remote = await this.api.getProgress(accountId, this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        let seen = mergeTipSeen(this.snapshotValue.seen, remote.seen);
        if (seen.length !== remote.seen.length || seen.some((key, index) => key !== [...remote.seen].sort()[index])) {
          const stored = await this.api.mergeSeen(accountId, seen, this.abortController.signal);
          if (!this.current(generation, accountId)) return;
          seen = mergeTipSeen(seen, stored.seen);
        }
        let enabled = this.snapshotValue.enabled;
        if (this.enabledDirty || remote.enabled === null) {
          const stored = await this.api.setEnabled(accountId, enabled, this.abortController.signal);
          if (!this.current(generation, accountId)) return;
          if (enabled === this.snapshotValue.enabled) {
            enabled = stored.enabled ?? enabled;
            this.enabledDirty = false;
            saveEnabled(this.storage, tipsAccountEnabledDirtyKey(accountId), false);
          } else enabled = this.snapshotValue.enabled;
        } else enabled = remote.enabled;
        seen = mergeTipSeen(seen, this.snapshotValue.seen, loadTipSeen(this.storage, this.progressKey));
        this.persistSeen(seen);
        saveEnabled(this.storage, tipsAccountEnabledKey(accountId), enabled);
        this.publish({ seen: new Set(seen), enabled, ready: true });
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
  private publish(snapshot: TipProgressSnapshot): void {
    this.snapshotValue = snapshot; for (const listener of this.listeners) listener(snapshot);
  }
}

export function useTipProgressSync(accountId: string | null, identityResolved: boolean) {
  const [coordinator] = useState(() => new TipProgressCoordinator(window.localStorage, browserTipProgressApi));
  const [snapshot, setSnapshot] = useState(coordinator.snapshot);
  useEffect(() => coordinator.subscribe(setSnapshot), [coordinator]);
  useEffect(() => { if (identityResolved) coordinator.bindAccount(accountId); },
    [accountId, coordinator, identityResolved]);
  useEffect(() => {
    const online = () => coordinator.retry(); window.addEventListener('online', online);
    const storage = (event: StorageEvent) => coordinator.storageChanged(event.key);
    window.addEventListener('storage', storage);
    return () => { window.removeEventListener('online', online); window.removeEventListener('storage', storage); };
  }, [coordinator]);
  useEffect(() => () => coordinator.dispose(), [coordinator]);
  return { ...snapshot, ready: identityResolved && snapshot.ready,
    markSeen: useCallback((key: string) => coordinator.markSeen(key), [coordinator]),
    setEnabled: useCallback((enabled: boolean) => coordinator.setEnabled(enabled), [coordinator]),
    retry: useCallback(() => coordinator.retry(), [coordinator]),
  };
}
