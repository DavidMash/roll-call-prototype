import { describe, it, expect } from 'vitest';
import { fixture, presets, beats, progress } from './conquest';
import { KINGDOM_IDS } from '../game/kingdoms';
import { fireTrail } from '../components/fireTrail';
const sample = (q: string) => fixture(new URLSearchParams(q));
describe('conquest presentation', () => {
  it.each(Object.keys(presets))('%s repeats without an extra destination', (p) => {
    const s = sample('preset=' + p);
    expect(s.view.map.path).toHaveLength(7);
    expect(s.final).toEqual(sample('preset=' + p).final);
    if (p !== 'intact') expect(s.final).toEqual(fireTrail(s.view.map, s.bands, 6, 'B', true));
    expect(s.badges.every((b) => !b.secret)).toBe(true);
  });
  it.each(KINGDOM_IDS)('%s respects the selected map', (id) => expect(sample('kingdom=' + id).id).toBe(id));
  it('keeps historical projection inputs fixed', () => {
    expect(sample('preset=r5c5&bands=000000&chapter=7').bands.join('')).toBe('0333333');
    for (const [key, affected, castle] of [
      ['r5c5', 17, 2],
      ['r5c16', 14, 0],
    ] as const) {
      const s = sample('preset=' + key + '&guardian=0');
      expect([s.initial.affected, s.initial.castle, s.final.castle]).toEqual([affected, castle, 3]);
      expect(s.final.affected).toBe(key === 'r5c16' ? 15 : 17);
    }
  });
  it('isolates first and last destinations', () => {
    expect(sample('preset=first&guardian=3&castle=3').final.castle).toBe(0);
    const s = sample('preset=ignition');
    expect([s.initial.castle, s.final.castle]).toEqual([0, 3]);
    expect(sample('preset=first').badges).toHaveLength(0);
    expect(sample('preset=debut').badges[0].key).toBe('chapter-1');
  });
  it('never converts exact results to floating point', () =>
    expect(sample('score=9007199254740993').score).toBe(9007199254740993n));
  it('holds each endpoint', () => {
    expect(Object.values(beats)).toEqual(Object.values(beats).sort((a, b) => a - b));
    expect([0, 15, 30].map((t) => progress(t, 10, 10))).toEqual([0, 0.5, 1]);
  });
});
