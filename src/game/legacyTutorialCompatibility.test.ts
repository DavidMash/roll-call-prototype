import { describe, expect, it } from 'vitest';
import { newRun, normalizeGameState } from './engine';
import type { GameState } from './types';

describe('retired Tutorial save compatibility', () => {
  it('can normalize an old Tutorial state without converting it into Free Play', () => {
    const legacy = newRun('legacy-tutorial', undefined, { runMode: 'tutorial' }).state as GameState & {
      flameTutorial?: { pendingFlameInstanceId: number | null; completed: boolean };
    };
    legacy.flameTutorial = { pendingFlameInstanceId: 12, completed: false };

    const normalized = normalizeGameState(legacy);
    expect(normalized.runMode).toBe('tutorial');
    expect('flameTutorial' in normalized).toBe(false);
    expect(normalized.seed).toBe('legacy-tutorial');
  });
});
