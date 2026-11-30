import { activeEncounterDice } from './bosses';
import { activeFace, createCollectibleDie, wholeDieEffectSuppressed } from './dice';
import { newRun, validateAction } from './engine';
import { planQualification } from './hands';
import { normalizeBoardSelection, type Selection } from './selection';
import { createDieEffect, effectOf, effectRuntime } from './specialDice';
import type { ScenarioDefinition } from './scenarios';
import type { Board, CollectibleDie, GameEvent, Resolution, SpecialDieType } from './types';
import type { RiveActivePose } from '../RiveDice';

export interface DiceTesterEffect {
  type: SpecialDieType;
  level: number;
}

export interface DiceTesterDie {
  editorId: number;
  effects: DiceTesterEffect[];
}

export function createTesterCollectibleDie(definition: DiceTesterDie, dieId: number): CollectibleDie {
  const die = createCollectibleDie(dieId);
  die.effects = definition.effects.map(effect => createDieEffect(dieId, effect.type, effect.level));
  return die;
}

function testerScenario(loadout: readonly DiceTesterDie[]): ScenarioDefinition {
  const startingInfernoRewards = loadout.length >= 7
    ? ['expandedRoster', 'expandedRoster2'] as const
    : loadout.length === 6 ? ['expandedRoster'] as const : undefined;
  return {
    id: 'house-rules',
    version: 1,
    name: 'Dice Animation Tester',
    tagline: 'An isolated animation test round.',
    startingTarget: 1_000_000_000n,
    startingGold: 100,
    startingTemper: 0,
    startingLives: 3,
    roster: loadout.map((die, rosterSlot) => ({ rosterSlot,
      effects: die.effects.map(effect => ({ key: effect.type, level: effect.level })) })),
    flames: [],
    ...(startingInfernoRewards ? { startingInfernoRewards } : {}),
    handTraining: { all: 1 },
  };
}

/**
 * The tester uses the scenario bootstrap solely to construct the requested roster before
 * the real opening roll. It never enters the scenario persistence slot.
 */
export function createDiceTesterRound(loadout: readonly DiceTesterDie[], seed: string): Resolution {
  if (loadout.length < 1 || loadout.length > 7) throw new Error('The tester roster must contain one to seven dice.');
  return expandDiceTesterPlayback(newRun(seed, undefined, { scenario: testerScenario(loadout) }));
}

function boardWithTankBonus(board: Board, dieId: number, amount: number): Board {
  const projected = structuredClone(board);
  const die = projected.dice.find(candidate => candidate.owner === 'player' && candidate.id === dieId);
  const tank = die && die.owner === 'player' ? effectOf(die, 'tank') : undefined;
  const runtime = tank ? effectRuntime(projected.dieRoundState[dieId], tank) : undefined;
  if (runtime) runtime.temporaryPips = amount;
  return projected;
}

function nextTankPayout(events: readonly GameEvent[], fromIndex: number, dieId: number): number | null {
  for (let index = fromIndex + 1; index < events.length; index++) {
    const resolved = events[index].resolvedDiePips;
    if (events[index].type !== 'DIE_PIPS_RESOLVED' || resolved?.dieId !== dieId) continue;
    const tank = resolved.components.find(component => component.kind === 'special' && component.effectType === 'tank');
    if (tank) return tank.amount;
  }
  return null;
}

