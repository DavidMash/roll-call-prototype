import { addressedRng, randomIndex } from './rng';
import type { KingdomId } from './kingdoms';

export type Point = readonly [number, number];
export const outskirts = [
  'Woodland',
  'Farmland',
  'Grassland',
  'Foothills',
  'Rocky wilderness',
  'Riverside',
  'Village',
] as const;
export type Outskirts = (typeof outskirts)[number];
const wild = {
  Woodland: ['pines', 'pine', 'pines', 'rock'],
  Farmland: ['field', 'mill', 'barn', 'field'],
  Grassland: ['grass', 'grass', 'rock', 'pine'],
  Foothills: ['peaks', 'pine', 'peaks', 'rock'],
  'Rocky wilderness': ['rock', 'peaks', 'rock'],
  Riverside: ['water', 'reeds', 'water', 'grass'],
  Village: ['houses', 'pine', 'barn', 'houses'],
} as const;
const capital = {
  draconian: ['prison', 'watch', 'wall', 'gate'],
  clockwork: ['clock', 'houses', 'mill', 'gear'],
  hypnotized: ['garden', 'houses', 'garden', 'houses'],
  corrupted: ['dead', 'ruin', 'pond', 'dead'],
  vassalized: ['gate', 'flag', 'wall', 'watch'],
  feudal: ['field', 'barn', 'mill', 'houses'],
  militant: ['barracks', 'wall', 'flag', 'formation'],
} as const;
export type Feature = (typeof wild)[Outskirts][number] | (typeof capital)[KingdomId][number];
export type Landmark = { at: Point; kind: Feature; district: boolean };
const start: Point = [0, 0],
  end: Point = [8, 8];
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export function clearance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return distance(p, [a[0] + t * dx, a[1] + t * dy]);
}
export function canAppend(path: Point[], p: Point) {
  const a = path[path.length - 1];
  if (distance(a, p) > 5 || path.some((b) => distance(b, p) < 2)) return false;
  for (let i = 0; i < path.length - 1; i++) {
    const b = path[i],
      c = path[i + 1];
    if (clearance(b, a, p) < 1.42 || clearance(p, b, c) < 1.42) return false;
    if (i < path.length - 2 && cross(b, c, a) * cross(b, c, p) < 0 && cross(a, p, b) * cross(a, p, c) < 0)
      return false;
  }
  return true;
}
export function validRoute(path: Point[]) {
  return (
    path.length === 6 &&
    !distance(start, path[0]) &&
    !distance(end, path[5]) &&
    path.every(
      (p, i) =>
        p.every((n) => Number.isInteger(n) && n >= 0 && n <= 8) && (!i || canAppend(path.slice(0, i), p)),
    )
  );
}
const grid = Array.from({ length: 81 }, (_, i): Point => [i % 9, Math.floor(i / 9)]);
// Alternate which side of the diagonal has the largest excursion. No prior map is needed.
export function route(seed: string, chapter: number, id: KingdomId, attempts = 40) {
  const rng = addressedRng(seed, 'map.route', chapter, id);
  const mirror = (chapter + randomIndex(addressedRng(seed, 'map.bend'), 2)) % 2;
  const orient = (path: Point[]) => (mirror ? path.map(([x, y]): Point => [y, x]) : path);
  for (let k = 0; k < Math.min(40, attempts); k++) {
    const path = [start];
    for (let i = 1; i <= 4; i++) {
      const last = path[i - 1];
      const choices = grid.filter(
        (p) =>
          distance(p, end) <= (5 - i) * 4.1 &&
          distance(p, end) >= 2 &&
          distance(p, last) <= (k % 5 === 0 ? 5 : 4) &&
          canAppend(path, p),
      );
      if (!choices.length) break;
      path.push(choices[randomIndex(rng, choices.length)]);
    }
    path.push(end);
    const offsets = path.map(([x, y]) => x - y);
    if (Math.max(...offsets) >= Math.max(2, 1 - Math.min(...offsets)) && validRoute(path)) return orient(path);
  }
  const fallback = orient([start, [3, 0], [5, 2], [4, 5], [7, 5], end]);
  if (!validRoute(fallback)) throw Error('Invalid fallback route');
  return fallback;
}
export function terrainFits(path: Point[], p: Point) {
  return path.every((a, i) => distance(a, p) >= 1.2 && (!i || clearance(p, path[i - 1], a) >= 0.78));
}
export function geography(seed: string, chapter: number, id: KingdomId, override?: Outskirts) {
  return decorateRoute(route(seed, chapter, id), seed, chapter, id, override);
}
export function decorateRoute(path: Point[], seed: string, chapter: number, id: KingdomId, override?: Outskirts) {
  const rng = addressedRng(seed, 'map.scenery', chapter, id);
  // Consecutive Chapters draw from disjoint pairs on a seeded seven-theme cycle.
  const index =
    (randomIndex(addressedRng(seed, 'map.biome'), 7) +
      (chapter % 7) * 2 +
      randomIndex(addressedRng(seed, 'map.edge', chapter, id), 2)) %
    7;
  const edge = override ?? outskirts[index];
  const scenery: Landmark[] = [];
  function place(at: Point, obstacle = false) {
    if (!terrainFits(path, at) || scenery.some((l) => distance(l.at, at) < 1.06)) return;
    const district = at[0] + at[1] >= 9 || (at[0] + at[1] > 5 && rng.next() < 0.32);
    const pool = district ? capital[id] : wild[edge];
    const kind = obstacle
      ? district
        ? 'wall'
        : edge === 'Woodland'
          ? 'pines'
          : 'peaks'
      : pool[randomIndex(rng, pool.length)];
    scenery.push({ at, kind, district });
  }
  // Fill the unused chord of a detour before scattering smaller settlements.
  for (let i = 0; i < path.length - 2; i++) {
    const a = path[i],
      b = path[i + 2];
    if (clearance(path[i + 1], a, b) > 1.35) place([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], true);
  }
  for (let i = 0; i < 180 && scenery.length < 32; i++) {
    const x = rng.next() * 9.2 - 0.6,
      y = rng.next() * 9.2 - 0.6;
    if (id === 'hypnotized' && x + y > 9) place([Math.round(x / 1.25) * 1.25, Math.round(y / 1.25) * 1.25]);
    else place([x, y]);
  }
  return { path, scenery, edge };
}
