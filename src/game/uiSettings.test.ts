import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DICE_DISPLAY_STORAGE_KEY, DICE_RENDERER_STORAGE_KEY, loadDiceDisplay, loadDiceRenderer,
  devicePreferences, parseGameSpeed, saveDiceDisplay, saveDiceRenderer,
} from '../uiSettings';

describe('dice presentation preferences', () => {
  const values = new Map<string, string>();

  beforeEach(() => {
    values.clear();
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    } });
  });

  it('defaults the renderer to Animated with pip faces', () => {
    expect(devicePreferences().speed).toBe('sequenced');
    expect(loadDiceRenderer()).toBe('animated');
    expect(loadDiceDisplay()).toBe('pips');
  });

  it.each(['normal', 'fast'])('maps the legacy %s preference', speed => {
    values.set('roll-call:game-speed', speed);
    expect(devicePreferences().speed).toBe(speed === 'fast' ? 'accelerated' : 'sequenced');
  });

  it('recognizes Instant and rejects unknown speed codes', () => {
    expect(parseGameSpeed('instant')).toBe('instant');
    expect(parseGameSpeed('unknown')).toBeNull();
  });

  it('persists the renderer and Classic face style independently', () => {
    saveDiceRenderer('classic');
    saveDiceDisplay('pips');
    expect(values.get(DICE_RENDERER_STORAGE_KEY)).toBe('classic');
    expect(values.get(DICE_DISPLAY_STORAGE_KEY)).toBe('pips');
    expect(loadDiceRenderer()).toBe('classic');
    expect(loadDiceDisplay()).toBe('pips');
  });
});
