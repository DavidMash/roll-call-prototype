import type { CollectibleDie, DieEffectInstance, SpecialDieType } from './types';

export const DIE_FINISH_MODE = {
  solid: 0,
  horizontal: 1,
  vertical: 2,
  diagonal: 3,
  radial: 4,
  rainbow: 5,
} as const;

export type DieFinishMode = typeof DIE_FINISH_MODE[keyof typeof DIE_FINISH_MODE];
type CustomGradientMode = Exclude<DieFinishMode, 0 | 5>;

export interface DieFinishColor {
  red: number;
  green: number;
  blue: number;
  alpha: number;
  hex: string;
}

export interface DieFinish {
  dieColor: DieFinishColor;
  pipColor: DieFinishColor;
  gradientColor2: DieFinishColor;
  gradientColor3: DieFinishColor;
  gradientColor4: DieFinishColor;
  gradientColorCount: number;
  gradientMode: DieFinishMode;
  foilStrength: number;
  /** Resolved colors in display order. Mode 5 mirrors the four Luau preset stops. */
  stops: readonly DieFinishColor[];
  distinctEffectCount: number;
}

interface FinishDefinition {
  type: SpecialDieType;
  hex: string;
  mode: CustomGradientMode;
}

/**
 * This array is both the visual priority and the canonical ordering of custom
 * gradient stops. It deliberately does not use stored effect/ingredient order.
 */
export const DIE_FINISH_PRIORITY: readonly FinishDefinition[] = [
  { type: 'vintage', hex: '#C99561', mode: DIE_FINISH_MODE.horizontal },
  { type: 'chameleon', hex: '#A6C85E', mode: DIE_FINISH_MODE.radial },
  { type: 'conjoined', hex: '#ECA6BC', mode: DIE_FINISH_MODE.horizontal },
  { type: 'doubleTime', hex: '#A7ABEF', mode: DIE_FINISH_MODE.diagonal },
  { type: 'teamPlayer', hex: '#6FC8B5', mode: DIE_FINISH_MODE.diagonal },
  { type: 'sustainable', hex: '#8DBD95', mode: DIE_FINISH_MODE.radial },
  { type: 'mirror', hex: '#BEC9DB', mode: DIE_FINISH_MODE.diagonal },
  { type: 'magic', hex: '#C19BE8', mode: DIE_FINISH_MODE.radial },
  { type: 'magnetic', hex: '#7AC6D8', mode: DIE_FINISH_MODE.horizontal },
  { type: 'golden', hex: '#EEC464', mode: DIE_FINISH_MODE.radial },
  { type: 'flywheel', hex: '#8AB5E6', mode: DIE_FINISH_MODE.radial },
  { type: 'clockwork', hex: '#DBB779', mode: DIE_FINISH_MODE.radial },
  { type: 'weighted', hex: '#9EBCD0', mode: DIE_FINISH_MODE.diagonal },
  { type: 'furnace', hex: '#ED9561', mode: DIE_FINISH_MODE.vertical },
  { type: 'tank', hex: '#DF7C78', mode: DIE_FINISH_MODE.vertical },
  { type: 'freePlay', hex: '#CB8BAD', mode: DIE_FINISH_MODE.vertical },
  { type: 'jackpot', hex: '#7BBF8F', mode: DIE_FINISH_MODE.radial },
  { type: 'loneWolf', hex: '#B0A5C8', mode: DIE_FINISH_MODE.vertical },
  { type: 'bonus', hex: '#8DB5F0', mode: DIE_FINISH_MODE.radial },
  { type: 'workout', hex: '#E9AF70', mode: DIE_FINISH_MODE.horizontal },
  { type: 'hitchhiker', hex: '#DCC274', mode: DIE_FINISH_MODE.horizontal },
  { type: 'jumpingBean', hex: '#DA8EA0', mode: DIE_FINISH_MODE.vertical },
  { type: 'missingLink', hex: '#A499D4', mode: DIE_FINISH_MODE.diagonal },
  { type: 'jealous', hex: '#9B5DE5', mode: DIE_FINISH_MODE.radial },
  { type: 'brittle', hex: '#8D99AE', mode: DIE_FINISH_MODE.diagonal },
  { type: 'greedy', hex: '#6A994E', mode: DIE_FINISH_MODE.horizontal },
  { type: 'hollow', hex: '#495057', mode: DIE_FINISH_MODE.radial },
  { type: 'pandora', hex: '#EF476F', mode: DIE_FINISH_MODE.diagonal },
  { type: 'diminished', hex: '#577590', mode: DIE_FINISH_MODE.vertical },
  { type: 'liveCargo', hex: '#C0793B', mode: DIE_FINISH_MODE.vertical },
  { type: 'heavyCargo', hex: '#4C647C', mode: DIE_FINISH_MODE.horizontal },
  { type: 'blackMarket', hex: '#45454D', mode: DIE_FINISH_MODE.diagonal },
  { type: 'bootleg', hex: '#E8E5DC', mode: DIE_FINISH_MODE.diagonal },
  { type: 'kingpin', hex: '#292533', mode: DIE_FINISH_MODE.diagonal },
  { type: 'fragileCargo', hex: '#DEB173', mode: DIE_FINISH_MODE.diagonal },
  { type: 'basic', hex: '#F8EDD5', mode: DIE_FINISH_MODE.horizontal },
] as const;

