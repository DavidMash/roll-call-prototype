import { describe, expect, it, vi } from 'vitest';
import type { ScenarioCompletion } from '../../server/scenarioCompletionStore';
import { recordScenarioCompletion } from '../game/scenarioProgress';
import type { ScenarioCompletionApi } from './cloudApi';
import { ScenarioProgressCoordinator } from './scenarioProgressSync';

class StorageMock {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

class CompletionApiMock implements ScenarioCompletionApi {
  readonly values = new Map<string, Map<string, ScenarioCompletion>>();
  mergeAttempts = 0;
  failNextMerge = false;

  async getCompletions(accountId: string): Promise<ScenarioCompletion[]> {
    return [...(this.values.get(accountId)?.values() ?? [])].map(item => ({ ...item }));
  }
  async mergeCompletions(accountId: string, completions: readonly ScenarioCompletion[]): Promise<ScenarioCompletion[]> {
    this.mergeAttempts++;
    if (this.failNextMerge) { this.failNextMerge = false; throw new Error('offline'); }
    const stored = this.values.get(accountId) ?? new Map<string, ScenarioCompletion>();
    for (const completion of completions) stored.set(completion.scenarioId, { ...completion });
    this.values.set(accountId, stored);
    return [...stored.values()].map(item => ({ ...item }));
  }
}

describe('ScenarioProgressCoordinator', () => {
  it('adopts guest progress and restores it in a fresh browser', async () => {
    const api = new CompletionApiMock();
    const originalStorage = new StorageMock();
    recordScenarioCompletion(originalStorage, 'popcorn', 1, 'guest-run');
    const original = new ScenarioProgressCoordinator(originalStorage, api);
    original.bindAccount('alice');
    await vi.waitFor(() => expect(api.values.get('alice')?.has('popcorn')).toBe(true));

    const fresh = new ScenarioProgressCoordinator(new StorageMock(), api);
    fresh.bindAccount('alice');
    await vi.waitFor(() => expect(fresh.snapshot.completions.popcorn?.completed).toBe(true));
    original.dispose();
    fresh.dispose();
  });

  it('unions simultaneous devices and retries a failed upload without hiding local completion', async () => {
    const api = new CompletionApiMock();
    const first = new ScenarioProgressCoordinator(new StorageMock(), api);
    const second = new ScenarioProgressCoordinator(new StorageMock(), api);
    first.bindAccount('alice');
    second.bindAccount('alice');
    await vi.waitFor(() => expect(api.mergeAttempts).toBeGreaterThanOrEqual(2));
    first.recordCompletion('popcorn', 1, 'first-device');
    second.recordCompletion('money-bags', 3, 'second-device');
    await vi.waitFor(() => expect([...api.values.get('alice')!.keys()].sort())
      .toEqual(['money-bags', 'popcorn']));

    api.failNextMerge = true;
    first.recordCompletion('short-circuit', 1, 'failed-write');
    expect(first.snapshot.completions['short-circuit']?.completed).toBe(true);
    await vi.waitFor(() => expect(api.failNextMerge).toBe(false));
    first.retry();
    await vi.waitFor(() => expect(api.values.get('alice')?.has('short-circuit')).toBe(true));
    first.dispose();
    second.dispose();
  });

  it('does not transfer claimed guest or cached account progress on account switch', async () => {
    const api = new CompletionApiMock();
    const storage = new StorageMock();
    recordScenarioCompletion(storage, 'popcorn', 1, 'guest-run');
    const coordinator = new ScenarioProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await vi.waitFor(() => expect(api.values.get('alice')?.has('popcorn')).toBe(true));
    coordinator.bindAccount('bob');
    expect(coordinator.snapshot.completions.popcorn).toBeUndefined();
    coordinator.recordCompletion('house-rules', 4, 'bob-run');
    await vi.waitFor(() => expect(api.values.get('bob')?.has('house-rules')).toBe(true));
    expect(api.values.get('bob')?.has('popcorn')).toBe(false);
    coordinator.bindAccount('alice');
    expect(coordinator.snapshot.completions.popcorn?.completed).toBe(true);
    expect(coordinator.snapshot.completions['house-rules']).toBeUndefined();
    coordinator.dispose();
  });
});
