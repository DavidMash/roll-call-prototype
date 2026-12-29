import { numericPips } from './scoring';
import { heavyRestraints } from './cargo';
import { activeEncounterDice } from './bosses';
import { activeFace, wholeDieEffectSuppressed } from './dice';
import { validateAction } from './engine';
import { planQualification } from './hands';
import { isPlaybackCheckpoint, nextPresentedEventIndex, SCORE_BREAKDOWN_HOLD_MS } from './playback';
import { normalizeBoardSelection, type Selection } from './selection';
import { effectOf, effectRuntime } from './specialDice';
import type { Board, GameEvent, Resolution } from './types';
import type { PlaybackSpeed } from '../useGame';

export type RiveActivePose = 'magnetic' | 'missingLink' | 'conjoined' | 'mirror';

/** Preserve authored repetition while bounding decorative UI work for unlimited retrigger levels. */
export const MAX_RIVE_REPEATED_BEATS = 8;

/** Builds presentation-only Rive beats. State, session, ledger, and canonical history remain untouched. */
export function projectRiveDicePlayback<T extends Pick<Resolution, 'events'>>(resolution: T): T {
  const events: GameEvent[] = [];
  const repeatedCueCounts = new Map<string, number>();
  for (let eventIndex = 0; eventIndex < resolution.events.length; eventIndex++) {
    const event = resolution.events[eventIndex];
    // DIE_FLIPPED is the single authored Chameleon beat and owns the resolved target.
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'chameleon'
      && event.effectCause === 'on_command') continue;
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieType && event.dieType !== 'normal'
      && (event.effectCause === 'score' || event.effectCause === 'score_retrigger')) {
      const repeatKey = `${event.dieIds?.[0] ?? 'none'}:${event.dieType}:${event.effectCause}`;
      const count = (repeatedCueCounts.get(repeatKey) ?? 0) + 1;
      repeatedCueCounts.set(repeatKey, count);
      // Canonical events, history, snapshots, and resolver state remain in the
      // source Resolution. Only redundant decorative UI beats are compressed.
      if (count > MAX_RIVE_REPEATED_BEATS && event.dieType !== 'golden') continue;
    }
    // Pandora's and Diminished are consequences of the same completed roll.
    // Keep both canonical activations/history records, but present their authored
    // cues on one roll-completion beat so neither animation adds another Roll.
    if (event.type === 'SPECIAL_DIE_EFFECT' && event.effectCause === 'post_roll'
      && (event.dieType === 'pandora' || event.dieType === 'diminished')) {
      const cueTypes = [event.dieType];
      let cursor = eventIndex + 1;
      while (cursor < resolution.events.length) {
        const candidate = resolution.events[cursor];
        if (candidate.type !== 'SPECIAL_DIE_EFFECT' || candidate.effectCause !== 'post_roll'
          || (candidate.dieType !== 'pandora' && candidate.dieType !== 'diminished')
          || candidate.dieIds?.[0] !== event.dieIds?.[0] || candidate.face !== event.face) break;
        cueTypes.push(candidate.dieType);
        cursor++;
      }
      events.push({ ...event, id: event.id * 100, riveCueTypes: [...new Set(cueTypes)] });
      eventIndex = cursor - 1;
      continue;
    }
    if (event.type !== 'DIE_PIPS_RESOLVED' || !event.resolvedDiePips || event.resolvedDiePips.components.length <= 1) {
      events.push({ ...event, id: event.id * 100 });
      continue;
    }
    let running = event.resolvedDiePips.runningPipsBefore;
    let exact = event.resolvedDiePips.exactHalfPipsBefore;
    const components = event.resolvedDiePips.components;
    const groups = components.length <= MAX_RIVE_REPEATED_BEATS
      ? components.map(component => [component])
      : [...components.slice(0, MAX_RIVE_REPEATED_BEATS - 1).map(component => [component]),
        components.slice(MAX_RIVE_REPEATED_BEATS - 1)];
    groups.forEach((group, index) => {
      const before = running;
      const exactBefore = exact;
      let amount: number;
      if (exact !== undefined) {
        const delta = group.reduce((sum, part) => sum + BigInt(part.exactHalfPips ?? part.amount * 2), 0n);
        const after = BigInt(exact) + delta;
        exact = after.toString();
        amount = numericPips(delta);
        running = numericPips(after);
      } else {
        amount = group.reduce((sum, component) => sum + component.amount, 0);
        running += amount;
      }
      const resolvedDiePips = {
        ...structuredClone(event.resolvedDiePips!),
        occurrenceIds: [...new Set(group.map(component => component.occurrenceId))],
        components: structuredClone(group),
        ...(exact && {exactHalfPipsBefore: exactBefore, exactHalfPipsAfter: exact}),
        totalPips: amount,
        runningPipsBefore: before,
        runningPipsAfter: running,
      };
      events.push({
        ...event,
        id: event.id * 100 + index,
        amount,
        pips: running,
        resolvedDiePips,
        ...(event.handScore ? { handScore: { ...event.handScore, ...(exact && { exactHalfPips: exact }), currentPips: running } } : {}),
        message: group.length === 1
          ? `${event.message} · ${group[0].kind}${group[0].effectType ? ` ${group[0].effectType}` : ''} +${amount}`
          : `${event.message} · ${group.length} repeated components +${amount}`,
      });
    });
  }
  return { ...resolution, events };
}

export function rivePlaybackDelay(event: GameEvent | null | undefined,
  speed: PlaybackSpeed, reducedMotion: boolean): number {
  if (event?.type === 'HAND_SCORE_BREAKDOWN') return speed === 'accelerated' ? 420 : SCORE_BREAKDOWN_HOLD_MS;
  if (speed === 'instant') return 0;
  if (event?.type === 'BRITTLE_REPAIRED') {
    return reducedMotion ? 80 : BRITTLE_REPAIR_HOLD_MS[speed];
  }
  const tick = event?.type === 'DIE_PIPS_RESOLVED' ? 400 : 600;
  if (!reducedMotion) return speed === 'accelerated' ? Math.round(tick * .42) : tick;
  return Math.min(160, tick);
}

/** Authored simultaneous repair needs one visible board beat before Round results. */
export const BRITTLE_REPAIR_HOLD_MS = { sequenced: 900, accelerated: 378, instant: 0 } as const;

const RIVE_EVENT_TYPES = new Set<GameEvent['type']>([
  'DICE_REROLL_STARTED', 'SPECIAL_DIE_EFFECT', 'DIE_FLIPPED', 'DIE_PIPS_RESOLVED',
  'FLAME_TRIGGERED', 'HAND_XMULT_CHANGED', 'FETCH_TARGET_CHANGED',
  'BRITTLE_BROKEN', 'BRITTLE_REPAIRED',
]);

/** Frame-by-frame advancement for Instant actions outside hand plays and manual rerolls. */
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
  const rolling = new Set(normalized.dieIds.filter(id => {
    const die = dice.find(candidate => candidate.id === id);
    return playIsLegal || die?.owner !== 'player' || !heavyRestraints(board, die);
  }));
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
