import {chapterDamage} from '../../../src/game/engulfment';
import {geography} from '../../../src/game/worldMap';
// Offline, read-only replay of the owner's archived Free Play. Run from checkout root.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {dispatch,newRun} from '../../../src/game/engine';
import {cloneGameState,ledgerForState} from '../../../src/game/ledger';
import {restoreBattle,replayBattleStep} from '../../../src/game/battlePersistence';
import {guardianLaunch} from '../../../src/dev/king';
import {compactCore} from '../../../src/game/runRepository';
import {encodePortableJson,decodePortableJson} from '../../../src/game/portableJson';
import {leftHand,encounterHandIds,combinationsForHand} from '../../../src/game/hands';
import {activeEncounterDice} from '../../../src/game/bosses';
import {sameSaveValue} from '../../../src/cloud/saveTransfer';
const root='artifacts/phase-6a/';
const a=JSON.parse(fs.readFileSync(root+'archive.json','utf8'));
const out=fs.createWriteStream(root+'trace.jsonl');
const pick=(v,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,v[k]]));
function inv(s){
 const d=s.diceInventory
 return Object.fromEntries(['roster','storage'].map(k=>[k,d[k].map(id=>[id,...(d.instances[id]?.effects??[]).map(e=>e.type+e.level)])]))
}
let r=newRun(a.session.state.seed,undefined,{rulesRevision:21}),s=r.state;
ledgerForState(s).runId=a.runId;
let checks=0;
for(const c of a.chunks){
 const i=c.ordinal,x=decodePortableJson(c.action),extra:any={};
 if(i===422){
   const alt=dispatch(cloneGameState(s),{type:'ACTIVATE_ITEM',itemId:2});
   const buy=dispatch(alt.state,decodePortableJson(a.chunks[423].action));
   console.log('card then buy',alt.error,buy.error,buy.state.gold,JSON.stringify(inv(buy.state)))
  }
  if(i===457){
   for(const replace of [0,1]){
    let v=cloneGameState(s);
    v.flameSlots[replace].type='epinephrine';
    if(replace===1){v.chargeXMult=1;v.chargeArmed=false;v.maxCharge=1}
    const res=dispatch(v,x);
    console.log('last Heart investment',v.flameSlots[replace].investedGold,res.state.score,res.error)
   }
  }
  if(i===430){
   for(const skip of [432,438,444]){
    let v=cloneGameState(s);
    for(let j=i;j<=452;j++){
     if(j===skip&&j!==444)continue;
     const action=decodePortableJson(a.chunks[j].action);
     if(j===444&&skip===444)action.dieIds=[16,22];
     const z=dispatch(v,action);
     if(z.error){console.log('branch stopped',skip,j,z.error);break}
     v=z.state;
     if(v.phase!=='round'||j===452){
      console.log('branch',skip,j,v.phase,v.score,v.lives,z.ledgerChunk.events.find(e=>e.kind==='round_attempt_finished')?.score);break
     }
    }
   }
  }
  if(x?.type==='BATTLE'){
  if(x.op==='move'){
   const b=restoreBattle(s),id=b.active;
   const v=b.inspect(id),p=v.board;
   extra.b={id,human:b.status("human").stage,opponent:b.status("opponent").stage,turn:b.turn,ap:b.ap,ls:b.lastStand,score:p.score,rem:p.manualRerollsRemaining,used:p.consumed,rule:p.boss,config:b.sequence===0?b.configuration.opponent:undefined}
  }
  r=replayBattleStep(cloneGameState(s),x,x.op==='enter'?guardianLaunch(s):undefined);
  if(extra.b)extra.b.after=r.state.battleJournal.pending?restoreBattle(r.state).inspect(extra.b.id).board.score:r.state.battleJournal.receipts.at(-1).result[extra.b.id+'Score']
 }else if(x){
  if(x.type==='PLAY'){
   extra.left=leftHand(x.hand);
   const test=(fn,act=x)=>{
    const copy=cloneGameState(s);fn(copy);const res=dispatch(copy,act);
    return res.error?null:res.ledgerChunk.events.find(e=>e.kind==='score_package_completed')?.score
   };
   if(s.round===17 && s.chargeXMult>1)extra.armed=test(z=>z.chargeArmed=true);
   extra.unarmed=test(z=>z.chargeArmed=false);
   if(s.round>=13){
    extra.plain=test(z=>{for(const d of [...z.dice,...Object.values(z.diceInventory.instances)])d.effects=d.effects.filter(e=>e.type!=='basic')});
    if(s.roundStartLives===1&&s.roundPlayCount===0)extra.epi=test(z=>{z.flameSlots[1].type='epinephrine';z.chargeXMult=1;z.chargeArmed=false})
   }
   extra.base=test(z=>z.handLevels[x.hand]=1);
   if(s.round===17){
    if(i>=457)extra.rawNoRail=dispatch(Object.assign(cloneGameState(s),{chargeArmed:false}),x).ledgerChunk.events.find(e=>e.kind==='hand_scored').score.raw;
    const options=[];
    for(const hand of encounterHandIds(s).filter(h=>!s.consumed.includes(h)))
     for(const dieIds of combinationsForHand(activeEncounterDice(s),hand,s.dieRoundState).slice(0,64)){
      if(options.length>=100)break;
      const value=test(()=>{},{type:'PLAY',hand,dieIds});
      if(value!=null)options.push({hand,dieIds,value})
     }
    extra.best=options.sort((a,b)=>a.value>b.value?-1:a.value<b.value?1:0)[0]
   }
  }
  r=dispatch(s,x)
 }
 assert(!r.error,i+' '+r.error);
 assert(sameSaveValue(encodePortableJson(r.ledgerChunk.action),c.action),'action '+i);
 s=r.state;
 assert(sameSaveValue(encodePortableJson(r.ledgerChunk.events),c.events),'events '+i);
 checks+=c.events.length;
 const row={i,treasury:s.treasury,...pick(s,'phase round target score gold temper lives roundTemper manualRerollsRemaining manualRerollsUsedThisRound consumed chargeXMult chargeArmed handLevels flameSlots infernoMultiplier'),...inv(s),...extra,
  detail:[0,22,40,60,63,79,108,118,119,120,122,124,158,220,265,291,292,293,294,295,297,475].includes(i)?pick(s,'quests npcProgression shop flameSelection chapterLifecycle itemInventory infernoRewards infernoProgress merchant'):undefined};
 out.write(JSON.stringify(row,(_,v)=>typeof v==='bigint'?String(v):v)+'\n')
}
out.end();
const final=encodePortableJson(compactCore(s));
console.log('events',checks,'different keys',Object.keys(final).filter(k=>!sameSaveValue(final[k],a.session.state[k])));
for(const ch of Object.values(s.chapterPlans)){const g=geography(s.seed,ch.chapterNumber,ch.kingdom);console.log(ch.kingdom,chapterDamage({...s,historyV2:decodePortableJson(a.chunks.flatMap(c=>c.events))},ch.chapterNumber),JSON.stringify(g.path),g.edge,g.scenery.length)}
delete final.debugTrace;delete a.session.state.debugTrace;
assert(sameSaveValue(final,a.session.state))
