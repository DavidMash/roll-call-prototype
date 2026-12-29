import { describe, expect, it } from 'vitest';
import { liveMerchantFixture } from '../dev/merchant/liveFixture';
import { newRun, dispatch } from './engine';
import { availableHandIds } from './hands';
import { Resolver } from './effects';
import { ensureChapterPlan } from './chapters';
import { grantItem, eligibleItemTypes, ITEMS, itemSellValue } from './items';
import { stockMerchant, merchantPrice, merchantRefreshPrice, type MerchantDecision } from './merchant';
import { loadPersistedRun, savePersistedRun } from './persistence';
import type { GameState } from './types';
const command = (s: GameState, decision: MerchantDecision) => ({
  type: 'MERCHANT' as const,
  chapter: s.merchant!.chapter,
  generation: s.merchant!.generation,
  expectedActionId: s.nextActionId,
  decision,
});
function act(s: GameState, d: MerchantDecision) {
  const r = dispatch(s, command(s, d));
  expect(r.error).toBeUndefined();
  return r.state;
}
describe('traveling Merchant', () => {
  it('prices the same shelves by revision and spends exactly the displayed amount', () => {
    const state = liveMerchantFixture(3, 'normal', 23);
    const v = state.merchant!;
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 100; i++) {
      state.seed = 'shelf-' + i;
      stockMerchant(state, v);
      for (const offer of v.offers) {
        const tier = ['common','uncommon','rare','legendary'].indexOf(ITEMS[offer.type].rarity);
        counts[tier]++;
        expect(merchantPrice(offer, 22)).toBe([15,30,45,60][tier]);
        expect(merchantPrice(offer, 23)).toBe([10,20,35,50][tier]);
        expect(merchantPrice({...offer, discount:true}, 22)).toBe([10,20,30,40][tier]);
        const special = { ...offer, discount: true };
        const cost = merchantPrice(special, 23);
        expect(cost).toBe([8,16,28,40][tier]);
        if (counts[tier] === 1) {
          const fixture = structuredClone(state);
          fixture.merchant!.benefits = 2;
          fixture.merchant!.offers[offer.id] = special;
          const buy = { kind: 'buy', offerId: offer.id } as const;
          fixture.gold = cost - 1;
          expect(dispatch(fixture, command(fixture, buy)).error).toBe('Insufficient Gold.');
          fixture.gold++;
          const paid = act(fixture, buy);
          expect(paid.gold).toBe(0);
          expect(paid.stats.goldSpentBySource.merchantPurchase).toBe(cost);
          let json = '';
          const storage = { getItem: () => json, setItem: (_: string, v: string) => { json = v; } };
          expect(savePersistedRun(storage, paid)).toBe(true);
          const restored = loadPersistedRun(storage, paid.seed)!;
          expect(restored.gold).toBe(0);
          expect(dispatch(restored, command(fixture, buy)).error).toBeTruthy();
        }
      }
    }
    expect(counts).toEqual([132,111,47,10]);
    for (const offer of v.offers) {
      state.gold = merchantPrice(offer, 23) - 1;
      const buy = {kind:'buy', offerId:offer.id} as const;
      expect(dispatch(state, command(state, buy)).error).toBeTruthy();
      state.gold++;
      expect(act(state, buy).gold).toBe(0);
    }
  });
  it('plans independently at all three stops and preserves historical schedules', () => {
    const s = newRun('merchant-location', undefined, { rulesRevision: 23 }).state,
      stops = new Set<number>();
    for (let c = 1; c < 60; c++) {
      const p = ensureChapterPlan(s, c);
      stops.add(p.merchantRound! - (c - 1) * 6);
      const old = ensureChapterPlan(newRun(s.seed, undefined, { rulesRevision: 13 }).state, c);
      expect(p).toEqual({ ...old, merchantRound: p.merchantRound });
      expect(old.merchantRound).toBeUndefined();
    }
    expect(stops).toEqual(new Set([3, 4, 5]));
  });
  it('funds a purchase from a held Whistle, rejects duplicates and resumes Camp once', () => {
    const s = liveMerchantFixture(4, 'full', 21),
      o = s.merchant!.offers.find((x) => x.type === 'playbook')!;
    const action = command(s, { kind: 'buy', offerId: o.id, outgoing: s.itemInventory.slots[0]!.id });
    const res = dispatch(s, action);
    expect(res.error).toBeUndefined();
    const next = res.state;
    expect(next.gold).toBe(0);
    expect(next.itemInventory.slots[0]).toMatchObject({ type: 'playbook', state: 'held' });
    expect(next.quests?.favor.merchant).toBe(1);
    expect(next.stats.goldSpentBySource.merchantPurchase).toBe(45);
    expect(dispatch(next, action).error).toBeTruthy();
    const camp = act(next, { kind: 'leave' });
    expect(camp.phase).toBe('shop');
    expect(new Resolver(camp).openScheduledMerchant()).toBe(false);
  });
  describe.each([21, 23] as const)('revision %i', revision => {
    it.each(['normal', 'friendly', 'special', 'premium'])('freezes benefits and stock for %s', (fixture) => {
      let s = liveMerchantFixture(3, fixture, revision);
      const initial = s.merchant!,
        allowed = eligibleItemTypes(s, true);
      expect(initial.offers).toHaveLength(3);
      expect(
        initial.offers.every(
          (o) => allowed.includes(o.type) && merchantPrice(o, revision) > itemSellValue(ITEMS[o.type]),
        ),
      ).toBe(true);
      const special = initial.offers.filter((o) => o.discount);
      expect(special.length).toBe(Number(initial.benefits >= 2));
      if (initial.benefits === 3) expect(['rare', 'legendary']).toContain(ITEMS[special[0].type].rarity);
      const start = s.gold;
      for (const o of initial.offers) s = act(s, { kind: 'buy', offerId: o.id });
      expect(s.gold).toBe(start - initial.offers.reduce((n, o) => n + merchantPrice(o, revision), 0));
      expect(s.quests!.favor.merchant).toBe(Math.min(3, initial.benefits + 1));
      const oldGold = s.gold;
      s = act(s, { kind: 'refresh' });
      expect(s.gold).toBe(oldGold - (initial.benefits ? 0 : 5));
      expect(merchantRefreshPrice(s.merchant!)).toBe(initial.benefits ? 5 : 10);
      expect(
        s.merchant!.offers.every(
          (o) => !o.discount && !o.sold && !initial.offers.some((old) => old.type === o.type),
        ),
      ).toBe(true);
      let raw = '';
      savePersistedRun(
        {
          setItem: (_, v) => {
            raw = v;
          },
          getItem: () => raw,
        },
        s,
      );
      const restored = loadPersistedRun({ getItem: () => raw, setItem: () => {} }, s.seed)!;
      expect(restored.merchant).toEqual(s.merchant);
      expect(restored.gold).toBe(s.gold);
    });
  });
  it('protects active slots and enforces the buying window', () => {
    const s = liveMerchantFixture(5, 'active');
    expect(
      dispatch(s, command(s, { kind: 'buy', offerId: 0, outgoing: s.itemInventory.slots[0]!.id })).error,
    ).toBeTruthy();
    expect(act(s, { kind: 'leave' }).quests!.favor.merchant).toBe(0);
    expect(dispatch(s, { type: 'REROLL_OFFERS' }).error).toBeTruthy();
  });
});