export const DIE_FINISH_TUNING = {
  levelRate: 0.30,
  saturationPoints: 12,
  lightnessPoints: 7,
  baseFoilStrength: 0.30,
  maxFoilStrength: 0.90,
  foilLevelRate: 0.24,
} as const;

export const NORMAL_DIE_FINISH_HEX = '#F8EDD5';
export const PIP_FINISH_HEX = '#000000';
export const RAINBOW_FINISH_HEXES = ['#F4B2D0', '#F4DD9E', '#91DDDA', '#B9A8EF'] as const;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

function normalizedHex(hex: string): string {
  const value = hex.replace('#', '').toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(value)) throw new Error(`Invalid die finish color: ${hex}`);
  return `#${value}`;
}

export function finishColor(hex: string): DieFinishColor {
  const value = normalizedHex(hex);
  return {
    red: parseInt(value.slice(1, 3), 16),
    green: parseInt(value.slice(3, 5), 16),
    blue: parseInt(value.slice(5, 7), 16),
    alpha: 255,
    hex: value,
  };
}

function rgbToHsl(color: DieFinishColor): { hue: number; saturation: number; lightness: number } {
  const red = color.red / 255, green = color.green / 255, blue = color.blue / 255;
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  if (delta > 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }
  if (hue < 0) hue += 360;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return { hue, saturation, lightness };
}

function hslToColor(hue: number, saturation: number, lightness: number): DieFinishColor {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sector = hue / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  let red = 0, green = 0, blue = 0;
  if (sector < 1) [red, green] = [chroma, x];
  else if (sector < 2) [red, green] = [x, chroma];
  else if (sector < 3) [green, blue] = [chroma, x];
  else if (sector < 4) [green, blue] = [x, chroma];
  else if (sector < 5) [red, blue] = [x, chroma];
  else [red, blue] = [chroma, x];
  const match = lightness - chroma / 2;
  const bytes = [red, green, blue].map(channel => clamp(Math.round((channel + match) * 255), 0, 255));
  return finishColor(`#${bytes.map(byte => byte.toString(16).padStart(2, '0')).join('')}`);
}

export function enrichFinishColor(hex: string, level: number): DieFinishColor {
  const base = finishColor(hex);
  const normalizedLevel = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  if (normalizedLevel === 1) return base;
  const hsl = rgbToHsl(base);
  const t = 1 - Math.exp(-DIE_FINISH_TUNING.levelRate * (normalizedLevel - 1));
  return hslToColor(
    hsl.hue,
    clamp(hsl.saturation + DIE_FINISH_TUNING.saturationPoints / 100 * t, 0, 1),
    clamp(hsl.lightness - DIE_FINISH_TUNING.lightnessPoints / 100 * t, 0, 1),
  );
}

