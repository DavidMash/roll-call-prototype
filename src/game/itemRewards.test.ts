import { describe, expect, it } from 'vitest';
import { dispatch, newRun, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { grantItem, ITEMS, itemSellValue } from './items';
import { itemRewardScope, remainingItemSelections } from './itemRewards';
import { loadPersistedRun, RUN_STORAGE_KEY, savePersistedRun } from './persistence';
import { renderRunHistoryV2Event } from './runHistoryV2Renderer';
import { specialOfferIdentity } from './specialOfferRepetition';
import type { Action, GameState, ItemRewardRequest } from './types';

type Allowance = ItemRewardRequest['allowance'];
const request = (allowance: Allowance): ItemRewardRequest => ({
  source: 'quest', heading: 'QUEST REWARDS', allowance, continuation: 'openShop',
});
function opened(allowance: Allowance, seed = 'reward-session') {
  const state = newRun(seed).state;
  new Resolver(state).openItemReward(request(allowance));
  return state;
}
const scope = (state: GameState) => itemRewardScope(state.specialOffer!);
const take = (state: GameState, index: number): Action => ({
  type: 'CHOOSE_SPECIAL_OFFER', scope: scope(state), offerId: state.specialOffer!.offers[index].id,
});
const skip = (state: GameState): Action => ({ type: 'SKIP_SPECIAL_OFFER', scope: scope(state) });
function act(state: GameState, action: Action) {
  const next = dispatch(state, action);
  expect(next.error ?? next.state.stats.resolutionError).toBeFalsy();
  return next.state;
}
function rejected(state: GameState, action: Action) {
  const result = dispatch(state, action);
  expect(result.error).toBeTruthy();
  expect(normalizeGameState(result.state)).toEqual(normalizeGameState(state));
  expect(result.state.actionJournal).toEqual(state.actionJournal);
  expect(result.state.historyV2).toEqual(state.historyV2);
  expect(result.events).toHaveLength(0);
  expect(result.ledgerChunk.events).toHaveLength(0);
}
function reload(state: GameState, version?: number) {
  const memory = new Map<string, string>();
  const storage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); } };
  expect(savePersistedRun(storage, state)).toBe(true);
  if (version) {
    const saved = JSON.parse(memory.get(RUN_STORAGE_KEY)!);
    storage.setItem(RUN_STORAGE_KEY, JSON.stringify({ ...saved, version }));
  }
  const restored = loadPersistedRun(storage, state.seed);
  expect(restored).toBeTruthy();
  return restored!;
}
const completions = (state: GameState) => state.historyV2.filter(event => event.kind === 'shop_transaction'
  && event.transaction.type === 'item_reward_completed');