it('preserves a completed visit and its trade through Time Machine and retreat recovery', () => {
  let s = liveMerchantFixture(4, 'normal', 17);
  const machine = grantItem(s, 'timeMachine');
  s = act(s, { kind: 'buy', offerId: 0 });
  s = act(s, { kind: 'leave' });
  const wallet = s.gold,
    favor = s.quests!.favor.merchant;
  const rewind = dispatch(s, { type: 'ACTIVATE_ITEM', itemId: machine.id });
  expect(rewind.error).toBeUndefined();
  expect(rewind.state.round).toBe(1);
  expect(rewind.state.merchant).toEqual(s.merchant);
  expect(rewind.state.gold).toBe(wallet);
  expect(rewind.state.itemInventory.slots.filter(Boolean)).toHaveLength(1);
  rewind.state.consumed = [...availableHandIds(rewind.state)];
  const retry = dispatch(rewind.state, { type: 'RETREAT' });
  expect(retry.error).toBeUndefined();
  expect(retry.state.merchant).toEqual(s.merchant);
  expect(retry.state.quests!.favor.merchant).toBe(favor);
  retry.state.round = 4;
  expect(new Resolver(retry.state).openScheduledMerchant()).toBe(false);
});
it('keeps Merchant and Camp refreshes independent and rejects an expired shelf', () => {
  let s = liveMerchantFixture(5, 'friendly');
  const buy = command(s, { kind: 'buy', offerId: 0 });
  const memory = structuredClone(s.specialOfferRepetition);
  for (const cost of [0, 5, 10, 15]) {
    const wallet = s.gold;
    s = act(s, { kind: 'refresh' });
    expect(s.gold).toBe(wallet - cost);
  }
  expect(dispatch(s, buy).error).toBeTruthy();
  expect(s.specialOfferRepetition).toEqual(memory);
  s = act(s, { kind: 'leave' });
  expect(s.shop?.offerRerolls).toBe(0);
  expect(s.quests!.favor.merchant).toBe(1);
});

it('carries purchase exclusions, Favor and a fresh paid ladder into the next Chapter', () => {
  let state = liveMerchantFixture(5, 'normal');
  const offer = state.merchant!.offers[0];
  state = act(state, {kind:'buy',offerId:offer.id});
  state = act(state, {kind:'refresh'});
  expect(state.merchant!.paid).toBe(1);
  state = act(state, {kind:'leave'});
  state.round = ensureChapterPlan(state, 2).merchantRound!;
  expect(new Resolver(state).openScheduledMerchant()).toBe(true);
  expect(state.merchant).toMatchObject({chapter:2,benefits:1,paid:0,generation:0,purchases:0});
  for (let shelf=0;shelf<2;shelf++) {
    expect(state.merchant!.offers.map(o=>o.type)).not.toContain(offer.type);
    const wallet=state.gold;
    state=act(state,{kind:'refresh'});
    expect(wallet-state.gold).toBe(shelf===0?0:5);
  }
});
