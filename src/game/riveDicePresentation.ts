import { activeEncounterDice } from './bosses';
import { activeFace, wholeDieEffectSuppressed } from './dice';
import { validateAction } from './engine';
import { planQualification } from './hands';
import { isPlaybackCheckpoint, nextPresentedEventIndex, playbackTickMs } from './playback';
import { normalizeBoardSelection, type Selection } from './selection';
import { effectOf, effectRuntime } from './specialDice';
import type { Board, GameEvent, Resolution } from './types';
import type { PlaybackSpeed } from '../useGame';

export type RiveActivePose = 'magnetic' | 'missingLink' | 'conjoined' | 'mirror';

/** Builds presentation-only Rive beats. State, session, ledger, and canonical history remain untouched. */
export function projectRiveDicePlayback(resolution: Resolution): Resolution {
  const events: GameEvent[] = [];
  for (const event of resolution.events) {
    // DIE_FLIPPED is the single authored Chameleon beat and owns the resolved target.
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'chameleon'
      && event.effectCause === 'on_command') continue;
    if (event.type !== 'DIE_PIPS_RESOLVED' || !event.resolvedDiePips || event.resolvedDiePips.components.length <= 1) {
      events.push({ ...event, id: event.id * 100 });
      continue;
    }
    let running = event.resolvedDiePips.runningPipsBefore;
    event.resolvedDiePips.components.forEach((component, index) => {
      const before = running;
      running += component.amount;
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

export function rivePlaybackDelay(event: GameEvent | null | undefined,
  speed: PlaybackSpeed, reducedMotion: boolean): number {
  const tick = playbackTickMs(event, speed) * (speed === 'normal' ? 2 : 1);
  if (!reducedMotion) return tick;
  return Math.min(speed === 'normal' ? 160 : 80, tick);
}

const RIVE_EVENT_TYPES = new Set<GameEvent['type']>([
  'DICE_REROLL_STARTED', 'SPECIAL_DIE_EFFECT', 'DIE_FLIPPED', 'DIE_PIPS_RESOLVED',
  'FLAME_TRIGGERED', 'HAND_XMULT_CHANGED', 'FETCH_TARGET_CHANGED',
]);

/** Instant mode presents only Rive beats, their required following update beat, and playback checkpoints. */
export function nextRiveInstantEventIndex(events: GameEvent[], fromIndex: number): number {
  let next = nextPresentedEventIndex(events, fromIndex);
  while (next < events.length) {
    const event = events[next];
    const followsRiveBeat = next > 0 && RIVE_EVENT_TYPES.has(events[next - 1].type);
    if (RIVE_EVENT_TYPES.has(event.type) || followsRiveBeat || isPlaybackCheckpoint(event)) return next;
    next = nextPresentedEventIndex(events, next);
  }
  return events.length;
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
