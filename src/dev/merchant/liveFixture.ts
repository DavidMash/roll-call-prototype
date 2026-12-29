import { hunterStart } from '../characters/hunterFixtures';
import { dispatch, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { grantItem } from '../../game/items';
import { emptyQuestJournal } from '../../game/quests';
import type { GameState } from '../../game/types';

export function liveMerchantFixture(round = 3, fixture = 'normal', rulesRevision:GameState['rulesRevision'] = 23): GameState {
  if (fixture === 'pelt') {
    const state = hunterStart('huntSale').state;
    state.round = 6 + round;
    // Pin the chosen stop for reviewing the Hunter's real sale warning.
    state.chapterPlans[2]!.merchantRound = state.round;
    state.gold = 250;
    new Resolver(state).openScheduledMerchant();
    return state;
  }
  for (let n = 0; n < 10000; n++) {
    const state = newRun('merchant-lab-' + n,undefined,{rulesRevision}).state;
    if (state.chapterPlans[1]?.merchantRound !== round) continue;
    state.round = round;
    state.gold = fixture === 'poor' ? 2 : fixture === 'full' ? 35 : 250;
    state.quests = emptyQuestJournal();
    state.quests.favor.merchant =
      fixture === 'friendly' ? 1 : fixture === 'special' ? 2 : fixture === 'premium' ? 3 : 0;
    if (fixture === 'full')
      for (const type of ['whistle', 'pelt', 'timeMachine'] as const) grantItem(state, type);
    if (fixture === 'rewind') grantItem(state, 'timeMachine');
    if (fixture === 'active')
      for (const type of ['playbook', 'hotIron', 'lifeInsurance'] as const) {
        const item = grantItem(state, type);
        item.state = 'active';
        item.active = { kind: type };
      }
    new Resolver(state).openScheduledMerchant();
    if (fixture === 'full' && !state.merchant!.offers.some((o) => o.type === 'playbook')) continue;
    if (fixture === 'partial')
      return dispatch(state, {
        type: 'MERCHANT',
        chapter: 1,
        generation: 0,
        expectedActionId: state.nextActionId,
        decision: { kind: 'buy', offerId: 0 },
      }).state;
    if (fixture === 'rewind') {
      const camp = dispatch(state, {
        type: 'MERCHANT',
        chapter: 1,
        generation: 0,
        expectedActionId: state.nextActionId,
        decision: { kind: 'leave' },
      }).state;
      return dispatch(camp, { type: 'ACTIVATE_ITEM', itemId: camp.itemInventory.slots[0]!.id }).state;
    }
    return state;
  }
  throw new Error('No matching Merchant fixture.');
}
