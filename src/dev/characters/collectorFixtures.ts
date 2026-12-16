import { dispatch } from '../../game/engine';
import { currentQuest, questCommand } from '../../game/quests';
import { itemRewardScope } from '../../game/itemRewards';
import type { Action } from '../../game/types';
import { collectorStart, type CollectorFixture } from './collectorStart';
import { advanceFixture } from './questFixtures';

export function collectorScenario(preset: CollectorFixture) {
  const steps = [collectorStart(preset)];
  const state = () => steps.at(-1)!.state;
  const quest = () => currentQuest(state())!;
  function act(action: Action) {
    const step = dispatch(state(),action);
    if (step.error || step.state.phase === 'error') throw new Error(step.error ?? step.state.stats.resolutionError ?? 'Collector fixture failed.');
    steps.push(step);
  }
  if (preset === 'collectorChapter') return steps;
  act({type:'NEXT_CHAPTER'}); act(questCommand(quest(),'SHOW_QUEST_OFFER'));
  if (['collectorCommon','collectorUncommon','collectorRare','collectorLegendary','collectorFavored','collectorDistrusted'].includes(preset)) return steps;
  act(questCommand(quest(),'ACCEPT_QUEST'));
  steps.push(...advanceFixture(state(),preset,'shop'));
  if (state().shop!.stage !== 'shop') act({type:'SET_SHOP_STAGE',stage:'shop'});
  const depth: Partial<Record<CollectorFixture,number>> = {collectorShop1:1, collectorShop2:2, collectorShop3:3, collectorReady:2, collectorSold:2};
  for (let i=0; i<(depth[preset] ?? 0); i++) act({type:'REROLL_OFFERS'});
  if (preset.startsWith('collectorShop') || preset === 'collectorRewind') return steps;
  if (!['collectorNone','collectorPartial','collectorRewards'].includes(preset)) {
    const clone = state().itemInventory.slots.find(i => i?.type === 'cloneMachine')!;
    act({type:'ACTIVATE_ITEM',itemId:clone.id,target:{kind:'die',dieId:0}});
    if (preset === 'collectorReady') return steps;
    if (preset === 'collectorSold') {
      const id = state().diceInventory.storage.find(i => i !== null)!;
      act({type:'SELL_DIE',expectedDieId:id,slot:{area:'storage',index:0}});
      return steps;
    }
  }
  if (preset === 'collectorRewards') {
    while (!state().shop!.offers.some(o => o.dieType === quest().collection!.type)) act({type:'REROLL_OFFERS'});
    const offer = state().shop!.offers.find(o => o.dieType === quest().collection!.type)!;
    act({type:'BUY_DIE',offerId:offer.id});
  }
  steps.push(...advanceFixture(state(),preset,'settlement'));
  if (preset === 'collectorRewards') {
    act({...questCommand(quest(),'SELECT_SPECIMEN'),dieId:quest().collection!.review!.dice[0].id});
    act(questCommand(quest(),'REVIEW_HANDOVER')); act(questCommand(quest(),'SETTLE_QUEST'));
    const screen = state().specialOffer!;
    act({type:'CHOOSE_SPECIAL_OFFER',offerId:screen.offers[0].id,scope:itemRewardScope(screen)});
  }
  return steps;
}
