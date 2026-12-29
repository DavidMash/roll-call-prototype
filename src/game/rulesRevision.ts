import { RUN_HISTORY_V2_RULESET } from './runHistoryV2';
import { RUN_RANDOM_RULESET } from './rng';

export type RulesRevision = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34;
export const CURRENT_RULES_REVISION = 23;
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
export const REWIND_RULESET = `${CONTRABAND_RULESET}:chapter-rewind-v18` as const;
export const GUARDIAN_RULESET = `${REWIND_RULESET}:guardians-v19` as const;
export const WORLD_RULESET = `${GUARDIAN_RULESET}:chapter-travel-v20` as const;
export const CARTEL_RULESET = `${WORLD_RULESET}:cartel-v21` as const;
export const IMMEDIATE_TREASURY_RULESET = `${CARTEL_RULESET}:treasury-credit-v22` as const;
export const SUSTAINED_RULESET = `${IMMEDIATE_TREASURY_RULESET}:sustained-v23` as const;
export const POT_RULESET = `${SUSTAINED_RULESET}:treasury-pot-v24` as const;
export const CAMP_RULESET = `${POT_RULESET}:camp-v25` as const;
export const DEPARTURE_RULESET = `${CAMP_RULESET}:departure-v26` as const;
export const ROAD_RULESET = `${DEPARTURE_RULESET}:road-v27` as const;
export const CONTRACT_RULESET = `${ROAD_RULESET}:contracts-v28` as const;
export const DISCOVERY_RULESET = `${CONTRACT_RULESET}:inventory-v29` as const;
export const REVENGE_RULESET = `${DISCOVERY_RULESET}:retaliation-v30` as const;
export const DUNGEON_RULESET = `${REVENGE_RULESET}:dungeon-v31` as const;
export const PROGRESSION_RULESET = `${DUNGEON_RULESET}:progression-v32` as const;
export const INTEREST_RULESET = `${PROGRESSION_RULESET}:interest-v33` as const;
export const POWER_RULESET = `${INTEREST_RULESET}:npc-power-v34` as const;
export const CURRENT_RULESET = SUSTAINED_RULESET;
const revisionRulesets = [LEGACY_RULESET, BALANCE_RULESET, ITEM_OFFERS_RULESET, REWARD_SESSIONS_RULESET,
  CARAVAN_RULESET, CARGO_ECONOMY_RULESET, COLLECTOR_RULESET, COLLECTOR_CHAPTER_TWO_RULESET, ITEM_SALES_RULESET, HUNTER_RULESET, HEXER_RULESET, KINGDOM_RULESET, TREASURY_RULESET, MERCHANT_RULESET, CHAPTER_INFERNO_RULESET, BALANCE_16_RULESET, CONTRABAND_RULESET, REWIND_RULESET, GUARDIAN_RULESET, WORLD_RULESET, CARTEL_RULESET, IMMEDIATE_TREASURY_RULESET, SUSTAINED_RULESET, POT_RULESET, CAMP_RULESET, DEPARTURE_RULESET, ROAD_RULESET, CONTRACT_RULESET, DISCOVERY_RULESET, REVENGE_RULESET, DUNGEON_RULESET, PROGRESSION_RULESET, INTEREST_RULESET, POWER_RULESET] as const;
export type SnapshotRuleset = typeof revisionRulesets[number];

export function snapshotRuleset(revision: unknown): SnapshotRuleset {
  if (revision === undefined) return LEGACY_RULESET;
  if (typeof revision === 'number' && Number.isInteger(revision) && revision >= 1 && revision <= revisionRulesets.length)
    return revisionRulesets[revision - 1];
  throw new Error('Unsupported run rules revision.');
}

export function supportedRuleset(value: unknown): value is SnapshotRuleset {
  return revisionRulesets.some(ruleset => ruleset === value);
}

export function rulesRevision(ruleset: SnapshotRuleset): RulesRevision {
  const index = revisionRulesets.indexOf(ruleset);
  if (index < 0) throw new Error('Unsupported run ruleset.');
  return (index + 1) as RulesRevision;
}
