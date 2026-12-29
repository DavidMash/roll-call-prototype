import { bossGoalModifier, bossTypeForRound } from './bosses';
import { chapterPosition, ROUNDS_PER_CHAPTER } from './chapters';
import { CONFIG } from './config';
import { Decimal, decimalConstructorForDigits, type ExactDecimal, type ExactScore } from './scoreMath';
import type { BossType, GameState, ScenarioRunState } from './types';

export const LOCAL_ROUND_GOAL_MULTIPLIERS = [1, 1.5, 2, 2.5, 3, 4] as const;
export const MAX_COARSE_GOAL_DEVIATION = 0.075;

export interface GoalBeautification {
  coarseCandidate: ExactScore;
  coarseDeviation: number;
  coarseAccepted: boolean;
  coarseCollision: boolean;
  fineFallback?: ExactScore;
  finalGoal: ExactScore;
}

export interface RoundGoalBreakdown extends GoalBeautification {
  chapter: number;
  chapterBase: ExactDecimal;
  localRound: number;
  localMultiplier: number;
  neutralRawGoal: ExactDecimal;
  bossModifier: number;
  postBossRawGoal: ExactDecimal;
}

export type BossForRound = (round: number) => BossType | null | undefined;
type GoalDecimalInput = Decimal.Value;

const positiveInteger = (value: number): number => Math.max(1, Math.floor(value));

export const NORMAL_STARTING_TARGET = BigInt(CONFIG.baseTarget);

function goalContext(chapter: number, startingTarget: ExactScore = NORMAL_STARTING_TARGET): typeof Decimal {
  const exponent = ROUNDS_PER_CHAPTER * (positiveInteger(chapter) - 1);
  const startingDigits = Math.max(1, startingTarget.toString().replace('-', '').length);
  const estimatedDigits = Math.max(3, Math.floor(startingDigits + exponent * Math.log10(CONFIG.targetGrowth)) + 3);
  return decimalConstructorForDigits(estimatedDigits);
}

function standaloneContext(value: GoalDecimalInput): typeof Decimal {
  const text = String(value);
  const exponent = /e([+-]?\d+)$/i.exec(text)?.[1];
  const estimatedDigits = exponent ? Math.max(3, Number(exponent) + 3) : Math.max(3, text.replace(/\D/g, '').length + 3);
  return decimalConstructorForDigits(estimatedDigits);
}

function exactBossGoal(D: typeof Decimal, type: BossType | null | undefined, raw: InstanceType<typeof Decimal>, revision: number) {
  if (revision >= 13 && (type === 'quickdraw' || type === 'tightrope')) return raw.times(bossGoalModifier(type, revision));
  if (type === 'marathon') return raw.times(bossGoalModifier('marathon', revision));
  if (type === 'quickdraw') return D.max(new D(CONFIG.targetRounding), raw.div(3));
  if (type === 'tightrope') return raw.times('0.5');
  return raw;
}

export function getChapterBaseGoal(chapter: number, startingTarget: ExactScore = NORMAL_STARTING_TARGET): ExactDecimal {
  const normalized = positiveInteger(chapter);
  const D = goalContext(normalized, startingTarget);
  return new D(startingTarget.toString())
    .times(new D(String(CONFIG.targetGrowth)).pow(ROUNDS_PER_CHAPTER * (normalized - 1))).toFixed();
}

export function getRawRoundGoal(globalRound: number, startingTarget: ExactScore = NORMAL_STARTING_TARGET): ExactDecimal {
  const { chapterNumber, chapterRound } = chapterPosition(globalRound);
  const D = goalContext(chapterNumber, startingTarget);
  return new D(getChapterBaseGoal(chapterNumber, startingTarget))
    .times(String(LOCAL_ROUND_GOAL_MULTIPLIERS[chapterRound - 1])).toFixed();
}

function magnitudeOf(raw: InstanceType<typeof Decimal>): number {
  return raw.e;
}

export function goalRoundingIncrement(rawGoal: GoalDecimalInput): ExactScore {
  const D = standaloneContext(rawGoal);
  const raw = new D(rawGoal);
  const magnitude = magnitudeOf(raw.abs().lt(1) ? new D(1) : raw.abs());
  if (magnitude < 3) return 25n;
  return 50n * 10n ** BigInt(magnitude - 3);
}

/** Magnitude-scaled fine rounding tuned to the established two-leading-digit targets. */
export function prettyRoundGoal(rawGoal: GoalDecimalInput): ExactScore {
  const D = standaloneContext(rawGoal);
  const raw = new D(rawGoal);
  const base = goalRoundingIncrement(rawGoal);
  const increment = raw.abs().lt(1_000) ? base : base * 2n;
  return BigInt(raw.div(increment.toString()).toDecimalPlaces(0, D.ROUND_HALF_UP).times(increment.toString()).toFixed(0));
}

export function coarseGoalCandidate(rawGoal: GoalDecimalInput): ExactScore {
  const D = standaloneContext(rawGoal);
  const raw = new D(rawGoal);
  const magnitude = new D(10).pow(magnitudeOf(raw));
  return BigInt(raw.div(magnitude).toDecimalPlaces(0, D.ROUND_HALF_UP).times(magnitude).toFixed(0));
}

