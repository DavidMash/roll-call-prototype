import type { RulesRevision } from '../../game/rulesRevision';
import { activeFace } from '../../game/dice';
import { dispatch } from '../../game/engine';
import { ALL_HAND_IDS } from '../../game/hands';
import { itemRewardScope } from '../../game/itemRewards';
import { currentQuest, questCommand, type QuestAction } from '../../game/quests';
import type { Action, HandId, Resolution } from '../../game/types';
import { advanceFixture } from './questFixtures';
import { caravanStart, type CaravanFixture } from './caravanStart';
export { caravanStart, isCaravanFixture, type CaravanFixture } from './caravanStart';

export function caravanScenario(preset: CaravanFixture, rulesRevision?: RulesRevision): Resolution[] {
  const steps: Resolution[] = [caravanStart(preset, rulesRevision)];
  const state = () => steps.at(-1)!.state;
  function act(action: Action) {
    const step = dispatch(state(),action);
    if (step.error || step.state.phase === 'error') throw new Error(step.error ?? step.state.stats.resolutionError ?? 'Caravan fixture error');
    steps.push(step);
  }
  const decide = (type: QuestAction['type']) => act(questCommand(currentQuest(state())!,type));
  const advance = (to: 'shop'|'settlement') => steps.push(...advanceFixture(state(),preset,to));
  if (preset === 'caravanFirst') return steps;
  act({type:'NEXT_CHAPTER'}); decide('SHOW_QUEST_OFFER');
  if (['caravanThree','caravanFour','caravanFive','caravanSix','caravanFavored','caravanDistrusted'].includes(preset)) return steps;
  decide('ACCEPT_QUEST');
  if (preset === 'caravanRoom') return steps;
  if (preset === 'caravanBust') {
    state().consumed = [...ALL_HAND_IDS];
    act({type:'RETREAT'}); // The dead-board Give Up command resolves a Bust; Escape Rope is the safe retreat.
    return steps;
  }
  if (preset === 'caravanBreak') {
    const rank = activeFace(state().diceInventory.instances[0]).rank;
    const hand = ['ones','twos','threes','fours','fives','sixes'][rank-1] as HandId;
    act({type:'PLAY',hand,dieIds:[0]}); return steps;
  }
  if (['caravanSale','caravanEmpty','caravanClone','caravanBeforeRewind'].includes(preset)) {
    advance('shop');
    if (state().shop!.stage !== 'shop') act({type:'SET_SHOP_STAGE',stage:'shop'});
    const ids = currentQuest(state())!.delivery!.issued!;
    if (preset === 'caravanClone') {
      const item = state().itemInventory.slots.find(item => item?.type === 'cloneMachine')!;
      act({type:'ACTIVATE_ITEM',itemId:item.id,target:{kind:'die',dieId:ids[0]}});
    } else if (preset !== 'caravanBeforeRewind') {
      for (const id of (preset === 'caravanSale' ? ids.slice(0,1) : ids)) {
        act({type:'SELL_DIE',expectedDieId:id,slot:{area:'storage',index:state().diceInventory.storage.indexOf(id)}});
      }
    }
    if (preset === 'caravanBeforeRewind' || preset === 'caravanSale') return steps;
  }
  advance('settlement');
  if (preset === 'caravanRefusal') decide('REVIEW_REFUSAL');
  if (preset === 'caravanPartial' || preset === 'caravanAfterRewind') {
    decide('REVIEW_HANDOVER'); decide('SETTLE_QUEST');
    const session = state().specialOffer!;
    if (preset === 'caravanPartial') act({type:'CHOOSE_SPECIAL_OFFER',offerId:session.offers[0].id,scope:itemRewardScope(session)});
    else act({type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(session)});
  }
  return steps;
}
