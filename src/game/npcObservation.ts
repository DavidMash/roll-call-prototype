import type { CompetitiveBattle } from './battle';
import { currentQuest } from './quests';
import type { MemberId, TeamId } from './participantScope';
import type { Board } from './types';

// Only public battle inputs cross the controller boundary. No seed, RNG cursor,
// encounter journal, future schedule, opponent inventory or Quest contract.
const publicFields = [
  'participant',
  'phase',
  'rulesRevision',
  'round',
  'target',
  'score',
  'gold',
  'temper',
  'lives',
  'dice',
  'dieRoundState',
  'consumed',
  'scorecardCycleConsumed',
  'handLevels',
  'handPlayCounts',
  'manualRerollsRemaining',
  'manualRerollsUsedThisRound',
  'specialOfferEffects',
  'boss',
  'bossSilenced',
  'flameSlots',
  'itemInventory',
  'infernoMultiplier',
  'chargeArmed',
  'chargeXMult',
  'maxCharge',
  'interactiveFlames',
  'scoreWagers',
  'roundPlayCount',
  'roundStartLives',
  'roundStartRosterSize',
  'precedingShopDiePurchase',
  'sixPackXMult',
  'sixPackLeftHandsPlayed',
  'minigunLeftStreak',
  'hotStreakGoal',
  'hotStreakCharges',
  'handFamilyFlameStages',
  'progressiveFlames',
  'fetchTarget',
  'targetPracticeHand',
  'scoreByHand',
  'effectScore',
  'lifetimeNormalShopGoldSpent',
] as const satisfies readonly (keyof Board)[];
export function observeBattle(battle: CompetitiveBattle) {
  if (battle.result) throw Error('Battle already settled.');
  const actor = battle.active,
    peer = actor === 'human' ? 'opponent' : 'human';
  const { board, quests } = battle.inspect(actor);
  const visible = visibleBoard(board);
  const pending = currentQuest({ quests });
  return {
    actor,
    ap: battle.ap,
    required: battle.required,
    lastStand: battle.lastStand,
    endZone: battle.endZone,
    lead: actor === 'human' ? battle.difference : -battle.difference,
    turn: battle.turn,
    sequence: battle.sequence,
    visible,
    peerScore: battle.inspect(peer).board.score,
    peerFinished: battle.status(peer).stage === 'finished',
    status: battle.status(actor),
    pelt:
      pending?.hunt?.pendingRound === undefined
        ? null
        : { questId: pending.id, round: pending.hunt.pendingRound },
  };
}
export function visibleBoard(board: Board) {
  const visible = Object.fromEntries(publicFields.map((k) => [k, board[k]])) as Pick<
    Board,
    (typeof publicFields)[number]
  >;
  if (visible.participant) {
    const { attempt: _attempt, ...scope } = visible.participant;
    visible.participant = { ...scope, encounterId: 'visible-board' };
  }
  return visible;
}
export type NpcObservation = Omit<ReturnType<typeof observeBattle>, 'actor'> & {
  actor: MemberId;
  team?: TeamId;
  acted?: MemberId[];
  upcoming?: MemberId[];
  teammates?: MemberId[];
  opponents?: MemberId[];
  teamScore?: bigint;
};
