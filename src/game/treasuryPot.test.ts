import { fixtureAction } from '../dev/characters/questFixtures';
import type { Action } from './types';
import { expect, it } from 'vitest';
import { kingdomFixture } from '../dev/kingdoms/fixtures';
import { POT_IDS, treasuryForChapter, beginTreasury } from './treasuries';
import { archiveTargets, bankGold, mintTarget, potHand } from './treasuryPot';
import { dispatch, validateAction } from './engine';
import { legalHandCombinations } from './selection';
import { availableHandIds } from './hands';
import { projectHandPlayback } from './handPlayback';
import { scorePresentation } from './scorePresentation';
import { Resolver } from './effects';
import { placeFlameInstance } from './flames';
import { unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { MemoryRunRepository } from './runRepository';
import { chunkForResolution, sessionForState } from './ledger';
import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { POWER_RULESET, POT_RULESET, CURRENT_RULESET, SUSTAINED_RULESET } from './rulesRevision';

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


it('defaults Daily to 34 and replays issued revisions 23 and 24',()=>{
  expect(CURRENT_RULESET).toBe(POWER_RULESET);
  for(const rules of [CURRENT_RULESET,SUSTAINED_RULESET,POT_RULESET]){
    const daily=dailyChallengeAt(Date.now(),rules);
    const initial=replayDailyActions(daily,[]).state;
    const action={type:'MANUAL_REROLL' as const,dieIds:[initial.dice[0].id]};
    const replay=replayDailyActions(daily,[action]);
    expect(replay.state.rulesRevision).toBe(rules===POWER_RULESET?34:rules===POT_RULESET?24:23);
    expect(replay.state.dice).toEqual(dispatch(initial,action).state.dice);
  }
});
it('Archive targets survive a snapshot import and retry, never retaining forfeited Gold',async()=>{
  const s=kingdomFixture('clockwork','treasury',false,'archive','fresh',false,true).state;
  const initial=structuredClone(s.treasury!.eligible);
  s.consumed=availableHandIds(s);
  s.treasury!.bonus=5;
  s.treasury!.rewarded=[initial[0]];
  const repo=new MemoryRunRepository(), other=new MemoryRunRepository();
  await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
  await other.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
  const restored=(await other.load('normal'))!.session.state;
  expect(restored.treasury).toEqual(s.treasury);
  const back=dispatch(restored,{type:'RETREAT'}).state;
  unlockFixtureShop(back);
  const retry=dispatch(back,{type:'RETRY_ROUND'});
  expect(retry.error).toBeUndefined();
  expect(retry.state.treasury).toMatchObject({eligible:initial,rewarded:[],bonus:0});
});
it('does not reopen a completed accumulator for contributions or payment',()=>{
  const s=kingdomFixture('clockwork','treasury-payout',false,'mine','fresh',false,true).state;
  const win=dispatch(s,{type:'PLAY',hand:'chance',dieIds:legalHandCombinations(s,'chance')[0]});
  const cues=win.events.filter(e=>e.potDelta||e.treasuryCredit);
  expect(cues).toHaveLength(2);
  for (const speed of ['sequenced','accelerated'] as const) {
    const {events}=projectHandPlayback(win,true,speed);
    const pulse=events.findIndex(e=>e.outcomeCue==='win');
    expect(pulse).toBeGreaterThan(0);
    expect(events[pulse+1].potDelta).toBeGreaterThan(0);
    expect(events.findIndex(e=>e.treasuryCredit)).toBeGreaterThan(pulse+1);
    expect(scorePresentation(events[pulse+1])).toBeNull();
  }
  for(const e of cues)expect(scorePresentation(e)).toBeNull();
  expect(win.events.findIndex(e=>e.type==='ROUND_CLEARED')).toBeLessThan(win.events.indexOf(cues[1]));
});
it('resolves a Bank wager only on commitment, without reopening the opportunity',()=>{
  const s=kingdomFixture('clockwork','treasury',false,'bank','fresh',false,true).state;
  placeFlameInstance(s,'doubleOrNothing',50);
  s.handLevels.pair=4;
  s.dice.forEach(d=>d.value=6);
  const offered=dispatch(s,{type:'PLAY',hand:'pair',dieIds:[0,1]}).state;
  expect(offered.scoreWagers.pendingDoubleOrNothing).toBeTruthy();
  expect(offered.treasury!.bonus).toBe(0);
  const keep=dispatch(offered,{type:'DECLINE_DOUBLE_OR_NOTHING',reason:'ignored'});
  expect(keep.state.treasury!.bonus).toBe(bankGold(offered.score,s.target));
  expect(keep.state.treasury!.bonus).toBeGreaterThan(0);
  const lost=dispatch(offered,{type:'ACCEPT_DOUBLE_OR_NOTHING'});
  expect(lost.state.treasury).toMatchObject({bonus:0,bankScore:0n,bankPackage:offered.treasury!.bankPackage});
});
it('preserves the historical Foundry when restoring a revision 23 snapshot',async()=>{
  const s=kingdomFixture('clockwork','treasury',false,'foundry','fresh',true).state;
  s.rulesRevision=23;
  new Resolver(s).startRound();
  const repo=new MemoryRunRepository();
  await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
  const restored=(await repo.load('normal'))!.session.state;
  expect(restored.treasury?.id).toBe('foundry');
  const play=dispatch(restored,{type:'PLAY',hand:'chance',dieIds:legalHandCombinations(restored,'chance')[0]});
  expect(play.state.temper).toBe(restored.temper+1);
});

it('reconstructs the Archive after genuine Round 1 and 2 commands under trusted revision 24',()=>{
  const challenge={...dailyChallengeAt(Date.now(),POT_RULESET),seed:kingdomFixture('clockwork','treasury',false,'archive','fresh',false,true).state.seed};
  let s=replayDailyActions(challenge,[]).state;
  const commands:Action[]=[];
  while(s.round<3 && commands.length<65){
    const action=fixtureAction(s)!;
    const step=dispatch(s,action);
    expect(step.error).toBeUndefined();
    commands.push(action);
    s=step.state;
  }
  expect(s.treasury?.id).toBe('archive');
  expect(s.chapterLifecycle[1]?.precedingHands?.[1]?.length).toBeGreaterThan(0);
  expect(s.chapterLifecycle[1]?.precedingHands?.[2]?.length).toBeGreaterThan(0);
  const play=fixtureAction(s)!;
  const result=dispatch(s,play);
  expect(result.error).toBeUndefined();
  const replay=replayDailyActions(challenge,[...commands,play]);
  expect(replay.state.treasury).toEqual(result.state.treasury);
  expect(replay.state.dice).toEqual(result.state.dice);
});

it('a failed All In consumes the Bank opportunity at zero',()=>{
  const s=kingdomFixture('clockwork','treasury',false,'bank','fresh',false,true).state;
  placeFlameInstance(s,'allIn',30);
  s.dice.forEach(d=>d.value=1);
  const arm=dispatch(s,{type:'TOGGLE_ALL_IN'});
  expect(arm.error).toBeUndefined();
  const lost=dispatch(arm.state,{type:'PLAY',hand:'pair',dieIds:[0,1]});
  expect(lost.error).toBeUndefined();
  expect(lost.state.treasury?.bankPackage).toBeTruthy();
  expect(lost.state.treasury).toMatchObject({bankScore:0n,bonus:0});
});
it('rewind discards the prior payout, usage and targets along with the abandoned Chapter',()=>{
  const s=kingdomFixture('clockwork','treasury-payout',false,'archive','maximum',false,true).state;
  const win=dispatch(s,{type:'PLAY',hand:'chance',dieIds:legalHandCombinations(s,'chance')[0]});
  expect(win.state.roundSummary?.sources.treasuryGold).toBe(20);
  const shop=dispatch(win.state,{type:'CONTINUE_ROUND_SUMMARY'}).state;
  const machine=shop.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
  const rewind=dispatch(shop,{type:'ACTIVATE_ITEM',itemId:machine.id});
  expect(rewind.error).toBeUndefined();
  expect(rewind.state.round).toBe(1);
  expect(rewind.state.gold).toBe(0);
  expect(rewind.state.chapterLifecycle[1]?.archiveTargets).toBeUndefined();
  expect(rewind.state.chapterLifecycle[1]?.precedingHands).toBeUndefined();
});
it('a spent Vault still permits ordinary rerolls and a Left win pays no Bank bonus',()=>{
  const v=kingdomFixture('clockwork','treasury',false,'vault','fresh',false,true).state;
  v.treasury!.bonus=0;
  const reroll=dispatch(v,{type:'MANUAL_REROLL',dieIds:[0]});
  expect(reroll.error).toBeUndefined();
  expect(reroll.state.treasury!.bonus).toBe(0);
  const b=kingdomFixture('clockwork','treasury-payout',false,'bank','fresh',false,true).state;
  const win=dispatch(b,{type:'PLAY',hand:'chance',dieIds:legalHandCombinations(b,'chance')[0]});
  expect(win.state.roundSummary?.sources.treasuryGold).toBe(0);
});
