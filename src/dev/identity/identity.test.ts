import { expect, it } from 'vitest';
import { hearth, palette, homeHue, hues, resolve, roles, shift } from './palette';
import { roundFire } from '../camp/hearth';
it('cycles successful counts exactly and fails closed', () => {
  for (let i = 0; i < 50; i++) expect(resolve(String(i))).toBe(hues[i % 6]);
  expect(resolve(String(6n ** 90n + 5n))).toBe('purple');
  for (const key of ['', '-1', '1.5', '4e5']) expect(resolve(key)).toBe('orange');
});
it('takes a resolved normal slot only', () => {
  for (const k of ['daily', 'scenario', 'none', 'conflict', 'terminal', 'unreadable'])
    expect(homeHue(k, '4')).toBe('orange');
  for (const k of ['guest', 'authenticated', 'restored', 'offline-owned', 'daily+free', 'scenario+free'])
    expect(homeHue(k, '4')).toBe('white');
});
for (const [i, h] of hues.entries())
  it(h + ' retains physics and reaches the next identity', () => {
    for (let level = 0; level <= 3; level++) {
      const a = palette(h, level);
      expect(a).toHaveLength(roles.length);
      expect(hearth(level, a)).toMatchObject({ ...roundFire(level), colors: a.slice(0, 5) });
      if (!i)
        expect(hearth(level, a)).toMatchObject({
          ...roundFire(level),
          sparkInk: '#ffd761',
          smokeInk: '#ada4a1',
        });
      for (const model of ['A', 'B', 'C']) {
        const next = hues[(i + 1) % 6];
        expect(shift(h, next, level, 0, model, false).colors).toEqual(a);
        expect(shift(h, next, level, 1, model, false).colors).toEqual(palette(next, level));
        expect(shift(h, next, level, 0.45, model, true).scale).toBe(1);
      }
    }
  });
