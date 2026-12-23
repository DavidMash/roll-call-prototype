import {
  clearance,
  distance,
  terrainFits,
  type geography,
  type Landmark,
  type Feature,
  type Point,
} from '../game/worldMap';
import type { KingdomId } from '../game/kingdoms';
type Landscape = ReturnType<typeof geography>;

// Conservative outer radii in the original SVG, including the charred alternative.
export function radius({ kind }: Landmark) {
  if (['peaks', 'pines', 'water'].includes(kind)) return 29;
  if (['pine', 'flag', 'dead', 'grass', 'rock', 'ruin', 'barn', 'clock', 'gear', 'watch'].includes(kind))
    return 21;
  return 25;
}

export function fitScenery(
  map: Landscape,
  count: number,
  percent: number,
  original = false,
  preserveBarriers = false,
) {
  const { path } = map;
  const scenery: Landmark[] = [];
  const scales: number[] = [];
  // Detour barriers are first in generation order. Keep that priority and skip
  // crowded candidates rather than moving them or rolling new scenery.
  for (const item of map.scenery) {
    const r = radius(item);
    const limit = Math.min(
      ...item.at.flatMap((v) => [64 + 52 * v, 64 + 52 * (8 - v)]),
      ...path.map((p, i) =>
        Math.min(distance(item.at, p) * 52 - 39, i ? clearance(item.at, path[i - 1], p) * 52 - 13 : Infinity),
      ),
      ...scenery.map((l, i) => distance(l.at, item.at) * 52 - radius(l) * scales[i] - 3),
    );
    const target = Math.min(percent / 100, r === 29 ? 1.48 : 2);
    const scale = original ? 1 : Math.min(target, limit / r);
    if (!original && scale < Math.min(1, target)) {
      // A smaller ridge is preferable to an empty shortcut. Never relax clearance.
      if (
        !preserveBarriers ||
        scale < 0.8 ||
        !path
          .slice(2)
          .some(([x, y], i) => x + path[i][0] === 2 * item.at[0] && y + path[i][1] === 2 * item.at[1])
      )
        continue;
    }
    scenery.push(item);
    scales.push(scale);
    if (scenery.length === count) break;
  }
  return { map: { ...map, scenery }, scales, clear: scenery.every((l) => terrainFits(path, l.at)) };
}
// Pair a district's next plot with its closest established landmark. The original
// detour obstacles stay first and keep their positions and footprint.
const neighbors: Record<KingdomId, Partial<Record<Feature, Feature>>> = {
  draconian: { prison: 'gate', gate: 'prison', watch: 'prison', wall: 'watch' },
  clockwork: { gear: 'clock', clock: 'gear', mill: 'gear', wall: 'clock' },
  hypnotized: { houses: 'houses', garden: 'houses', wall: 'houses' },
  corrupted: { pond: 'dead', ruin: 'dead', dead: 'ruin', wall: 'pond' },
  vassalized: { flag: 'gate', gate: 'flag', watch: 'houses', wall: 'flag' },
  feudal: { mill: 'field', field: 'barn', barn: 'field', houses: 'mill', wall: 'field' },
  militant: { wall: 'formation', barracks: 'formation', flag: 'barracks', formation: 'barracks' },
};
export function landscape(base: Landscape, id: KingdomId, percent = 135) {
  const scenery: Landmark[] = [];
  for (const item of base.scenery) {
    let kind = item.kind;
    const near = scenery
      .filter((other) => other.district === item.district && distance(other.at, item.at) < 1.95)
      .sort((a, b) => distance(a.at, item.at) - distance(b.at, item.at))[0];
    if (item.district && kind !== 'wall') {
      if (id === 'hypnotized') kind = 'houses';
      else if (near) kind = neighbors[id][near.kind] ?? kind;
    } else if (!item.district && near && kind !== 'peaks' && kind !== 'pines') {
      if (base.edge === 'Woodland' && near.kind === 'pines') kind = 'pine';
      if (base.edge === 'Farmland' && near.kind === 'mill') kind = 'field';
      if (base.edge === 'Riverside' && near.kind === 'water') kind = 'reeds';
      if (base.edge === 'Village' && near.kind === 'houses') kind = 'barn';
    }
    let at = item.at;
    if (item.district && item.kind !== 'wall' && (id === 'clockwork' || id === 'militant')) {
      const aligned: Point = [Math.round(at[0] * 2) / 2, Math.round(at[1] * 2) / 2];
      if (terrainFits(base.path, aligned) && scenery.every((l) => distance(l.at, aligned) >= 1.06))
        at = aligned;
    }
    scenery.push({ ...item, kind, at });
  }
  return fitScenery({ ...base, scenery }, 20, percent, false, true);
}

// Nearest eligible landmarks are stable as severity rises. A shared landmark
// takes the strongest hit once, regardless of the order of completed stops.
export function scars(map: Landscape, damage: number[], step: number, chapter: number) {
  const result = map.scenery.map(() => 0);
  if (chapter === 1) return result;
  map.path.slice(0, step).forEach((p, i) => {
    const band = damage[i] ?? 0;
    if (band < 2) return;
    map.scenery
      .map(({ at, kind }, index) => ({ index, kind, d: distance(at, p) }))
      .filter((x) => x.d < (band === 3 ? 1.94 : 1.55) && !['water', 'rock', 'pond', 'peaks'].includes(x.kind))
      .sort((a, b) => a.d - b.d)
      .slice(0, band - 1)
      .forEach((x) => {
        result[x.index] = Math.max(result[x.index], band);
      });
  });
  return result;
}

// Pick upright flame centers away from both ends of the road. The order is
// fixed per site, so a stronger fire adds tips without moving earlier ones.
export function campfires(map: Landscape, index: number, band: number) {
  const [x, y] = map.path[index];
  const centers: number[][] = [];
  for (const [dx, dy] of [
    [-10, -35],
    [10, -35],
    [0, -36],
    [-31, -19],
    [31, -19],
    [-36, 2],
    [36, 2],
    [-26, 26],
    [0, 36],
  ]) {
    if (centers.some(([a, b]) => Math.hypot(dx - a, dy - b) < 17)) continue;
    const at = [x + dx / 52, y - dy / 52] as const;
    if (map.path.some((b, i) => i && clearance(at, map.path[i - 1], b) * 52 < 18)) continue;
    if (map.scenery.some((l) => distance(l.at, at) * 52 < 32)) continue;
    centers.push([dx, dy]);
    if (centers.length === band) break;
  }
  return centers;
}
