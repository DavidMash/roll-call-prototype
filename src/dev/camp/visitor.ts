import { ease } from './discovery';
import type { Motif } from './Framing';
import { campGround } from './clearing';

export const visitors = ['caravan', 'cartel', 'hunter', 'collector', 'pilgrim', 'hexer'] as const;
export type Visitor = (typeof visitors)[number];
export const timings = { Quick: 2500, Standard: 3500, Atmospheric: 4500 };
export const cues = {
  Camp: 0,
  Notice: 800,
  Gaze: 1340,
  Retreat: 1690,
  Arrival: 1950,
  Approach: 2470,
  Close: 2940,
  Fade: 3250,
  Name: 3700,
  Dialogue: 4350,
};
export const dialogue = cues.Dialogue;
export type Direction = 'Left' | 'Right';
export const reaction = [
  [600, 1440, 1790],
  [800, 1400, 1660],
  [1120, 1640, 2090],
  [955, 1480, 1930],
];
export function density(kind: Motif) {
  if (['grass', 'water', 'rock', 'wheat'].includes(kind)) return 0;
  return [
    'pine',
    'pines',
    'houses',
    'wall',
    'watch',
    'gate',
    'prison',
    'barracks',
    'clock',
    'barn',
    'gear',
  ].includes(kind)
    ? 2
    : 1;
}
export function chooseSide(seed: string, left: Motif, right: Motif): Direction {
  const diff = density(left) - density(right);
  if (diff) return diff > 0 ? 'Right' : 'Left';
  let hash = 17;
  for (const c of seed) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  return hash % 2 ? 'Right' : 'Left';
}

// Normalized stage coordinates. Keep the approach low until the crossing,
// then pass above the plume before the final portrait expands.
export function pathAt(ms: number, sign: number, edge: number, aspect: number, still: boolean) {
  const walk = ease(ms, 1610, 3010),
    focus = ease(ms, 2880, 3500),
    talk = ease(ms, 3940, 4240);
  const near = aspect >= 0.8;
  const height = near ? 0.311 : 0.425;
  const y0 = Math.min(campGround(aspect) - 0.19, near ? 0.425 : 0.49);
  const step = Math.sin(walk * Math.PI * 5) * Math.sin(walk * Math.PI) * 0.008;
  return {
    x: still ? 0.5 : 0.5 + sign * (0.36 - edge * 0.037) * (1 - walk),
    y: still
      ? 0.325
      : y0 +
        (height - y0) * ease(ms, 1730, near ? 2340 : 2620) +
        step +
        (0.385 - height) * focus -
        0.06 * talk,
    scale: still ? 1 : 0.21 + 0.52 * ease(ms, 1720, 3000) + 0.27 * focus,
    opacity: still ? ease(ms, 2070, 2550) : ease(ms, 1670, 2080),
    camp: 1 - ease(ms, 3000, 3500),
    name: ease(ms, 3500, 3700),
    line: ease(ms, 4110, 4350),
  };
}
