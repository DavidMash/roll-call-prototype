import { expect, it } from 'vitest';
import { kingdomFixture } from '../dev/kingdoms/fixtures';
import { POT_IDS, treasuryForChapter, beginTreasury } from './treasuries';
import { archiveTargets, bankGold, mintTarget, potHand } from './treasuryPot';
import { dispatch, validateAction } from './engine';
import { legalHandCombinations } from './selection';
import { availableHandIds } from './hands';

it('shuffles complete bags without boundary repeats and preserves historical Foundries', () => {
  for (let seed=0;seed<15;seed++) {
    const bag = Array.from({length:18},(_,i)=>treasuryForChapter(String(seed),i+1,24));
    for (const i of [0,6,12]) expect(new Set(bag.slice(i,i+6))).toEqual(new Set(POT_IDS));
    expect(bag.some((id,i)=>bag[i-1]===id)).toBe(false);
    expect(Array.from({length:7},(_,i)=>treasuryForChapter(String(seed),i+1,23))).toContain('foundry');
  }
});
it('uses exact first manual Right Hand scores including zero',()=>{
  const u = 10n**130n;
  expect([0,40,100,240,500,650,800,1000,5000].map(n=>bankGold(BigInt(n)*u,1000n*u))).toEqual([0,1,2,6,12,16,20,25,25]);
  const t = beginTreasury('bank',[],false,'1');
  for (const [i,n] of [500,0,1000].entries()) potHand(t,'pair',i!==0,true,[1,2],BigInt(n),String(i));
  expect(t.bankScore).toBe(0n);
});
it('counts distinct physical participants including Free Plays and clamps the last contribution',()=>{
  const t=beginTreasury('mine',[],false,'1');
  for(let i=0;i<5;i++) potHand(t,'pair',false,true,[1,2,3,4,4],0n,'f');
  potHand(t,'ones',true,false,[1,2,3],0n,'a');
  expect(t.bonus).toBe(23);
  expect(potHand(t,'ones',true,false,[1,2,3,4,5],0n,'b')).toHaveLength(2);
  expect(t.bonus).toBe(25);
});
it('Mint follows identity, switches on hit, replaces missing targets and stops at cap',()=>{
  const t=beginTreasury('mint',[],false,'1'); t.pot=true;
  mintTarget(t,'s',3,[1]); expect(t.targetId).toBe(1);
  mintTarget(t,'s',3,[2,1]); expect(t.targetId).toBe(1);
  mintTarget(t,'s',3,[2]); expect(t.targetId).toBe(2);
  for(let i=0;i<5;i++){
    const id=t.targetId!;
    potHand(t,'ones',false,false,[id,id],1n,'f');
    mintTarget(t,'s',3,[1,2],true);
    expect(t.targetId).not.toBe(id);
  }
  expect(t.targetId).toBeUndefined(); expect(t.bonus).toBe(25);
});
it('Archive ranks repeated usage and rewards each manual target once',()=>{
  const hands=archiveTargets('s',1,['ones','twos','threes','fours','pair'],['ones','ones','pair']);
  expect(hands).not.toContain('ones');
  const t=beginTreasury('archive',hands,false,'1');
  for(const manual of [false,true,true]) potHand(t,'pair',manual,true,[1,2],10n,'a');
  expect(t.bonus).toBe(5);
});
it.each(POT_IDS)('%s holds contributions until clear, then settles once',id=>{
  const s=kingdomFixture('clockwork','treasury',false,id,'fresh',false,true).state;
  expect(s.treasury?.pot).toBe(true);
  expect(s.boss).toBeNull();
  const before=s.gold;
  s.dice.forEach(d=>d.value=6);
  const play={type:'PLAY' as const,hand:'pair' as const,dieIds:legalHandCombinations(s,'pair')[0]};
  s.target=100000n;
  const first=dispatch(s,play);
  expect(first.error).toBeUndefined();
  expect(first.state.gold).toBe(before);
  if(id==='tax')expect(first.state.treasury?.bonus).toBe(20);
  if(id==='mine')expect(first.state.treasury?.bonus).toBe(2);
  s.target=1n;
  const win=dispatch(s,play);
  const summary=win.state.roundSummary!;
  expect(summary.treasury).toMatchObject({guaranteedGold:0,guaranteedTemper:0});
  expect(summary.sources.treasuryGold).toBe(summary.treasury!.trial.bonus);
  expect(summary.sources.bossRewardGold).toBe(0);
  if(id==='bank')expect(summary.sources.treasuryGold).toBe(25);
  expect(validateAction(win.state,play)).toBeTruthy();
  expect(win.ledgerChunk.events.filter(e=>e.kind==='shop_transaction'&&e.transaction.type==='round_payout')).toHaveLength(1);
});
it('Vault spends only provisional Gold and never sells extra rolls',()=>{
  const s=kingdomFixture('clockwork','treasury',false,'vault','fresh',false,true).state;
  expect(validateAction(s,{type:'BUY_VAULT_REROLL',attemptKey:s.treasury!.attemptKey,purchases:0})).toBeTruthy();
  const r=dispatch(s,{type:'MANUAL_REROLL',dieIds:[s.dice[0].id]});
  expect(r.error).toBeUndefined();
  expect(r.state.treasury?.bonus).toBe(20); expect(r.state.gold).toBe(s.gold);
  expect(r.state.manualRerollsRemaining).toBe(s.manualRerollsRemaining-1);
  expect(availableHandIds(r.state)).toEqual(availableHandIds(s));
});
