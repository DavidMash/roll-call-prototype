// Bundle for Node with esbuild. This file is outside the application entry points.
import { appendFileSync, writeFileSync } from 'node:fs';
import { dispatch, newRun, validateAction } from '../../../src/game/engine';
import { scenarioById } from '../../../src/game/scenarios';
import { Resolver } from '../../../src/game/effects';
import { activeEncounterDice, requiredEncounterDieIds, unavailableEncounterHands } from '../../../src/game/bosses';
import { ensureChapterPlan } from '../../../src/game/chapters';
import { getRoundGoalBreakdown } from '../../../src/game/goals';
import { createCollectibleDie } from '../../../src/game/dice';
import { createDieEffect } from '../../../src/game/specialDice';
import { syncActiveDiceProjection } from '../../../src/game/inventory';
import { placeFlameInstance } from '../../../src/game/flames';
import { availableHandIds, handOptions, leftHand } from '../../../src/game/hands';
import { handScore } from '../../../src/game/scoring';
import type { BossType, Flame, GameState, SpecialDieType } from '../../../src/game/types';

import { itemSellValue, ITEMS } from '../../../src/game/items';
import { TREASURIES, TREASURY_IDS, type TreasuryId } from '../../../src/game/treasuries';

interface Build { name: string; chapter: number; size?: number; effects?: [number, SpecialDieType, number][];
  flames?: [Flame, number][]; trained?: 'L' | 'R'; rerolls?: number; multiplier?: bigint; scenario?: string; targetBase?: bigint; opener?: number }
