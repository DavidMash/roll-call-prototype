import type { PlaybackSpeed } from '../../game/playback';

export const films = ['Visit', 'Trainer', 'Dealer', 'Inferno', 'Smith', 'Sequence'] as const;
export type Film = (typeof films)[number];
export const roles = [
  ['#54e8ff', 'You can now train your Hands at Camp.', 'Hand Training'],
  ['#ffdb47', 'You can now purchase new Dice at Camp.', 'Dice purchasing'],
  ['#ff344c', 'You can now stoke your Flames at Camp.', 'First Flame'],
  ['#ff852d', 'You can now Fuse and Forge Dice at Camp.', 'Forging'],
] as const;
export function shot(film: Film, step: number) {
  const index = film === 'Sequence' ? (step % 2 ? (step - 1) / 2 : -1) : films.indexOf(film) - 1;
  const duration = [1500, 2800, 3050, 3650, 3000][index + 1];
  const previous = film === 'Sequence' ? Math.floor(step / 2) : index < 0 ? 4 : index;
  return { index, previous, duration };
}
export const rate = (speed: PlaybackSpeed) =>
  speed === 'accelerated' ? 1 / 0.42 : speed === 'instant' ? Infinity : 1;
export const beats = {
  Camp: 0,
  Reaction: 0.3,
  Awake: 0.421,
  Burst: 0.51,
  Emergence: 0.59,
  Settle: 0.68,
  Fade: 0.74,
  Name: 0.87,
  Service: 1,
};
export function ease(t: number, a: number, b: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
