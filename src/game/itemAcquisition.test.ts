import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import {
  acquireItem, activeItems, eligibleItemTypes, generateItemType, grantItem, increaseItemCapacity,
  ITEMS, ITEM_RARITY_WEIGHTS, ITEM_TYPES, MAX_ITEM_CAPACITY,
} from './items';
import {
  eligibleSpecialOfferTypes, rollItemSpecialOfferFamily, SPECIAL_OFFERS, SPECIAL_OFFER_ITEM_CHANCE,
} from './specialOffers';
import { generateInfernoRewardSelection, infernoRewardEligible, INFERNO_REWARD_OFFERS } from './infernoRewards';
import { OFFER_RARITY_WEIGHTS, rarityFirstSelection } from './rarity';
import { hashSeed, SeededRng } from './rng';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { processHexerRound } from './hexer';
import { createCollectibleDie } from './dice';
import { createDieEffect } from './specialDice';
import { syncActiveDiceProjection } from './inventory';
import { availableHandIds } from './hands';
import type {
  GameState, InfernoRewardOfferId, ItemRarity, ItemType, RandomSource, SpecialOffer,
} from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });
const sequence = (...values: number[]): RandomSource => ({ next: () => values.shift() ?? 0 });

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

function itemOfferState(type: ItemType, rulesRevision?: GameState['rulesRevision']): GameState {
  const state = newRun(`item-offer-${type}`, constant(.4), { rulesRevision }).state;
  state.phase = 'specialOffer';
  state.round = 3;
  state.shop = null;
  state.specialOffer = { offers: [{ id: 700, type: 'item', itemType: type }], acquired: false,
    pendingItemOfferId: null };
  return state;
}

function infernoOffer(state: GameState, id: InfernoRewardOfferId): GameState {
  state.phase = 'infernoReward';
  state.shop = null;
  state.infernoRewards.pending = { screenNumber: ++state.infernoRewards.screenCount, offers: [id],
    recycledOfferIds: [], makeRoomOfferId: null, claimCount: 1, claimedOnScreen: [] };
  return state;
}

function expandToFive(state: GameState): void {
  while (state.itemInventory.capacity < MAX_ITEM_CAPACITY) increaseItemCapacity(state);
}

function fillHeld(state: GameState, count = state.itemInventory.capacity): number[] {
  const ids: number[] = [];
  while (ids.length < count && state.itemInventory.slots.some(slot => slot === null))
    ids.push(grantItem(state, 'emergencyPack').id);
  return ids;
}

function sampleItemRarities(label: string, discovery: GameState['itemDiscovery'], samples = 50_000) {
  const state = newRun(`distribution-${label}`, constant()).state;
  state.itemDiscovery = discovery;
  const rng = new SeededRng(hashSeed(`item-distribution-${label}`));
  const rarity = { common: 0, uncommon: 0, rare: 0, legendary: 0 } satisfies Record<ItemRarity, number>;
  const types = Object.fromEntries(ITEM_TYPES.map(type => [type, 0])) as Record<ItemType, number>;
  for (let index = 0; index < samples; index++) {
    const type = generateItemType(state, rng)!;
    rarity[ITEMS[type].rarity]++;
    types[type]++;
  }
  return { label, samples, rarity, types };
}

