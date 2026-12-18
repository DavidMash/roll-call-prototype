import {newRun,dispatch} from '../../../src/game/engine';
import type {GameState,Action} from '../../../src/game/types';
import {currentQuest,questCommand} from '../../../src/game/quests';
import {itemRewardScope} from '../../../src/game/itemRewards';
import {fixtureAction} from '../../../src/dev/characters/questFixtures';
import {createHash} from 'node:crypto';
import {stringifyExactJson} from '../../../src/game/scoreMath';
import {createDiceTesterRound} from '../../../src/game/diceAnimationTester';
import {hunterScenario} from '../../../src/dev/characters/hunterFixtures';
import {availableHandIds} from '../../../src/game/hands';
import {grantItem} from '../../../src/game/items';
import type {Resolution} from '../../../src/game/types';
function nextAction(state: GameState, accept: boolean): Action {
  const quest = currentQuest(state);
  if (quest?.hunt?.pendingRound !== undefined)
    return { type: 'RESOLVE_PELT', questId: quest.id, round: quest.hunt.pendingRound, decision: 'sell' };
  if (state.phase === 'quest' && quest) {
    if (quest.stage === 'encounter') return questCommand(quest, 'SHOW_QUEST_OFFER');
    if (quest.stage === 'offer') return questCommand(quest, accept ? 'ACCEPT_QUEST' : 'DECLINE_QUEST');
    if (
      (quest.delivery && !quest.delivery.decision) ||
      (quest.collection?.review?.dice.length && !quest.collection.review.decision)
    )
      return questCommand(quest, 'REVIEW_HANDOVER');
    return questCommand(quest, 'SETTLE_QUEST');
  }
  if (state.phase === 'flameSelection')
    return { type: 'CHOOSE_FLAME', offerId: state.flameSelection!.offers[0].id };
  if (state.phase === 'specialOffer') {
    const offer = state.specialOffer!;
    const available = offer.offers.find((o) => !offer.reward?.claimedOfferIds.includes(o.id));
    if (available && state.itemInventory.slots.includes(null))
      return { type: 'CHOOSE_SPECIAL_OFFER', offerId: available.id, scope: itemRewardScope(offer) };
  }
  const action = fixtureAction(state);
  if (!action) throw Error('No action for ' + state.phase);
  return action;
}

// Cover mechanics that the accelerated two-Chapter scenarios do not force.
function digest(label: string, result: Resolution) {
  if (result.error || result.state.phase==='error') throw Error(result.error ?? label);
  const s=result.state;
  const projection=[s.round,s.phase,s.score,s.diceInventory,s.dieRoundState,s.itemInventory,s.consumed,
    s.handLevels,s.gold,s.temper,s.lives,s.randomState,s.quests,s.chapterPlans,s.roundCheckpoint,
    result.events.map(({board,...e})=>[e,board.score,board.dice.map(d=>[d.id,d.value])]),result.ledgerChunk.events];
  console.log(label,createHash('sha256').update(stringifyExactJson(projection)).digest('hex'));
}

const complex=createDiceTesterRound([
  {editorId:0,effects:[{type:'bootleg',level:2}]},
  {editorId:1,effects:[{type:'kingpin',level:2},{type:'jealous',level:1},{type:'blackMarket',level:1}]},
  {editorId:2,effects:[{type:'freePlay',level:1},{type:'liveCargo',level:1}]},
  {editorId:3,effects:[{type:'clockwork',level:2},{type:'heavyCargo',level:1}]},
  {editorId:4,effects:[{type:'golden',level:2},{type:'hitchhiker',level:1}]},
], 'complex-equivalence');
digest('forged-opening', complex);
const opened=complex.state;
const item=grantItem(opened,'playbook');
let step=dispatch(opened,{type:'ACTIVATE_ITEM',itemId:item.id});
digest('item-armed',step);
step=dispatch(step.state,{type:'MANUAL_REROLL',dieIds:[2,3]});
digest('free-play-and-restraint',step);
step.state.infernoMultiplier=10n**80n;
step=dispatch(step.state,{type:'PLAY',hand:'chance',dieIds:[0,1,2,3,4]});
digest('exact-kingpin-retriggers',step);
if (step.state.score <= BigInt(Number.MAX_SAFE_INTEGER)) throw Error('Expected an exact large score.');
const rewind=hunterScenario('huntRewind').at(-1)!.state;
digest('time-machine',dispatch(rewind,{type:'ACTIVATE_ITEM',itemId:rewind.itemInventory.slots.find(i=>i?.type==='timeMachine')!.id}));
const stranded=newRun('equivalence-retreat').state;
stranded.consumed=availableHandIds(stranded);
digest('retreat',dispatch(stranded,{type:'RETREAT'}));


for (const index of [0,3,6,10]) {
 let state=newRun('continuation-'+index).state;
 state.infernoMultiplier=10000n;
 const hash=createHash('sha256');
 let actions=0;
 while(actions++ < 200) {
  const action=nextAction(state,index%2===0);
  if(state.infernoVisit) action.infernoActionId=state.nextActionId;
  const r=dispatch(state,action);
  if(r.error || r.state.phase==='error') throw Error(r.error ?? 'resolution error');
  state=r.state;
  hash.update(stringifyExactJson([action,state.phase,state.diceInventory,state.score,state.handLevels,state.consumed,state.gold,state.temper,state.lives,state.quests,state.itemInventory,state.randomState,state.chapterPlans,state.merchant,state.shop,state.infernoVisit,r.events.map(e=>e.type)]));
  if(state.round===13 && action.type==='PLAY') break;
 }
 if(state.round!==13)throw Error('Incomplete journey');
 console.log(index,actions,hash.digest('hex'));
}