/** Split canonical ordered Pips data into tester-only visual beats without changing normal-game playback. */
export function expandDiceTesterPlayback(resolution: Resolution): Resolution {
  const events: GameEvent[] = [];
  for (const [eventIndex, event] of resolution.events.entries()) {
    if (event.type === 'CHAPTER_STARTED' || event.type === 'MAP_TRANSITION') continue;
    // DIE_FLIPPED is the tester's single authored Chameleon beat. The preceding
    // resolver event remains canonical history, but presenting it would fire or
    // spend a beat before the resolved target face is available.
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'chameleon'
      && event.effectCause === 'on_command') continue;
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'tank' && event.effectCause === 'score'
      && event.dieIds?.[0] !== undefined) {
      const dieId = event.dieIds[0];
      const payout = nextTankPayout(resolution.events, eventIndex, dieId);
      events.push({ ...event, id: event.id * 100,
        ...(payout === null ? {} : { board: boardWithTankBonus(event.board, dieId, payout) }) });
      continue;
    }
    if (event.type !== 'DIE_PIPS_RESOLVED' || !event.resolvedDiePips || event.resolvedDiePips.components.length <= 1) {
      events.push({ ...event, id: event.id * 100 });
      continue;
    }
    let running = event.resolvedDiePips.runningPipsBefore;
    event.resolvedDiePips.components.forEach((component, index) => {
      const before = running;
      running += component.amount;
      const nextTank = event.resolvedDiePips!.components.slice(index)
        .find(candidate => candidate.kind === 'special' && candidate.effectType === 'tank');
      const resolvedDiePips = {
        ...structuredClone(event.resolvedDiePips!),
        occurrenceIds: [component.occurrenceId],
        components: [structuredClone(component)],
        totalPips: component.amount,
        runningPipsBefore: before,
        runningPipsAfter: running,
      };
      events.push({
        ...event,
        id: event.id * 100 + index,
        ...(nextTank ? { board: boardWithTankBonus(event.board, event.resolvedDiePips!.dieId, nextTank.amount) } : {}),
        amount: component.amount,
        pips: running,
        resolvedDiePips,
        ...(event.handScore ? { handScore: { ...event.handScore, currentPips: running } } : {}),
        message: `${event.message} · ${component.kind}${component.effectType ? ` ${component.effectType}` : ''} +${component.amount}`,
      });
    });
  }
  return { ...resolution, events };
}

/** Mirrors the resolver's encounter order and Magnetic controller lookup/spend order. */
export function magneticPreviewAnchorIds(board: Board, selection: Selection): number[] {
  if (board.phase !== 'round') return [];
  const normalized = normalizeBoardSelection(board, selection);
  if (!normalized.dieIds.length) return [];
  const manualIsLegal = validateAction(board, { type: 'MANUAL_REROLL', dieIds: normalized.dieIds }) === null;
  const playError = normalized.hand
    ? validateAction(board, { type: 'PLAY', hand: normalized.hand, dieIds: normalized.dieIds }) : 'No selected hand.';
  const playIsLegal = playError === null || playError === 'Choose which qualification die should spend its Use.';
  if (!manualIsLegal && !playIsLegal) return [];

  const dice = activeEncounterDice(board);
  const rolling = new Set(normalized.dieIds);
  const remaining = new Map<number, number>();
  for (const candidate of dice) {
    if (candidate.owner !== 'player') continue;
    const magnetic = effectOf(candidate, 'magnetic');
    if (!magnetic || rolling.has(candidate.id) || wholeDieEffectSuppressed(candidate)) continue;
    remaining.set(candidate.id, effectRuntime(board.dieRoundState[candidate.id], magnetic)?.invocationsRemaining ?? magnetic.level);
  }
  const active = new Set<number>();
  for (const subject of dice.filter(candidate => rolling.has(candidate.id))) {
    // Magic only precedes Magnetic when the committed manual action supplies a Magic choice.
    // Selection preview has no committed choice, matching createRollIntent's empty outcome.
    const anchor = dice.find(candidate => candidate.owner === 'player' && !rolling.has(candidate.id)
      && (remaining.get(candidate.id) ?? 0) > 0
      && subject.faces.some(face => face.rank === activeFace(candidate).rank));
    if (!anchor) continue;
    active.add(anchor.id);
    remaining.set(anchor.id, (remaining.get(anchor.id) ?? 0) - 1);
  }
  return [...active];
}

export function riveActivePoses(board: Board, selection: Selection): Record<number, RiveActivePose[]> {
  if (board.phase !== 'round') return {};
  const normalized = normalizeBoardSelection(board, selection);
  const poses = new Map<number, Set<RiveActivePose>>();
  const add = (dieId: number, pose: RiveActivePose) => {
    const current = poses.get(dieId) ?? new Set<RiveActivePose>();
    current.add(pose);
    poses.set(dieId, current);
  };
  for (const dieId of magneticPreviewAnchorIds(board, normalized)) add(dieId, 'magnetic');
  if (normalized.hand) {
    const qualification = planQualification(activeEncounterDice(board), normalized.hand, normalized.dieIds,
      { roundState: board.dieRoundState });
    for (const option of qualification.claimOptions) for (const claim of option) {
      if (claim.effect === 'mirror' || claim.effect === 'missingLink' || claim.effect === 'conjoined') add(claim.dieId, claim.effect);
    }
  }
  return Object.fromEntries([...poses].map(([dieId, values]) => [dieId, [...values]]));
}
