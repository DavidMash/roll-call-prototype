import { it, expect } from 'vitest';
import { KINGDOM_IDS } from '../game/kingdoms';
import { distance, clearance, geography, validRoute } from '../game/worldMap';
import { scars, landscape, campfires, radius } from './mapLandscape';

it('retains the three playtest routes without moving the outskirts', () => {
  const routes = [
    [
      [0, 0],
      [0, 2],
      [0, 5],
      [4, 5],
      [6, 5],
      [8, 8],
    ],
    [
      [0, 0],
      [5, 0],
      [5, 5],
      [7, 4],
      [6, 8],
      [8, 8],
    ],
    [
      [0, 0],
      [1, 3],
      [4, 3],
      [2, 5],
      [6, 5],
      [8, 8],
    ],
  ];
  (['clockwork', 'militant', 'corrupted'] as const).forEach((id, i) => {
    const m = landscape(geography('roll-1ulvv9w-1gxjgop', i + 1, id), id).map;
    expect(m.path).toEqual(routes[i]);
    expect(m.edge).toBe(['Foothills', 'Riverside', 'Village'][i]);
  });
});

it('preserves deterministic envelopes and individual landmark damage across the 6F.1 sample', () => {
  let total = 0,
    size = 0,
    obstacles = 0,
    eligible = 0,
    low = 0,
    moderate = 0,
    severe = 0,
    empty = 0;
  for (const id of KINGDOM_IDS)
    for (let n = 0; n < 40; n++) {
      const base = geography('road-' + n, n + 1, id),
        original = structuredClone(base);
      const result = landscape(base, id);
      const { map, scales } = result;
      expect(result).toEqual(landscape(original, id));
      expect(base).toEqual(original);
      expect(map.path).toEqual(original.path);
      expect(validRoute(map.path) && result.clear).toBe(true);
      const { path, scenery } = map;
      total += scenery.length;
      size += scales.reduce((a, b) => a + b, 0);
      const all = [3, 3, 3, 3, 3, 3];
      expect(scars(map, all, 5, 1).every((x) => !x)).toBe(true);
      expect(scars(map, [1, 1, 1, 1, 1, 1], 5, 2).every((x) => !x)).toBe(true);
      const heavy = scars(map, all, 5, 2);
      const previous = scars(map, all, 4, 2);
      expect(previous.every((x, i) => heavy[i] >= x)).toBe(true);
      expect(
        scenery.every(({ kind, at }, j) => {
          const r = radius(scenery[j]) * scales[j] - 1e-6;
          return (
            (!heavy[j] ||
              (!['water', 'rock', 'peaks', 'pond'].includes(kind) &&
                path.slice(0, 5).some((p) => distance(p, at) < 1.94))) &&
            path.every(
              (p, i) =>
                distance(p, at) * 52 >= r + 39 && (!i || clearance(at, path[i - 1], p) * 52 >= r + 13),
            ) &&
            scenery.slice(0, j).every((l, k) => distance(l.at, at) * 52 >= r + radius(l) * scales[k] + 3)
          );
        }),
      ).toBe(true);
      for (let i = 0; i < 5; i++) {
        const centers = campfires(map, i, 3);
        if (!centers.length) empty++;
        low += Number(centers.length >= 1);
        moderate += Number(centers.length >= 2);
        severe += Number(centers.length >= 3);
        if (i >= 4) continue;
        const a = path[i],
          b = path[i + 2];
        if (clearance(path[i + 1], a, b) <= 1.35) continue;
        eligible++;
        if (scenery.some((l) => distance(l.at, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < 0.001)) obstacles++;
      }
    }
  console.log({
    total,
    mean: total / 280,
    scale: size / total,
    obstacles,
    eligible,
    low,
    moderate,
    severe,
    empty,
  });
  expect(empty).toBe(0);
});
it('resolves overlap once at the stronger band and skips future damage', () => {
  const m = geography('road-1', 2, 'clockwork');
  const map = {
    ...m,
    path: [
      [0, 0],
      [2, 0],
    ] as const,
    scenery: [{ at: [1, 1] as const, kind: 'mill' as const, district: false }],
  };
  const scene = { ...map, path: [...map.path] };
  expect(scars(scene, [2, 3], 1, 2)).toEqual([2]);
  expect(scars(scene, [2, 3], 2, 2)).toEqual([3]);
  expect(scars(scene, [3, 2], 2, 2)).toEqual([3]);
});