describe('Phase 2 item reward generation', () => {
  it('centralizes the configured family and item rarity probabilities', () => {
    expect(SPECIAL_OFFER_ITEM_CHANCE).toBe(.30);
    expect(ITEM_RARITY_WEIGHTS).toEqual({ common: 50, uncommon: 32, rare: 15, legendary: 3 });
  });

  it('observes the 30% item family rate and preserves non-item rarity weights', () => {
    const samples = 100_000;
    const familyRng = new SeededRng(hashSeed('special-offer-family-distribution'));
    let itemSlots = 0;
    for (let index = 0; index < samples; index++) itemSlots += rollItemSpecialOfferFamily(familyRng) ? 1 : 0;
    expect(itemSlots / samples).toBeCloseTo(.30, 2);

    const state = newRun('non-item-distribution', constant()).state;
    const pool = eligibleSpecialOfferTypes(state);
    const rng = new SeededRng(hashSeed('non-item-relative-distribution'));
    const counts = { common: 0, uncommon: 0, rare: 0 };
    for (let index = 0; index < samples; index++) {
      const selected = rarityFirstSelection(pool, 1, type => SPECIAL_OFFERS[type].rarity,
        OFFER_RARITY_WEIGHTS.specialOffer, rng)[0];
      counts[SPECIAL_OFFERS[selected].rarity]++;
    }
    expect(counts.common / samples).toBeCloseTo(.50, 2);
    expect(counts.uncommon / samples).toBeCloseTo(.35, 2);
    expect(counts.rare / samples).toBeCloseTo(.15, 2);
  });

  it('samples rarity-first generation at every sequential discovery milestone', () => {
    const milestones = [
      sampleItemRarities('run-start', { chapterOneCompleted: false, infernoEncountered: false, curseReceived: false }),
      sampleItemRarities('chapter-one', { chapterOneCompleted: true, infernoEncountered: false, curseReceived: false }),
      sampleItemRarities('inferno-deal', { chapterOneCompleted: true, infernoEncountered: true, curseReceived: false }),
      sampleItemRarities('curse-received', { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true }),
    ];
    for (const milestone of milestones) {
      for (const rarity of Object.keys(ITEM_RARITY_WEIGHTS) as ItemRarity[])
        expect(milestone.rarity[rarity] / milestone.samples).toBeCloseTo(ITEM_RARITY_WEIGHTS[rarity] / 100, 2);
    }
    expect(milestones[0].types.firewood).toBe(0);
    expect(milestones[1].types.firewood).toBeGreaterThan(0);
    for (const retired of ['hexerLure','infernoLure','pelt']) expect(milestones.every(m => !Object.hasOwn(m.types, retired))).toBe(true);
    console.info(`ITEM_DISTRIBUTIONS ${JSON.stringify(milestones.map(({ label, samples, rarity }) => ({ label, samples, rarity })))}`);
  });

  it('uses deterministic tier fallback without reroll loops and returns null only when exhausted', () => {
    const state = newRun('fallback', constant()).state;
    const excludedCommon = eligibleItemTypes(state).filter(type => ITEMS[type].rarity === 'common');
    expect(ITEMS[generateItemType(state, constant(0), excludedCommon)!].rarity).toBe('uncommon');
    expect(generateItemType(state, constant(0), eligibleItemTypes(state))).toBeNull();
  });

  it('freezes deterministic three-card screens without duplicate identical item offers', () => {
    for (let seed = 0; seed < 500; seed++) {
      const create = () => {
        const state = newRun(`offer-screen-${seed}`, constant()).state;
        state.itemDiscovery = { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true };
        state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
        new Resolver(state, new SeededRng(hashSeed(`screen-${seed}`))).freshSpecialOffers();
        return state.specialOffer.offers;
      };
      const first = create();
      expect(create()).toEqual(first);
      expect(first).toHaveLength(3);
      const items = first.filter((offer): offer is Extract<SpecialOffer, { type: 'item' }> => offer.type === 'item');
      expect(items).toHaveLength(3);
      expect(new Set(items.map(offer => offer.itemType)).size).toBe(items.length);
    }
  });

  it('falls back to three existing non-item offers when every slot is active', () => {
    const state = newRun('all-active-family-fallback', constant(), { rulesRevision: 2 }).state;
    const little = grantItem(state, 'littleInferno');
    little.state = 'active'; little.active = { kind: 'littleInferno', hand: 'ones', factor: 5 };
    const policy = grantItem(state, 'lifeInsurance');
    policy.state = 'active'; policy.active = { kind: 'lifeInsurance' };
    const iron = grantItem(state, 'hotIron');
    iron.state = 'active'; iron.active = { kind: 'hotIron' };
    state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(state, constant(0)).freshSpecialOffers();
    expect(state.specialOffer.offers).toHaveLength(3);
    expect(state.specialOffer.offers.every(offer => offer.type !== 'item')).toBe(true);
  });
});

