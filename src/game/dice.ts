import { CONFIG } from './config';
import type { CollectibleDie, DiceInventory, Die, DieOutcomeIdentity, DieType, Face, PhysicalFace, RandomSource, Rank } from './types';
import { rosterTuple, storageTuple, STORAGE_SLOT_COUNT } from './inventory';
import { createDieEffect, effectOf } from './specialDice';

export const RANKS: Rank[] = [1, 2, 3, 4, 5, 6];
export const HAND_RANKS: Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const activeFace = (die: Die): Face => die.faces[die.value - 1];
export const faceOutcomeIdentity = (face: Face): DieOutcomeIdentity => ({ kind: 'rank', rank: face.rank });
export const outcomeIdentityKey = (outcome: DieOutcomeIdentity): string => `${outcome.kind}:${outcome.rank}`;
export const sameOutcomeIdentity = (left: DieOutcomeIdentity, right: DieOutcomeIdentity): boolean =>
  outcomeIdentityKey(left) === outcomeIdentityKey(right);
/** One prediction choice per distinct resolved outcome, independent of duplicate physical faces. */
export function distinctDieOutcomes(die: Die): DieOutcomeIdentity[] {
  const outcomes = new Map<string, DieOutcomeIdentity>();
  for (const face of availableRankFaces(die)) {
    const outcome = faceOutcomeIdentity(face);
    outcomes.set(outcomeIdentityKey(outcome), outcome);
  }
  return [...outcomes.values()];
}
export function highestAvailableRank(die: Die): Rank {
  const ranks = availableRanks(die);
  if (!ranks.length) throw new Error('A die must define at least one face.');
  return Math.max(...ranks) as Rank;
}
export function lowestAvailableRank(die: Die): Rank {
  const ranks = availableRanks(die);
  if (!ranks.length) throw new Error('A die must define at least one face.');
  return Math.min(...ranks) as Rank;
}
export const isInfectedFace = (face: Face): boolean => face.bossMutation?.kind === 'infected';
export const isSnakeEyesFace = (face: Face): boolean => face.bossMutation?.kind === 'snakeEyes';
/** Infected suppresses the whole-die effect only while that physical face is exposed. */
export const wholeDieEffectSuppressed = (die: Die): boolean => die.owner === 'player' && isInfectedFace(activeFace(die));
export const oppositeFace = (rank: Rank): Rank => {
  if (rank > 6) throw new Error('Expanded ranks have no ordinary opposite face.');
  return (7 - rank) as Rank;
};
export const baseScoringPips = (face: Face) => face.rank;
export const scoringPips = (face: Face) => face.rank;
export function createCollectibleDie(id: number, type: DieType = 'normal', level = 1): CollectibleDie {
  if (!Number.isSafeInteger(level) || level < 1 || (type === 'normal' && level !== 1))
    throw new Error('Collectible die level must be a positive integer; Normal dice remain level 1.');
  const die: CollectibleDie = {
    id, lineage: [id], value: 1, owner: 'player', effects: type === 'normal' ? [] : [createDieEffect(id, type, level)],
    faces: RANKS.map(rank => ({ rank } satisfies PhysicalFace)),
  };
  reconcileDieRankPool(die);
  return die;
}
/** Convenience factory for rules/tests that operate on a standalone active Roster. */
export function createDice(): CollectibleDie[] {
  return Array.from({ length: CONFIG.diceCount }, (_, id) => createCollectibleDie(id));
}
export function createDiceInventory(): DiceInventory {
  const dice = createDice();
  return {
    instances: Object.fromEntries(dice.map(die => [die.id, die])),
    roster: rosterTuple(dice.map(die => die.id)),
    storage: storageTuple(Array.from({ length: STORAGE_SLOT_COUNT }, () => null)),
    nextDieId: dice.length,
  };
}
export interface PlayerWeightedRollConfig { selectedNumber: Rank; level: number }

/** Pandora's establishes the ceiling; Diminished chooses the retained count. */
export function baseAvailableRanks(die: Die): Rank[] {
  if (die.owner !== 'player') return die.faces.map(face => face.rank);
  const pandora = effectOf(die, 'pandora')?.level ?? 0;
  const diminished = effectOf(die, 'diminished')?.level ?? 0;
  const upper = 6 + pandora;
  if (!diminished) return Array.from({ length: upper }, (_, index) => index + 1 as Rank);
  const count = 6 - diminished;
  const start = pandora ? upper - count + 1 : 1;
  return Array.from({ length: count }, (_, index) => start + index as Rank);
}

