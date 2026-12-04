import { useCallback, useEffect, useState } from 'react';
import type { ScenarioCompletion } from '../../server/scenarioCompletionStore';
import {
  emptyScenarioProgress, loadScenarioProgress, mergeScenarioProgress, recordScenarioCompletion,
  saveScenarioProgress, SCENARIO_PROGRESS_STORAGE_KEY, type ScenarioProgress,
} from '../game/scenarioProgress';
import { scenarioById } from '../game/scenarios';
import { browserScenarioCompletionApi, type ScenarioCompletionApi } from './cloudApi';

export const SCENARIO_PROGRESS_CLAIMS_KEY = 'roll-call:scenario-progress:account-claims';
export const scenarioAccountProgressKey = (accountId: string) =>
  `roll-call:scenario-progress:account:${encodeURIComponent(accountId)}`;

interface ScenarioClaims { version: 1; scenarios: Record<string, string> }
type ScenarioStorage = Pick<Storage, 'getItem' | 'setItem'>;

function loadClaims(storage: ScenarioStorage): ScenarioClaims {
  try {
    const parsed = JSON.parse(storage.getItem(SCENARIO_PROGRESS_CLAIMS_KEY) ?? '') as Partial<ScenarioClaims>;
    if (parsed.version !== 1 || !parsed.scenarios || typeof parsed.scenarios !== 'object') throw new Error();
    return { version: 1, scenarios: Object.fromEntries(Object.entries(parsed.scenarios)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')) };
  } catch { return { version: 1, scenarios: {} }; }
}

function progressFromCloud(completions: readonly ScenarioCompletion[]): ScenarioProgress {
  const progress = emptyScenarioProgress();
  for (const completion of completions) {
    if (!scenarioById(completion.scenarioId) || !Number.isSafeInteger(completion.scenarioVersion)
      || completion.scenarioVersion < 1 || !Number.isFinite(Date.parse(completion.completedAt))) continue;
    progress.completions[completion.scenarioId] = { scenarioId: completion.scenarioId,
      scenarioVersion: completion.scenarioVersion, completed: true, firstCompletedAt: completion.completedAt,
      completionCount: 1, completedRunIds: [] };
  }
  return progress;
}

function cloudFromProgress(progress: ScenarioProgress): ScenarioCompletion[] {
  return Object.values(progress.completions).filter(completion => scenarioById(completion.scenarioId)).map(completion => ({
    scenarioId: completion.scenarioId,
    scenarioVersion: completion.scenarioVersion,
    completedAt: completion.firstCompletedAt,
  }));
}

export class ScenarioProgressCoordinator {
  private progress: ScenarioProgress;
  private accountId: string | null = null;
  private generation = 0;
  private abortController = new AbortController();
  private readonly listeners = new Set<(progress: ScenarioProgress) => void>();
  private syncing = false;
  private syncRequested = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelay = 1_000;

  constructor(private readonly storage: ScenarioStorage, private readonly api: ScenarioCompletionApi) {
    this.progress = loadScenarioProgress(storage);
  }

  get snapshot(): ScenarioProgress { return this.progress; }

  subscribe(listener: (progress: ScenarioProgress) => void): () => void {
    this.listeners.add(listener);
    listener(this.progress);
    return () => this.listeners.delete(listener);
  }

  bindAccount(accountId: string | null): void {
    if (this.accountId === accountId) return;
    this.generation++;
    this.abortController.abort();
    this.abortController = new AbortController();
    this.clearRetry();
    this.accountId = accountId;
    this.syncing = false;
    this.syncRequested = false;
    if (!accountId) {
      this.publish(loadScenarioProgress(this.storage, SCENARIO_PROGRESS_STORAGE_KEY));
      return;
    }
    const guest = loadScenarioProgress(this.storage, SCENARIO_PROGRESS_STORAGE_KEY);
    const claims = loadClaims(this.storage);
    const eligible = emptyScenarioProgress();
    for (const [scenarioId, completion] of Object.entries(guest.completions)) {
      const owner: string = claims.scenarios[scenarioId] ?? accountId;
      if (!claims.scenarios[scenarioId]) claims.scenarios[scenarioId] = accountId;
      if (owner === accountId) eligible.completions[scenarioId] = completion;
    }
    this.storage.setItem(SCENARIO_PROGRESS_CLAIMS_KEY, JSON.stringify(claims));
    const local = mergeScenarioProgress(loadScenarioProgress(this.storage, scenarioAccountProgressKey(accountId)), eligible);
    saveScenarioProgress(this.storage, local, scenarioAccountProgressKey(accountId));
    this.publish(local);
    this.requestSync();
  }

  recordCompletion(scenarioId: string, scenarioVersion: number, runId: string,
    completedAt = new Date().toISOString()): void {
    const key = this.accountId ? scenarioAccountProgressKey(this.accountId) : SCENARIO_PROGRESS_STORAGE_KEY;
    const progress = recordScenarioCompletion(this.storage, scenarioId, scenarioVersion, runId, completedAt, key);
    this.publish(progress);
    if (this.accountId) this.requestSync();
  }

  retry(): void {
    if (this.accountId) this.requestSync();
  }

  dispose(): void {
    this.generation++;
    this.abortController.abort();
    this.clearRetry();
    this.listeners.clear();
  }

  private requestSync(): void {
    this.syncRequested = true;
    if (!this.syncing) void this.synchronize();
  }

  private async synchronize(): Promise<void> {
    const accountId = this.accountId;
    if (!accountId || this.syncing) return;
    const generation = this.generation;
    this.syncing = true;
    try {
      while (this.syncRequested && this.current(generation, accountId)) {
        this.syncRequested = false;
        const remote = await this.api.getCompletions(accountId, this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        const key = scenarioAccountProgressKey(accountId);
        const merged = mergeScenarioProgress(loadScenarioProgress(this.storage, key), progressFromCloud(remote));
        saveScenarioProgress(this.storage, merged, key);
        this.publish(merged);
        const stored = await this.api.mergeCompletions(accountId, cloudFromProgress(merged),
          this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        const latest = mergeScenarioProgress(loadScenarioProgress(this.storage, key), progressFromCloud(stored));
        saveScenarioProgress(this.storage, latest, key);
        this.publish(latest);
        this.retryDelay = 1_000;
        this.clearRetry();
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
    const delay = this.retryDelay;
    this.retryDelay = Math.min(30_000, this.retryDelay * 2);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.current(generation, accountId)) return;
      this.syncRequested = true;
      if (!this.syncing) void this.synchronize();
    }, delay);
  }

  private clearRetry(): void {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
  }

  private current(generation: number, accountId: string): boolean {
    return this.generation === generation && this.accountId === accountId;
  }

  private publish(progress: ScenarioProgress): void {
    this.progress = progress;
    for (const listener of this.listeners) listener(progress);
  }
}

export function useScenarioProgressSync(accountId: string | null) {
  const [coordinator] = useState(() => new ScenarioProgressCoordinator(window.localStorage,
    browserScenarioCompletionApi));
  const [progress, setProgress] = useState(coordinator.snapshot);
  useEffect(() => coordinator.subscribe(setProgress), [coordinator]);
  useEffect(() => { coordinator.bindAccount(accountId); }, [accountId, coordinator]);
  useEffect(() => {
    const online = () => coordinator.retry();
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [coordinator]);
  useEffect(() => () => coordinator.dispose(), [coordinator]);
  return { progress,
    recordCompletion: useCallback((scenarioId: string, scenarioVersion: number, runId: string) =>
      coordinator.recordCompletion(scenarioId, scenarioVersion, runId), [coordinator]),
    retry: useCallback(() => coordinator.retry(), [coordinator]),
  };
}
