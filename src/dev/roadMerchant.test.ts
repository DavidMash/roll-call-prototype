import { it, expect } from 'vitest';
import { addressedRng, randomIndex } from '../game/rng';
import { stockMerchant } from '../game/merchant';
import { liveMerchantFixture } from './merchant/liveFixture';
import { mkdirSync, writeFileSync } from 'node:fs';

// Proposed appearance only. No runtime import or mutation of the campaign schedule.
const scenarios: Record<string, number[]> = {
  spend: [22, 12, 31, 19],
  floor: [40, 40, 40, 40],
  middle: [60, 60, 60, 60],
  high: [80, 80, 80, 80],
  save: [100, 100, 100, 100],
  rise: [35, 45, 65, 95],
  fall: [101, 81, 61, 41],
  cross: [39, 40, 39, 40],
  once: [38, 36, 35, 40],
  blocked2: [0, 100, 100, 100],
  blocked5: [40, 40, 40, 0],
  paired: [60, 0, 0, 60],
  none: [0, 0, 0, 0],
};
const rates = [
  [10, 20, 30, 40],
  [20, 30, 40, 50],
  [40, 50, 60, 70],
  [70, 75, 80, 85],
];
function chances(wallet: number[]) {
  return wallet.map((g, i) => (g < 40 ? 0 : rates[i][Math.min(3, Math.floor(g / 20) - 2)] / 100));
}
it('does not reprice or reroll real shelves with wealth alone', () => {
  const s = liveMerchantFixture(3, 'premium', 25);
  for (let i = 0; i < 100; i++) {
    s.seed = 'road-' + i;
    const shelves = [0, 39, 40, 59, 60, 79, 80, 99, 100, 250].map((g) => {
      s.gold = g;
      const visit = structuredClone(s.merchant!);
      stockMerchant(s, visit);
      return JSON.stringify(visit.offers);
    });
    expect(new Set(shelves).size).toBe(1);
  }
});
it.runIf(process.env.ROAD_STUDY)(
  'paired conditional departures',
  () => {
    const counts: Record<string, number[]> = { old: [0, 0, 0, 0, 0] };
    for (const k in scenarios) counts[k] = [0, 0, 0, 0, 0];
    for (let i = 0; i < 20000; i++) {
      const seed = 'road-' + i,
        ch = 3 + (i % 10);
      counts.old[1 + randomIndex(addressedRng(seed, 'merchant-location', ch), 3)]++;
      const draws = rates.map((_, j) => addressedRng(seed, 'road.merchant', ch, 2 + j).next());
      for (const [k, wallet] of Object.entries(scenarios)) {
        const j = chances(wallet).findIndex((p, i) => draws[i] < p);
        counts[k][j < 0 ? 4 : j]++;
      }
    }
    const lines = Object.entries(counts).map(([key, row]) => {
      const rates = key === 'old' ? [0, 1 / 3, 0.5, 1] : chances(scenarios[key]);
      let left = 1;
      const model = rates.map((p) => {
        const v = left * p;
        left -= v;
        return v;
      });
      const actual = 20000 - row[4];
      return (
        '| ' +
        [
          key,
          model.map((p) => (100 * p).toFixed(2)).join(' / '),
          ...row,
          ((1 - left) * 100).toFixed(2),
          (actual / 200).toFixed(2),
          actual ? (row.slice(0, 4).reduce((a, b, i) => a + b * (i + 2), 0) / actual).toFixed(3) : '-',
        ].join(' | ') +
        ' |'
      );
    });
    mkdirSync('artifacts/phase-7d3a', { recursive: true });
    writeFileSync('artifacts/phase-7d3a/merchant.txt', lines.join('\n'));
  },
  30000,
);
