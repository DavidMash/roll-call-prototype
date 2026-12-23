import { it, expect } from 'vitest';
import { KINGDOM_IDS } from '../game/kingdoms';
import { clearance, distance, geography, route, validRoute, type Point } from '../game/worldMap';
import { compose, radius } from './mapStudies';

it('matches the original Chapter 2 and keeps review changes local', () => {
  const map = geography('roll-1ulvv9w-1gxjgop', 2, 'militant');
  expect(map.path).toEqual([
    [0, 0],
    [5, 0],
    [5, 5],
    [7, 4],
    [6, 8],
    [8, 8],
  ]);
  const copy = structuredClone(map);
  for (const v of ['A', 'B', 'C'] as const) {
    const view = compose(map, v);
    expect(view.map.path).toEqual(copy.path);
    expect(view.map.scenery.every((x) => map.scenery.includes(x))).toBe(true);
  }
  expect(map).toEqual(copy);
});

it('checks matched routes, future clearance and scaled landmark spacing', () => {
  const lengths: number[] = [],
    bins = [0, 0, 0, 0],
    counts = [0, 0, 0],
    size = [0, 0, 0];
  let long = 0,
    back = 0,
    cluster = 0,
    empty = 0,
    fallback = 0,
    barriers = 0,
    opportunities = 0;
  for (const id of KINGDOM_IDS)
    for (let n = 0; n < 40; n++) {
      const seed = 'road-' + n,
        chapter = n + 1;
      const m = geography(seed, chapter, id),
        p = m.path;
      expect(validRoute(p)).toBe(true);
      if (JSON.stringify(p) === JSON.stringify(route(seed, chapter, id, 0))) fallback++;
      const d = p.slice(1).map((x, i) => distance(x, p[i]));
      lengths.push(...d);
      for (const x of d) bins[x === 2 ? 0 : x <= 3 ? 1 : x <= 4 ? 2 : 3]++;
      if (d.some((x, i) => x > 4 && d[i - 1] > 4)) long++;
      if (p.slice(1).some(([x, y], i) => x < p[i][0] || y < p[i][1])) back++;
      if (p.some((x, i) => p.slice(i + 2).some((y) => distance(x, y) <= 2.5))) cluster++;
      if (
        [
          [0, 8],
          [8, 0],
        ].some((x) => p.slice(1).every((y, i) => clearance(x as unknown as Point, p[i], y) >= 5))
      )
        empty++;
      for (let i = 0; i < 4; i++) {
        const a = p[i],
          b = p[i + 2];
        if (clearance(p[i + 1], a, b) <= 1.35) continue;
        opportunities++;
        if (m.scenery.some((l) => distance(l.at, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < 0.001)) barriers++;
      }
      for (const [i, v] of (['A', 'B', 'C'] as const).entries()) {
        const { map, scales, clear } = compose(m, v);
        expect(clear).toBe(true);
        counts[i] += scales.length;
        size[i] += scales.reduce((a, b) => a + b, 0);
        if (!i) continue;
        const ok = map.scenery.every((l, j) => {
          const r = radius(l) * scales[j] - 1e-6;
          return (
            p.every(
              (a, k) =>
                distance(a, l.at) * 52 >= r + 39 && (!k || clearance(l.at, p[k - 1], a) * 52 >= r + 13),
            ) &&
            map.scenery
              .slice(0, j)
              .every((x, k) => distance(x.at, l.at) * 52 >= r + radius(x) * scales[k] + 3)
          );
        });
        expect(ok).toBe(true);
      }
    }
  lengths.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      bins,
      long,
      back,
      cluster,
      empty,
      fallback,
      counts,
      size,
      barriers,
      opportunities,
      mean: lengths.reduce((a, b) => a + b, 0) / lengths.length,
      median: (lengths[699] + lengths[700]) / 2,
      max: lengths.at(-1),
    }),
  );
});
