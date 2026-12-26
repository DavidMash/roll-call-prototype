// Single changed Training purchase. Stop on first resolution or divergence.
import fs from 'node:fs';
import {newRun,dispatch} from '../../../src/game/engine';
import {decodePortableJson} from '../../../src/game/portableJson';
import {compactRuntimeLedger} from '../../../src/game/ledger';
const a=JSON.parse(fs.readFileSync('artifacts/phase-7a/r33.json','utf8'));
for(const hand of ['fullHouse','pair','fourKind','chance','sixes']){
 let s=newRun(a.session.state.seed,undefined,{rulesRevision:a.session.state.rulesRevision}).state;
 for(let i=1;i<=32;i++){
  const x=decodePortableJson(a.chunks[i].action);
  if(i===18)x.hand=hand;
  const result=dispatch(s,x);
  if(result.error)throw Error(i+' '+result.error);
  s=result.state;compactRuntimeLedger(s);
  if(i===18)console.log(hand,'balance',s.gold);
  if(i>18&&s.phase!=='round'){
   const e=result.ledgerChunk.events.find(e=>e.kind==='round_attempt_finished');
   console.log(i,e?.outcome,e?.score,s.lives);
   break;
  }
 }
}
