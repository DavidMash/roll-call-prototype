import { it, expect } from 'vitest';
import { KINGDOM_IDS } from '../../game/kingdoms';
import { geography, outskirts, distance } from '../../game/worldMap';
import { landscape, scars } from '../../components/mapLandscape';
import { clearing } from './clearing';
it('reads existing fitted landmarks without rerolling, mutating or moving them between damage bands', () => {
  let hit = 0;
  for (const id of KINGDOM_IDS)
    for (const edge of outskirts) {
      const { map } = landscape(geography('roll-1ulvv9w-1gxjgop', 3, id, edge), id);
      const before = structuredClone(map);
      for (let source = 0; source <= 6; source++) {
        const origin = map.path[Math.max(0, source - 1)];
        const sides = clearing(map, source);
        expect(Math.min(...sides.map((x) => x.range))).toBe(
          Math.min(...map.scenery.map((x) => distance(origin, x.at))),
        );
        expect(sides[0].index).not.toEqual(sides[1].index);
        const evidence = map.path.map(() => 3);
        expect(scars(map, evidence, source, 1).every((x) => x === 0)).toBe(true);
        const strikes = scars(map, evidence, source, 3);
        expect(clearing(map, source)).toEqual(sides);
        for (const x of sides) {
          expect(x).not.toHaveProperty('level');
          expect(x.kind).toBe(map.scenery[x.index].kind);
          if (strikes[x.index]) {
            hit++;
            expect(['rock', 'peaks', 'pond', 'water']).not.toContain(x.kind);
          }
        }
      }
      expect(map).toEqual(before);
      expect(landscape(geography('roll-1ulvv9w-1gxjgop', 3, id, edge), id).map).toEqual(before);
    }
  expect(hit).toBeGreaterThan(0);
});
it('finds a fixed woodland comparison with a visibly broken pine', () => {
  const { map } = landscape(geography('ember-5', 3, 'clockwork', 'Woodland'), 'clockwork');
  for (const band of [2, 3])
    expect(
      clearing(map, 1).some((x) => scars(map, [band], 1, 3)[x.index] === band && x.kind === 'pines'),
    ).toBe(true);
});
