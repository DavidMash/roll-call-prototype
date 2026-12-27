import type { RulesRevision } from './rulesRevision';

export function doubleTimeScores(level: number, revision: RulesRevision) {
  return revision >= 2 ? { guaranteed: level, chance: 0 }
    : { guaranteed: Math.floor(level / 4), chance: (level % 4) / 4 };
}

export const CONFIG = {
  diceCount: 5,
  baseTarget: 100,
  targetGrowth: 1.26,
  targetRounding: 5,
  startingGold: 0,
  maxLives: 3,
  manualRerollsPerRound: 3,
  roundRewardBase: 5,
  interestInterval: 5,
  interestCap: 10,
  offerRerollBase: 3,
  rerollCostGrowth: 2,
  bonusPips: 4,
  workoutPipsPerScore: 2,
  tankScoringPips: 20,
  furnacePipsPerGoldPerLevel: 3,
  furnaceMaxGoldPerRound: 5,
  standaloneMultiplier: 1,
  goldenGold: 1,
  jackpotGold: 3,
  tickMs: { sequenced: 350, accelerated: 147, instant: 0 },
  scoringDieTickMs: { sequenced: 200, accelerated: 84, instant: 0 },
  resolutionEventCap: 1000,
} as const;

/** Hidden Hexer lifecycle tuning. Probabilities use basis points in persisted state. */
export const HEXER_CONFIG = {
  protectedRounds: 6,
  baseChanceIncrementBps: 200,
  performanceHandThreshold: 5,
  performanceBonusPerMissingHandBps: 500,
  maximumChanceBps: 10_000,
} as const;
export const roundReward = (_round?: number) => CONFIG.roundRewardBase;
export const MINI_BOSS_REWARD_GOLD = 15;
export const BOSS_REWARD_GOLD = 20;
export const bossRewardForEncounter = (miniBoss: boolean) =>
  miniBoss ? MINI_BOSS_REWARD_GOLD : BOSS_REWARD_GOLD;
export const bossTemperForEncounter = (miniBoss: boolean) => miniBoss ? 2 : 3;
export const interestForGold = (heldGold: number) => Math.min(CONFIG.interestCap,
  Math.floor(Math.max(0, heldGold) / CONFIG.interestInterval));
export const interestForGoldAtCap = (heldGold: number, cap: number, multiplier = 1) => Math.min(cap * multiplier,
  Math.floor(Math.max(0, heldGold) / CONFIG.interestInterval) * multiplier);
export const offerRerollCost = (count: number) => CONFIG.offerRerollBase * CONFIG.rerollCostGrowth ** count;
export function lifeRestoreCost(purchases: number): number {
  if (!Number.isInteger(purchases) || purchases < 0) throw new Error('Life restore count must be a non-negative integer.');
  const opening = [25, 40, 60, 90];
  if (purchases < opening.length) return opening[purchases];
  let price = opening.at(-1)!;
  let increment = 40;
  for (let index = 4; index <= purchases; index++) { price += increment; increment += 10; }
  return price;
}

/** A resolved loss clamps at zero, including an exempt encounter or retreat. */
export const livesAfterLoss = (lives:number, cost:0|1|2) => Math.max(0,lives-cost);
