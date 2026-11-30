import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DICE_DISPLAY_STORAGE_KEY, DICE_RENDERER_STORAGE_KEY, loadDiceDisplay, loadDiceRenderer,
  saveDiceDisplay, saveDiceRenderer,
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

  it('defaults the renderer to Animated without changing the Classic face default', () => {
    expect(loadDiceRenderer()).toBe('animated');
    expect(loadDiceDisplay()).toBe('numerals');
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
