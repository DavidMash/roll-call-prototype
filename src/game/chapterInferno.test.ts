import { questCommand } from './quests';
import { itemRewardScope } from './itemRewards';
import {describe,expect,it} from 'vitest';
import {appendClear,appendFlameHand,atInferno,infernoFixture,openInfernoFixture} from '../dev/inferno/fixture';
import {dispatch,newRun} from './engine';
import {Resolver} from './effects';
import {eligibleItemTypes,grantItem,ITEM_TYPES} from './items';
import {evaluateEngulfmentOffering,ownedEngulfmentAssets} from './engulfment';
import {savePersistedRun,loadPersistedRun} from './persistence';
import type {GameState,Action} from './types';
function act(s:GameState,a:Action){
 const result=dispatch(s,s.infernoVisit?{...a,infernoActionId:s.nextActionId}:a);
 expect(result.error).toBeUndefined();expect(result.state.phase,result.state.stats.resolutionError??'').not.toBe('error');return result.state;
}
function restore(s:GameState){let value='';const store={getItem:()=>value,setItem:(_:string,v:string)=>{value=v;}};
 expect(savePersistedRun(store,s)).toBe(true);return loadPersistedRun(store,s.seed)!;}
function advance(s:GameState){const visit=s.infernoVisit!;if(visit.stage!=='intro'&&visit.stage!=='invest'&&visit.stage!=='closing') throw Error(visit.stage);
 return act(s,{type:'ADVANCE_INFERNO_VISIT',chapter:visit.chapter,stage:visit.stage});}