describe('shared Item reward sessions', () => {
  it('preserves Phase 1 Mini-Boss seeded draws, IDs and cooldowns, including discovery gates', () => {
    for (let index = 0; index < 32; index++) {
      const states = ([3, 4] as const).map(revision => {
        const state = newRun('reward-compat-' + index, undefined, { rulesRevision: revision }).state;
        state.round = 3;
        state.itemDiscovery.chapterOneCompleted = index % 2 === 1;
        state.itemDiscovery.infernoEncountered = index % 3 === 0;
        state.itemDiscovery.curseReceived = index % 4 === 0;
        new Resolver(state).openSpecialOffer();
        return state;
      });
      const [before, current] = states;
      expect(current.specialOffer!.reward).toMatchObject({ allowance: 1, source: 'specialOffer' });
      expect(current.specialOffer!.offers).toEqual(before.specialOffer!.offers);
      expect(current.specialOfferRepetition).toEqual(before.specialOfferRepetition);
      const savedOld = reload(before, 41);
      const old = act(savedOld, { type: 'CHOOSE_SPECIAL_OFFER', offerId: savedOld.specialOffer!.offers[0].id });
      const result = act(current, take(current, 0));
      expect(result.itemInventory).toEqual(old.itemInventory);
      expect(result.phase).toBe('shop');
      expect(result.chapterLifecycle[1]?.specialOfferConsumed).toBe(true);
      expect(result.specialOfferRepetition).toEqual(old.specialOfferRepetition);
    }
  });

  it('draws three identical families and rarities across allowances and never regenerates an open session', () => {
    const [one, two, three] = ([1, 2, 3] as const).map(n => opened(n));
    expect(one.specialOffer!.offers).toEqual(two.specialOffer!.offers);
    expect(two.specialOffer!.offers).toEqual(three.specialOffer!.offers);
    expect(new Set(three.specialOffer!.offers.map(specialOfferIdentity)).size).toBe(3);
    const resolver = new Resolver(two);
    expect(() => resolver.openItemReward(request(3))).toThrow(/open reward/i);
    expect(() => resolver.freshSpecialOffers()).toThrow(/frozen/i);
    expect(two.specialOfferRepetition.screenOrdinal).toBe(1);
  });

  it.each([
    [1, [2]], [2, [2, 0]], [2, [1, 2]], [3, [1, 0, 2]], [3, [2, 1, 0]],
  ] as const)('settles %i selections in order %j and resumes from every partial claim', (allowance, order) => {
    let state = opened(allowance);
    const offers = structuredClone(state.specialOffer!.offers);
    const actions: Action[] = [];
    const nextOfferId = state.nextOfferId;
    const randomState = structuredClone(state.randomState);
    for (const index of order) {
      state = reload(state);
      expect(state.specialOffer!.offers).toEqual(offers);
      expect(remainingItemSelections(state.specialOffer!)).toBe(allowance - actions.length);
      const command = take(state, index);
      state = act(state, command);
      actions.push(command);
      rejected(state, command);
      const acquired = state.itemInventory.slots[actions.length - 1]!;
      expect(acquired).toMatchObject({ type: offers[index].type === 'item' ? offers[index].itemType : '', state: 'held', active: null });
      if (actions.length < allowance) {
        expect(state.nextOfferId).toBe(nextOfferId);
        expect(state.randomState).toEqual(randomState);
        expect(state.specialOffer!.reward!.claimedOfferIds).toEqual(order.slice(0, actions.length).map(i => offers[i].id));
        rejected(state, take(state, index));
        expect(completions(state)).toHaveLength(0);
      }
    }
    expect(state.specialOffer).toBeNull();
    expect(state.phase).toBe('shop');
    expect(completions(state)).toHaveLength(1);
    expect(state.historyV2.filter(e => e.kind === 'shop_visit_started')).toHaveLength(1);
    expect(state.chapterLifecycle[1]?.specialOfferConsumed).toBeFalsy();
    expect(renderRunHistoryV2Event(completions(state)[0])).toContain(`QUEST REWARD COMPLETE · Screen 1 · ${allowance} taken`);
    expect(state.specialOfferRepetition.screenOrdinal).toBe(1);
    expect(state.specialOfferRepetition.recentAccepted).toHaveLength(allowance);
    const replayed = actions.reduce(act, opened(allowance));
    expect(replayed.itemInventory).toEqual(state.itemInventory);
    expect(replayed.specialOfferRepetition).toEqual(state.specialOfferRepetition);
    expect(replayed.historyV2).toEqual(state.historyV2);
  });

  it('charges replacement only on commit, even when replacing an Item taken earlier on the same screen', () => {
    let state = opened(3);
    grantItem(state, 'rewinder');
    const active = grantItem(state, 'playbook');
    active.state = 'active'; active.active = { kind: 'playbook' };
    const offers = state.specialOffer!.offers;
    state = act(state, take(state, 0));
    const earlier = state.itemInventory.slots[2]!;
    const goldBefore = state.gold;
    const openReplacement = take(state, 1);
    state = act(state, openReplacement);
    state = reload(state);
    const confirm = (): Action => ({ type: 'CONFIRM_ITEM_REPLACEMENT', scope: scope(state),
      offerId: offers[1].id, replacedItemId: earlier.id });
    rejected(state, { ...confirm(), replacedItemId: active.id } as Action);
    const staleConfirm = confirm();
    const cancel: Action = { type: 'CANCEL_ITEM_REPLACEMENT', scope: scope(state) };
    state = act(state, cancel);
    expect(state.specialOffer!.offers).toEqual(offers);
    expect(remainingItemSelections(state.specialOffer!)).toBe(2);
    expect(state.itemInventory.slots[2]).toEqual(earlier);
    expect(state.gold).toBe(goldBefore);
    state = act(state, take(state, 1));
    rejected(state, staleConfirm);
    rejected(state, cancel);
    state = act(state, confirm());
    expect(state.specialOffer!.reward!.claimedOfferIds).toEqual([offers[0].id, offers[1].id]);
    expect(state.itemInventory.slots[2]!.id).not.toBe(earlier.id);
    expect(state.gold).toBe(goldBefore + itemSellValue(ITEMS[earlier.type]));
    rejected(state, take(state, 0));
    const held = structuredClone(state.itemInventory);
    state = act(state, skip(state));
    expect(state.itemInventory).toEqual(held);
    expect(completions(state)).toHaveLength(1);
  });

  it.each([0, 1, 2])('skips after %i claims without charging another pick or advancing history twice', count => {
    let state = opened(3);
    const offered = state.specialOffer!.offers.map(specialOfferIdentity);
    const staleSkip = skip(state);
    for (let i = 0; i < count; i++) state = act(state, take(state, i));
    if (count) rejected(state, staleSkip);
    const command = skip(state);
    state = act(state, command);
    rejected(state, command);
    expect(state.itemInventory.slots.filter(Boolean)).toHaveLength(count);
    expect(completions(state)).toHaveLength(1);
    expect(state.specialOfferRepetition.recentAccepted.map(a => a.identity).sort()).toEqual(offered.slice(0, count).sort());
    new Resolver(state).openSpecialOffer();
    rejected(state, staleSkip);
    rejected(state, { type: 'SKIP_SPECIAL_OFFER' });
    rejected(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: state.specialOffer!.offers[0].id });
    expect(state.specialOffer!.screenOrdinal).toBe(2);
    const last = state.historyV2.filter(e => e.kind === 'shop_offers_presented').at(-1)!;
    expect([...last.repetition!.excluded.accepted].sort()).toEqual(offered.slice(0, count).sort());
    expect([...last.repetition!.excluded.unselected].sort()).toEqual(offered.slice(count).sort());
    expect(state.specialOffer!.offers.map(specialOfferIdentity).every(id => !offered.includes(id))).toBe(true);
  });

  it('keeps every active slot protected and lets the player skip', () => {
    let state = opened(2);
    for (let i = 0; i < 3; i++) {
      const item = grantItem(state, 'playbook');
      item.state = 'active'; item.active = { kind: 'playbook' };
    }
    for (let index = 0; index < 3; index++) rejected(state, take(state, index));
    state = act(state, skip(state));
    expect(state.itemInventory.slots.filter(item => item?.state === 'active')).toHaveLength(3);
    expect(state.specialOfferRepetition.recentAccepted).toEqual([]);
  });

  it('keeps both accepted families out for three experienced screens across sources', () => {
    let state = opened(2);
    const first = state.specialOffer!.offers;
    const accepted = [first[0], first[2]].map(specialOfferIdentity);
    state = act(state, take(state, 0));
    state = act(state, take(state, 2));
    for (let screen = 2; screen <= 5; screen++) {
      if (screen === 2) new Resolver(state).openSpecialOffer();
      else new Resolver(state).openItemReward(request(3));
      const shown = state.historyV2.filter(e => e.kind === 'shop_offers_presented').at(-1)!;
      expect(shown.repetition!.screenOrdinal).toBe(screen);
      if (screen <= 4) {
        expect(shown.repetition!.excluded.accepted).toEqual([...accepted].sort());
        for (const family of accepted) expect(state.specialOffer!.offers.map(specialOfferIdentity)).not.toContain(family);
      } else expect(shown.repetition!.excluded.accepted).toEqual([]);
      if (screen === 2) expect(shown.repetition!.excluded.unselected).toEqual([specialOfferIdentity(first[1])]);
      state = act(state, skip(state));
    }
  });

  it('keeps settled Items and shared screen memory across a Time Machine rewind and attempt rollback', () => {
    let state = newRun('reward-rewind',undefined,{rulesRevision:17}).state;
    state.round = 11;
    new Resolver(state).openShop();
    const machine = grantItem(state, 'timeMachine');
    new Resolver(state).openItemReward({ ...request(2), continuation: 'resumeShop' });
    const stale = skip(state);
    state = act(state, take(state, 2));
    state = act(state, take(state, 0));
    const memory = structuredClone(state.specialOfferRepetition);
    const held = structuredClone(state.itemInventory.slots.slice(1));
    state = act(state, { type: 'ACTIVATE_ITEM', itemId: machine.id });
    expect(state.round).toBe(7);
    expect(state.itemInventory.slots.slice(1)).toEqual(held);
    const rope = grantItem(state, 'escapeRope');
    state = act(state, { type: 'ACTIVATE_ITEM', itemId: rope.id });
    expect(state.itemInventory.slots.slice(1)).toEqual(held);
    expect(state.specialOfferRepetition).toEqual(memory);
    expect(completions(state)).toHaveLength(1);
    new Resolver(state).openItemReward(request(1));
    rejected(state, stale);
    expect(state.specialOffer!.screenOrdinal).toBe(2);
  });

  it('resumes a version 41 pending Mini-Boss replacement using its recorded Phase 1 commands', () => {
    let state = newRun('pending-replacement-v41', undefined, { rulesRevision: 3 }).state;
    state.round = 3;
    for (const type of ['refreshment', 'escapeRope', 'whistle'] as const) grantItem(state, type);
    new Resolver(state).openSpecialOffer();
    const screen = state.specialOffer!;
    const offerId = screen.offers[2].id;
    state = act(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId });
    state = reload(state, 41);
    expect(state.specialOffer!.offers).toEqual(screen.offers);
    expect(state.specialOffer!.pendingItemOfferId).toBe(offerId);
    expect(state.specialOffer!.reward).toBeUndefined();
    state = act(state, { type: 'CONFIRM_ITEM_REPLACEMENT', offerId, replacedItemId: state.itemInventory.slots[1]!.id });
    expect(state.phase).toBe('shop');
    expect(state.specialOfferRepetition.recentAccepted).toEqual([{ screenOrdinal: 1, identity: specialOfferIdentity(screen.offers[2]) }]);
    expect(state.itemInventory.slots[1]).toMatchObject({ state: 'held', type: screen.offers[2].type === 'item' && screen.offers[2].itemType });
  });

  it('rejects an inconsistent saved session instead of reopening a previously claimed card', () => {
    const initial = opened(2);
    const partial = act(initial, take(initial, 0));
    const screen = partial.specialOffer!;
    screen.reward!.claimedOfferIds.push(screen.reward!.claimedOfferIds[0]);
    expect(() => normalizeGameState(partial)).toThrow(/invalid saved Item reward/i);
  });
});
