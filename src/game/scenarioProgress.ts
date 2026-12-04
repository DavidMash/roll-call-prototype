export const SCENARIO_PROGRESS_STORAGE_KEY = 'roll-call:scenario-progress';
export const SCENARIO_PROGRESS_VERSION = 1;

export interface ScenarioCompletionRecord {
  scenarioId: string;
  scenarioVersion: number;
  completed: true;
  firstCompletedAt: string;
  completionCount: number;
  /** Internal idempotency keys; retained so one completed run is never counted twice after reload. */
  completedRunIds: string[];
}
export interface ScenarioProgress {
  version: typeof SCENARIO_PROGRESS_VERSION;
  completions: Record<string, ScenarioCompletionRecord>;
}

export const emptyScenarioProgress = (): ScenarioProgress => ({ version: SCENARIO_PROGRESS_VERSION, completions: {} });

export function loadScenarioProgress(storage: Pick<Storage, 'getItem'>,
  key = SCENARIO_PROGRESS_STORAGE_KEY): ScenarioProgress {
  try {
    const raw = storage.getItem(key);
    if (!raw) return emptyScenarioProgress();
    const parsed = JSON.parse(raw) as Partial<ScenarioProgress>;
    if (parsed.version !== SCENARIO_PROGRESS_VERSION || !parsed.completions || typeof parsed.completions !== 'object')
      return emptyScenarioProgress();
    const completions: ScenarioProgress['completions'] = {};
    for (const [id, value] of Object.entries(parsed.completions)) {
      const item = value as Partial<ScenarioCompletionRecord>;
      if (item.completed !== true || item.scenarioId !== id || !Number.isSafeInteger(item.scenarioVersion)
        || typeof item.firstCompletedAt !== 'string' || !Number.isSafeInteger(item.completionCount)) continue;
      completions[id] = { scenarioId: id, scenarioVersion: item.scenarioVersion!, completed: true,
        firstCompletedAt: item.firstCompletedAt, completionCount: Math.max(1, item.completionCount!),
        completedRunIds: Array.isArray(item.completedRunIds) ? item.completedRunIds.filter(runId => typeof runId === 'string').slice(-100) : [] };
    }
    return { version: SCENARIO_PROGRESS_VERSION, completions };
  } catch {
    return emptyScenarioProgress();
  }
}

export function saveScenarioProgress(storage: Pick<Storage, 'setItem'>, progress: ScenarioProgress,
  key = SCENARIO_PROGRESS_STORAGE_KEY): void {
  storage.setItem(key, JSON.stringify(progress));
}

export function recordScenarioCompletion(storage: Pick<Storage, 'getItem' | 'setItem'>, scenarioId: string,
  scenarioVersion: number, runId: string, completedAt = new Date().toISOString(),
  key = SCENARIO_PROGRESS_STORAGE_KEY): ScenarioProgress {
  const progress = loadScenarioProgress(storage, key);
  const existing = progress.completions[scenarioId];
  if (existing?.completedRunIds.includes(runId)) return progress;
  progress.completions[scenarioId] = existing ? {
    ...existing, scenarioVersion, completionCount: existing.completionCount + 1,
    completedRunIds: [...existing.completedRunIds, runId].slice(-100),
  } : { scenarioId, scenarioVersion, completed: true, firstCompletedAt: completedAt,
    completionCount: 1, completedRunIds: [runId] };
  saveScenarioProgress(storage, progress, key);
  return progress;
}

export function mergeScenarioProgress(...values: readonly ScenarioProgress[]): ScenarioProgress {
  const merged = emptyScenarioProgress();
  for (const value of values) for (const [scenarioId, completion] of Object.entries(value.completions)) {
    const existing = merged.completions[scenarioId];
    if (!existing) {
      merged.completions[scenarioId] = { ...completion, completedRunIds: [...completion.completedRunIds] };
      continue;
    }
    const completedRunIds = [...new Set([...existing.completedRunIds, ...completion.completedRunIds])].slice(-100);
    merged.completions[scenarioId] = {
      scenarioId,
      scenarioVersion: Math.max(existing.scenarioVersion, completion.scenarioVersion),
      completed: true,
      firstCompletedAt: existing.firstCompletedAt <= completion.firstCompletedAt
        ? existing.firstCompletedAt : completion.firstCompletedAt,
      completionCount: Math.max(existing.completionCount, completion.completionCount, completedRunIds.length),
      completedRunIds,
    };
  }
  return merged;
}
