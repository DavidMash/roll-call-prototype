import { distance, type geography, type Point } from '../game/worldMap';
export const models = {
  A: { radius: 1.48, growth: 0.21, relay: 1.32 },
  B: { radius: 1.96, growth: 0.43, relay: 2.08 },
  C: { radius: 2.54, growth: 0.64, relay: 2.85 },
};
export type Model = keyof typeof models;
type Source = { at: Point; start: number; power: number; owners: number; relay: boolean };
// Positions 0..6 are Camp followed by six destinations. A seventh tick is
// reserved for the completed-map preview, never an extra travel segment.
export function fireTrail(
  map: ReturnType<typeof geography>,
  bands: number[],
  step: number,
  model: Model = 'B',
  final = false,
) {
  const { path, scenery } = map,
    cfg = models[model];
  const fuel = scenery.map((l) => !['water', 'pond', 'rock', 'peaks'].includes(l.kind));
  const last = final ? 6 : step - 1;
  const sites = path.map((_, i) => (i && i <= last ? bands[i] || 0 : 0));
  const marks = scenery.map(() => 0),
    since = scenery.map(() => -1);
  let merged = false,
    castle = 0;
  const sources: Source[] = [];
  for (let tick = 1; tick <= last; tick++) {
    const power = sites[tick];
    if (power >= 2) sources.push({ at: path[tick], start: tick, power, owners: 1 << tick, relay: false });
    const next: Source[] = [];
    const severe = sites.slice(1, tick + 1).filter((x) => x === 3).length;
    const reach = (s: Source) =>
      s.relay
        ? tick - s.start > 2
          ? 0
          : cfg.relay * (s.power === 2 ? 0.72 : 1)
        : cfg.radius * (s.power === 2 ? 0.68 : 1) +
          (tick - s.start) * cfg.growth * (s.power === 2 ? 0.45 : 1);
    for (const [i, l] of scenery.entries()) {
      if (!fuel[i]) continue;
      const hits = sources.filter((s) => distance(l.at, s.at) <= reach(s));
      if (!hits.length) continue;
      const owners = hits.reduce((sum, s) => sum | s.owners, 0);
      if (owners & (owners - 1)) merged = true;
      if (since[i] >= 0) continue;
      const strength = Math.max(...hits.map((s) => s.power));
      since[i] = tick;
      if ((strength === 3 || model === 'C') && (model !== 'A' || tick % 2 === 0))
        next.push({ at: l.at, start: tick, power: strength, owners, relay: true });
    }
    // A front only relays on the following departure. Spent fronts cease spreading.
    for (const s of sources) {
      const d = distance(path[6], s.at);
      if (d <= reach(s) + 0.18)
        castle = Math.max(castle, Math.min(3, 1 + tick - s.start + Number(severe >= 3)));
    }
    sources.push(...next);
  }
  if (final) castle = Math.max(castle, sites[6]);
  for (const [i, start] of since.entries()) if (start >= 0) marks[i] = Math.min(4, 1 + last - start);
  const warmth = scenery.map(({ at }, i) => !fuel[i] && sources.some((s) => distance(at, s.at) < 2));
  const affected = marks.filter(Boolean).length,
    eligible = fuel.filter(Boolean).length;
  const infernal = affected >= eligible * 0.85 && castle === 3 && sites.filter((x) => x === 3).length >= 3;
  return { sites, marks, warmth, castle, merged, eligible, affected, infernal, final };
}
export type Trail = ReturnType<typeof fireTrail>;