/** Applies persistent Chameleon face rewrites after the curse-defined base pool. */
export function availableRankFaces(die: Die): PhysicalFace[] {
  if (die.owner !== 'player') return die.faces;
  const byBase = new Map<Rank, PhysicalFace>();
  die.faces.forEach((face, index) => byBase.set(face.baseRank ?? (index + 1 as Rank), face));
  return baseAvailableRanks(die).map(baseRank => {
    const existing = byBase.get(baseRank);
    return existing ? existing : { rank: baseRank, baseRank };
  });
}

export const availableRanks = (die: Die): Rank[] => availableRankFaces(die).map(face => face.rank);

/** Reconciles physical outcome slots after creation/Forge without erasing Chameleon rewrites. */
export function reconcileDieRankPool(die: CollectibleDie): void {
  const previousFace = die.faces[die.value - 1];
  const previousBase = previousFace?.baseRank ?? die.value;
  const next = availableRankFaces(die).map(face => structuredClone(face));
  next.forEach((face, index) => {
    const baseRank = baseAvailableRanks(die)[index];
    if (baseRank === index + 1) delete face.baseRank;
    else face.baseRank = baseRank;
  });
  die.faces = next;
  const sameBase = die.faces.findIndex(face => face.baseRank === previousBase);
  const sameRank = previousFace ? die.faces.findIndex(face => face.rank === previousFace.rank) : -1;
  die.value = ((sameBase >= 0 ? sameBase : sameRank >= 0 ? sameRank : 0) + 1) as Rank;
}

/** Weight assigned to every physical face currently showing Weighted's selected number. */
export const weightedSelectedFaceWeight = (level: number): number => 1 + (4 * Math.max(1, level) / (Math.max(1, level) + 2));

export const rollWeights = (die: Die, excludedFace?: Rank, weighted?: PlayerWeightedRollConfig): number[] => {
  const base = (die.owner === 'boss' ? die.faces.map(() => 1)
    : availableRankFaces(die).map(face => weighted && face.rank === weighted.selectedNumber
      ? weightedSelectedFaceWeight(weighted.level) : 1));
  const excluded = base.map((weight, index) => index + 1 === excludedFace ? 0 : weight);
  return excluded.some(weight => weight > 0) ? excluded : base;
};
export function weightedNumberProbability(die: CollectibleDie, selectedNumber: Rank, level: number,
  excludedFace?: Rank): number {
  const weights = rollWeights(die, excludedFace, { selectedNumber, level });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (!total) return 0;
  const faces = availableRankFaces(die);
  return weights.reduce((sum, weight, index) => sum + (faces[index].rank === selectedNumber ? weight : 0), 0) / total;
}
export const weightedSourceFace = (_die: Die, _destination: Rank): Face | undefined => undefined;
export function rollPhysicalDie(die: Die, rng: RandomSource, excludedFace?: Rank,
  playerWeighted?: PlayerWeightedRollConfig): { physicalFace: Rank; value: Rank; weighted: boolean } {
  const weights = rollWeights(die, excludedFace, playerWeighted);
  const faces = availableRankFaces(die);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) throw new Error('A die roll must have at least one eligible face.');
  const random = rng.next();
  if (!Number.isFinite(random) || random < 0 || random >= 1) throw new Error('RNG must return a number in [0, 1).');
  let cursor = random * totalWeight;
  for (let i = 0; i < weights.length; i++) {
    cursor -= weights[i];
    if (cursor < 0) return { physicalFace: (i + 1) as Rank, value: faces[i].rank, weighted: weights[i] > 1 };
  }
  return { physicalFace: faces.length as Rank, value: faces.at(-1)!.rank, weighted: weights.at(-1)! > 1 };
}
export function rollDie(die: Die, rng: RandomSource, excludedFace?: Rank): { value: Rank; weighted: boolean } {
  const { value, weighted } = rollPhysicalDie(die, rng, excludedFace);
  return { value, weighted };
}
