import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createDiceTesterRound } from '../../../src/game/diceAnimationTester';
import { canonicalPlayPreview } from '../../../src/game/playPreview';
import { dispatch } from '../../../src/game/engine';
import { combinationsForHand, encounterHandIds } from '../../../src/game/hands';
import { stringifyExactJson } from '../../../src/game/scoreMath';

function fixture(size: number, forged: boolean) {
  return createDiceTesterRound(Array.from({length:size}, (_,editorId) => ({
    editorId, effects: forged && editorId === 0 ? [{ type:'bootleg' as const, level:2 }]
      : forged ? [{ type:'kingpin' as const, level:2 },{ type:'blackMarket' as const, level:1 }] : [],
  })), '5b1-board-audit').state;
}
for (const [size, forged] of [[1,false],[5,false],[7,true]] as const) {
  const state = fixture(size, forged);
  const other = fixture(size, forged);
  const before = stringifyExactJson(state), otherBefore = stringifyExactJson(other);
  const times: number[] = [];
  let candidates = 0;
  for(let i=0;i<16;i++) {
    const start=performance.now();
    candidates=0;
    for(const hand of encounterHandIds(state)) {
      for(const ids of combinationsForHand(state.dice, hand, state.dieRoundState)) {
        canonicalPlayPreview(state, hand, ids);
        candidates++;
      }
    }
    if(i) times.push(performance.now()-start);
  }
  assert.equal(stringifyExactJson(state),before);
  const action = {type:'PLAY' as const, hand:'chance' as const, dieIds:state.dice.map(d=>d.id)};
  const first=dispatch(state,action), second=dispatch(other,action);
  assert.equal(first.error,undefined);
  assert.equal(first.state.phase === 'error',false);
  assert.equal(first.state.score,second.state.score);
  assert.deepEqual(first.state.randomState,second.state.randomState);
  assert.equal(stringifyExactJson(other),otherBefore);
  const partial = { inventory:state.diceInventory,runtime:state.dieRoundState,hands:state.handLevels,used:state.consumed,
    score:state.score,rerolls:state.manualRerollsRemaining };
  console.log({size,forged,candidates,medianMs:+times.sort((a,b)=>a-b)[7].toFixed(2),
    partialBytes:Buffer.byteLength(stringifyExactJson(partial)),sameDieIds:other.dice[0].id===state.dice[0].id,
    settledScore:first.state.score.toString()});
}
const marker=(human:bigint,npc:bigint)=>human+npc===0n?5000n:(10000n*human+(human+npc)/2n)/(human+npc);
const u=10n**399n;
assert.deepEqual([[0n,0n],[u,u],[3n*u,u],[u,3n*u],[u+1n,u]].map(([h,n])=>marker(h,n)),[5000n,5000n,7500n,2500n,5000n]);
console.log('400-digit ratio checks passed; a one-point lead still needs a separate exact lead label.');
