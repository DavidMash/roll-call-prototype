import { useEffect, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { dispatch } from './game/engine';
import { createDiceTesterRound, expandDiceTesterPlayback, type DiceTesterDie } from './game/diceAnimationTester';
import {
  firstPresentedEventIndex, isPlaybackBarrier, nextPresentedEventIndex, playbackBoard, playbackTickMs,
} from './game/playback';
import type { Action, GameEvent, Resolution } from './game/types';
import type { PlaybackSpeed } from './useGame';

export function diceTesterPlaybackDelay(event: GameEvent | null | undefined,
  speed: PlaybackSpeed, reducedMotion: boolean): number {
  const normalScale = speed === 'normal' ? 2 : 1;
  const tick = playbackTickMs(event, speed) * normalScale;
  if (!reducedMotion) return tick;
  return Math.min(speed === 'normal' ? 160 : 80, tick);
}

export function useDiceTesterGame(speed: PlaybackSpeed, active: boolean) {
  const reducedMotion = useReducedMotion();
  const [result, setResult] = useState<Resolution | null>(null);
  const [index, setIndex] = useState(0);
  const playbackBusy = !!result && index < result.events.length;

  useEffect(() => {
    if (!active || !result || !playbackBusy) return;
    const current = result.events[index];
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
    setResult(next);
    setIndex(firstPresentedEventIndex(next.events));
  }

  return {
    state: result?.state ?? null,
    board: result ? playbackBusy ? playbackBoard(result.events, index, result.state) : result.state : null,
    event: result && playbackBusy ? result.events[index] : null,
    busy: playbackBusy,
    start: (loadout: readonly DiceTesterDie[], seed: string) => publish(createDiceTesterRound(loadout, seed)),
    submit: (action: Action) => {
      if (!result || playbackBusy) return false;
      const next = dispatch(result.state, action);
      if (next.error) return false;
      publish(expandDiceTesterPlayback(next));
      return true;
    },
    skip: () => result && setIndex(result.events.length),
  };
}
