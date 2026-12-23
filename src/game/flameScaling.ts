import type { Flame, HandId } from './types';
import { Decimal } from './scoreMath';

export const CHARGE_FLAME_IDS = ['momentum', 'thirdRail', 'jumpStart', 'powerSurge', 'fluxCapacitor',
  'potentialEnergy', 'allHandsOnDeck', 'burnItDown', 'greaseTheEngine', 'lightningStrike',
  'hotPotatoClock'] as const satisfies readonly Flame[];
export type ChargeFlame = typeof CHARGE_FLAME_IDS[number];
export const isChargeFlame = (id: Flame | null | undefined): id is ChargeFlame =>
  id !== null && id !== undefined && (CHARGE_FLAME_IDS as readonly Flame[]).includes(id);
export const HAND_FAMILY_FLAMES = {
  doubleDown: { setup: 'pair', payoff: 'twoPair' },
  threesCompany: { setup: 'threeKind', payoff: 'fullHouse' },
  straightShooter: { setup: 'smallStraight', payoff: 'largeStraight' },
  boxSet: { setup: 'fourKind', payoff: 'fiveKind' },
} as const satisfies Partial<Record<Flame, { setup: HandId; payoff: HandId }>>;
export type HandFamilyFlame = keyof typeof HAND_FAMILY_FLAMES;
export const HAND_FAMILY_FLAME_IDS = Object.keys(HAND_FAMILY_FLAMES) as HandFamilyFlame[];
export const HOT_STREAK_SEQUENCE: HandId[] = ['pair', 'twoPair', 'threeKind', 'smallStraight', 'fullHouse', 'fourKind', 'largeStraight', 'fiveKind'];
export const PROGRESSIVE_FLAME_SEQUENCES = {
  topDown: { hands: ['fiveKind', 'largeStraight', 'fourKind', 'fullHouse', 'smallStraight', 'threeKind', 'twoPair', 'pair'],
    bonfireFactors: [3, 4, 5, 6, 7, 8, 10, 12] },
  countDown: { hands: ['sixes', 'fives', 'fours', 'threes', 'twos', 'ones'],
    bonfireFactors: [2, 3, 4, 6, 8, 12] },
} as const satisfies Record<'topDown' | 'countDown', { hands: readonly HandId[]; bonfireFactors: readonly number[] }>;
export type ProgressiveSequenceFlame = keyof typeof PROGRESSIVE_FLAME_SEQUENCES;
export const flameProgress = (investedGold: number) => Math.max(0, Math.min(100, investedGold)) / 100;
export const FLAME_SCALING = {
  speedDemon: { fullBonus: 3, fullThroughMs: 1000, expiresAtMs: 5000 },
  sixPack: { fullBonus: 3, leftDecay: .5, exhaustionSteps: 6 },
  minigun: { leftStep: 2 / 3, cappedStreak: 6 },
  lowball: { fullBonus: 2.5 },
  fatCat: { perMatchingDie: .4, maximumPlayedDice: 5 },
  vineyard: { perMatchingDie: .5, maximumPlayedDice: 5 },
  missingPair: { fullBonus: 2 },
  oneShort: { fullBonus: 5 },
  handFamily: { doubleDown: 6, threesCompany: 8, straightShooter: 8, boxSet: 11 },
  potentialEnergy: { chargeFactorBonus: 1 },
  allHandsOnDeck: { chargeFactorBonusPerDie: .2 },
  casual: { fullBonus: 2 },
  freeRealEstate: { fullBonus: 2 },
  heavyHitters: { fullBonus: 2 },
  frankenstein: { fullBonus: 4 },
  highRoller: { fullBonus: 2 },
  cleanSweep: { fullBonus: 11 },
  benchWarmer: { fullBonus: 5 },
  epinephrine: { fullBonus: 6 },
  punchCard: { fullBonus: 3 },
  blackHole: { bonusPerMissingDie: 1.5 },
  assemblyLine: { perMatchingDie: .5, maximumPlayedDice: 5 },
  gymBros: { perMatchingDie: .5, maximumPlayedDice: 5 },
  burnItDown: { factorBonusAtFullSacrifice: 3 },
  greaseTheEngine: { goldPerAction: 1, fullChargePerGold: .5 },
  lightningStrike: { factorBonus: 2 },
  hotPotatoClock: { factorBonusPerStreak: .2 },
  dareDevil: { bonusPerDare: 2, maximumDares: 4 },
  doubleOrNothing: { fullBonus: 8 },
  allIn: { fullBonus: 11 },
  bribery: { goldPerAction: 1, fullXMultPerGold: .5, roundGoldCap: 20 },
  progressiveSequences: PROGRESSIVE_FLAME_SEQUENCES,
} as const;
export const standardFlameMultiplier = (investedGold: number) => 1 + 4 * flameProgress(investedGold);
export const targetPracticeMultiplier = (investedGold: number) => 1 + 8 * flameProgress(investedGold);
export const momentumChargeGain = (investedGold: number) => 1 + .25 * flameProgress(investedGold);
export const thirdRailChargeGain = (investedGold: number) => 1 + .25 * flameProgress(investedGold);
export const jumpStartChargeGain = (investedGold: number) => 1 + .5 * flameProgress(investedGold);
export const fluxCapacitorChargeMultiplier = (investedGold: number, pulledMagneticFaces: number) =>
  1 + 1.25 * Math.max(0, pulledMagneticFaces) * flameProgress(investedGold);
