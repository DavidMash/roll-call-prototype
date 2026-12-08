import { seenKeysForTopic } from './catalog';
import type { TipTopicId } from './types';

export const TIPS_PROGRESS_STORAGE_KEY = 'roll-call:tips-progress';
export const TIPS_PROGRESS_CLAIM_KEY = 'roll-call:tips-progress:claim';
const VERSION = 2;

type TipsStorage = Pick<Storage, 'getItem' | 'setItem'>;
interface SavedProgress { version: 2; seen: string[] }
interface LegacyProgress {
  version: 1;
  runs: Record<string, { acknowledged?: TipTopicId[] }>;
}

export const tipsAccountProgressKey = (accountId: string) =>
  `roll-call:tips-progress:account:${encodeURIComponent(accountId)}`;
export const tipsAccountEnabledKey = (accountId: string) =>
  `roll-call:tips-enabled:account:${encodeURIComponent(accountId)}`;
export const tipsAccountEnabledDirtyKey = (accountId: string) =>
  `roll-call:tips-enabled-pending:account:${encodeURIComponent(accountId)}`;

export function validTipSeenKey(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 100
    && /^[a-z0-9-]+(?:\/[a-z0-9-]+)?@[1-9][0-9]*$/.test(value);
}

function migratedLegacy(value: LegacyProgress): string[] {
  const topics = new Set<TipTopicId>();
  for (const run of Object.values(value.runs ?? {}))
    for (const topic of run.acknowledged ?? []) topics.add(topic);
  return [...topics].flatMap(seenKeysForTopic);
}

export function loadTipSeen(storage: TipsStorage, key = TIPS_PROGRESS_STORAGE_KEY): string[] {
  try {
    const value = JSON.parse(storage.getItem(key) ?? 'null') as SavedProgress | LegacyProgress | null;
    if (value?.version === VERSION && Array.isArray(value.seen))
      return [...new Set(value.seen.filter(validTipSeenKey))];
    if (key === TIPS_PROGRESS_STORAGE_KEY && value?.version === 1 && value.runs
      && typeof value.runs === 'object') {
      const seen = mergeTipSeen(migratedLegacy(value));
      saveTipSeen(storage, seen, key);
      return seen;
    }
  } catch { /* Use empty, nonessential guidance history. */ }
  return [];
}

export function saveTipSeen(storage: TipsStorage, seen: Iterable<string>, key = TIPS_PROGRESS_STORAGE_KEY): void {
  try {
    const value: SavedProgress = { version: VERSION, seen: [...new Set([...seen].filter(validTipSeenKey))].sort() };
    storage.setItem(key, JSON.stringify(value));
  } catch { /* Guidance history is nonessential when browser storage is unavailable. */ }
}

export function mergeTipSeen(...values: ReadonlyArray<Iterable<string>>): string[] {
  return [...new Set(values.flatMap(value => [...value]).filter(validTipSeenKey))].sort();
}

export function claimGuestTipSeen(storage: TipsStorage, accountId: string): string[] {
  const claimedBy = tipGuestClaimedBy(storage);
  const accountKey = tipsAccountProgressKey(accountId);
  const eligibleGuest = claimedBy === null || claimedBy === accountId
    ? loadTipSeen(storage, TIPS_PROGRESS_STORAGE_KEY) : [];
  if (claimedBy === null) {
    try { storage.setItem(TIPS_PROGRESS_CLAIM_KEY, JSON.stringify({ version: 1, accountId })); }
    catch { /* Account sync still works without a durable claim. */ }
  }
  const merged = mergeTipSeen(loadTipSeen(storage, accountKey), eligibleGuest);
  saveTipSeen(storage, merged, accountKey);
  return merged;
}

export function tipGuestClaimedBy(storage: Pick<Storage, 'getItem'>): string | null {
  try {
    const claim = JSON.parse(storage.getItem(TIPS_PROGRESS_CLAIM_KEY) ?? 'null') as { version?: number; accountId?: unknown };
    if (claim?.version === 1 && typeof claim.accountId === 'string') return claim.accountId;
  } catch { /* A malformed claim is treated as unclaimed. */ }
  return null;
}
