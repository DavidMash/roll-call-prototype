import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { grantItem } from './items';
import { generateInfernoRewardSelection } from './infernoRewards';
import { availableHandIds } from './hands';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { captureRollbackState, restoreRollbackState } from './rollback';
import { hashSeed, SeededRng } from './rng';
import { summarizeRunHistoryV2 } from './runHistoryV2Summary';
import {
  commitSpecialOfferAcceptance, commitSpecialOfferPresentation, itemOfferIdentity, ordinaryOfferIdentity,
  planSpecialOfferRepetition, specialOfferIdentity, SPECIAL_OFFER_REPETITION_COOLDOWNS,
} from './specialOfferRepetition';
import type { GameState, ItemType, RandomSource, SpecialOffer, SpecialOfferType } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });
const ordinary = (id: number, type: SpecialOfferType): SpecialOffer => ({ id, type });
const item = (id: number, itemType: ItemType): SpecialOffer => ({ id, type: 'item', itemType });

function commitScreen(state: GameState, offers: SpecialOffer[]): void {
  const ordinal = state.specialOfferRepetition.screenOrdinal + 1;
  state.specialOffer = { offers, acquired: false, pendingItemOfferId: null, screenOrdinal: ordinal };
  commitSpecialOfferPresentation(state, ordinal, offers);
}

