import type { RandomSource } from './types';

export const RUN_RANDOM_RULESET = 'addressed-v1' as const;

export type RandomAddressPart = null | boolean | number | string | readonly RandomAddressPart[]
  | { readonly [key: string]: RandomAddressPart };

export function hashSeed(seed: string): number {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return value >>> 0;
}

// Mulberry32 remains the local generator, but production gameplay creates one
// independent stream per semantic address instead of sharing a run-wide stream.
export class SeededRng implements RandomSource {
  constructor(public state: number) {}
  next(): number {
    this.state = (this.state + 0x6D2B79F5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export function randomIndex(rng: RandomSource, size: number): number {
  const value = rng.next();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('RNG must return a number in [0, 1).');
  return Math.floor(value * size);
}

function serializeAddressPart(value: RandomAddressPart): string {
  if (value === null) return 'n';
  if (typeof value === 'boolean') return value ? 'b1' : 'b0';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Random addresses require finite numbers.');
    return `d${Object.is(value, -0) ? '-0' : String(value)};`;
  }
  if (typeof value === 'string') return `s${value.length}:${value}`;
  if (Array.isArray(value)) return `a${value.length}:[${value.map(serializeAddressPart).join('')}]`;
  const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
  return `o${entries.length}:{${entries.map(([key, item]) => `${serializeAddressPart(key)}${serializeAddressPart(item)}`).join('')}}`;
}

/** Collision-safe serialization for semantic random addresses. */
export function serializeRandomAddress(parts: readonly RandomAddressPart[]): string {
  return serializeAddressPart(parts);
}

/** Creates an independent deterministic stream for one semantic gameplay event. */
export function addressedRng(seed: string, domain: string, ...address: RandomAddressPart[]): SeededRng {
  return new SeededRng(hashSeed(serializeRandomAddress([RUN_RANDOM_RULESET, seed, domain, ...address])));
}

export function probabilityCheck(rng: RandomSource, chance: number): boolean {
  const value = rng.next();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('RNG must return a number in [0, 1).');
  return value < chance;
}

/** Each Chapter draws one unseen eligible member. A refill excludes the previous draw when possible. */
export function chapterBagChoice<T extends string>(chapter: number, eligibleAt: (chapter: number) => readonly T[],
  streamAt: (chapter: number) => RandomSource): T {
  if (!Number.isSafeInteger(chapter) || chapter < 1) throw new RangeError('Chapter must be a positive integer.');
  const seen = new Set<T>();
  let previous: T | undefined;
  for (let n = 1; n <= chapter; n++) {
    const eligible = eligibleAt(n);
    if (!eligible.length) throw new Error('Chapter bag has no eligible entries.');
    if (eligible.every(id => seen.has(id))) seen.clear();
    let candidates = eligible.filter(id => !seen.has(id));
    if (candidates.length > 1) candidates = candidates.filter(id => id !== previous);
    previous = candidates[Math.floor(streamAt(n).next() * candidates.length)];
    seen.add(previous);
  }
  return previous!;
}
