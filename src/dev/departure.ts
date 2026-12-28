import { addressedRng, randomIndex } from '../game/rng';
import { canAppend, decorateRoute, distance, type Point, type Outskirts } from '../game/worldMap';
import type { KingdomId } from '../game/kingdoms';
import { landscape, radius } from '../components/mapLandscape';

const camp: Point = [0, 0],
  castle: Point = [8, 8];
const cells = Array.from({ length: 81 }, (_, i): Point => [i % 9, Math.floor(i / 9)]);
export function validDeparture(p: Point[]) {
  return (
    p.length === 7 &&
    !distance(camp, p[0]) &&
    !distance(castle, p[6]) &&
    p.every(
      (x, i) =>
        x.every((v) => Number.isInteger(v) && v >= 0 && v <= 8) && (!i || canAppend(p.slice(0, i), x)),
    )
  );
}
export function departureRoute(seed: string, chapter: number, id: KingdomId, budget = 40) {
  const rng = addressedRng(seed, 'departure.route', chapter, id);
  const transpose = (chapter + randomIndex(addressedRng(seed, 'map.bend'), 2)) % 2;
  const orient = (path: Point[]) => (transpose ? path.map(([x, y]): Point => [y, x]) : path);
  for (let k = 0; k < Math.min(budget, 40); k++) {
    const path = [camp];
    for (let i = 1; i <= 5; i++) {
      const prior = path[i - 1];
      const limit = i > 1 && distance(prior, path[i - 2]) > 4 ? 3.7 : k % 4 === 0 ? 5 : 4;
      const pool = cells.filter(
        (p) =>
          distance(p, castle) >= 2 &&
          distance(p, castle) <= (6 - i) * 4 &&
          distance(p, prior) <= limit &&
          canAppend(path, p),
      );
      if (!pool.length) break;
      path.push(pool[randomIndex(rng, pool.length)]);
    }
    path.push(castle);
    const offsets = path.map(([x, y]) => x - y);
    if (validDeparture(path) && Math.max(...offsets) >= Math.max(2, 1 - Math.min(...offsets)))
      return { path: orient(path), fallback: false };
  }
  return { path: orient([camp, [3, 0], [5, 2], [4, 5], [7, 4], [8, 6], castle]), fallback: true };
}
export function point(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
export function departure(seed: string, chapter: number, id: KingdomId, edge?: Outskirts, scale = 135) {
  const { path, fallback } = departureRoute(seed, chapter, id);
  const result = landscape(decorateRoute(path, seed, chapter, id, edge), id, scale);
  // Reserve a small landing pocket even on roads without an encounter.
  const stops = path.slice(1).map((b, i) => point(path[i], b, 0.5));
  const { map, scales } = result;
  map.scenery.forEach((l, i) => {
    const room = Math.min(...stops.map((p) => distance(l.at, p) * 52)) - 23;
    scales[i] = Math.min(scales[i], room / radius(l));
  });
  const scenery = map.scenery.filter((_, i) => scales[i] >= 0.78);
  return { ...result, map: { ...map, scenery }, scales: scales.filter((s) => s >= 0.78), fallback };
}
export function roadside(view: ReturnType<typeof departure>, segment: number, preferred = 0.5) {
  const {
    map: { path, scenery },
    scales,
  } = view;
  const at = (t: number) => {
    const p = point(path[segment - 1], path[segment], t);
    const space = Math.min(
      ...path.map((q) => distance(q, p) * 52 - 28),
      ...scenery.map((l, i) => distance(l.at, p) * 52 - scales[i] * radius(l)),
    );
    return { p, t, space };
  };
  return [preferred, 0.45, 0.55, 0.5].map(at).find((x) => x.space >= 22) ?? at(0.5);
}
