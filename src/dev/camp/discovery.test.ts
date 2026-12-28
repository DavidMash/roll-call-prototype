import { it, expect } from 'vitest';
import { shot, rate, beats, ease } from './discovery';
it('alternates ordinary visits with exactly one new watcher', () => {
  expect(
    Array.from({ length: 9 }, (_, j) => {
      const { index, previous } = shot('Sequence', j);
      return [index, previous];
    }),
  ).toEqual([
    [-1, 0],
    [0, 0],
    [-1, 1],
    [1, 1],
    [-1, 2],
    [2, 2],
    [-1, 3],
    [3, 3],
    [-1, 4],
  ]);
});
it('keeps milestones ordered and bounded at each playback rate', () => {
  const list = Object.values(beats);
  expect(list).toEqual([...list].sort((a, b) => a - b));
  expect([ease(-1, 0, 1), ease(0.5, 0, 1), ease(2, 0, 1)]).toEqual([0, 0.5, 1]);
  expect(
    ['sequenced', 'accelerated', 'instant'].map((s) => 1500 / rate(s as Parameters<typeof rate>[0])),
  ).toEqual([1500, 630, 0]);
});
