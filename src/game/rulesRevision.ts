import { RUN_HISTORY_V2_RULESET } from './runHistoryV2';
import { RUN_RANDOM_RULESET } from './rng';

export type RulesRevision = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21;
export const CURRENT_RULES_REVISION = 18;
export const LEGACY_RULESET = `${RUN_HISTORY_V2_RULESET}:${RUN_RANDOM_RULESET}` as const;
export const BALANCE_RULESET = `${LEGACY_RULESET}:balance-v2` as const;
export const ITEM_OFFERS_RULESET = `${BALANCE_RULESET}:item-offers-v3` as const;
export const REWARD_SESSIONS_RULESET = `${ITEM_OFFERS_RULESET}:reward-sessions-v4` as const;
export const CARAVAN_RULESET = `${REWARD_SESSIONS_RULESET}:caravan-v5` as const;
export const CARGO_ECONOMY_RULESET = `${CARAVAN_RULESET}:cargo-economy-v6` as const;
export const COLLECTOR_RULESET = `${CARGO_ECONOMY_RULESET}:collector-v7` as const;
export const COLLECTOR_CHAPTER_TWO_RULESET = `${COLLECTOR_RULESET}:collector-chapter-2-v8` as const;
export const ITEM_SALES_RULESET = `${COLLECTOR_CHAPTER_TWO_RULESET}:item-sales-v9` as const;
export const HUNTER_RULESET = `${ITEM_SALES_RULESET}:hunter-v10` as const;
export const HEXER_RULESET = `${HUNTER_RULESET}:chapter-hexer-v11` as const;
export const KINGDOM_RULESET = `${HEXER_RULESET}:kingdoms-v12` as const;
export const TREASURY_RULESET = `${KINGDOM_RULESET}:treasuries-v13` as const;
export const MERCHANT_RULESET = `${TREASURY_RULESET}:merchant-v14` as const;
export const CHAPTER_INFERNO_RULESET = `${MERCHANT_RULESET}:chapter-inferno-v15` as const;
export const BALANCE_16_RULESET = `${CHAPTER_INFERNO_RULESET}:balance-v16` as const;
export const CONTRABAND_RULESET = `${BALANCE_16_RULESET}:contraband-v17` as const;
export const CURRENT_RULESET = `${CONTRABAND_RULESET}:chapter-rewind-v18` as const;
// Dev campaign only. Published runs and Daily challenges continue to default to 18.
export const GUARDIAN_RULESET = `${CURRENT_RULESET}:guardians-v19` as const;
export const WORLD_RULESET = `${GUARDIAN_RULESET}:chapter-travel-v20` as const;
export const CARTEL_RULESET = `${WORLD_RULESET}:cartel-v21` as const;
const revisionRulesets = [LEGACY_RULESET, BALANCE_RULESET, ITEM_OFFERS_RULESET, REWARD_SESSIONS_RULESET,
  CARAVAN_RULESET, CARGO_ECONOMY_RULESET, COLLECTOR_RULESET, COLLECTOR_CHAPTER_TWO_RULESET, ITEM_SALES_RULESET, HUNTER_RULESET, HEXER_RULESET, KINGDOM_RULESET, TREASURY_RULESET, MERCHANT_RULESET, CHAPTER_INFERNO_RULESET, BALANCE_16_RULESET, CONTRABAND_RULESET, CURRENT_RULESET, GUARDIAN_RULESET, WORLD_RULESET, CARTEL_RULESET] as const;
export type SnapshotRuleset = typeof revisionRulesets[number];

export function snapshotRuleset(revision: unknown): SnapshotRuleset {
  if (typeof revision === 'number' && revision >= 19 && !import.meta.env?.DEV) throw Error('Development campaign unavailable.');
  if (revision === undefined) return LEGACY_RULESET;
  if (typeof revision === 'number' && Number.isInteger(revision) && revision >= 1 && revision <= revisionRulesets.length)
    return revisionRulesets[revision - 1];
  throw new Error('Unsupported run rules revision.');
}

export function supportedRuleset(value: unknown): value is SnapshotRuleset {
  if ((value === GUARDIAN_RULESET || value === WORLD_RULESET || value === CARTEL_RULESET) && !import.meta.env?.DEV) return false;
  return revisionRulesets.some(ruleset => ruleset === value);
}

export function rulesRevision(ruleset: SnapshotRuleset): RulesRevision {
  const index = revisionRulesets.indexOf(ruleset);
  if (index < 0) throw new Error('Unsupported run ruleset.');
  return (index + 1) as RulesRevision;
}
