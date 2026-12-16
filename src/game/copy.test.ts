import { describe, expect, it } from 'vitest';
import { displayScreenName, formatPercentage, formatPlayerNumber, formatScoreEquation } from './copy';

describe('shared player-facing number formatting', () => {
  it.each([
    [234294572965, '234,294,572,965'],
    [7.9137, '7.914'],
    [2.6667, '2.667'],
    [4.500, '4.5'],
    [5.000, '5'],
    [3, '3'],
    [3.5, '3.5'],
    [3.25, '3.25'],
    [3.75, '3.75'],
    [10, '10'],
    [10.5, '10.5'],
    [-0, '0'],
  ] as const)('formats %s as %s', (value, expected) => {
    expect(formatPlayerNumber(value)).toBe(expected);
  });

  it('uses the same rules for percentages and score equations', () => {
    expect(formatPercentage(0.079137)).toBe('7.914%');
    expect(formatScoreEquation(1234.5, 2.6667, 4.5, 14814n)).toBe('1,234.5 PIPS × 2.667 MULT × 4.5 XMULT = 14,814');
    expect(formatScoreEquation(8, 12, 1, 96n)).toBe('8 PIPS × 12 MULT = 96');
  });
});

it('renders persisted Camp locations and leaves other screen identifiers intact', () => {
  expect(displayScreenName('shop')).toBe('Camp');
  expect(displayScreenName('shop:shop')).toBe('Camp');
  expect(displayScreenName('shop:forge')).toBe('Camp · forge');
  expect(displayScreenName('round')).toBe('round');
});
