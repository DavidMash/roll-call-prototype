import { activeEncounterDice, requiredEncounterDieIds, unavailableEncounterHands } from './bosses';
import { activeFace, lowestAvailableRank, wholeDieEffectSuppressed } from './dice';
import { handOptions, HANDS, planQualification } from './hands';
import { validateAction } from './engine';
import { heavyRestraints } from './cargo';
import { effectOf, runtimeFor } from './specialDice';
import { usableManualRerolls } from './specialOffers';
import type { Board, Die, Rank } from './types';
import type { ParticipantAction } from './participants';

type Play = Extract<ParticipantAction, { type: 'PLAY' }>;
export function* battlePlayCandidates(board: Board, selected: readonly number[] = []): Generator<Play> {
  const dice = activeEncounterDice(board);
  const required = [...new Set([...requiredEncounterDieIds(board), ...selected])];
  const hands = board.participant!.availableHands.filter(
    (hand) => !unavailableEncounterHands(board).includes(hand),
  );
  for (const hand of hands) {
    for (const ids of handOptions(dice, [], required, board.dieRoundState, [hand])[0]?.combinations ?? []) {
      const plan = planQualification(dice, hand, ids, { roundState: board.dieRoundState });
      for (const claims of plan.ambiguousClaims ? plan.claimOptions : [[]]) {
        const play: Play = {
          type: 'PLAY',
          hand,
          dieIds: ids,
          ...(claims.length && { qualificationClaims: claims }),
        };
        yield play;
      }
    }
  }
}
export function battlePlays(board: Board, selected: readonly number[] = [], firstOnly = false): Play[] {
  const result: Play[] = [];
  for (const play of battlePlayCandidates(board, selected)) {
    if (validateAction(board, play)) continue;
    result.push(play);
    if (firstOnly) break;
  }
  return result;
}

function changedFace(die: Die, rank: Rank): Die {
  return { ...die, faces: die.faces.map((face, i) => (i === die.value - 1 ? { ...face, rank } : face)) };
}

/** Search physical face domains, never future random draws. Credit one available Flywheel use per roll. */
type RollProspect = 'available' | 'uncertain' | 'none';
export function recoveryRoll(board: Board, witness?: (dieId: number, rank?: Rank) => void): RollProspect {
  const dice = activeEncounterDice(board);
  const budget = usableManualRerolls(board);
  let automaticDie: number | undefined;
  const domains = dice.map((die) => {
    if (die.owner !== 'player') return [];
    const rt = (type: Parameters<typeof runtimeFor>[2]) =>
      wholeDieEffectSuppressed(die) ? undefined : runtimeFor(die, board.dieRoundState[die.id], type);
    const covered = rt('flywheel')?.invocationsRemaining ?? 0;
    const rolls = budget + covered;
    if (!rolls) return [];
    const uses = 1 + heavyRestraints(board, die);
    if (uses > rolls) return [];
    const magic = (rt('magic')?.invocationsRemaining ?? 0) > 0;
    const clockwork = rt('clockwork');
    const steps = clockwork
      ? Math.max(0, 3 * (effectOf(die, 'clockwork')?.level ?? 0) - clockwork.clockworkRolls)
      : 0;
    const locked = rt('tank')?.tankDeployed;
    const magnets = dice.filter(
      (other) =>
        other.id !== die.id &&
        other.owner === 'player' &&
        !wholeDieEffectSuppressed(other) &&
        (runtimeFor(other, board.dieRoundState[other.id], 'magnetic')?.invocationsRemaining ?? 0) > 0,
    );
    const faces = [...new Set(die.faces.map((face) => face.rank))];
    const current = activeFace(die).rank;
    const minimum = lowestAvailableRank(die);
    const physicalCost = (rank: Rank) => {
      // At least one face-changing control must precede a deployed Tank's hold.
      if (magic || magnets.some((d) => activeFace(d).rank === rank)) return uses;
      if (steps) {
        const cursed = !!effectOf(die, 'pandora') || !!effectOf(die, 'diminished');
        const distance = cursed
          ? Math.min(
              ...die.faces.flatMap((f, i) =>
                f.rank === rank ? [((i - (die.value - 1) + die.faces.length - 1) % die.faces.length) + 1] : [],
              ),
            )
          : ((rank - current + 5 + 6) % 6) + 1;
        if (distance <= steps) return uses + distance - 1;
      }
      return locked ? Infinity : uses + steps;
    };
    const curtain = !!rt('freePlay');
    const bean = (rt('jumpingBean')?.invocationsRemaining ?? 0) > 0;
    const minReachable =
      current !== minimum ||
      magic ||
      !!steps ||
      magnets.length > 0 ||
      die.faces.filter((f) => f.rank === minimum).length > 1 ||
      rolls >= uses + 1;
    if (curtain || (bean && minReachable && physicalCost(minimum) <= rolls)) automaticDie ??= die.id;
    return faces
      .filter((rank) => rank !== current)
      .map((rank) => ({ rank, cost: Math.max(0, physicalCost(rank) - covered) }))
      .filter((entry) => entry.cost <= budget);
  });
  if (automaticDie !== undefined) {
    witness?.(automaticDie);
    return 'available';
  }
  const remaining = board.participant!.availableHands.filter((h) => !board.consumed.includes(h));
  if (!remaining.length || !domains.some((domain) => domain.length)) return 'none';
  // Rank Hands must be attainable by every required Jealous Die.
  const required = requiredEncounterDieIds(board);
  const reachable = remaining.filter((hand) => {
    const rule = HANDS[hand];
    if (rule.rank)
      return (
        required.every((id) => {
          const i = dice.findIndex((d) => d.id === id);
          return activeFace(dice[i]).rank === rule.rank || domains[i].some((v) => v.rank === rule.rank);
        }) && dice.some((d, i) => activeFace(d).rank === rule.rank || domains[i].some((v) => v.rank === rule.rank))
      );
    return (
      (rule.size ?? 1) <=
      dice.reduce((n, d) => n + 1 + Number(d.owner === 'player' && !!rule.groups && !!effectOf(d, 'conjoined')), 0)
    );
  });
  if (!reachable.length) return 'none';
  const projected = {
    ...board,
    dice: [...dice],
    participant: { ...board.participant!, availableHands: reachable },
  };
  // At the probe bound, offer remaining rerolls as optional recovery.
  let probes = 0;
  function search(start: number, left: number): boolean {
    for (let i = start; i < dice.length; i++)
      for (const { rank, cost } of domains[i]) {
        if (cost > left) continue;
        projected.dice[i] = changedFace(dice[i], rank);
        if (++probes > 256) return true;
        if (battlePlays(projected, [], true).length || search(i + 1, left - cost)) {
          if (start === 0 && probes <= 256) witness?.(dice[i].id, rank);
          return true;
        }
        projected.dice[i] = dice[i];
      }
    return false;
  }
  const possible = search(0, budget);
  return probes > 256 ? 'uncertain' : possible ? 'available' : 'none';
}

