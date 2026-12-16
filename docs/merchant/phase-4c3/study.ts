// From the repository root, bundle with esbuild for Node and execute locally.
import { readFileSync } from 'node:fs';
import {
  stockMerchant,
  merchantPrice,
  merchantRegularPrices,
  type MerchantVisit,
} from '../../../src/game/merchant';
import { ITEMS, initialItemDiscovery } from '../../../src/game/items';
import type { GameState } from '../../../src/game/types';
const file = 'docs/kingdoms/phase-4b3/trial-0.75.csv';
const [header, ...rows] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
const clears = rows
  .map((line) => Object.fromEntries(line.split(',').map((v, i) => [header.split(',')[i], v])))
  .filter((r) => !r.encounter.startsWith('legacy') && r.outcome === 'roundSummary');
for (const favor of [0, 1, 2, 3]) {
  const counts: Record<string, number> = {},
    budgets: Record<string, { yes: number; total: number }> = {};
  let all = 0,
    best = 0,
    savings = 0, premiumShelves = 0, legendaryShelves = 0, spentFrom35 = 0;
  for (let n = 0; n < 10000; n++) {
    const state = {
      seed: 'study-' + n,
      rulesRevision: 14,
      itemDiscovery: initialItemDiscovery(),
    } as GameState;
    const v: MerchantVisit = {
      chapter: 1,
      benefits: favor,
      paid: 0,
      purchases: 0,
      generation: 0,
      complete: false,
      offers: [],
      recent: [],
      previous: [],
    };
    stockMerchant(state, v);
    const costs = v.offers.map(merchantPrice);
    all += costs.reduce((a, b) => a + b, 0);
    best += Math.min(...costs);
    if (v.offers.some(o => ['rare','legendary'].includes(ITEMS[o.type].rarity))) premiumShelves++;
    if (v.offers.some(o => ITEMS[o.type].rarity === 'legendary')) legendaryShelves++;
    let purse = 35;
    for (const price of [...costs].sort((a,b) => a-b)) if (price <= purse) purse -= price;
    spentFrom35 += 35 - purse;
    for (const o of v.offers) {
      const rarity = ITEMS[o.type].rarity;
      counts[rarity] = (counts[rarity] ?? 0) + 1;
      savings += merchantRegularPrices[rarity] - merchantPrice(o);
    }
    if (!favor)
      for (const row of clears)
        for (const round of [3, 4, 5]) {
          const available = 15 + (row.encounter === 'foundry' ? 0 : Number(row.bonus)) + (round - 3) * 5;
          const key = row.encounter + ' R' + round;
          const group = (budgets[key] ??= { yes: 0, total: 0 });
          group.total++;
          if (Math.min(...costs) <= available) group.yes++;
        }
  }
  console.log(
    JSON.stringify({
      favor,
      counts,
      premiumShelfPercent: premiumShelves / 100, legendaryShelfPercent: legendaryShelves / 100,
      spendFrom35: spentFrom35 / 10000,
      averageShelf: all / 10000,
      cheapest: best / 10000,
      averageDiscount: savings / 10000,
      affordablePercent: Object.fromEntries(
        Object.entries(budgets).map(([key, v]) => [key, +((v.yes * 100) / v.total).toFixed(1)]),
      ),
    }),
  );
}