describe('Special Offer item acquisition and replacement', () => {
  it('acquires a frozen item into the first empty slot without activating it', () => {
    const result = dispatch(itemOfferState('refreshment'), { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant());
    expect(result.error).toBeUndefined();
    expect(result.state.phase).toBe('shop');
    expect(result.state.itemInventory.slots[0]).toMatchObject({ type: 'refreshment', state: 'held', active: null });
    expect(result.state.chapterLifecycle[1]?.specialOfferConsumed).toBe(true);
    expect(activeItems(result.state)).toHaveLength(0);
  });

  it('preserves unpaid, confirmed replacement in revision eight', () => {
    let state = itemOfferState('cherryBomb', 8);
    const oldIds = fillHeld(state);
    state.gold = 17;
    const pending = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant());
    expect(pending.error).toBeUndefined();
    expect(pending.state.phase).toBe('specialOffer');
    expect(pending.state.specialOffer?.pendingItemOfferId).toBe(700);
    expect(pending.state.itemInventory).toEqual(state.itemInventory);
    expect(pending.state.chapterLifecycle[1]?.specialOfferConsumed).not.toBe(true);

    const committed = dispatch(pending.state, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId: 700,
      replacedItemId: oldIds[1] }, constant());
    expect(committed.error).toBeUndefined();
    expect(committed.state.phase).toBe('shop');
    expect(committed.state.gold).toBe(17);
    expect(committed.state.itemInventory.slots.some(item => item?.id === oldIds[1])).toBe(false);
    expect(committed.state.itemInventory.slots[1]).toMatchObject({ type: 'cherryBomb', state: 'held' });
    expect(committed.state.historyV2).toContainEqual(expect.objectContaining({ kind: 'item_lifecycle',
      transition: 'replaced', itemType: 'cherryBomb' }));
  });

  it('cancels replacement losslessly and rejects active or stale replacement identities', () => {
    let state = itemOfferState('rewinder');
    const ids = fillHeld(state);
    state = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant()).state;
    const frozenInventory = structuredClone(state.itemInventory);
    const cancelled = dispatch(state, { type: 'CANCEL_ITEM_REPLACEMENT' }, constant());
    expect(cancelled.error).toBeUndefined();
    expect(cancelled.state.specialOffer?.pendingItemOfferId).toBeNull();
    expect(cancelled.state.itemInventory).toEqual(frozenInventory);

    state = dispatch(cancelled.state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant()).state;
    const active = state.itemInventory.slots[0]!;
    active.state = 'active'; active.type = 'lifeInsurance'; active.active = { kind: 'lifeInsurance' };
    expect(dispatch(state, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId: 700,
      replacedItemId: active.id }, constant()).error).toMatch(/active items cannot/i);
    expect(dispatch(state, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId: 700,
      replacedItemId: Math.max(...ids) + 100 }, constant()).error).toMatch(/changed/i);
  });

  it('does not generate or commit an item offer for an all-active full inventory', () => {
    const state = itemOfferState('refreshment');
    const items = fillHeld(state);
    for (const id of items) {
      const item = state.itemInventory.slots.find(slot => slot?.id === id)!;
      item.type = 'lifeInsurance'; item.state = 'active'; item.active = { kind: 'lifeInsurance' };
    }
    const result = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant());
    expect(result.error).toBe('Every inventory slot holds an active Item. Skip to continue.');
    expect(result.state.itemInventory).toEqual(state.itemInventory);
  });

  it('persists frozen offers and pending replacement without rerolling on refresh', () => {
    let state = itemOfferState('infernoLure',14);
    fillHeld(state);
    state = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant()).state;
    const storage = new MemoryStorage();
    expect(savePersistedRun(storage, state)).toBe(true);
    const loaded = loadPersistedRun(storage, state.seed)!;
    expect(loaded.specialOffer).toEqual(state.specialOffer);
    expect(loaded.itemInventory).toEqual(state.itemInventory);
    const replacementId = loaded.itemInventory.slots.find(item => item?.state === 'held')!.id;
    const committed = dispatch(loaded, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId: 700,
      replacedItemId: replacementId }, constant()).state;
    const afterStorage = new MemoryStorage();
    savePersistedRun(afterStorage, committed);
    expect(loadPersistedRun(afterStorage, committed.seed)!.itemInventory.slots
      .filter(item => item?.type === 'infernoLure')).toHaveLength(1);
  });
});

