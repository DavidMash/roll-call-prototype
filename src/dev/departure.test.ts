import { it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { KINGDOM_IDS } from '../game/kingdoms';
import { clearance, distance, geography, validRoute } from '../game/worldMap';
import { landscape } from '../components/mapLandscape';
import { departure, departureRoute, validDeparture, roadside } from './departure';
it('retains old geography and bounds fallback', () => {
  for (const id of KINGDOM_IDS) {
    const old = geography('clock-22', 4, id);
    const view = departure('clock-22', 4, id);
    expect(view).toEqual(departure('clock-22', 4, id));
    expect(validDeparture(departureRoute('clock-22', 4, id, 0).path)).toBe(true);
    expect(old.edge).toBe(view.map.edge);
    expect(geography('clock-22', 4, id)).toEqual(old);
    expect(validRoute(old.path)).toBe(true);
    expect(validDeparture(view.map.path)).toBe(true);
  }
});
it.runIf(process.env.ROAD_STUDY)(
  'paired geography',
  () => {
    const rows = [];
    for (const id of KINGDOM_IDS)
      for (let i = 0; i < 200; i++) {
        const seed = 'lantern-' + i,
          ch = 3 + (i % 12);
        for (const version of [0,1,2]) {
          const modern=version!==0;
          const start = performance.now();
          const v = modern ? departure(seed, ch, id,undefined,135,version===2) : landscape(geography(seed, ch, id), id);
          const ms = performance.now() - start;
          const { path: p, edge, scenery } = v.map;
          if (!v.clear || !(modern ? validDeparture(p) : validRoute(p))) throw Error(seed);
          const gaps: number[] = [],
            spaces: number[] = [],
            lengths: number[] = [],
            pockets: number[] = [];
          let bends = 0,
            blocked = 0;
          p.forEach((b, j) => {
            for (const a of p.slice(0, j)) gaps.push(distance(a, b));
            if (!j) return;
            const a = p[j - 1];
            lengths.push(distance(a, b));
            p.forEach((x, k) => {
              if (k !== j && k !== j - 1) spaces.push(clearance(x, a, b));
            });
            if (j > 1 && clearance(a, p[j - 2], b) > 1.35) {
              bends++;
              if (scenery.some((l) => clearance(l.at, p[j - 2], b) < 0.65)) blocked++;
            }
            if (modern) {
              const space=roadside(v as ReturnType<typeof departure>, j).space
              if(space<22)throw Error('Unsafe stop '+seed)
              pockets.push(space)
            }
          });
          rows.push({
            id,
            ch,
            seed,
            modern,version,
            ms,
            p,
            edge,
            groups: scenery.length,
            bends,
            blocked,
            lengths,
            gap: Math.min(...gaps),
            space: Math.min(...spaces),
            pockets,
            fallback:
              'fallback' in v
                ? v.fallback
                : JSON.stringify(p) === JSON.stringify(geographyFallback(ch, seed, id)),
          });
        }
      }
    mkdirSync('artifacts/phase-7d3b', { recursive: true });
    writeFileSync('artifacts/phase-7d3b/routes.json', JSON.stringify(rows));
  },
  60000,
);
import { route } from '../game/worldMap';
function geographyFallback(ch: number, seed: string, id: (typeof KINGDOM_IDS)[number]) {
  return route(seed, ch, id, 0);
}
