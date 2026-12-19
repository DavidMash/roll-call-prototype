import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { dispatch } from './game/engine';
import { createDiceTesterRound, expandDiceTesterPlayback, type DiceTesterDie } from './game/diceAnimationTester';
import {
  firstPresentedEventIndex, isPlaybackBarrier, nextPresentedEventIndex, playbackBoard,
} from './game/playback';
import type { Action, GameEvent, Resolution } from './game/types';
import type { PlaybackSpeed } from './useGame';
import { rivePlaybackDelay } from './game/riveDicePresentation';
import { isRoundOpeningRoll, settledOpeningRollBoard } from './game/openingThrow';
import { usesSequencedPlayback } from './game/handPlayback';

export function diceTesterPlaybackDelay(event: GameEvent | null | undefined,
  speed: PlaybackSpeed, reducedMotion: boolean): number {
  return rivePlaybackDelay(event, speed, reducedMotion);
}

/**
 * The tester presents the opening roll beat without replaying a roll cue. The
 * playback board already projects the resolved faces, while beginning on this
 * beat lets newly deployed effects (notably Tank) initialize false and receive
 * their authoritative false-to-true transition on the following effect beat.
 */
export function firstDiceTesterPlaybackIndex(events: GameEvent[]): number {
  const copyIndex = events.findIndex(event => event.type === 'SPECIAL_DIE_EFFECT'
    && event.dieType === 'bootleg' && event.effectCause === 'round_opening');
  if (copyIndex !== -1) return copyIndex;
  const openingIndex = events.findIndex(isRoundOpeningRoll);
  return openingIndex === -1 ? firstPresentedEventIndex(events) : openingIndex;
}

export function useDiceTesterGame(preferredSpeed: PlaybackSpeed, active: boolean, initial?: Resolution) {
  const reducedMotion = useReducedMotion();
  const [result, setResult] = useState<Resolution | null>(initial ?? null);
  const speed = usesSequencedPlayback(result?.ledgerChunk.action) ? 'sequenced' : preferredSpeed;
  const [index, setIndex] = useState(0);
  const [skipping, setSkipping] = useState(false);
  const playbackBusy = !!result && index < result.events.length;
  const finishOutcome = useCallback((id: number) => {
    if (result) setIndex(current => result.events[current]?.id === id ? nextPresentedEventIndex(result.events, current) : current);
  }, [result]);

  useEffect(() => {
    if (!active || !result || !playbackBusy) return;
    const current = result.events[index];
    if (current.outcomeCue && speed !== 'instant') return;
    if (isPlaybackBarrier(current)) {
      setIndex(value => nextPresentedEventIndex(result.events, value));
      return;
    }
    if (speed === 'instant') {
      // Keep zero delay, but still commit every presented binding/cue beat so
      // Rive receives resolved targets and rollIds before the final board.
      const frame = window.requestAnimationFrame(() =>
        setIndex(value => nextPresentedEventIndex(result.events, value)));
      return () => window.cancelAnimationFrame(frame);
    }
    const delay = diceTesterPlaybackDelay(current, speed, reducedMotion);
    const timeout = window.setTimeout(() => setIndex(value => nextPresentedEventIndex(result.events, value)), delay);
    return () => window.clearTimeout(timeout);
  }, [active, result, index, playbackBusy, reducedMotion, speed]);

  function publish(next: Resolution) {
    setSkipping(false);
    setResult(next);
    setIndex(firstDiceTesterPlaybackIndex(next.events));
  }

  return {
    state: result?.state ?? null,
    board: result ? playbackBusy ? isRoundOpeningRoll(result.events[index])
      ? settledOpeningRollBoard(result.events, index, result.state)
      : playbackBoard(result.events, index, result.state) : result.state : null,
    event: result && playbackBusy ? result.events[index] : null,
    busy: playbackBusy, playbackSpeed: speed,
    reducedMotion, finishOutcome, skipping,
    start: (loadout: readonly DiceTesterDie[], seed: string) => publish(createDiceTesterRound(loadout, seed)),
    submit: (action: Action) => {
      if (!result || playbackBusy) return false;
      const next = dispatch(result.state, action);
      if (next.error) return false;
      publish(expandDiceTesterPlayback(next, preferredSpeed));
      return true;
    },
    skip: () => { if (result) { setSkipping(true); setIndex(result.events.length); } },
  };
}
