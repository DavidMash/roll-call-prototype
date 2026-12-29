import { clearance, distance } from '../../game/worldMap';
import { radius } from '../../components/mapLandscape';
import { fireTrail } from '../../components/fireTrail';
import { point, type departure } from '../departure';

export type View = ReturnType<typeof departure>;
export type Density = 'A' | 'B' | 'C';
// Fit the existing anchors. Retain the first detour barriers, then alternate
// districts and favor motifs we haven't shown yet.
export function layout(view: View, density: Density) {
  const { path, scenery } = view.map;
  const count = density === 'A' ? Infinity : density === 'B' ? 15 : 11;
  const factor = density === 'A' ? 1 : density === 'B' ? 1.25 : 1.5;
  const picks: { index: number; size: number }[] = [];
  const types = new Set<string>();
  const candidates = scenery.map((l, index) => {
    const limit = Math.min(
      ...l.at.flatMap((v) => [64 + 52 * v, 64 + 52 * (8 - v)]),
      ...path.map((p, i) =>
        Math.min(
          distance(l.at, p) * 52 - 39,
          i ? clearance(l.at, p, path[i - 1]) * 52 - 14 : Infinity,
          i ? distance(l.at, point(path[i - 1], p, 0.5)) * 52 - 24 : Infinity,
        ),
      ),
    );
    return { index, limit, l };
  });
  while (candidates.length && picks.length < count) {
    const weight = ({ index, limit, l }: (typeof candidates)[number]) =>
      Number(index < 3) * 30 +
      Number(!types.has(l.kind)) * 9 +
      Number(!!l.district === (picks.length % 2 === 0)) * 3 +
      Math.min(factor, limit / radius(l) / view.scales[index]) * 4 -
      index * 0.04;
    if (density !== 'A') candidates.sort((a, b) => weight(b) - weight(a));
    const { index, limit, l } = candidates.shift()!;
    const room = Math.min(
      limit,
      ...picks.map((p) => distance(l.at, scenery[p.index].at) * 52 - p.size * radius(scenery[p.index]) - 4),
    );
    const size =
      density === 'A' ? view.scales[index] : Math.min(view.scales[index] * factor, room / radius(l));
    if (density !== 'A' && size < Math.min(view.scales[index], 1.03)) continue;
    picks.push({ index, size });
    types.add(l.kind);
  }
  return {
    picks,
    view: {
      ...view,
      map: { ...view.map, scenery: picks.map((p) => scenery[p.index]) },
      scales: picks.map((p) => p.size),
    },
  };
}
export function projected(
  source: View,
  selection: ReturnType<typeof layout>,
  bands: number[],
  step: number,
  final: boolean,
) {
  const full = fireTrail(source.map, bands, step, 'B', final);
  const marks = selection.picks.map((p) => full.marks[p.index]);
  const warmth = selection.picks.map((p) => full.warmth[p.index]);
  const eligible = selection.view.map.scenery.filter(
    (l) => !['rock', 'water', 'pond', 'peaks'].includes(l.kind),
  ).length;
  return { ...full, marks, warmth, eligible, affected: marks.filter(Boolean).length };
}