const builds: Build[] = [
  {name:'basic',chapter:1},
  {name:'small-left',chapter:2,size:3,trained:'L',rerolls:1,effects:[[0,'jealous',1]]},
  {name:'right-reroll',chapter:2,trained:'R',rerolls:6,effects:[[0,'weighted',1],[1,'clockwork',1]]},
  {name:'charge',chapter:2,flames:[['fluxCapacitor',60],['sixPack',40]],trained:'L'},
  {name:'archive-equipment',chapter:2,effects:[[0,'sustainable',1],[1,'workout',1],[2,'flywheel',1],[4,'jackpot',1]],flames:[['fullOfGrace',11]]},
  {name:'cargo-free',chapter:2,effects:[[0,'jumpingBean',2],[0,'liveCargo',2],[1,'heavyCargo',2],[2,'fragileCargo',1]]},
  {name:'expanded-forge',chapter:3,size:7,effects:[[0,'golden',4],[0,'doubleTime',3],[1,'hitchhiker',2],[2,'flywheel',3]],flames:[['sixPack',100]],trained:'L'},
  {name:'late-inferno',chapter:6,multiplier:2048n,flames:[['sixPack',100],['fullOfGrace',100]],effects:[[0,'golden',3],[0,'doubleTime',3],[1,'jumpingBean',3]],trained:'R'},
];
const outfile = process.argv[2];
const seeds = Number(process.argv[3] ?? 4);
const header = 'encounter,build,seed,policy,goal,outcome,manual,free,rerolls,actions,firstHand,score,openingSettled,walletDelta,discountedHands,freeOnOpening,bonus,eligibleHands,maxBonus,firstCardSale,bestCardSale';
writeFileSync(outfile, header+'\n');
function attempt(type: BossType, build: Build, seed: number, aware: boolean, id?: TreasuryId) {
  let state = newRun('kingdom-audit-'+seed,undefined,{ rulesRevision: id ? 13 : 12, scenario: build.scenario ? scenarioById(build.scenario)! : undefined }).state;
  const round = 6*(build.chapter-1)+3;
  state.round=round;
  if(!build.scenario){state.gold=25;state.infernoMultiplier=build.multiplier??1n}
  const wallet=state.gold;
  const plan = ensureChapterPlan(state,build.chapter);
  plan.treasury = id;
  plan.miniBoss = type as typeof plan.miniBoss;
  state.bossSchedule[round] = type;
  state.chapterLifecycle[build.chapter] = {specialOfferConsumed:false, precedingHands:{[round-2]:['ones','pair'],[round-1]:['threeKind','chance']}};
  const roster=state.diceInventory.roster;
  for(let i=0;!build.scenario && i<Math.max(roster.length,build.size??5);i++){
    if(i>=(build.size??5)){const id=roster[i]; if(id!=null) delete state.diceInventory.instances[id]; roster[i]=null;continue}
    if(roster[i]==null){const die=createCollectibleDie(state.diceInventory.nextDieId++);state.diceInventory.instances[die.id]=die;roster[i]=die.id}
  }
  for(const [slot,effect,level] of build.effects??[]){const id=roster[slot]!;state.diceInventory.instances[id].effects.push(createDieEffect(id,effect,level))}
  for(const [type,investment] of build.flames??[])placeFlameInstance(state,type,investment);
  for(const h of availableHandIds(state))if(build.trained===(leftHand(h)?'L':'R'))state.handLevels[h]=6;
  if(!build.scenario)state.infernoRewards.upgrades.manualRerolls=build.rerolls??3;
  syncActiveDiceProjection(state);
  const start=state.historyV2.length;
  const resolver=()=>new Resolver(state);
  resolver().startRound();
  if ((state.boss?.type??null)!==type)throw Error('Incorrect mechanic arm');
  const goal=getRoundGoalBreakdown(round,type,r=>state.bossSchedule[r],build.targetBase??state.scenario?.startingTarget, state.rulesRevision).finalGoal;
  const openingSettled=state.phase!=='round';
  if(!openingSettled){state.target=goal;state.stats.rounds.at(-1)!.target=goal}
  const openingFree=state.historyV2.slice(start).filter(e=>e.kind==="hand_scored"&&e.playSource!=="manual").length;
  let actions=0, rerolls=0,first='',ended='';
  while(state.phase==='round' && actions<90){
    const boss=state.boss; const engine=resolver(); state.nextActionId++;actions++;
    if(boss?.type==='warden' && boss.startingDieId===null){engine.unlockWardenDie(roster[build.opener??0]!);continue}
    const dice=activeEncounterDice(state);
    const options=handOptions(dice,unavailableEncounterHands(state),requiredEncounterDieIds(state),state.dieRoundState,availableHandIds(state));
    const choices=options.filter(o=>!o.consumed).flatMap(o=>o.combinations.map(ids=>{
      const hand=o.id;const points=Number(handScore(dice,hand,ids,state.handLevels[hand]).score);
      let merit=points;
      const t=state.treasury;
      if(aware && t){
        if(t.id==='tax' && !leftHand(hand)) merit-=12;
        if(t.id==='mint' && leftHand(hand) && t.bonus<25) merit+=12;
        if(t.id==='archive' && t.eligible.includes(hand) && !t.rewarded.includes(hand) && t.bonus<25) merit+=15;
        if(t.id==='foundry' && !t.rewarded.includes(hand)) merit+=15;
        if(t.id==='mine' && t.bonus<25) merit+=4*ids.length;
        if(t.id==='bank' && !leftHand(hand) && !t.bankPackage && points<Number(goal)/10) merit-=20;
      }
      if(aware && boss){
        if(boss.type==='caller'&&hand===boss.calledHand)merit*=3;
        if(boss.type==='fly'&&hand===boss.flyHand)merit*=4;
        if(boss.type==='magician'&&!boss.returned&&boss.calledHands.includes(hand)&&!boss.completedHands.includes(hand))merit*=2;
        if(boss.type==='pendulum'&&leftHand(hand)!==(boss.requestedSection==='left'))merit*=.5;
        if(boss.type==='quickdraw'&&boss.rightShotUsed&&!leftHand(hand))merit*=.25;
      }
      return {hand,ids,points,merit};
    })).sort((a,b)=>b.merit-a.merit);
    const best=choices.find(c=>!validateAction(state,{type:'PLAY',hand:c.hand,dieIds:c.ids}));
    const ids=dice.filter(d=>d.owner==='player').map(d=>d.id);
    if(!best || (aware&&best.points<12&&state.manualRerollsRemaining>1)){
      const ranked=[...ids].sort((a,b)=>state.dice.find(d=>d.id===a)!.value-state.dice.find(d=>d.id===b)!.value);
      const batches=[...ranked.map((_,i)=>ranked.slice(0,ranked.length-i)),...ranked.map(id=>[id])];
      const roll=batches.find(batch=>!validateAction(state,{type:'MANUAL_REROLL',dieIds:batch}));
      if(roll){engine.manualReroll(roll);rerolls++;continue}
    }
    if(!best && state.treasury?.id==='vault' && state.treasury.bonus>=5){engine.buyVaultReroll();continue}
    if(!best){ended='policy-stop';break}
    first ||= best.hand;
    if(aware && state.chargeXMult>1 && !state.chargeArmed && !validateAction(state,{type:'TOGGLE_CHARGE'})){
      state=dispatch(state,{type:'TOGGLE_CHARGE'}).state;
    }
    resolver().play(best.hand,best.ids,'manual');
  }
  const events=state.historyV2.slice(start).filter(e=>e.kind==='hand_scored');
  if(state.phase==='shop'&&!state.stats.busts.some(b=>b.round===round))throw Error('Unexpected transition to Shop');
  const finish=state.historyV2.slice(start).findLast(e=>e.kind==='round_attempt_finished' && e.round===round);
  const endingScore=finish?.kind==='round_attempt_finished'?finish.score:state.score;
  const outcome = ended || (state.phase === 'round' ? 'action-cap' : state.phase);
  let resale: number[] = [];
  if(!id && state.phase === 'roundSummary') {
    resolver().openSpecialOffer();
    resale = (state.specialOffer?.offers ?? []).flatMap(o=>o.type==='item' ? [itemSellValue(ITEMS[o.itemType])] : []);
  }
  return [goal,outcome,events.filter(e=>e.playSource==='manual').length,
    events.filter(e=>e.playSource!=='manual').length,rerolls,actions,first,endingScore,Number(openingSettled),state.gold-wallet,events.filter(e=>e.score.bossFactor<1).length,openingFree,state.roundSummary?.treasury?.trial.bonus ?? 0,availableHandIds(state).length,id==='foundry'?availableHandIds(state).length:25,resale[0] ?? 0,Math.max(0,...resale)];
}
// Counterfactual only. Published Scenarios still load their historical revision.
const samples: Build[] = process.argv[4] === 'scenario'
  ? ['extra-die','house-rules','scared-straight'].map(scenario => ({name:scenario,chapter:1,scenario}))
  : builds;
for(const build of samples) for(let seed=0;seed<seeds;seed++) for(const aware of [false,true]){
 const legacy = ['quickdraw','tightrope','crawler','neglected','capitalReturn'] as const;
 const cases: [string, BossType, TreasuryId?][] = process.argv[4]==='all'
   ? [...TREASURY_IDS.map(id=>[id,TREASURIES[id].mechanic,id] as [string,BossType,TreasuryId]), ...legacy.map(m=>['legacy-'+m,m] as [string,BossType])]
   : process.argv[4]==='scenario' ? [['mine','crawler','mine'],['legacy-crawler','crawler']] : process.argv[4]==='bank' ? [['bank','quickdraw','bank']] : [['vault', 'tightrope', 'vault']];
 for(const [name,type,id] of cases){
   const result=attempt(type,build,seed,aware,id);
   appendFileSync(outfile,[name,build.name,seed,aware?'adaptive':'greedy',...result].join(',')+'\n');
 }
}