export const powerSurgeChargeMultiplier = (investedGold: number) => 1 + 4 * flameProgress(investedGold);
export const handFamilyFlameMultiplier = (id: HandFamilyFlame, investedGold: number) =>
  1 + FLAME_SCALING.handFamily[id] * flameProgress(investedGold);
export const speedDemonMultiplier = (investedGold: number, decisionMs: number) => {
  const { fullThroughMs, expiresAtMs, fullBonus } = FLAME_SCALING.speedDemon;
  const strength = decisionMs <= fullThroughMs ? 1
    : Math.max(0, Math.min(1, (expiresAtMs - decisionMs) / (expiresAtMs - fullThroughMs)));
  return Number((1 + fullBonus * flameProgress(investedGold) * strength).toFixed(12));
};
export const sixPackStartingMultiplier = (investedGold: number) =>
  1 + FLAME_SCALING.sixPack.fullBonus * flameProgress(investedGold);
export const sixPackMultiplierAfterLeftHands = (startingFactor: number, leftHandsPlayed: number) => {
  const progress = Math.max(0, Math.min(1, (Math.max(1, startingFactor) - 1) / FLAME_SCALING.sixPack.fullBonus));
  return Number(Math.max(1, startingFactor - Math.max(0, leftHandsPlayed)
    * FLAME_SCALING.sixPack.leftDecay * progress).toFixed(12));
};
export const minigunMultiplier = (investedGold: number, streakAfterThisPlay: number) =>
  Number((1 + Math.min(Math.max(0, streakAfterThisPlay), FLAME_SCALING.minigun.cappedStreak)
    * FLAME_SCALING.minigun.leftStep * flameProgress(investedGold)).toFixed(12));
export const chargePairBonus = (investedGold: number, partnerGold: number) => 3 * flameProgress(investedGold) * flameProgress(partnerGold);
export const maxChargeContribution = (investedGold: number) => 1 + 4 * flameProgress(investedGold);
export const hotStreakMultiplier = (investedGold: number, charges: number) => 1 + Math.max(0, charges) * flameProgress(investedGold);
export const lowballMultiplier = (investedGold: number) =>
  1 + FLAME_SCALING.lowball.fullBonus * flameProgress(investedGold);
export const enhancementDensityMultiplier = (investedGold: number, matchingPlayedDice: number, fullBonusPerDie: number) =>
  Number((1 + Math.max(0, matchingPlayedDice) * fullBonusPerDie * flameProgress(investedGold)).toFixed(12));
export const fatCatMultiplier = (investedGold: number, matchingPlayedDice: number) =>
  enhancementDensityMultiplier(investedGold, matchingPlayedDice, FLAME_SCALING.fatCat.perMatchingDie);
export const vineyardMultiplier = (investedGold: number, matchingPlayedDice: number) =>
  enhancementDensityMultiplier(investedGold, matchingPlayedDice, FLAME_SCALING.vineyard.perMatchingDie);
export const missingPairMultiplier = (investedGold: number) =>
  1 + FLAME_SCALING.missingPair.fullBonus * flameProgress(investedGold);
export const oneShortMultiplier = (investedGold: number) =>
  1 + FLAME_SCALING.oneShort.fullBonus * flameProgress(investedGold);
export const potentialEnergyChargeGain = (investedGold: number) =>
  1 + FLAME_SCALING.potentialEnergy.chargeFactorBonus * flameProgress(investedGold);
export const allHandsOnDeckChargeGain = (investedGold: number, availableDiceCount: number) =>
  1 + FLAME_SCALING.allHandsOnDeck.chargeFactorBonusPerDie * Math.max(0, availableDiceCount) * flameProgress(investedGold);
