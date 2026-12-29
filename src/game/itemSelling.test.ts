import { describe, expect, it, vi } from 'vitest';
import { itemSaleStart } from '../dev/characters/itemSaleFixtures';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { itemRewardScope } from './itemRewards';
import { grantItem, ITEMS, ITEM_TYPES, itemActivationError, itemSellValue } from './items';
import { summarizeRunHistoryV2 } from './runHistoryV2Summary';
import { MemoryRunRepository } from './runRepository';
import type { Action, GameState } from './types';

function sale(state: GameState, itemId: number): Action {
  return { type: 'SELL_ITEM', itemId, expectedActionId: state.nextActionId };
}

describe('Item sales', () => {
  it('prices every physical Item using its catalog rarity and supports an independent override', () => {
    const groups = [
      [5, ['emergencyPack', 'rewinder', 'escapeRope', 'discountCard', 'firewood']],
      [10, ['whistle', 'fairyInABottle', 'taxEvasion', 'batteryPack', 'refreshment', 'lifeInsurance']],
      [15, ['playbook', 'silencer', 'littleInferno', 'cherryBomb', 'hotIron', 'andresHammer']],
      [20, ['timeMachine', 'growthHormone', 'cloneMachine']],
    ] as const;
    expect(groups.flatMap(([, types]) => [...types]).sort()).toEqual([...ITEM_TYPES].sort());
    expect(itemSellValue(ITEMS.infernoLure)).toBe(15);
    expect(itemSellValue(ITEMS.hexerLure)).toBe(10); // Historical sale receipts.
    for (const [price, types] of groups) for (const type of types) expect(itemSellValue(ITEMS[type])).toBe(price);
    expect(itemSellValue({ rarity: 'legendary', sellValue: 10 })).toBe(10);
  });

  it.each(['fairyInABottle', 'timeMachine', 'silencer', 'taxEvasion'] as const)('sells a disabled %s once, without activating it', type => {
    const state = newRun('sale-disabled', undefined, { rulesRevision: 23 }).state;
    const copy = grantItem(state, type);
    const duplicate = grantItem(state, type);
    expect(itemActivationError(state, copy.id)).toBeTruthy();
    const action = sale(state, copy.id);
    const result = dispatch(state, action);
    expect(result.error).toBeUndefined();
    expect(result.state.itemInventory.slots).toEqual([null, duplicate, null]);
    expect(result.state.lives).toBe(state.lives);
    expect(result.state.gold - state.gold).toBe(itemSellValue(ITEMS[type]));
    expect(result.state.rngState).toBe(state.rngState);
    const again = dispatch(result.state, action);
    expect(again.error).toBeTruthy();
    expect(again.state.gold).toBe(result.state.gold);
    expect(dispatch(result.state, sale(result.state, copy.id)).error).toBeTruthy();
    expect(dispatch(result.state, sale(state, duplicate.id)).error).toBeTruthy();
    const end = dispatch(result.state, sale(result.state, duplicate.id)).state;
    expect(end.itemInventory.slots.every(slot => slot === null)).toBe(true);
    expect(end.historyV2.filter(event => event.kind === 'item_lifecycle' && event.transition === 'activated')).toHaveLength(0);
  });

  it('records one retained payment through retreat, reload, repository transfer and replay', async () => {
    const start = newRun('sale-retreat', undefined, { rulesRevision: 23 });
    const state = start.state;
    const sold = grantItem(state, 'fairyInABottle');
    const rope = grantItem(state, 'escapeRope');
    const command = sale(state, sold.id);
    const first = dispatch(state, command);
    const retreat: Action = { type: 'ACTIVATE_ITEM', itemId: rope.id };
    const second = dispatch(first.state, retreat);
    expect(second.error).toBeUndefined();
    const repo = new MemoryRunRepository();
    await repo.commit('normal', second.session, [start.ledgerChunk, first.ledgerChunk, second.ledgerChunk]);
    const restored = new MemoryRunRepository();
    await restored.importSnapshot((await repo.exportSnapshot('normal'))!, { replaceExisting: false });
    const final = (await restored.load('normal'))!.session.state;
    expect(final.gold).toBe(state.gold + 10);
    expect(final.itemInventory.slots).toEqual([null, null, null]);
    expect(final.stats.goldBySource.itemSale).toBe(10);
    expect(final.stats.goldBySource.diceSale).toBe(0);
    const replayed = dispatch(dispatch(state, command).state, retreat).state;
    expect(replayed.gold).toBe(final.gold);
    expect(replayed.itemInventory).toEqual(final.itemInventory);
    const summary = summarizeRunHistoryV2(second.state.historyV2, second.state);
    expect(summary.items.canonical.sales).toMatchObject({ count: 1, gold: 10 });
    expect(summary.economy.canonical.goldEarnedBySource.itemSale).toBe(10);
    expect(first.ledgerChunk.events.filter(e => e.kind === 'shop_transaction')).toEqual([
      expect.objectContaining({transaction:{type:'gold_earned', source:'itemSale', amount:10,
        itemSale:{itemId:sold.id,itemType:sold.type,rarity:'uncommon'}}}),
    ]);
  });

  it('includes spendable sale Gold in the Interest basis and excludes it from Round earnings', () => {
    const state = newRun('sale-payout', undefined, { rulesRevision: 23 }).state;
    const bottle = grantItem(state, 'fairyInABottle');
    const after = dispatch(state, sale(state, bottle.id)).state;
    const beforePayout = after.gold;
    after.score = after.target;
    new Resolver(after).evaluate();
    expect(after.roundSummary!.goldBefore).toBe(beforePayout);
    expect(after.roundSummary!.sources.otherGold).toBe(0);
    expect(after.roundSummary!.totalGoldEarned).toBe(after.lastRoundPayout!.totalRoundRewardGold);
    expect(after.lastRoundPayout!.heldGoldSnapshot).toBe(beforePayout);
    expect(after.gold).toBe(beforePayout + after.roundSummary!.totalGoldEarned);
  });

  it('protects an armed copy when selling its neighbor and rejects locked environments', () => {
    const state = itemSaleStart('saleShop').state;
    const armed = state.itemInventory.slots[4]!;
    expect(dispatch(state, sale(state, armed.id)).error).toMatch(/active/i);
    const held = state.itemInventory.slots[2]!;
    expect(held.type).toBe(armed.type);
    const after = dispatch(state, sale(state, held.id)).state;
    expect(after.itemInventory.slots[4]).toEqual(armed);
    expect(after.gold - state.gold).toBe(15);
    new Resolver(state).openItemReward({ source: 'quest', heading: 'Quest', allowance: 2, continuation: 'resumeShop' });
    expect(dispatch(state, sale(state, held.id)).error).toBeTruthy();
    const historical = newRun('issued', undefined, {rulesRevision: 8}).state;
    const legacy = grantItem(historical, 'rewinder');
    expect(dispatch(historical, sale(historical, legacy.id)).error).toBeTruthy();
  });

  it('commits neither half if the destination Shop fails to open, then allows a clean retry', () => {
    const state = itemSaleStart('saleSpecial').state;
    const offerId = state.specialOffer!.offers[0].id;
    const pending = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId, scope: itemRewardScope(state.specialOffer!) }).state;
    const replacedItemId = pending.itemInventory.slots[0]!.id;
    const confirm: Action = { type: 'CONFIRM_ITEM_REPLACEMENT', offerId, replacedItemId, scope: itemRewardScope(pending.specialOffer!) };
    const diagnostic = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const failed = dispatch(pending, confirm, { next() { throw new Error('Destination unavailable'); } });
      expect(failed.error).toContain('Destination unavailable');
      expect(failed.state).toBe(pending);
      expect(failed.ledgerChunk.events).toHaveLength(0);
      expect(failed.state.itemInventory).toEqual(state.itemInventory);
      expect(failed.state.gold).toBe(state.gold);
      expect(failed.state.specialOfferRepetition).toEqual(state.specialOfferRepetition);
      const restored = dispatch(failed.state, confirm);
      expect(restored.error).toBeUndefined();
      expect(restored.state.gold).toBe(state.gold + 10);
      expect(restored.state.phase).toBe('shop');
    } finally { diagnostic.mockRestore(); }
  });

  it('retains the sale on a Bust and prevents taking when every slot is active', () => {
    const state = newRun('sale-bust', undefined, { rulesRevision: 23 }).state;
    const item = grantItem(state, 'taxEvasion');
    const sold = dispatch(state, sale(state, item.id)).state;
    new Resolver(sold).retreat();
    expect(sold.gold).toBe(state.gold + 10);
    expect(sold.itemInventory.slots[0]).toBeNull();
    expect(summarizeRunHistoryV2(sold.historyV2, sold).economy.goldReconciliationDelta).toBe(0);

    const locked = itemSaleStart('saleActive').state;
    const selection = locked.specialOffer!;
    const scope = itemRewardScope(selection);
    const blocked = dispatch(locked, { type: 'CHOOSE_SPECIAL_OFFER', offerId: selection.offers[0].id, scope });
    expect(blocked.error).toMatch(/active/i);
    expect(blocked.state.gold).toBe(locked.gold);
    expect(dispatch(locked, { type: 'SKIP_SPECIAL_OFFER', scope }).state.phase).toBe('shop');
  });

  it('can sell Inferno Stockpile grants and preserves proceeds through Time Machine', () => {
    const start = itemSaleStart('saleStockpile').state;
    const stock = dispatch(start, {type:'CHOOSE_INFERNO_REWARD', offerId:'itemStockpile'});
    expect(stock.error).toBeUndefined();
    expect(stock.state.itemInventory.slots[0]).toEqual(start.itemInventory.slots[0]);
    const item = stock.state.itemInventory.slots[1]!;
    const before = stock.state;
    before.round = 9;
    new Resolver(before).openShop();
    const sold = dispatch(before, sale(before, item.id)).state;
    const timeMachine = grantItem(sold, 'timeMachine');
    const rewind = dispatch(sold, {type:'ACTIVATE_ITEM',itemId:timeMachine.id});
    expect(rewind.error).toBeUndefined();
    expect(rewind.state.round).toBe(7);
    expect(rewind.state.gold).toBe(before.gold + itemSellValue(ITEMS[item.type]));
    expect(rewind.state.itemInventory.slots.some(copy => copy?.id === item.id)).toBe(false);
  });
});
