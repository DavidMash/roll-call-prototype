import { newRun } from '../src/game/engine';
import { generateItemType, ITEMS, ITEM_RARITY_WEIGHTS, ITEM_TYPES } from '../src/game/items';
import { eligibleSpecialOfferTypes, rollItemSpecialOfferFamily, SPECIAL_OFFERS } from '../src/game/specialOffers';
import { OFFER_RARITY_WEIGHTS, rarityFirstSelection } from '../src/game/rarity';
import { hashSeed, SeededRng } from '../src/game/rng';
import type { ItemDiscoveryState, ItemRarity, ItemType, Rarity } from '../src/game/types';

const itemSamples = 50_000;
const familySamples = 100_000;
const milestones: { label: string; discovery: ItemDiscoveryState }[] = [
  { label: 'run-start', discovery: { chapterOneCompleted: false, infernoEncountered: false, curseReceived: false } },
  { label: 'chapter-one', discovery: { chapterOneCompleted: true, infernoEncountered: false, curseReceived: false } },
  { label: 'inferno-deal', discovery: { chapterOneCompleted: true, infernoEncountered: true, curseReceived: false } },
  { label: 'curse-received', discovery: { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true } },
];

const itemDistributions = milestones.map(({ label, discovery }) => {
  const state = newRun(`sampling-${label}`).state;
  state.itemDiscovery = discovery;
  const rng = new SeededRng(hashSeed(`item-distribution-${label}`));
  const rarities = { common: 0, uncommon: 0, rare: 0, legendary: 0 } satisfies Record<ItemRarity, number>;
  const items = Object.fromEntries(ITEM_TYPES.map(type => [type, 0])) as Record<ItemType, number>;
  for (let index = 0; index < itemSamples; index++) {
    const type = generateItemType(state, rng)!;
    rarities[ITEMS[type].rarity]++;
    items[type]++;
  }
  return { label, samples: itemSamples, intendedRarityPercent: ITEM_RARITY_WEIGHTS,
    observedRarityPercent: Object.fromEntries(Object.entries(rarities).map(([rarity, count]) =>
      [rarity, Number((count * 100 / itemSamples).toFixed(3))])), items };
});

const familyRng = new SeededRng(hashSeed('special-offer-family-distribution'));
let itemFamilyCount = 0;
for (let index = 0; index < familySamples; index++) itemFamilyCount += rollItemSpecialOfferFamily(familyRng) ? 1 : 0;

const specialState = newRun('non-item-distribution').state;
const nonItemPool = eligibleSpecialOfferTypes(specialState);
const nonItemRng = new SeededRng(hashSeed('non-item-relative-distribution'));
const nonItemRarities = { common: 0, uncommon: 0, rare: 0 } satisfies Record<Rarity, number>;
for (let index = 0; index < familySamples; index++) {
  const type = rarityFirstSelection(nonItemPool, 1, candidate => SPECIAL_OFFERS[candidate].rarity,
    OFFER_RARITY_WEIGHTS.specialOffer, nonItemRng)[0];
  nonItemRarities[SPECIAL_OFFERS[type].rarity]++;
}

const report = {
  specialOfferItemFamily: { samples: familySamples, intendedPercent: 30,
    observedPercent: Number((itemFamilyCount * 100 / familySamples).toFixed(3)) },
  nonItemSpecialOfferRarity: { samples: familySamples, intendedPercent: OFFER_RARITY_WEIGHTS.specialOffer,
    observedPercent: Object.fromEntries(Object.entries(nonItemRarities).map(([rarity, count]) =>
      [rarity, Number((count * 100 / familySamples).toFixed(3))])) },
  itemDistributions,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
