import { distance, type geography } from '../../game/worldMap';

// Read the fitted map, never reroll the landscape. A zero source means arrival.
export function clearing(
  map: ReturnType<typeof geography>,

  source: number,
) {
  const center = map.path[Math.max(0, source - 1)];

  const closest = map.scenery
    .map((item, index) => ({ ...item, index, range: distance(center, item.at) }))
    .sort((a, b) => a.range - b.range);
  const first = closest[0];
  // Prefer a different motif across the clearing if it is still local.
  const other =
    closest
      .slice(1)
      .find(
        (x) =>
          x.range <= closest[1].range + 0.8 &&
          x.kind !== first.kind &&
          (x.at[0] - center[0]) * (first.at[0] - center[0]) <= 0,
      ) ?? closest[1];
  return [first, other].sort((a, b) => a.at[0] - b.at[0]);
}
export type Side = ReturnType<typeof clearing>[number];
export function campGround(ratio:number){
  return ratio<0.8?0.675:ratio>1.35?0.655:0.785
}
export const names = ['Trainer', 'Dealer', 'Inferno', 'Smith'];

export const sizes = { A: 1.16, B: 1, C: 0.81 };
export const fireDefaults = {
  particles: 118,
  size: 8,
  speed: 1,
  width: 62,
  height: 87,
  colors: ['#ea3513', '#ff6311', '#ff9815', '#ffcf38', '#fff19e'],
  sparks: 1,
  smoke: 1,
  radius: 255,
  glow: 1,
  flicker: 0.09,
};
export type Fire = typeof fireDefaults;