function provisionalBeautifiedGoal(rawGoal: GoalDecimalInput): ExactScore {
  const D = standaloneContext(rawGoal);
  const raw = new D(rawGoal);
  const coarse = coarseGoalCandidate(rawGoal);
  const deviation = new D(coarse.toString()).minus(raw).abs().div(raw);
  return deviation.lte('0.075') ? coarse : prettyRoundGoal(rawGoal);
}

/** Neighbor comparisons remain order-independent and operate on exact candidates. */
export function beautifyGoal(rawGoal: GoalDecimalInput, adjacentRawGoals: readonly GoalDecimalInput[] = []): GoalBeautification {
  const D = standaloneContext(rawGoal);
  const raw = new D(rawGoal);
  if (!raw.isFinite() || raw.lte(0)) throw new Error('A raw Goal must be a positive finite decimal.');
  const coarseCandidate = coarseGoalCandidate(rawGoal);
  const deviation = new D(coarseCandidate.toString()).minus(raw).abs().div(raw);
  const withinTolerance = deviation.lte('0.075');
  const coarseCollision = withinTolerance && adjacentRawGoals.some(adjacent => {
    const adjacentDecimal = new D(adjacent);
    return !adjacentDecimal.eq(raw) && provisionalBeautifiedGoal(adjacent) === coarseCandidate;
  });
  const coarseAccepted = withinTolerance && !coarseCollision;
  const fineFallback = coarseAccepted ? undefined : prettyRoundGoal(rawGoal);
  return {
    coarseCandidate,
    coarseDeviation: Number(deviation.toSignificantDigits(16).toString()),
    coarseAccepted,
    coarseCollision,
    fineFallback,
    finalGoal: coarseAccepted ? coarseCandidate : fineFallback!,
  };
}

function postBossRawGoal(round: number, boss: BossType | null | undefined,
  startingTarget: ExactScore, revision: number): ExactDecimal {
  const { chapterNumber } = chapterPosition(round);
  const D = goalContext(chapterNumber, startingTarget);
  return exactBossGoal(D, boss, new D(getRawRoundGoal(round, startingTarget)), revision).toFixed();
}

export function getRoundGoalBreakdown(globalRound: number, boss: BossType | null = null,
  bossForRound: BossForRound = () => null,
  startingTarget: ExactScore = NORMAL_STARTING_TARGET, revision = 1): RoundGoalBreakdown {
  const round = positiveInteger(globalRound);
  const { chapterNumber, chapterRound } = chapterPosition(round);
  const D = goalContext(chapterNumber, startingTarget);
  const chapterBase = getChapterBaseGoal(chapterNumber, startingTarget);
  const localMultiplier = LOCAL_ROUND_GOAL_MULTIPLIERS[chapterRound - 1];
  const neutralRawGoal = new D(chapterBase).times(String(localMultiplier)).toFixed();
  const postBossRawGoalValue = exactBossGoal(D, boss, new D(neutralRawGoal), revision).toFixed();
  const adjacentRawGoals = [
    ...(round > 1 ? [postBossRawGoal(round - 1, bossForRound(round - 1), startingTarget, revision)] : []),
    postBossRawGoal(round + 1, bossForRound(round + 1), startingTarget, revision),
  ];
  return {
    chapter: chapterNumber,
    chapterBase,
    localRound: chapterRound,
    localMultiplier,
    neutralRawGoal,
    bossModifier: boss ? bossGoalModifier(boss, revision) : 1,
    postBossRawGoal: postBossRawGoalValue,
    ...beautifyGoal(postBossRawGoalValue, adjacentRawGoals),
  };
}

/**
 * Selects the authoritative Goal for an encounter. Silence does not undo a
 * Boss modifier after the fact: it routes the encounter through the same
 * neutral Goal calculation (including neutral adjacent-round beautification)
 * used when no Boss is present.
 */
export function getEncounterGoalBreakdown(globalRound: number, boss: BossType | null,
  bossSilenced: boolean, bossForRound: BossForRound = () => null,
  startingTarget: ExactScore = NORMAL_STARTING_TARGET, revision = 1): RoundGoalBreakdown {
  return bossSilenced
    ? getRoundGoalBreakdown(globalRound, null, () => null, startingTarget, revision)
    : getRoundGoalBreakdown(globalRound, boss, bossForRound, startingTarget, revision);
}

export function targetForRound(globalRound: number, boss: BossType | null = null,
  bossForRound?: BossForRound, startingTarget: ExactScore = NORMAL_STARTING_TARGET, revision = 1): ExactScore {
  return getRoundGoalBreakdown(globalRound, boss, bossForRound, startingTarget, revision).finalGoal;
}

export const startingTargetForScenario = (scenario: ScenarioRunState | null | undefined): ExactScore =>
  scenario?.startingTarget ?? NORMAL_STARTING_TARGET;

// Pure lookup for both Round entry and prospective competitive encounters.
export function scheduledGoal(run: GameState, round: number) {
  const lookup = (n: number) => run.bossSchedule[n]
    ?? (n > 60 ? bossTypeForRound(run.seed, n, run.rulesRevision) : null);
  const bossType = lookup(round);
  const bossSilenced = !!bossType && run.specialOfferEffects.silence && !((run.rulesRevision ?? 1) >= 24 && round % 6 === 3);
  const targetBreakdown = getEncounterGoalBreakdown(round, bossType, bossSilenced, lookup,
    startingTargetForScenario(run.scenario), run.rulesRevision);
  return { bossType, bossSilenced, targetBreakdown };
}
