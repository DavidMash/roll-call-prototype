import type { TipTopicId } from './types';

export const TIPS_PROGRESS_STORAGE_KEY = 'roll-call:tips-progress';
const VERSION = 1;
const MAX_RUNS = 20;

type SavedProgress = { version: number; runs: Record<string, { acknowledged: TipTopicId[]; updatedAt: number }> };

function load(): SavedProgress {
  try {
    const value = JSON.parse(window.localStorage.getItem(TIPS_PROGRESS_STORAGE_KEY) ?? 'null') as SavedProgress | null;
    if (value?.version === VERSION && value.runs && typeof value.runs === 'object') return value;
  } catch { /* Use an empty, nonessential tips history. */ }
  return { version: VERSION, runs: {} };
}

export function loadTipAcknowledgements(runId: string): TipTopicId[] {
  return load().runs[runId]?.acknowledged ?? [];
}

export function saveTipAcknowledgements(runId: string, acknowledged: Iterable<TipTopicId>): void {
  try {
    const value = load();
    value.runs[runId] = { acknowledged: [...acknowledged], updatedAt: Date.now() };
    const retained = Object.entries(value.runs).sort(([, left], [, right]) => right.updatedAt - left.updatedAt).slice(0, MAX_RUNS);
    value.runs = Object.fromEntries(retained);
    window.localStorage.setItem(TIPS_PROGRESS_STORAGE_KEY, JSON.stringify(value));
  } catch { /* Tips history is nonessential when browser storage is unavailable. */ }
}
