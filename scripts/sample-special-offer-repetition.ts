import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { ITEMS } from '../src/game/items';
import { hashSeed, SeededRng } from '../src/game/rng';
import { commitSpecialOfferAcceptance, specialOfferIdentity } from '../src/game/specialOfferRepetition';
import { SPECIAL_OFFERS } from '../src/game/specialOffers';
import type {
  GameState, ItemDiscoveryState, ItemRarity, ItemType, Rarity, SpecialOffer, SpecialOfferIdentity,
} from '../src/game/types';

const screensPerScenario = 10_000;
type Strategy = 'random' | 'prefer-team-training';

interface SamplingScenario {
  label: string;
  discovery: ItemDiscoveryState;
  strategy: Strategy;
  restricted?: boolean;
}

const scenarios: SamplingScenario[] = [
  { label: 'early-random', discovery: { chapterOneCompleted: false, infernoEncountered: false, curseReceived: false }, strategy: 'random' },
  { label: 'chapter-one-random', discovery: { chapterOneCompleted: true, infernoEncountered: false, curseReceived: false }, strategy: 'random' },
  { label: 'inferno-random', discovery: { chapterOneCompleted: true, infernoEncountered: true, curseReceived: false }, strategy: 'random' },
  { label: 'hexer-random', discovery: { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true }, strategy: 'random' },
  { label: 'long-preferred', discovery: { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true }, strategy: 'prefer-team-training' },
  { label: 'restricted-all-active', discovery: { chapterOneCompleted: false, infernoEncountered: false, curseReceived: false }, strategy: 'random', restricted: true },
];

const percentageRecord = (record: Record<string, number>, total: number) => Object.fromEntries(
  Object.entries(record).map(([key, value]) => [key, Number((value * 100 / Math.max(1, total)).toFixed(3))]),
);

function choose(offers: readonly SpecialOffer[], strategy: Strategy, rng: SeededRng): SpecialOffer {
  if (strategy === 'prefer-team-training')
    return offers.find(offer => offer.type === 'teamTraining') ?? offers[Math.floor(rng.next() * offers.length)];
  return offers[Math.floor(rng.next() * offers.length)];
}

function sampleScenario(scenario: SamplingScenario, enabled: boolean) {
  const state = newRun(`repetition-sample-${scenario.label}`, { next: () => .5 }).state;
  state.itemDiscovery = scenario.discovery;
  if (scenario.restricted) {
    state.itemInventory.slots = state.itemInventory.slots.map((_, index) => ({ id: index + 1,
      type: 'lifeInsurance' as const, state: 'active' as const, active: { kind: 'lifeInsurance' as const } }));
    state.itemInventory.nextItemId = state.itemInventory.capacity + 1;
  }
  const generationRng = new SeededRng(hashSeed(`repetition-generation-${scenario.label}`));
  const acceptanceRng = new SeededRng(hashSeed(`repetition-acceptance-${scenario.label}`));
  const family = { ordinary: 0, item: 0 };
  const ordinaryRarity = { common: 0, uncommon: 0, rare: 0 } satisfies Record<Rarity, number>;
  const itemRarity = { common: 0, uncommon: 0, rare: 0, legendary: 0 } satisfies Record<ItemRarity, number>;
  const availability: Partial<Record<SpecialOfferIdentity, number>> = {};
  let overlap = 0; let pairs = 0; let repeatedAccepted = 0; let fallbackScreens = 0;
  let unselectedRelaxations = 0; let acceptedRelaxations = 0; let familyFallbacks = 0; let rarityFallbacks = 0;
  let previous = new Set<SpecialOfferIdentity>();
  const lastAccepted = new Map<SpecialOfferIdentity, number>();
  for (let index = 0; index < screensPerScenario; index++) {
    state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(state, generationRng).freshSpecialOffers(enabled);
    const offers = state.specialOffer.offers;
    const identities = new Set(offers.map(specialOfferIdentity));
    if (index) {
      pairs++;
      overlap += [...identities].filter(identity => previous.has(identity)).length;
    }
    previous = identities;
    for (const offer of offers) {
      const identity = specialOfferIdentity(offer);
      availability[identity] = (availability[identity] ?? 0) + 1;
      if (offer.type === 'item') { family.item++; itemRarity[ITEMS[offer.itemType].rarity]++; }
      else { family.ordinary++; ordinaryRarity[SPECIAL_OFFERS[offer.type].rarity]++; }
    }
    const acceptedOffer = choose(offers, scenario.strategy, acceptanceRng);
    const accepted = commitSpecialOfferAcceptance(state, acceptedOffer);
    const prior = lastAccepted.get(accepted.identity);
    if (prior !== undefined && accepted.screenOrdinal - prior <= 3) repeatedAccepted++;
    lastAccepted.set(accepted.identity, accepted.screenOrdinal);
    const event = [...state.historyV2].reverse().find(candidate => candidate.kind === 'shop_offers_presented'
      && candidate.pool === 'special_offer');
    const diagnostic = event?.kind === 'shop_offers_presented' ? event.repetition : undefined;
    if (diagnostic) {
      const fallback = diagnostic.relaxed.unselected.length + diagnostic.relaxed.accepted.length;
      if (fallback) fallbackScreens++;
      unselectedRelaxations += diagnostic.relaxed.unselected.length;
      acceptedRelaxations += diagnostic.relaxed.accepted.length;
      familyFallbacks += diagnostic.generationFallbacks.family;
      rarityFallbacks += diagnostic.generationFallbacks.rarity;
    }
    // Sampling needs only the latest presentation diagnostic; keep memory bounded like gameplay state.
    state.historyV2.length = 0;
    state.nextHistorySeq = 0;
  }
  const totalOffers = family.item + family.ordinary;
  return {
    enabled, screens: screensPerScenario, strategy: scenario.strategy,
    itemFamilyPercent: Number((family.item * 100 / totalOffers).toFixed(3)),
    ordinaryRarityPercent: percentageRecord(ordinaryRarity, family.ordinary),
    itemRarityPercent: percentageRecord(itemRarity, family.item),
    consecutiveOverlapPerPair: Number((overlap / Math.max(1, pairs)).toFixed(5)),
    repeatedAcceptedPercent: Number((repeatedAccepted * 100 / screensPerScenario).toFixed(3)),
    fallbackScreenPercent: Number((fallbackScreens * 100 / screensPerScenario).toFixed(3)),
    fallbackCounts: { unselectedRelaxations, acceptedRelaxations, familyFallbacks, rarityFallbacks },
    individualOfferPercent: percentageRecord(availability as Record<string, number>, totalOffers),
  };
}

const report = {
  configuration: { screensPerScenario, intendedItemFamilyPercent: 30,
    intendedOrdinaryRarityPercent: { common: 50, uncommon: 35, rare: 15 },
    intendedItemRarityPercent: { common: 50, uncommon: 32, rare: 15, legendary: 3 } },
  scenarios: scenarios.map(scenario => ({ label: scenario.label,
    disabled: sampleScenario(scenario, false), enabled: sampleScenario(scenario, true) })),
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
