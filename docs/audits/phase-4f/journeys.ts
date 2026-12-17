import {newRun,dispatch,validateAction,availableShopStages} from '../../../src/game/engine';
import {activeEncounterDice,requiredEncounterDieIds,unavailableEncounterHands} from '../../../src/game/bosses';
import {handOptions,availableHandIds,leftHand} from '../../../src/game/hands';
import {handScore} from '../../../src/game/scoring';
import {compactGameStateForPersistence} from '../../../src/game/persistence';
import {currentQuest,questCommand,emptyQuestJournal} from '../../../src/game/quests';
import {merchantPrice} from '../../../src/game/merchant';
import {itemRewardScope} from '../../../src/game/itemRewards';
import {ensureChapterPlan} from '../../../src/game/chapters';
import {Resolver} from '../../../src/game/effects';
import {getRoundGoalBreakdown} from '../../../src/game/goals';
import {fixtureAction} from '../../../src/dev/characters/questFixtures';
import {KINGDOMS,KINGDOM_IDS} from '../../../src/game/kingdoms';
import {TREASURIES,TREASURY_IDS} from '../../../src/game/treasuries';
import type {Action,GameState} from '../../../src/game/types';
import {appendFileSync,writeFileSync} from 'node:fs';
type Policy='reserve'|'score'|'economy'|'quest'|'flame';
const policies:Policy[]=['reserve','score','economy','quest','flame'];
function decide(s:GameState,p:Policy,seen:Set<string>):Action|undefined {
 const q=currentQuest(s), valid=(a:Action)=>!validateAction(s,a);
 const once=(name:string)=>{const key=s.round+'-'+s.roundAttemptNumber+'-'+name;if(seen.has(key))return false;seen.add(key);return true};
 if(q?.hunt?.pendingRound!==undefined) return {type:'RESOLVE_PELT',questId:q.id,round:q.hunt.pendingRound,decision:'sell'};
 if(s.phase==='round'){
   if(s.boss?.type==='warden' && s.boss.startingDieId===null)return fixtureAction(s);
   const dice=activeEncounterDice(s);
   const opts=handOptions(dice,unavailableEncounterHands(s),requiredEncounterDieIds(s),s.dieRoundState,availableHandIds(s));
   const plays=opts.filter(o=>!o.consumed).flatMap(o=>o.combinations.map(ids=>{
     let merit=Number(handScore(dice,o.id,ids,s.handLevels[o.id]).score);
     if(s.boss?.type==='pendulum' && leftHand(o.id)!==(s.boss.requestedSection==='left'))merit*=.5;
     if(s.boss?.type==='caller' && s.boss.calledHand===o.id)merit*=2;
     if(p==='quest' && s.prey?.hand===o.id)merit*=4;
     return {merit,action:{type:'PLAY',hand:o.id,dieIds:ids} as Action};
   })).sort((a,b)=>b.merit-a.merit);
   const best=plays.find(o=>valid(o.action));
   if(!best || (p==='score' && best.merit<15 && s.manualRerollsRemaining>1)){
     const ids=dice.filter(d=>d.owner==='player').sort((a,b)=>a.value-b.value).map(d=>d.id);
     for(const batch of [ids.slice(0,2),...ids.map(id=>[id])]){
       const a:Action={type:'MANUAL_REROLL',dieIds:batch};if(valid(a))return a;
     }
     if(!best && s.treasury?.id==='vault'){const a:Action={type:'BUY_VAULT_REROLL',attemptKey:s.treasury.attemptKey,purchases:s.treasury.progress};if(valid(a))return a}
   }
   return best?.action??{type:'RETREAT'};
 }
 if(s.phase==='shop'){
   if(!s.bust && s.shop?.encounterIntro && !s.shop.encounterIntro.acknowledged)return {type:'CONTINUE_BOSS_INTRO'};
   if(s.shop!.exitUnlocked===false && !s.bust)return {type:'UNLOCK_SHOP_EXIT'};
   if(s.shop!.stage==='shop'){
     if(p==='quest' && q?.collection){const offer=s.shop!.offers.find(o=>o.dieType===q.collection!.type && !o.purchased);
       if(offer && once('collectorBuy') && valid({type:'BUY_DIE',offerId:offer.id}))return {type:'BUY_DIE',offerId:offer.id};}
     return {type:'SET_SHOP_STAGE',stage:'train'};
   }
   if(s.shop!.stage==='train'){
     const reserve={reserve:12,score:0,economy:40,quest:12,flame:30}[p];
     if(s.gold>reserve){for(const hand of ['chance','pair','threeKind','sixes'] as const){
       const a:Action={type:'TRAIN_HAND',hand};if(once('train'+hand)&&valid(a))return a;
     }}
   }
   const last=availableShopStages(s).at(-1)!;
   if(s.shop!.stage!==last)return {type:'SET_SHOP_STAGE',stage:last};
   return {type:s.bust?'RETRY_ROUND':s.shop!.kind==='post_boss'?'NEXT_CHAPTER':'NEXT_ROUND'};
 }
 if(s.phase==='merchant'){
   const v=s.merchant!,offer=v.offers.filter(o=>!o.sold).sort((a,b)=>merchantPrice(a)-merchantPrice(b))[0];
   if(p==='quest' && once('merch') && offer && merchantPrice(offer)<=s.gold && s.itemInventory.slots.includes(null))
     return {type:'MERCHANT',chapter:v.chapter,generation:v.generation,expectedActionId:s.nextActionId,decision:{kind:'buy',offerId:offer.id}};
 }
 if(s.phase==='quest' && q){
   if(q.stage==='encounter')return questCommand(q,'SHOW_QUEST_OFFER');
   if(q.stage==='offer')return questCommand(q,p==='quest'&&!q.delivery?.room?'ACCEPT_QUEST':'DECLINE_QUEST');
   if(q.stage==='settlement'){
     if(q.delivery && !q.delivery.decision || q.collection?.review?.dice.length && !q.collection.review.decision)return questCommand(q,'REVIEW_HANDOVER');
     return questCommand(q,'SETTLE_QUEST');
   }
 }
 if(s.phase==='flameSelection' && s.flameSelection!.offers.length && !s.flameSelection!.acquired && s.flameSlots.includes(null))
   return {type:'CHOOSE_FLAME',offerId:s.flameSelection!.offers[0].id};
 if(s.phase==='infernoVisit' && s.infernoVisit?.stage==='invest' && p==='flame' && s.gold)
   return {type:'STOKE_FLAME',flameInstanceId:s.infernoVisit.flameInstanceId!,amount:Math.min(100,s.gold)};
 if(s.phase==='inferno' && p==='flame' && s.infernoEvaluation?.success && !s.infernoEvaluation.engulfed)return {type:'ENGULF_NOW'};
 if(s.phase==='infernoReward'){const offer=s.infernoRewards.pending!.offers.find(id=>!s.infernoRewards.pending!.claimedOfferIds.includes(id));if(offer)return {type:'CHOOSE_INFERNO_REWARD',offerId:offer}}
 if(s.phase==='specialOffer' && s.itemInventory.slots.includes(null)){
   const offer=s.specialOffer!.offers.find(o=>!s.specialOffer!.reward?.claimedOfferIds.includes(o.id));
   if(offer)return {type:'CHOOSE_SPECIAL_OFFER',offerId:offer.id,scope:itemRewardScope(s.specialOffer!)};
 }
 return fixtureAction(s);
}
const output=process.argv[2],mode=process.argv[3]??'natural';
writeFileSync(output,'');
function run(seed:string,policy:Policy,kingdom?:typeof KINGDOM_IDS[number],treasury?:typeof TREASURY_IDS[number],milestone?:number){
 let s=newRun(seed).state;
 if(mode==='endurance'){
   s.quests=emptyQuestJournal();s.quests.excluded=['caravan','collector','hunter'];
   s.infernoMultiplier=getRoundGoalBreakdown(120,null,()=>null,undefined,15).finalGoal;
 }
 if(milestone){
  for(let c=1;c<=milestone;c++)ensureChapterPlan(s,c);
  s.round=6*(milestone-1)+1;
  s.infernoMultiplier=getRoundGoalBreakdown(s.round,null,r=>s.bossSchedule[r],undefined,15).finalGoal/40n+1n;
  s.gold=25;new Resolver(s).startRound();
 }
 if(kingdom && treasury){
  const plan=s.chapterPlans[1]!;Object.assign(plan,{kingdom,boss:KINGDOMS[kingdom].mechanic,treasury,miniBoss:TREASURIES[treasury].mechanic});
  s.bossSchedule[3]=plan.miniBoss;s.bossSchedule[6]=plan.boss;
  for(const h of availableHandIds(s))s.handLevels[h]=5;
 }
 let afterOpening='';
 const trace:Action[]=[];const seen=new Set<string>(), chapters=[],merchants=[],actions:Record<string,number>={},screens:string[]=[];
 let reason='limit',longest=0,without=0;const finalCamps:number[]=[];
 const entry=()=>({chapter:Math.ceil(s.round/6),gold:s.gold,temper:s.temper,lives:s.lives,round:s.round,
  income:{...s.stats.goldBySource},spending:{...s.stats.goldSpentBySource},temperIn:{...s.stats.temperBySource},temperOut:{...s.stats.temperSpentBySource}});
 chapters.push(entry());
 for(let i=0;i<2500;i++){
  if(s.phase==='lost'){reason='lost';break}
  if(s.phase==='error'){reason=s.stats.resolutionError??'error';break}
  const screen=s.phase==='shop'?'camp-'+s.shop!.stage:s.phase==='infernoVisit'?'inferno-'+s.infernoVisit!.stage:s.phase;
  if(screens.at(-1)!==screen)screens.push(screen);
  if(s.phase==='merchant' && !merchants.some(m=>m.round===s.round))merchants.push({round:s.round,gold:s.gold,
    affordable:s.merchant!.offers.filter(o=>merchantPrice(o)<=s.gold).length,treasury:s.chapterPlans[Math.ceil(s.round/6)]?.treasury});
  const a=decide(s,policy,seen);if(!a){reason='unsupported '+s.phase;break}
  if(s.infernoVisit)a.infernoActionId=s.nextActionId;
  let r;
  try {r=dispatch(s,a)} catch(error){
    reason='exception: '+String(error);
    if(!kingdom && seed==='4f-road-0' && policy==='reserve')writeFileSync(output+'.repro.json',JSON.stringify({seed,trace,next:a,phase:s.phase,round:s.round,shop:!!s.shop,quest:currentQuest(s)?.stage,reason},null,2));
    break;
  }
  trace.push(a);
  if(a.type==='NEXT_CHAPTER')finalCamps.push(s.gold);
  if(r.error){reason=a.type+': '+r.error;break}
  actions[a.type]=(actions[a.type]??0)+1;
  if(s.phase==='round')without=0;else longest=Math.max(longest,++without);
  const chapter=Math.ceil(s.round/6);s=r.state;
  if(Math.ceil(s.round/6)>chapter){chapters.push(entry());if((milestone||kingdom) && s.phase==='quest'){
   const next=currentQuest(s)!;
   try {afterOpening=dispatch(s,questCommand(next,'SHOW_QUEST_OFFER')).error??'accepted'}catch(e){afterOpening=String(e)}
 }if(mode==='endurance'){
   const begin=performance.now(),compact=compactGameStateForPersistence(s),serialized=JSON.stringify(compact,(_k,v)=>typeof v==='bigint'?v.toString():v);
   appendFileSync(output+'.growth',JSON.stringify({seed,chapter,actions:s.actionJournal.length,records:s.historyV2.length,bytes:Buffer.byteLength(serialized),ms:performance.now()-begin})+'\n');
 }if(kingdom || milestone || chapter>=20){reason='chapter cap';break}}
 }
 appendFileSync(output,JSON.stringify({seed,policy,kingdom,treasury,milestone,afterOpening,finalCamps,reason,chapters,end:entry(),merchants,actions,screens,longest,
 busts:s.stats.busts.length,quests:s.quests?.contracts.map(q=>[q.character,q.stage,q.settlementGold]),favor:s.quests?.favor,
 evals:s.infernoProgress.evaluationIndex,deals:s.engulfmentLevel,bytes:Buffer.byteLength(JSON.stringify(s,(_,v)=>typeof v==='bigint'?v.toString():v))})+'\n');
}
if(mode==='endurance'){writeFileSync(output+'.growth','');run('4f-endurance','economy')}
else if(mode==='matrix')for(const k of KINGDOM_IDS)for(const t of TREASURY_IDS)run('matrix-common','score',k,t);
else if(mode==='milestones')for(const c of [1,2,3,5,10,15,20])for(let i=0;i<3;i++)for(const p of policies)run('4f-stock-'+i,p,undefined,undefined,c);
else for(let i=0;i<Number(process.argv[4]??12);i++)for(const p of policies)run('4f-road-'+i,p);