describe('Chapter-ending Inferno',()=>{
 it('restores the first gift, invests once in its stable instance and begins the next Chapter',()=>{
  let s=restore(atInferno('first'));expect(s.phase).toBe('infernoVisit');expect(s.shop).toBeNull();
  s=restore(advance(s));expect(s.phase).toBe('flameSelection');expect(new Set(s.flameSelection!.offers.map(o=>o.flame)).size).toBe(3);
  const first=s.flameSelection!.offers[0];s=restore(act(s,{type:'CHOOSE_FLAME',offerId:first.id}));
  const flameInstanceId=s.infernoVisit!.flameInstanceId!,gold=s.gold,temper=s.temper;
  expect(dispatch(s,{type:'STOKE_FLAME',amount:100,flameInstanceId:999,infernoActionId:s.nextActionId}).error).toBeTruthy();
  const action={type:'STOKE_FLAME' as const,flameInstanceId,amount:100,infernoActionId:s.nextActionId};
  s=restore(act(s,action));expect(s.gold).toBe(gold-100);expect(s.temper).toBe(temper+10);expect(s.infernoVisit!.stage).toBe('closing');
  expect(dispatch(s,action).error).toBeTruthy();s=restore(advance(s));expect(s.round).toBe(7);expect(s.chapterLifecycle[1]?.infernoCompleted).toBe(true);
 });
 it.each([1,2,3,4,5,6])('restores tier %i from six realized clears and declines without a cooldown',tier=>{
  let s=restore(advance(atInferno('tier'+tier)));
  expect(s.phase).toBe('infernoMeter');expect(s.infernoEvaluation!.tier).toBe(tier);
  expect(s.infernoEvaluation!.evidenceRounds.map(r=>r.round)).toEqual([7,8,9,10,11,12]);
  s=restore(act(s,{type:'CONTINUE_INFERNO_METER'}));const assets=s.flameSlots;
  s=act(s,{type:'NOT_YET'});expect(s.phase).toBe('flameSelection');expect(s.flameSlots).toEqual(assets);expect(s.infernoDealCooldownRounds).toBe(0);
  expect(s.infernoMeter.frozen).toBeNull();s=act(s,{type:'SKIP_FLAME_SELECTION'});expect(s.infernoVisit!.stage).toBe('closing');
 });
 it('uses a current sacrifice Die and immutable demonstrated power',()=>{
  const camp=infernoFixture('die');const before=evaluateEngulfmentOffering(camp,ownedEngulfmentAssets(camp));const id=camp.diceInventory.storage[0]!;
  const a=advance(act(camp,{type:'NEXT_CHAPTER'}));expect(a.infernoEvaluation!.requestedDieId).toBe(id);
  camp.diceInventory.storage[0]=null;delete camp.diceInventory.instances[id];camp.flameSlots[0]!.investedGold=100;camp.flameSlots[0]!.stage='bonfire';
  const b=advance(act(camp,{type:'NEXT_CHAPTER'}));expect(b.infernoEvaluation!.requestedDieId).toBeNull();
  expect(b.infernoEvaluation!.evidenceRounds).toEqual(before.evidenceRounds);
 });
 it('settles the sacrifice and every tier-six reward once before offering the gift',()=>{
  let s=act(advance(atInferno('tier6')),{type:'CONTINUE_INFERNO_METER'});
  const accepted:Action={type:'ENGULF_NOW',infernoActionId:s.nextActionId};
  s=restore(act(s,accepted));expect(dispatch(s,accepted).error).toBeTruthy();
  expect(s.infernoMultiplier).toBe(50n);
  s=restore(act(s,{type:'CONTINUE_INFERNO_EVALUATION'}));
  for(const offerId of s.infernoRewards.pending!.offers){
    const claim:Action={type:'CHOOSE_INFERNO_REWARD',offerId,infernoActionId:s.nextActionId};
    s=restore(act(s,claim));expect(dispatch(s,claim).error).toBeTruthy();
  }
  expect(s.phase).toBe('flameSelection');expect(s.flameSelection!.offers).toHaveLength(3);
 });
 it('restores a pending Die replacement within partial rewards and safely cancels or places it',()=>{
  let s=restore(openInfernoFixture('rewardPlacement'));
  const selection=structuredClone(s.infernoRewards.pending!);
  expect(selection.makeRoomOfferId).toBe('dieMagicMirror');expect(selection.claimedOnScreen).toHaveLength(1);
  const old=s.diceInventory.storage[0]!;
  s=act(s,{type:'CANCEL_INFERNO_MAKE_ROOM'});
  expect(s.infernoRewards.pending!.offers).toEqual(selection.offers);expect(s.diceInventory.storage[0]).toBe(old);
  s=act(s,{type:'CHOOSE_INFERNO_REWARD',offerId:'dieMagicMirror'});
  s=restore(act(s,{type:'PLACE_INFERNO_DIE',destination:{area:'storage',index:0},expectedDieId:old}));
  expect(s.diceInventory.storage[0]).not.toBe(old);expect(s.infernoRewards.pending!.claimedOnScreen).toHaveLength(2);
  s=act(s,{type:'CHOOSE_INFERNO_REWARD',offerId:selection.offers[1]});expect(s.phase).toBe('flameSelection');
 });
 it('replaces a full flame slot and restricts investment to the replacement',()=>{
  let s=act(advance(atInferno('full')),{type:'CONTINUE_INFERNO_METER'});
  s=act(s,{type:'NOT_YET'});const old=s.flameSlots.map(f=>f!.instanceId);
  const offerId=s.flameSelection!.offers[1].id;
  expect(dispatch(s,{type:'CHOOSE_FLAME',offerId,infernoActionId:s.nextActionId}).error).toBeTruthy();
  s=restore(act(s,{type:'CHOOSE_FLAME',offerId,replaceSlot:2}));
  expect(s.infernoVisit!.flameInstanceId).toBe(s.flameSlots[2]!.instanceId);
  expect(old).not.toContain(s.infernoVisit!.flameInstanceId);
  expect(dispatch(s,{type:'STOKE_FLAME',amount:1,flameInstanceId:old[0],infernoActionId:s.nextActionId}).error).toBeTruthy();
 });
 it('skips investment at zero Gold and preserves multiple demonstrated Flames',()=>{
  let s=act(advance(atInferno('poor')),{type:'CONTINUE_INFERNO_METER'});
  s=act(s,{type:'NOT_YET'});s=act(s,{type:'CHOOSE_FLAME',offerId:s.flameSelection!.offers[0].id});
  expect(s.infernoVisit!.stage).toBe('closing');
  expect(advance(atInferno('multiple')).infernoEvaluation!.flamesSnuffed).toHaveLength(2);
 });
 it('carries the last Camp purchase to Punch Card and expires Camp discounts at departure',()=>{
  let s=infernoFixture('first');s.shop!.diePurchased=true;
  const discount=grantItem(s,'discountCard');discount.state='active';discount.active={kind:'discountCard',shopVisitId:s.shop!.visitId!};
  s=act(s,{type:'NEXT_CHAPTER'});expect(s.itemInventory.slots.find(i=>i?.id===discount.id)).toBeUndefined();
  s=advance(s);s=act(s,{type:'SKIP_FLAME_SELECTION'});s=advance(restore(s));
  if(s.phase==='quest'){
    const quest=()=>s.quests!.contracts.at(-1)!;
    s=act(s,questCommand(quest(),'SHOW_QUEST_OFFER'));s=act(s,questCommand(quest(),'DECLINE_QUEST'));
  }
  expect(s.phase).toBe('round');expect(s.precedingShopDiePurchase).toBe(true);
  expect(s.chapterLifecycle[1]!.pendingDiePurchaseForNextRound).toBeUndefined();
 });
 it('settles the Collector before final Camp and omits the surrendered Die from the subsequent Deal',()=>{
  let s=restore(infernoFixture('collector'));
  expect(s.phase).toBe('quest');expect(s.shop).toBeNull();
  const originalVisit=s.nextShopVisitId;
  const quest=()=>s.quests!.contracts.at(-1)!;
  const id=quest().collection!.review!.dice[0].id;
  s=act(s,{...questCommand(quest(),'SELECT_SPECIMEN'),dieId:id});
  s=act(s,questCommand(quest(),'REVIEW_HANDOVER'));s=restore(act(s,questCommand(quest(),'SETTLE_QUEST')));
  expect(s.diceInventory.instances[id]).toBeUndefined();expect(s.phase).toBe('specialOffer');expect(s.shop).toBeNull();
  s=act(s,{type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(s.specialOffer!)});
  expect(s.shop!.visitId).toBe(originalVisit);
  s=act(s,{type:'UNLOCK_SHOP_EXIT'});s=act(s,{type:'SET_SHOP_STAGE',stage:'flames'});
  s=advance(act(s,{type:'NEXT_CHAPTER'}));expect(s.infernoEvaluation!.requestedDieId).toBeNull();
 });
 it('keeps the first completed Chapter evidence across repeated clears and ignores unrelated draws',()=>{
  const camp=infernoFixture('tier2');
  const before=evaluateEngulfmentOffering(camp,ownedEngulfmentAssets(camp));
  const clear=camp.historyV2.find(e=>e.kind==='round_attempt_finished' && e.round===8)!;
  camp.historyV2.push({...clear,attempt:2,seq:camp.nextHistorySeq++});
  camp.rngState=9812;
  const result=advance(act(camp,{type:'NEXT_CHAPTER'}));
  expect(result.infernoEvaluation!.evidenceRounds).toEqual(before.evidenceRounds);
  expect(result.infernoEvaluation!.tier).toBe(2);
 });
 it('leaves ordinary clears uninterrupted and keeps the historical Lure available under revision 14',()=>{
  const state=newRun('first-round').state;state.score=state.target;const r=new Resolver(state);r.evaluate();r.continueRoundSummary();
  expect(state.phase).toBe('shop');expect(state.infernoMeter.current).toBeNull();
  expect(ITEM_TYPES).toHaveLength(20);for(const type of ['pelt','hexerLure','infernoLure'])expect(ITEM_TYPES).not.toContain(type);
  state.itemDiscovery.infernoEncountered=true;expect(eligibleItemTypes({...state,rulesRevision:14},true)).toContain('infernoLure');
 });
 it('can qualify in consecutive Chapters after declining',()=>{
  let s=act(advance(atInferno('tier3')),{type:'CONTINUE_INFERNO_METER'});
  const flame=s.flameSlots.find(f=>f!==null)!;
  s=act(s,{type:'NOT_YET'});s=act(s,{type:'SKIP_FLAME_SELECTION'});
  // Keep this fixture on the ordinary opening path; the character integration has its own browser journey.
  (s.quests ??= {opportunities:[],contracts:[],favor:{},excluded:[]}).opportunities.push(3);
  s=advance(s);expect(s.round).toBe(13);
  for(let round=13;round<=18;round++){
    appendFlameHand(s,round,flame.instanceId,27);
    if(round<18)appendClear(s,round);
  }
  s.round=18;
  const resolver=new Resolver(s);resolver.startRound();s.score=s.target;resolver.evaluate();resolver.continueRoundSummary();
  s=act(s,{type:'UNLOCK_SHOP_EXIT'});s=act(s,{type:'SET_SHOP_STAGE',stage:'flames'});
  s=advance(act(s,{type:'NEXT_CHAPTER'}));
  expect(s.infernoEvaluation!.tier).toBe(2);expect(s.infernoEvaluation!.evidenceRounds.map(r=>r.round)).toEqual([13,14,15,16,17,18]);
  expect(s.infernoMeter.current!.dormant).toBe(false);
 });
 it('keeps the evidence boundary through a final Camp Time Machine',()=>{
  const camp=infernoFixture('rewind');const boundary=camp.chapterLifecycle[2]!.infernoEvidenceThrough;
  const machine=camp.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
  const rewind=act(camp,{type:'ACTIVATE_ITEM',itemId:machine.id});expect(rewind.round).toBe(7);expect(rewind.chapterLifecycle[2]!.infernoEvidenceThrough).toBe(boundary);
  rewind.round=12;
  const resolver=new Resolver(rewind);resolver.startRound();
  if(rewind.boss?.type==='warden')resolver.unlockWardenDie(rewind.dice.find(d=>d.owner==='player')!.id);
  rewind.score=rewind.target;resolver.evaluate();resolver.continueRoundSummary();
  expect(rewind.chapterLifecycle[2]!.infernoEvidenceThrough).toBe(boundary);
  let s=act(rewind,{type:'UNLOCK_SHOP_EXIT'});s=act(s,{type:'SET_SHOP_STAGE',stage:'flames'});
  s=advance(act(s,{type:'NEXT_CHAPTER'}));
  expect(s.infernoEvaluation!.evidenceRounds.map(r=>r.round)).toEqual([7,8,9,10,11,12]);
  expect(s.historyV2.filter(e=>e.kind==='chapter_inferno' && e.step==='arrived')).toHaveLength(1);
 });
});
