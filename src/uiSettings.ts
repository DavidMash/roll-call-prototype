export type DiceDisplay = 'numerals' | 'pips';
export type DiceRenderer = 'animated' | 'classic';
export interface GamePreferences {
  speed: import('./game/playback').PlaybackSpeed;
  diceRenderer: DiceRenderer;
  diceDisplay: DiceDisplay;
}

export function isGameSpeed(value: unknown): value is GamePreferences['speed'] {
  return value === 'normal' || value === 'fast' || value === 'instant';
}

export function isPreferencePatch(value: unknown): value is Partial<GamePreferences> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([key, setting]) => {
    if (key === 'speed') return isGameSpeed(setting);
    if (key === 'diceRenderer') return setting === 'animated' || setting === 'classic';
    if (key === 'diceDisplay') return setting === 'numerals' || setting === 'pips';
    return false;
  });
}

export function isGamePreferences(value: unknown): value is GamePreferences {
  return isPreferencePatch(value) && Object.keys(value).length === 3;
}

const SPEED_STORAGE_KEY = 'roll-call:game-speed';
export function devicePreferences(): GamePreferences {
  let speed: unknown;
  try { speed = window.localStorage.getItem(SPEED_STORAGE_KEY); } catch { /* Storage is optional. */ }
  return { speed: isGameSpeed(speed) ? speed : 'normal', diceRenderer: loadDiceRenderer(), diceDisplay: loadDiceDisplay() };
}

export function saveDevicePreferences(patch: Partial<GamePreferences>) {
  if (patch.diceRenderer) saveDiceRenderer(patch.diceRenderer);
  if (patch.diceDisplay) saveDiceDisplay(patch.diceDisplay);
  if (patch.speed) try { window.localStorage.setItem(SPEED_STORAGE_KEY, patch.speed); } catch { /* In-memory only. */ }
}

export const DICE_DISPLAY_STORAGE_KEY = 'roll-call:dice-display';
export const DICE_RENDERER_STORAGE_KEY = 'roll-call:dice-renderer';
export const TIPS_ENABLED_STORAGE_KEY = 'roll-call:tips-enabled';

export function loadDiceDisplay(): DiceDisplay {
  try {
    const value = window.localStorage.getItem(DICE_DISPLAY_STORAGE_KEY);
    return value === 'pips' || value === 'numerals' ? value : 'pips';
  } catch {
    return 'pips';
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

export function loadTipsEnabled(): boolean {
  try {
    return window.localStorage.getItem(TIPS_ENABLED_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function saveTipsEnabled(value: boolean): void {
  try {
    window.localStorage.setItem(TIPS_ENABLED_STORAGE_KEY, String(value));
  } catch {
    // The preference is nonessential when browser storage is unavailable.
  }
}
