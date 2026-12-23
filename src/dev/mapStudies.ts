import { clearance, distance, terrainFits, type geography, type Landmark } from '../game/worldMap';

export const presets = { A: [32, 100], B: [20, 135], C: [14, 165] } as const;
export type Density = keyof typeof presets;
type Landscape = ReturnType<typeof geography>;

// Conservative outer radii in the original SVG, including the charred alternative.
export function radius({ kind }: Landmark) {
  if (['peaks', 'pines', 'water'].includes(kind)) return 29;
  if (['pine', 'flag', 'dead', 'grass', 'rock', 'ruin', 'barn', 'clock', 'gear', 'watch'].includes(kind))
    return 21;
  return 25;
}

export function compose(map: Landscape, density: Density, percent = Number(presets[density][1])) {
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
    const scale = percent === 100 ? 1 : Math.min(target, limit / r);
    if (percent !== 100 && scale < Math.min(1, target)) continue;
    scenery.push(item);
    scales.push(scale);
    if (scenery.length === presets[density][0]) break;
  }
  return { map: { ...map, scenery }, scales, clear: scenery.every((l) => terrainFits(path, l.at)) };
}
