import { describe, expect, it } from 'vitest';
import type { GameEvent } from './types';
import { diceTesterPlaybackDelay } from '../useDiceTesterGame';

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
});
