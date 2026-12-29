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
import {encounterHandIds,combinationsForHand} from '../../../src/game/hands';
import {activeEncounterDice} from '../../../src/game/bosses';
import {sameSaveValue} from '../../../src/cloud/saveTransfer';
import {streetLaunch} from '../../../src/dev/alliedTrial';
import {restoreTeam} from '../../../src/game/battlePersistence';
import {createHash} from 'node:crypto';
import {compactRuntimeLedger,attachLedger} from '../../../src/game/ledger';
import {normalizeGameState} from '../../../src/game/engine';
import {serialize} from 'node:v8';
const root='artifacts/phase-7a/';
const read=f=>fs.readFileSync(root+f,'utf8');
const str=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v);
function inventory(s){
 const d=s.diceInventory;
 return Object.fromEntries(['roster','storage'].map(k=>[k,d[k].filter(id=>d.instances[id]).map(id=>id+':'+d.instances[id].effects.map(e=>e.type+e.level).join('+'))]))
}
for(let n=30;n<=36;n++){
 const raw=read('r'+n+'.json'),a=JSON.parse(raw),meta=JSON.parse(read('runs.json'))[n-1];
 assert.equal(createHash('sha256').update(raw).digest('hex'),meta.archive_hash);
 const out=fs.openSync(root+n+'.jsonl','w');
 let r=newRun(a.session.state.seed,undefined,{rulesRevision:a.session.state.rulesRevision}),s=r.state;
 ledgerForState(s).runId=a.runId;
 for(const c of a.chunks){
 const i=c.ordinal,x=decodePortableJson(c.action),extra:any={};
 assert.equal(i,s.nextActionId+Number(!!x));
 if(x?.type==='BATTLE'){
 if(x.op==='move'){
 const team=s.battleJournal.flight.team,b=team?restoreTeam(s):restoreBattle(s),id=x.command.participantId,p=b.inspect(id).board;
 extra.b={scores:Object.fromEntries((team?['human','ally','opponent']:['human','opponent']).map(k=>[k,b.inspect(k).board.score])),id,turn:b.turn,ap:team?b.ap(id):b.ap,ls:b.lastStand,score:p.score,rem:p.manualRerollsRemaining,used:p.consumed,faces:p.dice.map(d=>d.value),config:b.sequence===0?b.configuration:undefined};
 }
 r=replayBattleStep(cloneGameState(s),x,x.op==='enter'?(s.routing?.gate?.stage==='ready'?streetLaunch(s):guardianLaunch(s)):undefined);
 if(extra.b){let j=r.state.battleJournal;
 extra.b.after=j.pending?(j.flight.team?restoreTeam(r.state):restoreBattle(r.state)).inspect(extra.b.id).board.score:j.receipts.at(-1).result[extra.b.id+'Score']}
 }else if(x){
 if(x.type==='PLAY'){
 const test=(v,act=x)=>{const z=dispatch(v,act);return z.error?null:z.ledgerChunk.events.find(e=>e.kind==='score_package_completed')?.score};
 let v=cloneGameState(s);v.chargeArmed=false;extra.off=test(v);
 v=cloneGameState(s);v.handLevels[x.hand]=1;extra.base=test(v);
 extra.available=encounterHandIds(s).filter(h=>!s.consumed.includes(h)&&combinationsForHand(activeEncounterDice(s),h,s.dieRoundState).length);
 if(a.chunks.some((t,j)=>j>=i&&j<i+7&&t.events.some(e=>e.kind==='round_attempt_finished'&&e.outcome!=='cleared'))){
 let best=0n;for(const hand of extra.available)for(const dieIds of combinationsForHand(activeEncounterDice(s),hand,s.dieRoundState).slice(0,24)){
 const value=test(cloneGameState(s),{type:'PLAY',hand,dieIds});if(value>best){best=value;extra.best={hand,dieIds,value}}}
 }
 }
 r=dispatch(s,x)
 }
 assert(!r.error,n+' '+i+' '+r.error);
 assert(sameSaveValue(encodePortableJson(r.ledgerChunk.action),c.action),'action '+i);
 s=r.state;
 assert(sameSaveValue(encodePortableJson(r.ledgerChunk.events),c.events),'events '+i);
 compactRuntimeLedger(s);
 if(n===34 && i===1003){const z=compactCore(s);attachLedger(z,ledgerForState(s));s=normalizeGameState(z);compactRuntimeLedger(s)}
 if(n===34 && [408,520,988,1003,1814,2231,2261,2334,2342,2692].includes(i))fs.writeFileSync(root+i+'.bin',serialize({state:compactCore(s),chunks:decodePortableJson(a.chunks.slice(0,i+1)),runId:a.runId}));
 if(n===34&&i===1814)console.log('Tank legality',restoreTeam(s).humanActionError({type:'DEPLOY_TANK',dieId:103})??'legal');
 const row={i,...Object.fromEntries('phase round target score gold temper lives manualRerollsRemaining consumed chargeXMult chargeArmed handLevels flameSlots infernoMultiplier roundAttemptNumber'.split(' ').map(k=>[k,s[k]])),...inventory(s),...extra,items:s.itemInventory.slots.filter(Boolean).map(t=>t.type),npc:s.npcProgression,flames:s.flameSelection,rewards:s.infernoRewards};
 fs.writeSync(out,str(row)+'\n');
 }
 fs.closeSync(out);
 const final=encodePortableJson(compactCore(s));
 console.log(n,a.chunks.length,'different keys',Object.keys(final).filter(k=>!sameSaveValue(final[k],a.session.state[k])));
 const maps=Object.values(s.chapterPlans).map(ch=>{const g=geography(s.seed,ch.chapterNumber,ch.kingdom);return {...ch,damage:chapterDamage({...s,historyV2:decodePortableJson(a.chunks.flatMap(c=>c.events))},ch.chapterNumber),path:g.path,edge:g.edge}});
 fs.writeFileSync(root+n+'maps.json',str(maps));
 delete final.debugTrace;delete a.session.state.debugTrace;
 assert(sameSaveValue(final,a.session.state))
}
