export type DiceDisplay = 'numerals' | 'pips';
export type DiceRenderer = 'animated' | 'classic';

export const DICE_DISPLAY_STORAGE_KEY = 'roll-call:dice-display';
export const DICE_RENDERER_STORAGE_KEY = 'roll-call:dice-renderer';

export function loadDiceDisplay(): DiceDisplay {
  try {
    const value = window.localStorage.getItem(DICE_DISPLAY_STORAGE_KEY);
    return value === 'pips' || value === 'numerals' ? value : 'numerals';
  } catch {
    return 'numerals';
  }
}

export function saveDiceDisplay(value: DiceDisplay): void {
  try {
    window.localStorage.setItem(DICE_DISPLAY_STORAGE_KEY, value);
  } catch {
    // The preference is nonessential when browser storage is unavailable.
  }
}

export function loadDiceRenderer(): DiceRenderer {
  try {
    return window.localStorage.getItem(DICE_RENDERER_STORAGE_KEY) === 'classic' ? 'classic' : 'animated';
  } catch {
    return 'animated';
  }
}

export function saveDiceRenderer(value: DiceRenderer): void {
  try {
    window.localStorage.setItem(DICE_RENDERER_STORAGE_KEY, value);
  } catch {
    // The preference is nonessential when browser storage is unavailable.
  }
}
