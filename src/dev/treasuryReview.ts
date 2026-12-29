import { dispatch, newRun } from '../game/engine';
import { fixtureAction } from './characters/questFixtures';
import { IndexedDbRunRepository } from '../game/runRepository';
import { chunkForResolution, sessionForState } from '../game/ledger';
import { kingdomFixture, unlockFixtureShop } from './kingdoms/fixtures';
import { POT_IDS } from '../game/treasuries';
import { placeFlameInstance, recalculateMaxCharge } from '../game/flames';
import { createCollectibleDie } from '../game/dice';
import { createDieEffect, resetDieRoundState } from '../game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';

// This module is loaded only by the development route. No campaign database is opened.
export async function treasuryReview() {
  const url=new URL(location.href);
  const id=POT_IDS.find(x=>x===url.searchParams.get('id')) ?? 'mint';
  const mode=(['low','maximum','retry','win','camp','charge','golden','dense','zero'] as const)
    .find(x=>x===url.searchParams.get('mode')) ?? 'fresh';
  const resolution=mode==='win' && url.searchParams.has('resolution');
  const repo=new IndexedDbRunRepository((resolution?'resolution-pot-30-':'review-pot-24-')+id+'-'+mode);
  if(url.searchParams.has('reset')){
    await repo.remove('normal');
    url.searchParams.delete('reset');
    history.replaceState(null,'',url);
  }
  if(await repo.load('normal'))return repo;
  const s=kingdomFixture('clockwork',mode==='camp'?'treasury-preparation':mode==='win'?'treasury-payout':'treasury',
    false,id,mode==='low'||mode==='maximum'||mode==='retry'?mode:'fresh',true,true,resolution).state;
  if (id==='archive' && mode==='fresh') {
    // Preserve genuine preceding Plays and journal entries for this comparison.
    let run=newRun(s.seed,undefined,{rulesRevision:24});
    const chunks=[run.ledgerChunk];
    while (run.state.round < 3 && chunks.length < 66) {
      const action=fixtureAction(run.state);
      if (!action) throw Error('Archive preview could not advance.');
      run=dispatch(run.state,action);
      if (run.error) throw Error(run.error);
      chunks.push(run.ledgerChunk);
    }
    if (run.state.treasury?.id!=='archive') throw Error('Archive preview did not reach Round 3.');
    await repo.commit('normal',run.session,chunks);
    return repo;
  }
  if(mode==='camp')unlockFixtureShop(s);
  if(mode==='zero' && s.treasury)s.treasury.bonus=0;
  if(mode==='charge'){
    placeFlameInstance(s,'momentum',100);
    recalculateMaxCharge(s);s.chargeXMult=2;s.infernoMultiplier=5n;
    s.dice.forEach((d,i)=>d.value=i<2?6:1);
  }
  if(mode==='dense'||mode==='golden'){
    const inv=s.diceInventory;
    if(mode==='dense'){
      for(let i=5;i<7;i++){inv.instances[i]=createCollectibleDie(i);inv.roster.push(i)}
      inv.nextDieId=7;
    }
    const d=rosterDice(s)[0];
    d.effects=[createDieEffect(d.id,'golden'),createDieEffect(d.id,'bonus')];
    d.value=6;
    syncActiveDiceProjection(s);
    s.dieRoundState=resetDieRoundState(rosterDice(s));
  }
  await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
  return repo;
}