describe('Item Stockpile and Bigger Backpack', () => {
  it.each([1, 2, 3, 4, 5])('fills exactly %i empty slots while preserving existing items', emptyCount => {
    let state = newRun(`stockpile-${emptyCount}`, constant()).state;
    expandToFive(state);
    const existingCount = 5 - emptyCount;
    const existingIds = fillHeld(state, existingCount);
    state.itemDiscovery = { chapterOneCompleted: true, infernoEncountered: false, curseReceived: false };
    state = dispatch(infernoOffer(state, 'itemStockpile'),
      { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' }, constant(0)).state;
    expect(state.itemInventory.slots.every(Boolean)).toBe(true);
    expect(existingIds.every(id => state.itemInventory.slots.some(item => item?.id === id))).toBe(true);
    expect(state.itemInventory.slots.filter(item => item && !existingIds.includes(item.id))).toHaveLength(emptyCount);
    expect(state.itemInventory.slots.some(item => item?.type === 'infernoLure' || item?.type === 'hexerLure')).toBe(false);
  });

  it('reveals revision 29 storage only after a successful Stockpile installation', () => {
    const state = infernoOffer(newRun('first-stockpile', constant(), { rulesRevision: 29 }).state, 'itemStockpile');
    const action = { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' } as const;
    expect(state.itemInventory.discovered).toBeUndefined();
    expect(dispatch(state, action, sequence(0, 0, 2)).state.itemInventory.discovered).toBeUndefined();
    const result = dispatch(state, action, constant(0));
    expect(result.error).toBeFalsy();
    expect(result.state.itemInventory.slots.every(Boolean)).toBe(true);
    expect(result.state.itemInventory.discovered).toBe(true);
  });

  it('allows duplicate Stockpile items and excludes Stockpile when full', () => {
    let state = newRun('stockpile-duplicates', constant()).state;
    state = dispatch(infernoOffer(state, 'itemStockpile'),
      { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' }, constant(0)).state;
    const types = state.itemInventory.slots.map(item => item?.type);
    expect(new Set(types).size).toBe(1);
    expect(infernoRewardEligible(state, 'itemStockpile')).toBe(false);
    for (let seed = 0; seed < 50; seed++)
      expect(generateInfernoRewardSelection(state, new SeededRng(seed)).offers).not.toContain('itemStockpile');
  });

  it('generates all Stockpile results before mutation and preserves the claimed result through refresh', () => {
    const initial = infernoOffer(newRun('stockpile-atomic', constant()).state, 'itemStockpile');
    const failed = dispatch(initial, { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' },
      sequence(0, 0, 2));
    expect(failed.state).toMatchObject({ phase: 'error', stats: { resolutionError: expect.stringMatching(/RNG/i) } });
    expect(failed.state.itemInventory).toEqual(initial.itemInventory);

    const claimed = dispatch(initial, { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' },
      new SeededRng(hashSeed('stockpile-claim'))).state;
    const frozen = structuredClone(claimed.itemInventory);
    const storage = new MemoryStorage();
    savePersistedRun(storage, claimed);
    expect(loadPersistedRun(storage, claimed.seed)!.itemInventory).toEqual(frozen);
  });

  it('upgrades Backpack capacity from three to four to five and then excludes it', () => {
    let state = newRun('backpack-progression', constant()).state;
    expect(infernoRewardEligible(state, 'biggerBackpack')).toBe(true);
    state = dispatch(infernoOffer(state, 'biggerBackpack'),
      { type: 'CHOOSE_INFERNO_REWARD', offerId: 'biggerBackpack' }, constant()).state;
    expect(state.itemInventory).toMatchObject({ capacity: 4 });
    expect(state.itemInventory.slots).toHaveLength(4);
    expect(state.roundCheckpoint?.board.itemInventory.capacity).toBe(4);
    expect(infernoRewardEligible(state, 'biggerBackpack')).toBe(true);
    state = dispatch(infernoOffer(state, 'biggerBackpack'),
      { type: 'CHOOSE_INFERNO_REWARD', offerId: 'biggerBackpack' }, constant()).state;
    expect(state.itemInventory).toMatchObject({ capacity: 5 });
    expect(state.itemInventory.slots).toHaveLength(5);
    expect(state.roundCheckpoint?.board.itemInventory.capacity).toBe(5);
    expect(infernoRewardEligible(state, 'biggerBackpack')).toBe(false);
    expect(state.infernoRewards.claimedOfferIds.filter(id => id === 'biggerBackpack')).toHaveLength(2);
  });

  it('keeps repeatable reward eligibility dynamic and both rewards Uncommon', () => {
    const state = newRun('repeatable-rewards', constant()).state;
    state.infernoRewards.claimedOfferIds.push('itemStockpile', 'biggerBackpack');
    expect(infernoRewardEligible(state, 'itemStockpile')).toBe(true);
    expect(infernoRewardEligible(state, 'biggerBackpack')).toBe(true);
    expect(INFERNO_REWARD_OFFERS.itemStockpile).toMatchObject({ rarity: 'uncommon', category: 'item' });
    expect(INFERNO_REWARD_OFFERS.biggerBackpack).toMatchObject({ rarity: 'uncommon', category: 'upgrade' });
  });
});

describe('discovery integration and Phase 1 continuity', () => {
  it('unlocks Firewood only after the Chapter 1 Boss clear', () => {
    const state = newRun('chapter-one-discovery', constant()).state;
    expect(eligibleItemTypes(state)).not.toContain('firewood');
    state.round = 6;
    state.boss = { type: 'capitalReturn' };
    state.score = state.target;
    new Resolver(state, constant()).evaluate();
    expect(state.itemDiscovery.chapterOneCompleted).toBe(true);
    expect(eligibleItemTypes(state)).toContain('firewood');
  });

  it('unlocks both Manifestation and Affliction Curse discovery at the core encounter commit', () => {
    const manifestation = newRun('manifestation-discovery', constant(), {rulesRevision:10}).state;
    manifestation.hexer.activated = true;
    manifestation.hexer.cooldownRemaining = 0;
    manifestation.hexer.accumulatedBaseChanceBps = 10_000;
    manifestation.hexer.lastProcessedRoundKey = null;
    manifestation.roundPlayCount = 0;
    manifestation.diceInventory.storage[0] = manifestation.diceInventory.roster.at(-1)!;
    manifestation.diceInventory.roster[manifestation.diceInventory.roster.length - 1] = null;
    syncActiveDiceProjection(manifestation);
    expect(processHexerRound(manifestation, constant(0), false).encounter?.kind).toBe('manifestation');
    expect(manifestation.itemDiscovery.curseReceived).toBe(true);

    const affliction = newRun('affliction-discovery', constant(), {rulesRevision:10}).state;
    affliction.hexer.activated = true;
    affliction.hexer.cooldownRemaining = 0;
    affliction.hexer.accumulatedBaseChanceBps = 10_000;
    affliction.hexer.lastProcessedRoundKey = null;
    affliction.roundPlayCount = 0;
    for (let index = 0; index < affliction.diceInventory.storage.length; index++) {
      const die = createCollectibleDie(affliction.diceInventory.nextDieId++, 'normal');
      die.effects = [createDieEffect(die.id, 'bonus')];
      affliction.diceInventory.instances[die.id] = die;
      affliction.diceInventory.storage[index] = die.id;
    }
    expect(processHexerRound(affliction, constant(0), false).encounter?.kind).toBe('affliction');
    expect(affliction.itemDiscovery.curseReceived).toBe(true);
  });

  it('persists discovery and acquired held items through save-load and checkpoint restoration', () => {
    const state = newRun('discovery-restoration', constant()).state;
    state.itemDiscovery = { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true };
    acquireItem(state, 'firewood');
    new Resolver(state, constant()).startRound(true);
    state.target = 1_000_000n;
    state.consumed = availableHandIds(state);
    state.manualRerollsRemaining = 0;
    new Resolver(state, constant(.99)).evaluate();
    expect(state.phase).toBe('shop');
    expect(state.itemDiscovery).toEqual({ chapterOneCompleted: true, infernoEncountered: true, curseReceived: true });
    expect(state.itemInventory.slots.some(item => item?.type === 'firewood')).toBe(true);
    const storage = new MemoryStorage();
    savePersistedRun(storage, state);
    const loaded = loadPersistedRun(storage, state.seed)!;
    expect(loaded.itemDiscovery).toEqual(state.itemDiscovery);
    expect(loaded.itemInventory).toEqual(state.itemInventory);
  });
});
