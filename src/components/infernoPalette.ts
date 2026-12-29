import { roundFire } from '../dev/camp/hearth';
export const hues = ['orange', 'red', 'blue', 'green', 'white', 'purple'] as const;
export type Hue = (typeof hues)[number];
export function resolve(count: string) {
  return hues[/^\d+$/.test(count) ? Number(BigInt(count) % 6n) : 0];
}
export const roles = [
  'rim',
  'body',
  'middle',
  'core',
  'hot',
  'spark',
  'smoke',
  'near',
  'far',
  'reflection',
  'letter',
] as const;
const inks: Record<Hue, string> = {
  orange: 'ea3513 ff6311 ff9815 ffcf38 fff19e ffd761 ada4a1 ff7c18 ae3600 ffc074 ff5722',
  red: '8f0827 e11632 ff3443 ff7370 ffd5ae ff9788 ad868c ff3034 900420 ff7065 ff3947',
  blue: '182792 2353ef 248fff 46dcff d7fcff 91eaff 859bb4 288aff 1b2e96 73bfff 459fff',
  green: '075444 009865 10d975 7eff96 e3ffd8 abffb2 89a599 18df88 005543 74e5aa 39e88c',
  white: '575e70 929aac c0cada e5f1ff ffffff f5faff a1a7b0 c4d6eb 515b71 d5ddeb e4efff',
  purple: '43138a 7321cf 9f53ff c690ff f7dbff d9afff a695b1 9942ff 491080 c296ff b678ff',
};
export function palette(h: Hue, level: number) {
  const fire = roundFire(level);
  const colors = inks[h].split(' ').map((x) => '#' + x);
  if (h === 'orange') colors.splice(0, 5, ...fire.colors);
  return colors;
}
export function hearth(level: number, inks: string[], scale = 1) {
  const f = roundFire(level);
  return {
    ...f,
    colors: inks.slice(0, 5),
    sparkInk: inks[5],
    smokeInk: inks[6],
    height: f.height * scale,
    width: f.width * scale,
    glow: f.glow * scale,
  };
}
export function ramp(x: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
// Blend in linear light to keep complementary pairs luminous.
function mix(a: string, b: string, t: number) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const channel = (s: string) => parseInt(s.slice(i, i + 2), 16) ** 2.2;
        return Math.round(((1 - t) * channel(a) + t * channel(b)) ** (1 / 2.2))
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
export function shift(from: Hue, to: Hue, level: number, x: number, model: string, reduced: boolean) {
  const a = palette(from, level),
    b = palette(to, level);
  const collapse = model === 'B' && !reduced;
  const scale = collapse
    ? 1 - 0.89 * ramp(x, 0.1, 0.44) + 1.09 * ramp(x, 0.46, 0.62) - 0.2 * ramp(x, 0.62, 0.94)
    : 1;
  const colors = a.map((c, i) => {
    const lag = [0.53, 0.4, 0.29, 0.16, 0.02, 0.33, 0.6, 0.42, 0.6, 0.5, 0.18][i];
    return mix(
      c,
      b[i],
      collapse ? ramp(x, 0.41, 0.53) : model === 'C' && !reduced ? ramp(x, lag, lag + 0.37) : ramp(x, 0, 1),
    );
  });
  return { colors, scale };
}

export function fireIdentity(level = 0) {
  const hue = resolve(String(level));
  return {'data-hue': hue, style: inkStyle(palette(hue, 0))};
}

export function inkStyle(colors: string[]) {
  return Object.fromEntries(roles.map((role, i) => ['--id-' + role, colors[i]])) as import('react').CSSProperties;
}