describe('Special Offer repetition protection', () => {
  it('centralizes the accepted and unselected screen cooldowns', () => {
    expect(SPECIAL_OFFER_REPETITION_COOLDOWNS).toEqual({ acceptedScreens: 3, unselectedScreens: 1 });
  });

  it('excludes an accepted identity for exactly the next three experienced screens', () => {
    const state = newRun('accepted-cooldown', constant()).state;
    commitScreen(state, [ordinary(1, 'teamTraining'), ordinary(2, 'carePackage'), ordinary(3, 'greatFairy')]);
    commitSpecialOfferAcceptance(state, state.specialOffer!.offers[0]);
    const pool: SpecialOfferType[] = ['teamTraining', 'carePackage', 'greatFairy', 'focus', 'onTheHouse'];
    for (let ordinal = 2; ordinal <= 4; ordinal++) {
      const plan = planSpecialOfferRepetition(state, pool, [], 1, 0);
      expect(plan.ordinaryCandidates).not.toContain('teamTraining');
      commitScreen(state, [ordinary(ordinal * 10, ordinal % 2 ? 'focus' : 'onTheHouse')]);
    }
    expect(planSpecialOfferRepetition(state, pool, [], 1, 0).ordinaryCandidates).toContain('teamTraining');
  });

  it('excludes every unselected identity only from the immediately following screen', () => {
    const state = newRun('unselected-cooldown', constant()).state;
    commitScreen(state, [ordinary(1, 'teamTraining'), ordinary(2, 'carePackage'), item(3, 'refreshment')]);
    commitSpecialOfferAcceptance(state, state.specialOffer!.offers[0]);
    const first = planSpecialOfferRepetition(state,
      ['teamTraining', 'carePackage', 'greatFairy'], ['refreshment', 'cherryBomb'], 1, 1);
    expect(first.ordinaryCandidates).not.toContain('carePackage');
    expect(first.itemCandidates).not.toContain('refreshment');
    commitScreen(state, [ordinary(4, 'greatFairy'), item(5, 'cherryBomb')]);
    const second = planSpecialOfferRepetition(state,
      ['teamTraining', 'carePackage', 'greatFairy'], ['refreshment', 'cherryBomb'], 1, 1);
    expect(second.ordinaryCandidates).toContain('carePackage');
    expect(second.itemCandidates).toContain('refreshment');
  });

  it('uses canonical namespaces, shares Focus identity across Hands, and keeps item types independent', () => {
    expect(specialOfferIdentity({ id: 1, type: 'focus', hand: 'ones' }))
      .toBe(specialOfferIdentity({ id: 2, type: 'focus', hand: 'pair' }));
    expect(itemOfferIdentity('refreshment')).not.toBe(itemOfferIdentity('cherryBomb'));
    expect(itemOfferIdentity('refreshment')).not.toBe(ordinaryOfferIdentity('focus'));
  });

  it('relaxes all unselected restrictions before accepted restrictions', () => {
    const state = newRun('relax-order', constant()).state;
    state.specialOfferRepetition = {
      screenOrdinal: 4,
      lastPresented: { screenOrdinal: 4, identities: [ordinaryOfferIdentity('focus')] },
      recentAccepted: [{ screenOrdinal: 3, identity: ordinaryOfferIdentity('teamTraining') }],
    };
    const plan = planSpecialOfferRepetition(state, ['focus', 'teamTraining', 'carePackage'], [], 3, 0);
    expect(plan.relaxed.unselected).toEqual([ordinaryOfferIdentity('focus')]);
    expect(plan.relaxed.accepted).toEqual([ordinaryOfferIdentity('teamTraining')]);
    expect(plan.ordinaryCandidates).toEqual(['focus', 'teamTraining', 'carePackage']);
  });

  it('relaxes accepted identities oldest first with deterministic identity ordering', () => {
    const state = newRun('relax-oldest', constant()).state;
    state.specialOfferRepetition = {
      screenOrdinal: 4, lastPresented: null,
      recentAccepted: [
        { screenOrdinal: 3, identity: ordinaryOfferIdentity('carePackage') },
        { screenOrdinal: 2, identity: ordinaryOfferIdentity('teamTraining') },
        { screenOrdinal: 4, identity: ordinaryOfferIdentity('focus') },
      ],
    };
    const plan = planSpecialOfferRepetition(state,
      ['teamTraining', 'carePackage', 'focus', 'greatFairy'], [], 3, 0);
    expect(plan.relaxed.accepted).toEqual([
      ordinaryOfferIdentity('teamTraining'), ordinaryOfferIdentity('carePackage'),
    ]);
    expect(plan.ordinaryCandidates).toEqual(['teamTraining', 'carePackage', 'greatFairy']);
  });

  it('never expands the legitimate discovery or gameplay eligibility pools during fallback', () => {
    const state = newRun('fundamental-eligibility', constant()).state;
    state.specialOfferRepetition = { screenOrdinal: 1, lastPresented: null, recentAccepted: [
      { screenOrdinal: 1, identity: ordinaryOfferIdentity('greatFairy') },
      { screenOrdinal: 1, identity: itemOfferIdentity('refreshment') },
    ] };
    const plan = planSpecialOfferRepetition(state, ['greatFairy'], ['refreshment'], 1, 1);
    expect(plan.ordinaryCandidates).toEqual(['greatFairy']);
    expect(plan.itemCandidates).toEqual(['refreshment']);
    expect(plan.ordinaryCandidates).not.toContain('fireKeeper');
    expect(plan.itemCandidates).not.toContain('firewood');
  });

  it('generates deterministic duplicate-free screens and records V2 diagnostics', () => {
    const generate = () => {
      const state = newRun('deterministic-repetition', constant()).state;
      state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
      new Resolver(state, new SeededRng(hashSeed('deterministic-repetition-screen'))).freshSpecialOffers();
      return state;
    };
    const first = generate();
    const second = generate();
    expect(second.specialOffer).toEqual(first.specialOffer);
    const identities = first.specialOffer!.offers.map(specialOfferIdentity);
    expect(new Set(identities).size).toBe(3);
    expect(first.specialOfferRepetition.screenOrdinal).toBe(1);
    expect(first.historyV2).toContainEqual(expect.objectContaining({ kind: 'shop_offers_presented',
      pool: 'special_offer', repetition: expect.objectContaining({ screenOrdinal: 1 }) }));
  });

  it('starts new runs empty and persists a frozen screen without duplicate progression', () => {
    const state = newRun('persist-repetition', constant()).state;
    expect(state.specialOfferRepetition).toEqual({ screenOrdinal: 0, lastPresented: null, recentAccepted: [] });
    state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(state, new SeededRng(123)).freshSpecialOffers();
    const frozen = structuredClone(state.specialOffer);
    const events = state.historyV2.filter(event => event.kind === 'shop_offers_presented' && event.pool === 'special_offer').length;
    const memory = new Map<string, string>();
    const storage = { getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); } };
    expect(savePersistedRun(storage, state)).toBe(true);
    const loaded = loadPersistedRun(storage, state.seed)!;
    expect(loaded.specialOffer).toEqual(frozen);
    expect(loaded.specialOfferRepetition).toEqual(state.specialOfferRepetition);
    expect(loaded.historyV2.filter(event => event.kind === 'shop_offers_presented'
      && event.pool === 'special_offer')).toHaveLength(events);
  });

  it('does not rewind experienced progression when a Round checkpoint restores', () => {
    const state = newRun('rollback-repetition', constant()).state;
    const checkpoint = captureRollbackState(state);
    commitScreen(state, [ordinary(1, 'teamTraining')]);
    commitSpecialOfferAcceptance(state, state.specialOffer!.offers[0]);
    const experienced = structuredClone(state.specialOfferRepetition);
    restoreRollbackState(state, checkpoint);
    expect(state.specialOfferRepetition).toEqual(experienced);
  });

  it('preserves experienced restrictions through an authoritative Bust restoration', () => {
    const state = newRun('bust-repetition', constant()).state;
    state.specialOfferRepetition = { screenOrdinal: 2,
      lastPresented: { screenOrdinal: 2, identities: [ordinaryOfferIdentity('carePackage')] },
      recentAccepted: [{ screenOrdinal: 1, identity: ordinaryOfferIdentity('teamTraining') }] };
    const experienced = structuredClone(state.specialOfferRepetition);
    state.target = 1_000_000n;
    state.consumed = [...availableHandIds(state)];
    state.scorecardCycleConsumed = [...state.consumed];
    state.manualRerollsRemaining = 0;
    new Resolver(state, constant(.99)).evaluate();
    expect(state.phase).toBe('shop');
    expect(state.lives).toBe(2);
    expect(state.specialOfferRepetition).toEqual(experienced);
  });

  it('counts replacement only after successful confirmation and leaves Stockpile unrelated', () => {
    let state = newRun('replacement-acceptance', constant()).state;
    state.phase = 'specialOffer'; state.round = 3; state.shop = null;
    for (let index = 0; index < state.itemInventory.capacity; index++) grantItem(state, 'emergencyPack');
    commitScreen(state, [item(700, 'refreshment')]);
    state = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant()).state;
    state = dispatch(state, { type: 'CANCEL_ITEM_REPLACEMENT' }, constant()).state;
    expect(state.specialOfferRepetition.recentAccepted).toEqual([]);
    state = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 700 }, constant()).state;
    const replacedItemId = state.itemInventory.slots[0]!.id;
    state = dispatch(state, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId: 700, replacedItemId }, constant()).state;
    expect(state.specialOfferRepetition.recentAccepted).toContainEqual({ screenOrdinal: 1,
      identity: itemOfferIdentity('refreshment') });
    expect(state.historyV2.filter(event => event.kind === 'shop_transaction'
      && event.transaction.type === 'special_offer_selected')).toHaveLength(1);
  });

  it('preserves progression through Time Travel and Escape Rope retreat', () => {
    let travel = newRun('time-travel-repetition', constant()).state;
    travel.phase = 'specialOffer'; travel.round = 6; travel.shop = null;
    commitScreen(travel, [ordinary(800, 'timeTravel')]);
    travel = dispatch(travel, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 800 }, constant(.4)).state;
    expect(travel.specialOfferRepetition).toMatchObject({ screenOrdinal: 1,
      recentAccepted: [{ screenOrdinal: 1, identity: ordinaryOfferIdentity('timeTravel') }] });
    travel.phase = 'specialOffer'; travel.shop = null;
    travel.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(travel, new SeededRng(801)).freshSpecialOffers();
    expect(travel.specialOfferRepetition.screenOrdinal).toBe(2);

    let retreat = newRun('retreat-repetition', constant()).state;
    const rope = grantItem(retreat, 'escapeRope');
    retreat.specialOfferRepetition = structuredClone(travel.specialOfferRepetition);
    retreat = dispatch(retreat, { type: 'ACTIVATE_ITEM', itemId: rope.id }, constant()).state;
    expect(retreat.phase).toBe('shop');
    expect(retreat.specialOfferRepetition).toEqual(travel.specialOfferRepetition);
  });

  it('keeps Item Stockpile and Inferno reward generation outside repetition history', () => {
    let state = newRun('stockpile-unaffected', constant()).state;
    commitScreen(state, [ordinary(1, 'teamTraining')]);
    commitSpecialOfferAcceptance(state, state.specialOffer!.offers[0]);
    const repetition = structuredClone(state.specialOfferRepetition);
    const first = generateInfernoRewardSelection(state, new SeededRng(919));
    const second = generateInfernoRewardSelection(state, new SeededRng(919));
    expect(second).toEqual(first);
    state.phase = 'infernoReward'; state.specialOffer = null;
    state.infernoRewards.pending = { screenNumber: ++state.infernoRewards.screenCount,
      offers: ['itemStockpile'], recycledOfferIds: [], makeRoomOfferId: null, claimCount: 1, claimedOnScreen: [] };
    state = dispatch(state, { type: 'CHOOSE_INFERNO_REWARD', offerId: 'itemStockpile' }, constant()).state;
    expect(state.specialOfferRepetition).toEqual(repetition);
    expect(state.specialOfferRepetition.recentAccepted).toHaveLength(1);
  });

  it('derives experienced presentation, acceptance, overlap, and fallback diagnostics in Run History V2', () => {
    let state = newRun('history-repetition', constant()).state;
    state.phase = 'specialOffer'; state.shop = null;
    state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(state, new SeededRng(55)).freshSpecialOffers();
    const accepted = state.specialOffer.offers[0];
    state = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: accepted.id }, constant(.4)).state;
    state.phase = 'specialOffer'; state.shop = null;
    state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null };
    new Resolver(state, new SeededRng(56)).freshSpecialOffers();
    const audit = summarizeRunHistoryV2(state.historyV2, state).specialOfferRepetition;
    expect(audit.currentScreenOrdinal).toBe(2);
    expect(audit.experienced).toMatchObject({ screens: 2, presented: 6, accepted: 1,
      consecutivePairs: 1, consecutiveOverlap: 0, screensWithOverlap: 0,
      repeatedAcceptedWithinCooldown: 0 });
    expect(audit.experienced.acceptedByIdentity[specialOfferIdentity(accepted)]).toBe(1);
  });
});
