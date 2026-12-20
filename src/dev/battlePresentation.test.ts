import { describe, expect, it } from 'vitest';
import { expression, anticipation } from './battlePresentation';

describe('Battle presentation', () => {
  it('reads the lead from the NPC perspective and gives pressure priority', () => {
    const zone = 10n ** 310n;
    expect(expression(zone, zone, false)).toBe('neutral');
    expect(expression(-zone / 10n, zone, false)).toBe('neutral');
    expect(expression(-zone / 10n - 1n, zone, false)).toBe('engaged');
    expect(expression((-zone * 6n) / 10n, zone, false)).toBe('confident');
    expect(expression(-zone, zone, true)).toBe('stressed');
    expect(expression(-zone / 2n, zone, false, 50)).toBe('confident');
  });
  it('paces only selected actions and drops anticipation at Instant speed', () => {
    const hand = { type: 'PLAY' as const, hand: 'fiveKind' as const, dieIds: [0, 1, 2, 3, 4] };
    const roll = { type: 'MANUAL_REROLL' as const, dieIds: [0, 4] };
    expect(anticipation('Hunter', hand, 'Standard')).toBeLessThan(anticipation('Enforcer', hand, 'Standard'));
    expect(anticipation('Police', roll, 'Standard')).toBe(310);
    expect(anticipation('Wanderer', roll, 'Accelerated')).toBeLessThan(200);
    expect(anticipation('Enforcer', hand, 'Instant')).toBe(0);
  });
});
