import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { availableHandIds } from './hands';
import { grantItem, ITEMS } from './items';
import { renderRunSummaryV2 } from './runHistoryV2Export';
import { summarizeRunHistoryV2 } from './runHistoryV2Summary';
import { loadPersistedRun, savePersistedRun } from './persistence';
import type { GameState, ItemType, RandomSource } from './types';

const constant = (value = .1): RandomSource => ({ next: () => value });

class MemoryStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

function use(state: GameState, type: ItemType) {
  const item = grantItem(state, type);
  return dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant()).state;
}

function forceBust(state: GameState): void {
  state.consumed = [...availableHandIds(state)];
  state.scorecardCycleConsumed = [...state.consumed];
  state.manualRerollsRemaining = 0;
  new Resolver(state, constant(.99)).evaluate();
}

describe('Consumables Phase 4 presentation and diagnostics', () => {
  it('consolidates stacked Hot Iron into the authoritative Round Summary without double settlement', () => {
    let state = newRun('phase-4-hot-iron', constant(), { rulesRevision: 23 }).state;
    state.target = 1n;
    state.stats.rounds.at(-1)!.target = 1n;
    state.dice[0].value = 1;
    state = use(state, 'hotIron');
    state = use(state, 'hotIron');
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant());

    expect(result.state.roundSummary?.temper).toMatchObject({ hotIron: 50, total: 50 });
    expect(result.state.stats.temperBySource.hotIron).toBe(50);
    expect(result.events.filter(event => event.type === 'TEMPER_CHANGED'
      && event.temperSource === 'hotIron')).toHaveLength(1);
    expect(result.state.historyV2.filter(event => event.kind === 'temper_changed'
      && event.source === 'hotIron')).toHaveLength(1);
  });

  it('settles Life Insurance after restoration exactly once and exposes the Bust breakdown', () => {
    let state = newRun('phase-4-life-insurance', constant(), { rulesRevision: 23 }).state;
    state = use(state, 'lifeInsurance');
    state.roundPlayCount = 9;
    forceBust(state);

    expect(state.bust).toMatchObject({ lifeInsuranceGold: 90, lifeInsuranceHandPlays: 9 });
    expect(state.gold).toBe(90);
    expect(state.stats.goldBySource.lifeInsurance).toBe(90);
    expect(state.historyV2.filter(event => event.kind === 'shop_transaction'
      && event.transaction.type === 'gold_earned' && event.transaction.source === 'lifeInsurance')).toHaveLength(1);
    const audit = summarizeRunHistoryV2(state.historyV2, state);
    expect(audit.economy.canonical.goldEarnedBySource.lifeInsurance).toBe(90);
    expect(audit.economy.goldReconciles).toBe(true);
    expect(audit.items.canonical.actualGoldEarned).toBe(90);

    const storage = new MemoryStorage();
    expect(savePersistedRun(storage, state)).toBe(true);
    const restored = loadPersistedRun(storage, state.seed)!;
    expect(restored.gold).toBe(90);
    expect(restored.bust?.lifeInsuranceGold).toBe(90);
    const retried = dispatch(restored, { type: 'RETRY_ROUND' }, constant()).state;
    expect(retried.gold).toBe(90);
    expect(retried.historyV2.filter(event => event.kind === 'shop_transaction'
      && event.transaction.type === 'gold_earned' && event.transaction.source === 'lifeInsurance')).toHaveLength(1);
  });

  it('records a zero-payout policy trigger explicitly instead of hiding its conditional result', () => {
    let state = newRun('phase-4-life-insurance-zero', constant(), { rulesRevision: 23 }).state;
    state = use(state, 'lifeInsurance');
    forceBust(state);
    expect(state.bust).toMatchObject({ lifeInsuranceTriggered: true, lifeInsuranceGold: 0,
      lifeInsuranceHandPlays: 0 });
    expect(summarizeRunHistoryV2(state.historyV2, state).items.canonical.conditional.lifeInsurance)
      .toEqual({ successful: 1, unsuccessful: 0 });
  });

  it('keeps settled Hot Iron authoritative across a summary refresh and continuation', () => {
    let state = newRun('phase-4-hot-iron-refresh', constant(), { rulesRevision: 23 }).state;
    state.target = 1n; state.stats.rounds.at(-1)!.target = 1n; state.dice[0].value = 1;
    state = use(state, 'hotIron');
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
    const storage = new MemoryStorage();
    expect(savePersistedRun(storage, state)).toBe(true);
    const restored = loadPersistedRun(storage, state.seed)!;
    expect(restored.roundSummary?.temper.hotIron).toBe(25);
    expect(restored.temper).toBe(25);
    const continued = dispatch(restored, { type: 'CONTINUE_ROUND_SUMMARY' }, constant()).state;
    expect(continued.temper).toBe(25);
    expect(continued.historyV2.filter(event => event.kind === 'temper_changed'
      && event.source === 'hotIron')).toHaveLength(1);
  });

  it('records only Discount Card-caused savings, never a separate wallet earning', () => {
    let state = newRun('phase-4-discount-audit', constant(), { rulesRevision: 23 }).state;
    new Resolver(state, constant()).openShop();
    state.gold = 100;
    const offer = state.shop!.offers[0];
    offer.price = 15;
    state = use(state, 'discountCard');
    state = dispatch(state, { type: 'BUY_DIE', offerId: offer.id }, constant()).state;
    const audit = summarizeRunHistoryV2(state.historyV2, state);
    expect(audit.items.canonical.purchaseGoldSaved).toBe(7);
    expect(audit.items.canonical.actualGoldEarned).toBe(0);
    expect(audit.economy.canonical.goldEarnedTotal).toBe(0);
    expect(audit.economy.canonical.goldSpentBySource.dicePurchase).toBe(8);
  });

  it('exports authoritative item aggregates while separating resources from avoided costs', () => {
    const state = newRun('phase-4-item-audit', constant(), { rulesRevision: 23 }).state;
    const resolver = new Resolver(state, constant());
    resolver.emitV2({ kind: 'shop_offers_presented', pool: 'special_offer', reason: 'reward', offers: [
      { id: 10, contentId: 'cherryBomb', rarity: 'rare' },
      { id: 11, contentId: 'growthHormone', rarity: 'legendary' },
    ] });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 30, itemType: 'cherryBomb', rarity: ITEMS.cherryBomb.rarity,
      transition: 'acquired', source: 'specialOffer', slot: 0 });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 30, itemType: 'cherryBomb', rarity: ITEMS.cherryBomb.rarity,
      transition: 'activated' });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 30, itemType: 'cherryBomb', rarity: ITEMS.cherryBomb.rarity,
      transition: 'resolved', details: { awardedScore: '400', goal: '1000' } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 31, itemType: 'discountCard', rarity: ITEMS.discountCard.rarity,
      transition: 'applied', details: { ordinaryPrice: 15, discountedPrice: 8, goldSaved: 7 } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 32, itemType: 'andresHammer', rarity: ITEMS.andresHammer.rarity,
      transition: 'resolved', details: { ordinaryCost: 12, finalCost: 0 } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 33, itemType: 'growthHormone', rarity: ITEMS.growthHormone.rarity,
      transition: 'resolved', details: { effectLevelsGained: 3 } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 34, itemType: 'cloneMachine', rarity: ITEMS.cloneMachine.rarity,
      transition: 'resolved', details: { originalDieId: 1, cloneDieId: 8 } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 35, itemType: 'infernoLure', rarity: ITEMS.infernoLure.rarity,
      transition: 'resolved', details: { factor: 1.65 } });
    resolver.emitV2({ kind: 'item_lifecycle', itemId: 36, itemType: 'hexerLure', rarity: ITEMS.hexerLure.rarity,
      transition: 'resolved', details: { simulatedRounds: 5 } });
    resolver.emitV2({ kind: 'item_inventory_changed', change: 'capacity_upgraded', source: 'biggerBackpack',
      beforeCapacity: 3, afterCapacity: 4 });

    const items = summarizeRunHistoryV2(state.historyV2, state).items.canonical;
    expect(items.offers).toMatchObject({ total: 2, byItem: { cherryBomb: 1, growthHormone: 1 },
      byRarity: { rare: 1, legendary: 1 } });
    expect(items.acquisitions.bySource.specialOffer).toBe(1);
    expect(items.cherryBombScore).toBe(400n);
    expect(items).toMatchObject({ purchaseGoldSaved: 7, forgeTemperSaved: 12,
      growthHormoneEffectLevels: 3, cloneMachineDiceCreated: 1, inventoryCapacityUpgrades: 1,
      infernoLureFactorTotal: 1.65, hexerLureSimulatedRounds: 5,
      actualGoldEarned: 0, actualTemperEarned: 0 });
    const text = renderRunSummaryV2(state);
    expect(text).toContain('Avoided costs canonical: 7G purchases');
    expect(text).toContain('Cherry Bomb 400 Score');
  });
});
