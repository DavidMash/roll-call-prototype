import { it, expect } from 'vitest';
import { overkillTemper, radiance } from './overkill';
import { overkillReview } from '../dev/overkillReview';
import { dispatch } from './engine';
import { legalHandCombinations } from './selection';
import { projectHandPlayback } from './handPlayback';
import { canonicalPlayPreview } from './playPreview';

it('preserves each award boundary before and after all upgrades', () => {
  const goal = 10n ** 405n;
  for (const cap of [5, 10, 15, 20])
    for (let i = 1; i <= 21; i++) {
      const n = goal + (goal * BigInt(i)) / 5n;
      expect(overkillTemper(n - 1n, goal, cap)).toBe(Math.min(i - 1, cap));
      expect(overkillTemper(n, goal, cap)).toBe(Math.min(i, cap));
    }
  expect(radiance(goal, 1n)).toBe(0.9999);
  expect(radiance(goal, goal, true)).toBe(0.42);
  expect(radiance(goal - 1n, goal, true)).toBe(0);
});
it.each([
  'short',
  'exact',
  'narrow',
  'moderate',
  'strong',
  'extreme',
  'sliver',
  'first',
  'charge',
  'terminal',
  'free',
  'pelt',
  'pelt-next',
  'pelt-held',
  'pelt-full',
])('projects %s without changing the receipt', (key) => {
  const s = overkillReview(key);
  const dieIds = legalHandCombinations(s, 'chance')[0];
  const preview = canonicalPlayPreview(s, 'chance', dieIds);
  const r = dispatch(s, { type: 'PLAY', hand: 'chance', dieIds });
  expect(r.error).toBeFalsy();
  if (key === 'free') expect(r.state.roundPlayCount).toBeGreaterThan(2);
  const original = structuredClone(r.events);
  if (!key.startsWith('pelt') && key !== 'free') {
    expect(r.state.score).toBe(s.score + preview.score);
    expect(r.state.roundTemper.overkill).toBe(
      overkillTemper(r.state.score, s.target, s.infernoRewards.upgrades.overkillTemperCap),
    );
  }
  for (const speed of ['sequenced', 'accelerated', 'instant'] as const) {
    const { events } = projectHandPlayback(r, true, speed);
    expect(events.filter((e) => e.outcomeCue === 'win')).toHaveLength(
      Number(r.events.some((e) => e.type === 'ROUND_CLEARED')),
    );
    if (key === 'terminal') {
      const i = events.findIndex((e) => e.outcomeCue);
      expect(i).toBeGreaterThan(0);
      expect(events[i - 1].scoreAward?.after).toBe(events[i].board.score);
      expect(events.findIndex((e) => e.type === 'BRITTLE_REPAIRED')).toBeGreaterThan(i);
      if (speed !== 'instant')
        expect(events.findIndex((e) => e.dieGoldAward?.source === 'jackpot')).toBeGreaterThan(i);
    }
    expect(r.events).toEqual(original);
  }
  if (key.startsWith('pelt'))
    expect(r.state.itemInventory.slots.filter((i) => i?.type === 'pelt')).toHaveLength(
      key === 'pelt-full' ? 0 : key === 'pelt-next' ? 2 : 1,
    );
});