const fixedFlameMultiplier = (investedGold: number, fullBonus: number) => 1 + fullBonus * flameProgress(investedGold);
export const casualMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.casual.fullBonus);
export const freeRealEstateMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.freeRealEstate.fullBonus);
export const heavyHittersMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.heavyHitters.fullBonus);
export const frankensteinMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.frankenstein.fullBonus);
export const highRollerMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.highRoller.fullBonus);
export const cleanSweepMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.cleanSweep.fullBonus);
export const benchWarmerMultiplier = (investedGold: number) => fixedFlameMultiplier(investedGold, FLAME_SCALING.benchWarmer.fullBonus);
export const epinephrineMultiplier = (investedGold: number, revision = 1) => fixedFlameMultiplier(investedGold, revision >= 23 ? 1 : FLAME_SCALING.epinephrine.fullBonus);
export const punchCardMultiplier = (investedGold: number, revision = 1) => fixedFlameMultiplier(investedGold, revision >= 23 ? 0.5 : FLAME_SCALING.punchCard.fullBonus);
export const blackHoleMultiplier = (investedGold: number, missingDice: number) =>
  fixedFlameMultiplier(investedGold, Math.max(0, missingDice) * FLAME_SCALING.blackHole.bonusPerMissingDie);
export const assemblyLineMultiplier = (investedGold: number, matchingPlayedDice: number) =>
  enhancementDensityMultiplier(investedGold, matchingPlayedDice, FLAME_SCALING.assemblyLine.perMatchingDie);
export const gymBrosMultiplier = (investedGold: number, matchingPlayedDice: number) =>
  enhancementDensityMultiplier(investedGold, matchingPlayedDice, FLAME_SCALING.gymBros.perMatchingDie);
export const burnItDownChargeGain = (investedGold: number, targetFraction: number) => Number((1
  + FLAME_SCALING.burnItDown.factorBonusAtFullSacrifice * Math.max(0, Math.min(1, targetFraction))
  * flameProgress(investedGold)).toFixed(12));
export const greaseTheEngineTotalChargeFactor = (investedGold: number, gold: number) => Number((1
  + FLAME_SCALING.greaseTheEngine.fullChargePerGold * flameProgress(investedGold)
  * Math.max(0, Math.floor(gold))).toFixed(12));
/**
 * Marginal Charge factor for a batch of Grease Gold. Total value grows linearly,
 * so each successive Gold applies a smaller multiplicative factor than the last.
 */
export const greaseTheEngineChargeGain = (investedGold: number, goldSpentThisRound = 0, amount = 1) => {
  const before = greaseTheEngineTotalChargeFactor(investedGold, goldSpentThisRound);
  const after = greaseTheEngineTotalChargeFactor(investedGold, goldSpentThisRound + Math.max(0, Math.floor(amount)));
  return after / before;
};
export const lightningStrikeChargeGain = (investedGold: number) => 1 + FLAME_SCALING.lightningStrike.factorBonus * flameProgress(investedGold);
export const hotPotatoClockChargeGain = (investedGold: number, streak: number) => Number((1
  + FLAME_SCALING.hotPotatoClock.factorBonusPerStreak * Math.max(0, Math.floor(streak))
  * flameProgress(investedGold)).toFixed(12));
export const dareDevilMultiplier = (investedGold: number, dareCount: number) => Number((1 + FLAME_SCALING.dareDevil.bonusPerDare
  * Math.min(FLAME_SCALING.dareDevil.maximumDares, Math.max(0, Math.floor(dareCount)))
  * flameProgress(investedGold)).toFixed(12));
export const doubleOrNothingMultiplier = (investedGold: number) =>
  fixedFlameMultiplier(investedGold, FLAME_SCALING.doubleOrNothing.fullBonus);
export const allInMultiplier = (investedGold: number) =>
  fixedFlameMultiplier(investedGold, FLAME_SCALING.allIn.fullBonus);
export const BRIBERY_ROUND_GOLD_CAP = FLAME_SCALING.bribery.roundGoldCap;
export const briberyXMultPerGold = (investedGold: number) => Number(new Decimal(
  Math.max(0, Math.min(100, investedGold)),
).times(FLAME_SCALING.bribery.fullXMultPerGold).div(100).toFixed(12));
export const briberyFactor = (investedGold: number, pendingGold: number) => Number(new Decimal(1)
  .plus(new Decimal(briberyXMultPerGold(investedGold)).times(Math.max(0, Math.floor(pendingGold))))
  .toFixed(12));
export const progressiveSequenceMultiplier = (id: ProgressiveSequenceFlame, investedGold: number, stepIndex: number) => {
  const rewards = PROGRESSIVE_FLAME_SEQUENCES[id].bonfireFactors;
  const bonfireFactor = rewards[Math.max(0, Math.min(rewards.length - 1, Math.floor(stepIndex)))] ?? 1;
  return Number((1 + (bonfireFactor - 1) * flameProgress(investedGold)).toFixed(12));
};
