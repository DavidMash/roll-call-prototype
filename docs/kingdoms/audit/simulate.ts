// Bundle for Node with esbuild. This file is outside the application entry points.
import { appendFileSync, writeFileSync } from 'node:fs';
import { dispatch, newRun, validateAction } from '../../../src/game/engine';
import { scenarioById } from '../../../src/game/scenarios';
import { Resolver } from '../../../src/game/effects';
import { ALL_BOSS_TYPES, activeEncounterDice, requiredEncounterDieIds, unavailableEncounterHands, isMiniBossType } from '../../../src/game/bosses';
import { ensureChapterPlan } from '../../../src/game/chapters';
import { getRoundGoalBreakdown } from '../../../src/game/goals';
import { createCollectibleDie } from '../../../src/game/dice';
import { createDieEffect } from '../../../src/game/specialDice';
import { syncActiveDiceProjection } from '../../../src/game/inventory';
import { placeFlameInstance } from '../../../src/game/flames';
import { availableHandIds, handOptions, leftHand } from '../../../src/game/hands';
import { handScore } from '../../../src/game/scoring';
import type { BossType, Flame, GameState, SpecialDieType } from '../../../src/game/types';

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
const outfile = process.argv[2] ?? 'docs/kingdoms/audit/matched.csv';
const seeds = Number(process.argv[3] ?? 4);
const header = 'boss,build,seed,policy,arm,goal,outcome,manual,free,rerolls,actions,firstHand,score,openingSettled,walletAfterExitDelta,discountedHands,freeOnOpening';
writeFileSync(outfile, header+'\n');
function attempt(type: BossType, build: Build, seed: number, aware: boolean, mechanic: boolean, adjusted: boolean) {
  let state = newRun('kingdom-audit-'+seed,undefined,build.scenario ? {scenario:scenarioById(build.scenario)!}:undefined).state;
  const round = 6*(build.chapter-1)+(isMiniBossType(type)?3:6);
  state.round=round;
  if(!build.scenario){state.gold=25;state.infernoMultiplier=build.multiplier??1n}
  const wallet=state.gold;
  ensureChapterPlan(state,build.chapter);
  delete state.bossSchedule[round];
  if(mechanic) state.bossSchedule[round]=type;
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
  if ((state.boss?.type??null)!==(mechanic?type:null))throw Error('Incorrect mechanic arm');
  const goal=getRoundGoalBreakdown(round,adjusted?type:null,r=>state.bossSchedule[r],build.targetBase??state.scenario?.startingTarget).finalGoal;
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
  return [goal,ended||(state.phase==='round'?'action-cap':state.phase),events.filter(e=>e.playSource==='manual').length,
    events.filter(e=>e.playSource!=='manual').length,rerolls,actions,first,endingScore,Number(openingSettled),state.gold-wallet,events.filter(e=>e.score.bossFactor<1).length,openingFree];
}
if(process.argv[4]==='edges'){
  for(const scenario of ['extra-die','house-rules'])for(const base of [100n,2000n])for(const mechanic of [false,true]){
    for(let seed=0;seed<seeds;seed++)for(const aware of [false,true]){
      const build={name:scenario+'-base'+base,chapter:1,scenario,targetBase:base};
      const result=attempt('crawler',build,seed,aware,mechanic,false);
      appendFileSync(outfile,['crawler',build.name,seed,aware?'adaptive':'greedy',mechanic?'complete':'ordinary',...result].join(',')+'\n');
    }
  }
  for(const opener of [0,1,2])for(let seed=0;seed<seeds;seed++)for(const aware of [false,true]){
    const build={...builds.find(b=>b.name==='small-left')!,name:'small-left-slot'+opener,opener};
    const result=attempt('warden',build,seed,aware,true,true);
    appendFileSync(outfile,['warden',build.name,seed,aware?'adaptive':'greedy','complete',...result].join(',')+'\n');
  }
} else for(const type of ALL_BOSS_TYPES)for(const build of builds)for(let seed=0;seed<seeds;seed++)for(const aware of [false,true]){
  for(const [arm,m,g] of [['ordinary',false,false],['goal',false,true],['mechanic',true,false],['complete',true,true]] as const){
    const result=attempt(type,build,seed,aware,m,g);
    appendFileSync(outfile,[type,build.name,seed,aware?'adaptive':'greedy',arm,...result].join(',')+'\n');
  }
}
