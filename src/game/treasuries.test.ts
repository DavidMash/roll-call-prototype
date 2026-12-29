import { describe, expect, it } from 'vitest';
import { kingdomFixture, unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { TREASURY_IDS, bankReward, beginTreasury, recordMintRoll, recordTreasuryHand, treasuryForChapter, type TreasuryId } from './treasuries';
import { dispatch, newRun, validateAction } from './engine';
import { Resolver } from './effects';
import { ensureChapterPlan } from './chapters';
import { kingdomForChapter } from './kingdoms';
import { createDieEffect, resetDieRoundState } from './specialDice';
import { legalHandCombinations } from './selection';
import { chunkForResolution, sessionForState } from './ledger';
import { MemoryRunRepository } from './runRepository';
import { availableHandIds } from './hands';
import { currentQuest } from './quests';
import { grantItem } from './items';
import { placeFlameInstance } from './flames';

function start(id: TreasuryId, win = false) {
  const s = kingdomFixture('clockwork',win ? 'treasury-payout' : 'treasury',false,id).state;
  s.dice.forEach((d,i)=>{d.value=i<2?6:1;});
  return s;
}
function portable(state: ReturnType<typeof start>) {
  return {session:sessionForState(state), chunk:chunkForResolution(state,null,null,0)};
}

describe('revision 13 Treasuries',()=>{
  it('draws independent, reproducible seven-location bags including the first Chapter',()=>{
    const pairs=new Set<string>();
    for(let seed=0;seed<160;seed++){
      const key='treasury-bag-'+seed;
      const ids=Array.from({length:21},(_,i)=>treasuryForChapter(key,i+1));
      for(const offset of [0,7,14]) expect(new Set(ids.slice(offset,offset+7))).toEqual(new Set(TREASURY_IDS));
      expect(ids.some((v,i)=>ids[i-1]===v)).toBe(false);
      pairs.add(kingdomForChapter(key,1)+'/'+ids[0]);
    }
    expect(pairs.size).toBe(3*7);
    const state=newRun('plan-before-actions', undefined, { rulesRevision: 23 }).state;
    new Resolver(state).manualReroll([0]);
    const frozen=ensureChapterPlan(state,11);
    expect(frozen.treasury).toBe(treasuryForChapter(state.seed,11));
    expect(frozen.kingdom).toBe(kingdomForChapter(state.seed,11));
    expect(ensureChapterPlan(state,11)).toBe(frozen);
    expect(newRun(state.seed,undefined,{rulesRevision:12}).state.chapterPlans[1]?.treasury).toBeUndefined();
  });
  it.each(TREASURY_IDS)('settles %s once, reconciles currencies and enters the Shop',id=>{
    const state=start(id,true);
    const hand=id==='bank'||id==='tax'?'pair':'sixes';
    const win=dispatch(state,{type:'PLAY',hand,dieIds:legalHandCombinations(state,hand)[0]});
    expect(win.error).toBeUndefined();
    const summary=win.state.roundSummary!;
    expect(summary.treasury).toMatchObject({guaranteedGold:15,guaranteedTemper:2,trial:{id}});
    expect(summary.sources.bossRewardGold).toBe(0);
    expect(summary.temper.miniBoss).toBe(0);
    expect(Object.values(summary.sources).reduce((a,b)=>a+b,0)).toBe(summary.totalGoldEarned);
    expect(summary.sources.treasuryGold).toBe(15+summary.treasury!.bonusGold);
    expect(win.ledgerChunk.events.filter(e=>e.kind==='shop_transaction'&&e.transaction.type==='round_payout')).toHaveLength(1);
    const next=dispatch(win.state,{type:'CONTINUE_ROUND_SUMMARY'});
    expect(next.state.phase).toBe('shop');
    expect(next.state.specialOffer).toBeNull();
    expect(next.state.specialOfferRepetition).toEqual(state.specialOfferRepetition);
    expect(dispatch(next.state,{type:'CONTINUE_ROUND_SUMMARY'}).error).toBeTruthy();
  });
  it('uses exact, unclipped Bank thresholds and locks the first Right Hand',()=>{
    const unit=10n**110n, goal=100n*unit;
    for(const [pct,reward,below] of [[10,5,0],[25,10,5],[50,15,10],[100,25,15]]){
      expect(bankReward(BigInt(pct)*unit-1n,goal)).toBe(below);
      expect(bankReward(BigInt(pct)*unit,goal)).toBe(reward);
    }
    const t=beginTreasury('bank',[],false,'test');
    recordTreasuryHand(t,'pair','freePlay',true,[1,2],5n*unit,goal,'first',false);
    recordTreasuryHand(t,'threeKind','manual',true,[0,1,2],goal*100n,goal,'later',false);
    expect(t).toMatchObject({bankPackage:'first',bonus:0,bankScore:5n*unit});
  });
  it('forfeits the first Bank score when Double or Nothing removes its package',()=>{
    const state=start('bank');
    placeFlameInstance(state,'doubleOrNothing',50);
    state.handLevels.pair=4;
    const engine=new Resolver(state);
    engine.play('pair',[0,1]);
    expect(state.treasury!.bonus).toBeGreaterThan(0);
    expect(state.scoreWagers.pendingDoubleOrNothing).toBeTruthy();
    engine.acceptDoubleOrNothing();
    expect(state.treasury).toMatchObject({bonus:0,bankScore:0n});
  });
  it('counts unique physical participants once per play including Free Plays',()=>{
    const t=beginTreasury('mine',[],false,'test');
    recordTreasuryHand(t,'pair','manual',true,[1,1,2],10n,100n,'one',false);
    expect(t).toMatchObject({progress:2,bonus:5});
    recordTreasuryHand(t,'threes','freePlay',false,[1,3,4],10n,100n,'two',true);
    recordTreasuryHand(t,'fullHouse','manual',true,[0,1,2,3,4],10n,100n,'three',true);
    expect(t).toMatchObject({progress:10,bonus:25});
    const state=start('mine');
    state.dice[1].value=1;
    state.diceInventory.instances[0].effects.push(createDieEffect(0,'doubleTime',3));
    state.dieRoundState=resetDieRoundState(state.dice.filter(d=>d.owner==='player'));
    new Resolver(state).play('sixes',[0],'freePlay');
    expect(state.treasury?.progress).toBe(1);
  });
  it('deducts Tax from the reserve on genuine Right Hands, including the clear',()=>{
    const s=start('tax'),wallet=s.gold;
    for(let i=0;i<6;i++){
      s.dice[0].value=6;s.dice[1].value=6;
      new Resolver(s).play('pair',[0,1],'freePlay');
      expect(s.gold).toBe(wallet);
      expect(s.treasury!.bonus).toBe(Math.max(0,20-5*i));
    }
    const clear=start('tax',true);
    const result=dispatch(clear,{type:'PLAY',hand:'pair',dieIds:[0,1]});
    expect(result.state.roundSummary!.treasury!.bonusGold).toBe(20);
    expect(result.state.lastRoundPayout!.heldGoldSnapshot).toBe(clear.gold);
  });
  it('removes a Bank credit when its awarded score is sacrificed',()=>{
    const s=start('bank');
    placeFlameInstance(s,'burnItDown',50);
    s.handLevels.pair=4;
    const engine=new Resolver(s);
    engine.play('pair',[0,1]); expect(s.treasury!.bonus).toBeGreaterThan(0);
    engine.burnItDown(); expect(s.treasury!.bonus).toBe(0);
    expect(s.treasury!.bankPackage).toBeDefined();
  });
  it('prices only a Vault purchase, rejects stale purchases and offers rescue on a dead board',()=>{
    const s=start('vault'), t=s.treasury!, wallet=s.gold;
    expect(s.manualRerollsRemaining).toBe(0);
    s.consumed=availableHandIds(s);
    new Resolver(s).evaluate();
    expect(s.phase).toBe('round');
    let current=s;
    for(let i=0;i<5;i++){
      const buy={type:'BUY_VAULT_REROLL' as const,attemptKey:t.attemptKey!,purchases:i};
      const next=dispatch(current,buy);
      expect(next.error).toBeUndefined();
      expect(next.state.manualRerollsRemaining).toBe(i+1);
      expect(next.state.gold).toBe(wallet);
      expect(validateAction(next.state,buy)).toBeTruthy();
      current=next.state;
    }
    expect(current.treasury?.bonus).toBe(0);
    expect(validateAction(current,{type:'BUY_VAULT_REROLL',attemptKey:t.attemptKey!,purchases:5})).toBeTruthy();
  });
  it('pays the current Mint table per additional roll and clips the final award to the reserve',()=>{
    for (const [index, award] of [1,1,1,3,5,10,15,15,15].entries()) {
      const t = beginTreasury('mint', [], false, 'current');
      recordMintRoll(t, 44, index+1, 16);
      expect(t.bonus).toBe(award);
      t.bonus = 24;
      recordMintRoll(t, 44, index+1, 16);
      expect(t.mintRoll?.earned).toBe(1);
      recordMintRoll(t, 44, index+1, 16);
      expect([t.bonus,t.mintRoll?.earned]).toEqual([25,0]);
    }
  });
  it('uses the selected Mint die’s reported face, excludes other rolls and caps the reserve',()=>{
    for(const [face,value] of [0,0,0,0,2,5,10,15,15,15].entries()){
      if(!face)continue;
      const t=beginTreasury('mint',[],false,'test');
      recordMintRoll(t,44,face,15); expect(t.bonus).toBe(value);
      for(let i=0;i<20;i++)recordMintRoll(t,44,9,15);
      expect(t.bonus).toBe(25);
    }
    const s=start('mint');
    new Resolver(s).manualReroll([0]); expect(s.treasury?.progress).toBe(0);
    s.dice[0].value=6;
    new Resolver(s).play('sixes',[0]);
    const mint=s.treasury!.mintRoll!;
    const roll=[...s.historyV2].reverse().find(e=>e.kind==='roll_batch' && e.reason==='juggler');
    expect(roll?.kind==='roll_batch' && roll.results.find(r=>r.dieId===mint.dieId)?.afterFace).toBe(mint.face);
  });
  it.each(['archive','foundry'] as const)('tracks distinct %s Hands through Free Plays and scorecard reuse', id=>{
    const s=start(id),t=s.treasury!;
    expect(t.eligible).not.toContain('pair');
    expect(t.eligible).not.toContain('sevens');
    new Resolver(s).play('sixes',[0],'freePlay');
    expect(t.bonus).toBe(id==='archive'?5:0);
    s.dice[0].value=6;
    new Resolver(s).play('sixes',[0]);
    expect(t.rewarded).toEqual(['sixes']);
    const before=t.bonus;
    s.consumed=[];s.dice[0].value=6;
    new Resolver(s).play('sixes',[0]);
    expect(t.bonus).toBe(before);
  });
  it.each(TREASURY_IDS)('limits Silencer to the detrimental ongoing rule of %s', id=>{
    const s=start(id), item=s.itemInventory.slots.find(it=>it?.type==='silencer')!;
    const action={type:'ACTIVATE_ITEM' as const,itemId:item.id};
    if (!['bank','tax','mine'].includes(id)) {expect(validateAction(s,action)).toBeTruthy();return;}
    const next=dispatch(s,action).state;
    expect(next.bossSilenced).toBe(true);
    new Resolver(next).play('pair',[0,1]);
    expect(next.treasury!.bonus).toBe(id==='tax'?25:id==='mine'?5:bankReward(next.treasury!.bankScore!,next.target));
  });
  it('freezes Archive eligibility from both cleared prior Rounds, including a genuine Free Play', () => {
    let { state } = newRun(start('archive').seed, undefined, { rulesRevision: 23 });
    state.dice[0].value = 1;
    new Resolver(state).play('ones', [0], 'freePlay');
    expect(state.attemptHands).toEqual(['ones']);
    function clearAndContinue(hand: 'twos' | 'threes', face: 2 | 3) {
      state.handLevels[hand] = 500;
      state.dice[0].value = face;
      const play = dispatch(state, { type: 'PLAY', hand, dieIds: [state.dice[0].id] });
      expect(play.error).toBeUndefined();
      expect(play.state.phase).toBe('roundSummary');
      state = dispatch(play.state, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
      if (state.shop?.encounterIntro) state = dispatch(state, { type: 'CONTINUE_BOSS_INTRO' }).state;
      unlockFixtureShop(state);
      state = dispatch(state, { type: 'NEXT_ROUND' }).state;
    }
    clearAndContinue('twos', 2);
    clearAndContinue('threes', 3);
    expect(state.chapterLifecycle[1]?.precedingHands).toEqual({ 1: ['ones', 'twos'], 2: ['threes'] });
    expect(state.treasury?.id).toBe('archive');
    expect(state.treasury!.eligible).toContain('sixes');
    for (const used of ['ones', 'twos', 'threes']) expect(state.treasury!.eligible).not.toContain(used);
  });
  it('restores a partial reserve and frozen choices in a portable snapshot and retry',async()=>{
    const s=start('vault'),t=s.treasury!;
    const bought=dispatch(s,{type:'BUY_VAULT_REROLL',attemptKey:t.attemptKey!,purchases:0});
    const purchased=bought.state;
    const repo=new MemoryRunRepository(),other=new MemoryRunRepository();
    const {session,chunk}=portable(s);
    await repo.commit('normal',session,[chunk]);
    await repo.commit('normal',bought.session,[bought.ledgerChunk]);
    await other.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    const restored=(await other.load('normal'))!.session.state;
    expect(restored.treasury).toEqual(purchased.treasury);
    expect(restored.manualRerollsRemaining).toBe(1);
    restored.consumed = availableHandIds(restored);
    const retreat=dispatch(restored,{type:'RETREAT'});
    expect(retreat.error).toBeUndefined();
    const back=retreat.state;
    unlockFixtureShop(back);
    const retry=dispatch(back,{type:'RETRY_ROUND'});
    expect(retry.error).toBeUndefined();
    expect(retry.state.treasury).toMatchObject({id:'vault',bonus:25,progress:0});
    expect(validateAction(retry.state,{type:'BUY_VAULT_REROLL',attemptKey:t.attemptKey!,purchases:0})).toBeTruthy();
  });
  it('keeps a paid Treasury spent through Time Machine while ordinary earnings can recur',()=>{
    const s=start('foundry',true);
    const won=dispatch(s,{type:'PLAY',hand:'sixes',dieIds:[0]}).state;
    const shop=dispatch(won,{type:'CONTINUE_ROUND_SUMMARY'}).state;
    const machine=shop.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
    const again=dispatch(shop,{type:'ACTIVATE_ITEM',itemId:machine.id}).state;
    expect(again.round).toBe(1);
    again.round=3; new Resolver(again).startRound();again.dice[0].value=6;
    const replay=dispatch(again,{type:'PLAY',hand:'sixes',dieIds:[0]}).state;
    expect(replay.roundSummary?.treasury).toMatchObject({guaranteedGold:0,bonusGold:0,guaranteedTemper:0,bonusTemper:0});
    expect(replay.roundSummary!.sources.baseRewardGold).toBeGreaterThan(0);
  });
  it('allows an active Hunt to share Archive progress and does not open a reward session',()=>{
    const s=kingdomFixture('clockwork','treasury-hunt',false,'archive').state;
    expect(currentQuest(s)?.character).toBe('hunter');
    expect(s.prey?.hand).toBeTruthy();
    expect(s.treasury!.eligible.length).toBeGreaterThan(0);
  });
});

describe('revision 22 Treasury credits', () => {
  function trial(id: TreasuryId, clear = false) {
    const s = kingdomFixture('clockwork', clear ? 'treasury-payout' : 'treasury', false, id, 'fresh', true).state;
    s.dice.forEach((die,i) => { die.value = i < 2 ? 6 : 1; });
    return s;
  }
  it.each(TREASURY_IDS)('reconciles %s on the clearing Hand', id => {
    const s = trial(id,true);
    const hand = id === 'bank' || id === 'tax' ? 'pair' : 'sixes';
    const win = dispatch(s,{type:'PLAY',hand,dieIds:legalHandCombinations(s,hand)[0]});
    expect(win.error).toBeUndefined();
    const summary = win.state.roundSummary!;
    expect(summary.treasury?.trial.id).toBe(id);
    const t = summary.treasury!.trial;
    const paid = win.events.filter(e => e.treasuryCredit).reduce((n,e)=>n+Number(e.amount),0);
    expect(paid).toBe(['tax','vault'].includes(id) ? 0 : t.bonus);
    expect(paid + summary.treasury!.bonusGold + summary.treasury!.bonusTemper).toBe(t.bonus);
    expect(Object.values(summary.sources).reduce((a,b)=>a+b,0)).toBe(summary.totalGoldEarned);
    expect(win.state.gold - s.gold).toBe(summary.totalGoldEarned);
    expect(win.state.temper - s.temper).toBe(summary.temper.total);
    expect(dispatch(win.state,{type:'PLAY',hand,dieIds:[0,1]}).error).toBeTruthy();
  });
  it.each(['mint','mine','archive','foundry','bank'] as const)('credits %s before clear and restores exactly once', async id => {
    const s = trial(id);
    if (id === 'bank') s.handLevels.pair = 4;
    const hand = id === 'bank' ? 'pair' : 'sixes';
    const r = dispatch(s,{type:'PLAY',hand,dieIds:[0,1]});
    expect(r.error).toBeUndefined();
    const t = r.state.treasury!;
    expect(r.state.phase).toBe('round');
    expect(t.credited).toBeGreaterThan(0);
    expect(t.credited).toBe(t.bonus);
    const currency = id === 'foundry' ? 'temper' : 'gold';
    expect(r.state[currency] - s[currency]).toBe(t.bonus);
    const repo = new MemoryRunRepository(), other = new MemoryRunRepository();
    const {session,chunk}=portable(s);
    await repo.commit('normal',session,[chunk]);
    await repo.commit('normal',r.session,[r.ledgerChunk]);
    await other.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    const restored=(await other.load('normal'))!.session.state;
    expect(restored.treasury).toEqual(t);
    new Resolver(restored).evaluate();
    expect(restored[currency]).toBe(r.state[currency]);
  });
  it('rolls back earned and spent Gold on a failed attempt', () => {
    const s=trial('mine');
    placeFlameInstance(s,'bribery',50);
    const opening=s.roundCheckpoint!.board.gold;
    s.gold=0;
    const earned=dispatch(s,{type:'PLAY',hand:'sixes',dieIds:[0,1]}).state;
    expect(earned.gold).toBe(5);
    const spent=dispatch(earned,{type:'ACTIVATE_BRIBERY'}).state;
    expect(spent.gold).toBe(4);
    spent.consumed=availableHandIds(spent);
    const back=dispatch(spent,{type:'RETREAT'}).state;
    expect(back.gold).toBe(opening);
    unlockFixtureShop(back);
    const retry=dispatch(back,{type:'RETRY_ROUND'});
    expect(retry.error).toBeUndefined();
    expect(retry.state.treasury?.credited).toBeUndefined();
    expect(retry.state.gold).toBe(opening);
  });
  it('Escape Rope returns earned credits to the checkpoint without a Heart cost', () => {
    const s = trial('mine');
    const rope = grantItem(s,'escapeRope');
    const earned = dispatch(s,{type:'PLAY',hand:'sixes',dieIds:[0,1]}).state;
    const escaped = dispatch(earned,{type:'ACTIVATE_ITEM',itemId:rope.id});
    expect(escaped.error).toBeUndefined();
    expect(escaped.state.gold).toBe(s.roundCheckpoint!.board.gold);
    expect(escaped.state.lives).toBe(s.lives);
    expect(escaped.state.itemInventory.slots.some(slot=>slot?.id===rope.id)).toBe(false);
  });
  it('keeps Firewood Temper without carrying Foundry gains through a retry', () => {
    const s = trial('foundry');
    const flame = placeFlameInstance(s,'ultimate',80);
    s.itemDiscovery.chapterOneCompleted = true;
    const wood = grantItem(s,'firewood');
    const earned = dispatch(s,{type:'PLAY',hand:'sixes',dieIds:[0,1]}).state;
    const stoked = dispatch(earned,{type:'ACTIVATE_ITEM',itemId:wood.id,target:{kind:'ember',flameInstanceId:flame.instanceId}});
    expect(stoked.error).toBeUndefined();
    expect(stoked.state.temper).toBe(s.temper+11);
    stoked.state.consumed = availableHandIds(stoked.state);
    const retreat = dispatch(stoked.state,{type:'RETREAT'});
    expect(retreat.error).toBeUndefined();
    expect(retreat.state.temper).toBe(s.temper+10);
  });
  it('does not spend provisional Bank proceeds before a wager or sacrifice', () => {
    for (const flame of ['doubleOrNothing','burnItDown'] as const) {
      const s=trial('bank');
      placeFlameInstance(s,flame,50);
      s.handLevels.pair=4;
      const r=new Resolver(s), gold=s.gold;
      r.play('pair',[0,1]); r.evaluate();
      expect(s.treasury!.bonus).toBeGreaterThan(0);
      expect(s.gold).toBe(gold);
      if (flame==='burnItDown') r.burnItDown(); else r.acceptDoubleOrNothing();
      expect(s.treasury!.bonus).toBe(0);
      expect(s.gold).toBe(gold);
    }
  });
});
