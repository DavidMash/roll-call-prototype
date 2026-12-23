import { fitScenery, radius } from '../components/mapLandscape';
import type { geography } from '../game/worldMap';

export { radius };
export const presets = { A: [32, 100], B: [20, 135], C: [14, 165] } as const;
export type Density = keyof typeof presets;
export function compose(
  map: ReturnType<typeof geography>,
  density: Density,
  percent = Number(presets[density][1]),
) {
  return fitScenery(map, presets[density][0], percent, percent === 100);
}
