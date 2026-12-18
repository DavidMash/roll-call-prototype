import { performance } from 'node:perf_hooks';
import { createDiceTesterRound } from '../../../src/game/diceAnimationTester';
import { planQualification } from '../../../src/game/hands';
import { canonicalPlayPreview } from '../../../src/game/playPreview';
import { dispatch } from '../../../src/game/engine';
import { cloneGameState } from '../../../src/game/ledger';
import { Resolver } from '../../../src/game/effects';
import { boardSnapshot } from '../../../src/game/telemetry';

function median(fn: () => unknown) {
  const times: number[] = [];
  for (let i=0;i<24;i++) {
    const start=performance.now();
    fn();
    if(i>2) times.push(performance.now()-start);
  }
  return +times.sort((a,b)=>a-b)[10].toFixed(3);
}
for (const complex of [false,true]) {
 const {state}=createDiceTesterRound(Array.from({length:complex?7:5},(_,i)=>({
   editorId:i,effects:complex ? (i<2 ? [{type:'bootleg' as const,level:2}]
     : [{type:'kingpin' as const,level:1},{type:'doubleTime' as const,level:1}]) : []})), 'ownership-cost');
 const ids=state.dice.map(d=>d.id);
 const play=()=>dispatch(state,{type:'PLAY',hand:'chance',dieIds:ids});
 const sample=play();
 if(sample.error || sample.state.phase==='error')throw Error(sample.error ?? 'resolution error');
 const eventResolver=new Resolver(cloneGameState(state));
 console.log({complex,events:sample.events.length,qualify:median(()=>planQualification(state.dice,'chance',ids)),
   preview:median(()=>canonicalPlayPreview(state,'chance',ids)),clone:median(()=>cloneGameState(state)),
   context:median(()=>new Resolver(state)),play:median(play),
   snapshot:median(()=>boardSnapshot(state)),
   emit:median(()=>eventResolver.emit({type:'MANUAL_REROLL_STARTED',dieIds:ids,message:'Timing fixture'}))});
}