function permanentLevels(effects: readonly DieEffectInstance[]): Map<SpecialDieType, number> {
  const levels = new Map<SpecialDieType, number>();
  for (const effect of effects) {
    // Current Forge results already contain one instance per type. Summing also
    // makes legacy duplicate instances resolve like a same-type fusion.
    const level = Math.max(1, Math.floor(Number.isFinite(effect.level) ? effect.level : 1));
    levels.set(effect.type, (levels.get(effect.type) ?? 0) + level);
  }
  return levels;
}

export function resolveDieFinish(die: Pick<CollectibleDie, 'effects'>): DieFinish {
  const pipColor = finishColor(PIP_FINISH_HEX);
  const levels = permanentLevels(die.effects);
  const resolved = DIE_FINISH_PRIORITY.filter(definition => levels.has(definition.type));
  if (resolved.length === 0) {
    const cream = finishColor(NORMAL_DIE_FINISH_HEX);
    return {
      dieColor: cream, pipColor,
      gradientColor2: cream, gradientColor3: cream, gradientColor4: cream,
      gradientColorCount: 1, gradientMode: DIE_FINISH_MODE.solid, foilStrength: 0,
      stops: [cream], distinctEffectCount: 0,
    };
  }

  const componentStops = resolved.map(definition => enrichFinishColor(definition.hex, levels.get(definition.type) ?? 1));
  const distinctEffectCount = resolved.length;
  const rainbow = distinctEffectCount >= 5;
  const stops = rainbow ? RAINBOW_FINISH_HEXES.map(finishColor) : componentStops;
  const first = stops[0];
  const last = stops[stops.length - 1];
  const extraLevels = resolved.reduce((sum, definition) => sum + Math.max(0, (levels.get(definition.type) ?? 1) - 1), 0);
  const foilStrength = distinctEffectCount === 1 ? 0
    : DIE_FINISH_TUNING.baseFoilStrength
      + (DIE_FINISH_TUNING.maxFoilStrength - DIE_FINISH_TUNING.baseFoilStrength)
      * (1 - Math.exp(-DIE_FINISH_TUNING.foilLevelRate * extraLevels));
  return {
    dieColor: first,
    pipColor: resolved[0].type === 'liveCargo' ? finishColor('#371D15')
      : resolved[0].type === 'heavyCargo' ? finishColor('#FFF8DE')
      : resolved[0].type === 'blackMarket' ? finishColor('#F4F1E8')
      : resolved[0].type === 'bootleg' ? finishColor('#343239')
      : resolved[0].type === 'kingpin' ? finishColor('#F2CF77')
      : resolved[0].type === 'fragileCargo' ? finishColor('#462618') : pipColor,
    gradientColor2: stops[1] ?? last,
    gradientColor3: stops[2] ?? last,
    gradientColor4: stops[3] ?? last,
    gradientColorCount: rainbow ? 4 : distinctEffectCount,
    gradientMode: rainbow ? DIE_FINISH_MODE.rainbow
      : distinctEffectCount === 1 ? DIE_FINISH_MODE.solid : resolved[0].mode,
    foilStrength,
    stops,
    distinctEffectCount,
  };
}

export function dieFinishCssBackground(finish: DieFinish): string {
  if (finish.gradientMode === DIE_FINISH_MODE.solid) return finish.dieColor.hex;
  const stops = finish.stops.map((color, index) =>
    `${color.hex} ${Math.round(index * 100 / (finish.stops.length - 1))}%`).join(', ');
  if (finish.gradientMode === DIE_FINISH_MODE.radial) return `radial-gradient(circle at 50% 50%, ${stops})`;
  const angle = finish.gradientMode === DIE_FINISH_MODE.horizontal ? '90deg'
    : finish.gradientMode === DIE_FINISH_MODE.vertical ? '180deg' : '135deg';
  return `linear-gradient(${angle}, ${stops})`;
}
