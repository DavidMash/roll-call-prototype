export type DiceDisplay = 'numerals' | 'pips';
export type DiceRenderer = 'animated' | 'classic';
export interface GamePreferences {
  speed: import('./game/playback').PlaybackSpeed;
  diceRenderer: DiceRenderer;
  diceDisplay: DiceDisplay;
}

export const PLAYBACK_SPEED_OPTIONS = [
  { label: 'STANDARD', value: 'sequenced' }, { label: 'ACCELERATED', value: 'accelerated' }, { label: 'INSTANT', value: 'instant' },
] satisfies { label: string; value: GamePreferences['speed'] }[];

export function parseGameSpeed(value: unknown): GamePreferences['speed'] | null {
  if (value === 'normal') return 'sequenced';
  if (value === 'fast' || value === 'accelerated') return 'accelerated';
  return value === 'instant' || value === 'sequenced' ? value : null;
}

export function parsePreferencePatch(value: unknown): Partial<GamePreferences> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const patch: Partial<GamePreferences> = {};
  for (const [key, setting] of Object.entries(value)) {
    if (key === 'speed') {
      const speed = parseGameSpeed(setting);
      if (!speed) return null;
      patch.speed = speed;
    } else if (key === 'diceRenderer' && (setting === 'animated' || setting === 'classic')) patch.diceRenderer = setting;
    else if (key === 'diceDisplay' && (setting === 'numerals' || setting === 'pips')) patch.diceDisplay = setting;
    else return null;
  }
  return patch;
}

export function isCompletePreferences(patch: Partial<GamePreferences> | null): patch is GamePreferences {
  return !!(patch?.speed && patch.diceRenderer && patch.diceDisplay);
}

const SPEED_STORAGE_KEY = 'roll-call:game-speed';
export function devicePreferences(): GamePreferences {
  let speed: unknown;
  try { speed = window.localStorage.getItem(SPEED_STORAGE_KEY); } catch { /* Storage is optional. */ }
  return { speed: parseGameSpeed(speed) ?? 'sequenced', diceRenderer: loadDiceRenderer(), diceDisplay: loadDiceDisplay() };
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

const dialogueKey = 'roll-call.dialogue.auto';
export function loadDialogueAuto() {
  try { return localStorage.getItem(dialogueKey) !== 'false'; } catch { return true; }
}
export function saveDialogueAuto(value: boolean) {
  try { localStorage.setItem(dialogueKey, String(value)); } catch { /* Optional preference. */ }
}
