import { describe, expect, it } from 'vitest';
import type { GameEvent } from './types';
import { diceTesterPlaybackDelay, firstDiceTesterPlaybackIndex } from '../useDiceTesterGame';
import { nextRiveInstantEventIndex } from './riveDicePresentation';

const event = (type: GameEvent['type']) => ({ type } as GameEvent);

describe('dice tester playback scheduler', () => {
  it('doubles only Normal beat spacing', () => {
    expect(diceTesterPlaybackDelay(event('SPECIAL_DIE_EFFECT'), 'normal', false)).toBe(700);
    expect(diceTesterPlaybackDelay(event('DIE_PIPS_RESOLVED'), 'normal', false)).toBe(400);
    expect(diceTesterPlaybackDelay(event('SPECIAL_DIE_EFFECT'), 'fast', false)).toBe(90);
    expect(diceTesterPlaybackDelay(event('DIE_PIPS_RESOLVED'), 'fast', false)).toBe(80);
    expect(diceTesterPlaybackDelay(event('DIE_PIPS_RESOLVED'), 'instant', false)).toBe(0);
  });

  it('retains the reduced-motion cap without changing beat order', () => {
    expect(diceTesterPlaybackDelay(event('SPECIAL_DIE_EFFECT'), 'normal', true)).toBe(160);
    expect(diceTesterPlaybackDelay(event('SPECIAL_DIE_EFFECT'), 'fast', true)).toBe(80);
  });

  it('initializes on the opening beat so deployment bindings can transition without replaying its cue', () => {
    const events = [event('ROUND_STARTED'), event('DICE_REROLL_STARTED'), event('DIE_ROLLED'),
      event('DIE_ROLLED'), event('SPECIAL_DIE_EFFECT')];
    (events[1] as GameEvent).rollReason = 'initial_round';
    expect(firstDiceTesterPlaybackIndex(events)).toBe(1);
  });

  it('skips non-dice Instant events but preserves a Rive beat and its following update', () => {
    const events = [event('GOLD_ADDED'), event('DICE_REROLL_STARTED'), event('GOLD_ADDED'),
      event('TEMPER_CHANGED'), event('DIE_PIPS_RESOLVED'), event('GOLD_ADDED')];
    expect(nextRiveInstantEventIndex(events, 0)).toBe(1);
    expect(nextRiveInstantEventIndex(events, 1)).toBe(2);
    expect(nextRiveInstantEventIndex(events, 2)).toBe(4);
    expect(nextRiveInstantEventIndex(events, 4)).toBe(5);
  });
});
