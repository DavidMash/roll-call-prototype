import { chapterRoundForRound, ROUNDS_PER_CHAPTER } from './chapters';
import { scheduledGoal, getEncounterGoalBreakdown, startingTargetForScenario } from './goals';
import type { Stop } from './encounterRoutes';
import type { BattleConfig } from './battle';
import { trialAt } from './kingdoms';
import type { Board, GameState } from './types';
import type { RunBattleOffer } from './runBattle';

export const initiative = {
  generic: 'human',
  friendly: 'human',
  challenge: 'human',
  policeAttack: 'human',
  failedEscape: 'opponent',
  ambush: 'opponent',
  debt: 'opponent',
  guardian: 'human',
} as const;
export type Initiative = keyof typeof initiative;
export type BattleTerms = {
  goalRound: number;
  goalSource: 'opening' | 'intercepted' | 'upcoming' | 'afterTreasury' | 'finalTrial';
  referenceGoal: bigint;
  endZone: bigint;
  first: BattleConfig['first'];
  policy: Initiative | 'override';
};

// Route rounds are global. A map stop already points forward, a Camp stop does not.
export function goalOrigin(round: number, at: Stop['at'] | undefined, kind: RunBattleOffer['kind']) {
  const local = chapterRoundForRound(round);
  const final = round + ROUNDS_PER_CHAPTER - local;
  if (at === 'opening' || at === 'character')
    return { goalRound: final - ROUNDS_PER_CHAPTER + 1, goalSource: 'opening' } as const;
  if (
    kind === 'finalTrial' ||
    local === ROUNDS_PER_CHAPTER ||
    at === 'review' ||
    at === 'rewards' ||
    at === 'conquest' ||
    at === 'ending'
  )
    return { goalRound: final, goalSource: 'finalTrial' } as const;
  const next = round + Number(kind === 'additional' && at !== 'map');
  if (local === 3 || chapterRoundForRound(next) === 3)
    return { goalRound: final - 2, goalSource: 'afterTreasury' } as const;
  return {
    goalRound: next,
    goalSource: next === final ? 'finalTrial' : kind === 'interception' ? 'intercepted' : 'upcoming',
  } as const;
}

export function battleTerms(run: GameState, round: number, offer: RunBattleOffer, stop?: Stop): BattleTerms {
  const origin = goalOrigin(round, stop?.at, offer.kind);
  return resolve(run, offer, origin, stop);
}

export function legacyTerms(run: GameState, round: number, offer: RunBattleOffer) {
  return resolve(run, offer, { goalRound: round, goalSource: 'intercepted' }, undefined, true);
}

export function guardianZone(goal: bigint) {
  return goal > 0n ? (goal * 33n + 99n) / 100n : 1n;
}

// Map and Camp have no opponent offer yet. A retry already owns its exact terms.
export function scheduledStake(board: Board & Pick<GameState, 'battleJournal'>, round: number, goal: bigint) {
  const retry = board.battleJournal?.retry;
  if (retry?.round === round && retry.terms) return retry.terms.endZone;
  return (board.rulesRevision ?? 1) >= 23 && trialAt(board, round) ? guardianZone(goal) : goal;
}

function resolve(
  run: GameState,
  offer: RunBattleOffer,
  origin: Pick<BattleTerms, 'goalSource' | 'goalRound'>,
  stop?: Stop,
  legacy = false,
): BattleTerms {
  const n = origin.goalRound;
  const referenceGoal = legacy
    ? getEncounterGoalBreakdown(
        n,
        run.bossSchedule[n] ?? null,
        run.specialOfferEffects.silence,
        (r) => run.bossSchedule[r],
        startingTargetForScenario(run.scenario),
        run.rulesRevision,
      ).finalGoal
    : scheduledGoal(run, n).targetBreakdown.finalGoal;
  const policy =
    stop?.initiative ?? offer.initiative ?? (offer.kind === 'finalTrial' ? 'guardian' : 'generic');
  if (!Object.hasOwn(initiative, policy)) throw Error('Unknown initiative policy.');
  const king = run.chapterPlans[Math.ceil(n / ROUNDS_PER_CHAPTER)]?.kingdom;
  const guardian = !legacy && (run.rulesRevision ?? 1) >= 23 && king && offer.kind === 'finalTrial'
    && offer.source === 'king:' + king && offer.humanTrial && trialAt(run, n, offer.humanTrial);
  return {
    ...origin,
    referenceGoal,
    endZone: offer.endZone ?? (guardian ? guardianZone(referenceGoal) : referenceGoal),
    first: offer.first ?? initiative[policy],
    policy: offer.first ? 'override' : policy,
  };
}
