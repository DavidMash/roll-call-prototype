import { expect, it } from 'vitest';
import { KINGDOM_IDS, kingdomForChapter } from '../../game/kingdoms';
import { outskirts, distance, clearance } from '../../game/worldMap';
import { fireTrail } from '../../components/fireTrail';
import { radius } from '../../components/mapLandscape';
import { clearing } from '../camp/clearing';
import { departure, roadside, validDeparture } from '../departure';
import { layout, projected } from '../../components/pixel/land';
import { pitch } from '../../components/pixel/Grid';
it('quantizes physical pitches and distinguishes phone samples', () => {
  for (const dpr of [1, 1.25, 2, 3])
    for (const width of [320, 390, 412.5, 768, 1920]) {
      const sizes = (['original', 'fine', 'medium', 'coarse'] as const).map(
        (g) => pitch(g, width, dpr) * dpr,
      );
      expect(sizes).toEqual([...new Set(sizes)].sort((a, b) => a - b));
      expect(sizes.every((n) => Number.isInteger(n * 2))).toBe(true);
    }
});
it('keeps geography and source destruction with clear landing pockets', () => {
  for (const density of ['A', 'B', 'C'] as const) {
    let n = 0,
      total = 0,
      visible = 0,
      burnt = 0;
    const features = new Set();
    for (const id of KINGDOM_IDS)
      for (const edge of outskirts) {
        const a = departure('lantern-8', 3, id, edge),
          s = layout(a, density);
        expect(validDeparture(s.view.map.path)).toBeTruthy();
        expect(s.view.map.path).toEqual(a.map.path);
        expect(s.picks).toEqual(layout(a, density).picks);
        for (const [j, p] of s.picks.entries()) {
          const l = a.map.scenery[p.index],
            r = radius(l) * p.size;
          features.add(l.kind);
          total += p.size / a.scales[p.index];
          n++;
          if (density === 'A') continue;
          for (const [i, v] of a.map.path.entries()) {
            expect(distance(v, l.at) * 52 - r).toBeGreaterThanOrEqual(38.99);
            if (i) {
              expect(clearance(l.at, v, a.map.path[i - 1]) * 52 - r).toBeGreaterThanOrEqual(13.99);
              expect(distance(roadside(a, i).p, l.at) * 52 - r).toBeGreaterThanOrEqual(21.99);
            }
          }
          for (const x of s.picks.slice(0, j)) {
            const other = a.map.scenery[x.index];
            expect(distance(l.at, other.at) * 52 - r - radius(other) * x.size).toBeGreaterThan(3.99);
          }
        }
        for (const damage of ['000000', '111110', '122330', '333333', '000003']) {
          const bands = [0, ...damage.split('').map(Number)];
          for (const final of [true, false]) {
            const f = fireTrail(a.map, bands, 6, 'B', final),
              t = projected(a, s, bands, 6, final);
            expect(t.marks).toEqual(s.picks.map((x) => f.marks[x.index]));
            expect(t.castle).toBe(f.castle);
            if (final && damage === '333333') {
              visible += t.eligible;
              burnt += t.affected;
            }
            if (damage === '000003') expect(t.castle).toBe(final ? 3 : 0);
          }
        }
      }
    console.log(density, n / 49, total / n, features.size, burnt, visible);
  }
}, 20000);
it('retains a source motif for the departing camp', () => {
  for (let i = 0; i < 12; i++) {
    const seed = 'coal-' + i,
      id = kingdomForChapter(seed, 1);
    const v = departure(seed, 1, id);
    const sides = clearing(v.map, 1);
    expect(sides).toHaveLength(2);
    expect(sides[0].index).not.toBe(sides[1].index);
    for (const side of sides) expect(side.kind).toBe(v.map.scenery[side.index].kind);
    if (i === 8) expect(sides.map((side) => side.kind)).toEqual(['pine', 'houses']);
    expect(v.map.path).toHaveLength(7);
  }
});
