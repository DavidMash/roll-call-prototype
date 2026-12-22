import { newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { grantItem, increaseItemCapacity } from '../../game/items';
import { chunkForResolution } from '../../game/ledger';
import type { ItemType } from '../../game/types';

export const itemSaleFixtures = {
  saleRound: 'Item sales · Round and rarities',
  saleShop: 'Item sales · Camp and duplicate copies',
  saleSpecial: 'Item sales · full Special Offer',
  saleQuest: 'Item sales · three Quest selections',
  saleActive: 'Item sales · protected active inventory',
  saleStockpile: 'Item sales · Inferno Stockpile',
} as const;
export type ItemSaleFixture = keyof typeof itemSaleFixtures;
export function isItemSaleFixture(id: string): id is ItemSaleFixture {
  return Object.hasOwn(itemSaleFixtures, id);
}

export function itemSaleStart(preset: ItemSaleFixture) {
  const initial = newRun('item-sales-' + preset,undefined,preset==='saleStockpile'?{rulesRevision:17}:undefined);
  const state = initial.state;
  const resolver = new Resolver(state);
  if (preset === 'saleShop' || preset === 'saleQuest') resolver.openShop();
  if (preset === 'saleRound' || preset === 'saleShop') {
    increaseItemCapacity(state);
    increaseItemCapacity(state);
    const delayed = preset === 'saleShop' ? 'andresHammer' : 'lifeInsurance';
    const types: ItemType[] = ['emergencyPack', 'lifeInsurance', preset === 'saleShop' ? delayed : 'playbook', 'timeMachine', delayed];
    for (const type of types) grantItem(state, type);
    resolver.activateItem(state.itemInventory.slots[4]!.id);
  } else if (preset === 'saleStockpile') {
    grantItem(state, 'fairyInABottle');
    state.phase = 'infernoReward';
    state.infernoRewards.pending = { screenNumber: ++state.infernoRewards.screenCount, offers: ['itemStockpile'],
      recycledOfferIds: [], makeRoomOfferId: null, claimCount: 1, claimedOnScreen: [] };
  } else {
    if (preset === 'saleActive') {
      for (const type of ['playbook', 'hotIron', 'lifeInsurance'] as const) {
        const item = grantItem(state, type);
        item.state = 'active';
        item.active = { kind: type };
      }
    } else {
      grantItem(state, 'fairyInABottle');
      grantItem(state, 'emergencyPack');
      if (preset === 'saleSpecial') grantItem(state, 'timeMachine');
    }
    resolver.openItemReward(preset === 'saleQuest'
      ? { source: 'quest', heading: 'QUEST REWARDS', allowance: 3, continuation: 'resumeShop' }
      : { source: 'specialOffer', heading: 'SPECIAL OFFER', allowance: 1, continuation: 'openShop' });
  }
  return { ...initial, ledgerChunk: chunkForResolution(state, null, null, 0) };
}
