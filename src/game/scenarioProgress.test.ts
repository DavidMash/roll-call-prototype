import { describe, expect, it } from 'vitest';
import { SCENARIO_PROGRESS_STORAGE_KEY, SCENARIO_PROGRESS_VERSION, loadScenarioProgress, mergeScenarioProgress,
  recordScenarioCompletion } from './scenarioProgress';

class StorageMock {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe('Scenario completion progress', () => {
  it('persists separately, keeps the first timestamp, increments count, and stores versions', () => {
    const storage = new StorageMock();
    recordScenarioCompletion(storage, 'popcorn', 1, 'run-a', '2026-01-01T00:00:00.000Z');
    recordScenarioCompletion(storage, 'popcorn', 2, 'run-b', '2026-02-01T00:00:00.000Z');
    recordScenarioCompletion(storage, 'popcorn', 2, 'run-b', '2026-03-01T00:00:00.000Z');
    const progress = loadScenarioProgress(storage);
    expect(progress.version).toBe(SCENARIO_PROGRESS_VERSION);
    expect(progress.completions.popcorn).toMatchObject({ scenarioId: 'popcorn', scenarioVersion: 2,
      completed: true, firstCompletedAt: '2026-01-01T00:00:00.000Z', completionCount: 2 });
    expect(storage.values.has(SCENARIO_PROGRESS_STORAGE_KEY)).toBe(true);
  });

  it('ignores malformed or unrelated storage without coupling to active-run versions', () => {
    const storage = new StorageMock();
    storage.setItem('roll-call:run', '{"version":999}');
    expect(loadScenarioProgress(storage).completions).toEqual({});
  });

  it('preserves historical completion records for retired Scenario IDs', () => {
    const storage = new StorageMock();
    storage.setItem(SCENARIO_PROGRESS_STORAGE_KEY, JSON.stringify({ version: SCENARIO_PROGRESS_VERSION, completions: {
      'loneliest-number': { scenarioId: 'loneliest-number', scenarioVersion: 1, completed: true,
        firstCompletedAt: '2026-01-01T00:00:00.000Z', completionCount: 1, completedRunIds: ['old-run'] },
      'chicken-salesman': { scenarioId: 'chicken-salesman', scenarioVersion: 1, completed: true,
        firstCompletedAt: '2026-01-02T00:00:00.000Z', completionCount: 2, completedRunIds: ['old-run-2'] },
    } }));
    expect(Object.keys(loadScenarioProgress(storage).completions))
      .toEqual(['loneliest-number', 'chicken-salesman']);
  });

  it('merges device progress without dropping either Scenario', () => {
    const first = new StorageMock();
    const second = new StorageMock();
    recordScenarioCompletion(first, 'popcorn', 1, 'run-a', '2026-01-01T00:00:00.000Z');
    recordScenarioCompletion(second, 'money-bags', 3, 'run-b', '2026-01-02T00:00:00.000Z');
    expect(Object.keys(mergeScenarioProgress(loadScenarioProgress(first), loadScenarioProgress(second)).completions))
      .toEqual(['popcorn', 'money-bags']);
  });
});
