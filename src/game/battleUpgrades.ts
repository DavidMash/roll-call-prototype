import { rightHand } from './hands';
import type { HandId } from './types';
import type { ParticipantBoardScope } from './participantScope';

export const quickenRanks = ['None', 'I', 'II', 'III', 'IV', 'V'] as const;
export type BattleUpgrades = Readonly<{ quicken: number; flurry: boolean }>;
export const noUpgrades: BattleUpgrades = { quicken: 0, flurry: false };
export function validateUpgrades(u: BattleUpgrades) {
  if (
    !Number.isInteger(u.quicken) ||
    u.quicken < 0 ||
    u.quicken >= quickenRanks.length ||
    typeof u.flurry !== 'boolean'
  )
    throw Error('Choose Quicken 0–5 and enable or disable Flurry.');
}
export function quickenFactor(level: number) {
  return '×' + 1 / 2 ** level;
}
export function battleHandScore(scope: ParticipantBoardScope | undefined, hand: HandId, score: bigint) {
  if (
    !scope?.referenceGoal ||
    scope.participantId !== 'human' ||
    !scope.quicken ||
    !rightHand(hand) ||
    score <= 0n
  )
    return score;
  return applyQuickenPenalty(score,scope.quicken);
}
/** Used for both the awarded contribution and its no-Flame evidence baseline. */
export function applyQuickenPenalty(score: bigint, level: number) {
  return score > 0n ? (score >> BigInt(level)) || 1n : score;
}
export const flurryPercent = 10n;
export const maximumFlurryScore = (zone: bigint) => (zone * flurryPercent - 1n) / 100n;
export function flurryRange(zone: bigint) {
  const max = maximumFlurryScore(zone);
  return max < 1n ? 'No positive Score qualifies.' :
    'After modifiers, score ' + (max === 1n ? 'exactly 1' : '1–' + max.toLocaleString('en-US')) + ' with a manual Hand for +1 AP.';
}
export const qualifiesForFlurry = (score: bigint, zone: bigint) =>
  score > 0n && score * 100n < zone * flurryPercent;
