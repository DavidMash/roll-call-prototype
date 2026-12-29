import { expect, it } from 'vitest';
import { stamp, atlas, sprite, damaged, landmark } from '../../components/pixel/sprites';
import { outskirts } from '../../game/worldMap';
import { KINGDOM_IDS } from '../../game/kingdoms';
import { departure } from '../departure';
it('compiles connected stairs, including reversed and shared vertices', () => {
  expect(
    stamp(
      [
        [0, 0, 2, 2],
        [2, 2, 2, 2],
      ],
      1,
    ),
  ).toBe('M0 0h1v1H0ZM0 1h2v1H0ZM1 2h2v1H1Z');
  expect(stamp([[2, 2, 0, 0]], 1)).toContain('M1 1h2');
});
it('provides finite physical sprites without altering geography', () => {
  for (const id of KINGDOM_IDS)
    for (const district of outskirts) {
      const view = departure('lantern-8', 4, id, district);
      for (const { kind } of view.map.scenery)
        for (const scar of [0, 2, 3, 4]) {
          expect(sprite(kind, scar)).toMatch(/^M[-0-9 hvHZM]+$/);
        }
    }
  expect(sprite('houses', 4)).toBe(atlas.ruin);
  expect(sprite('pines', 3)).toBe(atlas.dead);
  expect(sprite('pond', 0)).toBe(sprite('pond', 4));
});

it('keeps damaged landmarks distinct and stable through charring', () => {
  const keys = Object.keys(damaged);
  expect(keys).toHaveLength(11);
  expect(new Set(Object.values(damaged)).size).toBe(keys.length);
  for (const key of keys) {
    expect(landmark(key, 2)).toBe(atlas[key]);
    expect(landmark(key, 3)).not.toBe(atlas[key]);
    expect(landmark(key, 4)).toBe(damaged[key]);
    expect(landmark(key, 3)).toMatch(/^M[-0-9 hvHZM]+$/);
  }
});