export interface BattleAvailability {
  wager?: boolean;
  dungeon?: boolean;
  stage: 'play' | 'reroll' | 'decision' | 'recovery' | 'finished';
  reason: string;
  recoveries: ParticipantAction[];
}
function chameleonRecoveries(board: Board): ParticipantAction[] {
  const recoveries: ParticipantAction[] = [];
  const dice = activeEncounterDice(board);
  for (const die of dice) {
    const action = { type: 'INVOKE_CHAMELEON', dieId: die.id } as const;
    if (validateAction(board, action)) continue;
    const counts = new Map<Rank, number>();
    for (const other of dice.filter((d) => d.id !== die.id)) {
      const rank = activeFace(other).rank;
      counts.set(rank, (counts.get(rank) ?? 0) + 1);
    }
    const majority = Math.max(...counts.values());
    if (
      [...counts].some(([rank, n]) => {
        if (n !== majority || rank === activeFace(die).rank) return false;
        const projected = { ...board, dice: dice.map((d) => (d.id === die.id ? changedFace(d, rank) : d)) };
        return battlePlays(projected, [], true).length > 0 || recoveryRoll(projected) === 'available';
      })
    )
      recoveries.push(action);
  }
  return recoveries;
}

export function boardAvailability(
  board: Board,
  pending: boolean,
  projectItem: (id: number) => Board | null,
): BattleAvailability {
  const status = (
    stage: BattleAvailability['stage'],
    reason: string,
    recoveries: ParticipantAction[] = [],
  ): BattleAvailability => ({ stage, reason, recoveries });
  if (!board.bossSilenced && board.boss?.type==='warden' && board.boss.startingDieId===null)
    return {...status('decision','Choose one starting Die.'),dungeon:true};
  if (pending) return status('decision', 'Resolve the captured Pelt.');
  if (board.scoreWagers.pendingDoubleOrNothing)
    return { ...status('decision', 'Resolve Double or Nothing.'), wager:true };
  if (battlePlays(board, [], true).length) return status('play', 'A manual Hand is available.');
  const roll = recoveryRoll(board);
  if (roll === 'available')
    return status('reroll', 'A Manual Reroll can change playability or score a Free Play.');
  const recoveries = chameleonRecoveries(board);
  if (roll === 'uncertain') {
    for (const d of activeEncounterDice(board)) {
      const action: ParticipantAction = { type: 'MANUAL_REROLL', dieIds: [d.id] };
      if (!validateAction(board, action)) recoveries.push(action);
    }
  }
  if (board.participant!.participantId === 'human')
    for (const item of board.itemInventory.slots) {
      if (!item || item.state !== 'held') continue;
      const action = { type: 'ACTIVATE_ITEM', itemId: item.id } as const;
      if (item.type === 'escapeRope') {
        recoveries.push(action);
        continue;
      }
      if (!['emergencyPack', 'refreshment', 'rewinder'].includes(item.type)) continue;
      const after = projectItem(item.id);
      if (
        after &&
        (battlePlays(after, [], true).length ||
          recoveryRoll(after) !== 'none' ||
          chameleonRecoveries(after).length)
      )
        recoveries.push(action);
    }
  return recoveries.length
    ? status('recovery', 'Use a recovery or decline it.', recoveries)
    : status('finished', 'No playable Hand or useful recovery remains.');
}
