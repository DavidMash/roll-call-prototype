import { RUN_HISTORY_V2_RULESET } from './runHistoryV2';
import { RUN_RANDOM_RULESET } from './rng';

export type RulesRevision = 1 | 2 | 3 | 4;
export const LEGACY_RULESET = `${RUN_HISTORY_V2_RULESET}:${RUN_RANDOM_RULESET}` as const;
export const BALANCE_RULESET = `${LEGACY_RULESET}:balance-v2` as const;
export const ITEM_OFFERS_RULESET = `${BALANCE_RULESET}:item-offers-v3` as const;
export const CURRENT_RULESET = `${ITEM_OFFERS_RULESET}:reward-sessions-v4` as const;
export type SnapshotRuleset = typeof LEGACY_RULESET | typeof BALANCE_RULESET | typeof ITEM_OFFERS_RULESET | typeof CURRENT_RULESET;

export function snapshotRuleset(revision: unknown): SnapshotRuleset {
  if (revision === undefined || revision === 1) return LEGACY_RULESET;
  if (revision === 2) return BALANCE_RULESET;
  if (revision === 3) return ITEM_OFFERS_RULESET;
  if (revision === 4) return CURRENT_RULESET;
  throw new Error('Unsupported run rules revision.');
}

export function supportedRuleset(value: unknown): value is SnapshotRuleset {
  return value === LEGACY_RULESET || value === BALANCE_RULESET || value === ITEM_OFFERS_RULESET || value === CURRENT_RULESET;
}

export function rulesRevision(ruleset: SnapshotRuleset): RulesRevision {
  if (!supportedRuleset(ruleset)) throw new Error('Unsupported run ruleset.');
  return ruleset === CURRENT_RULESET ? 4 : ruleset === ITEM_OFFERS_RULESET ? 3 : ruleset === BALANCE_RULESET ? 2 : 1;
}
