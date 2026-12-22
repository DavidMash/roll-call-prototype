import { describe, expect, it } from 'vitest';
import { hunterPlay, hunterStart, hunterScenario, type HunterFixture } from '../dev/characters/hunterFixtures';
import { dispatch } from './engine';
import { Resolver } from './effects';
import { currentQuest, liveQuestRegistry } from './quests';
import { adjacentPrey, heldPelts, hunterReward, hunterSaleWarning, placePrey, preyHands, trackPrey } from './hunter';
import { eligibleItemTypes, ITEMS, ITEM_TYPES, itemSellValue } from './items';
import { rosterDice } from './inventory';
import { createDieEffect, resetDieRoundState } from './specialDice';
import { itemRewardScope } from './itemRewards';
import { MemoryRunRepository } from './runRepository';
import type { Action, GameState } from './types';

const start = (fixture:HunterFixture) => hunterStart(fixture).state;
function act(s:GameState, action:Action) {
  const step=dispatch(s,action); expect(step.error).toBeUndefined(); return step.state;
}
const decide = (s:GameState, decision:'sell'|'replace'|'leave', replacedItemId?:number): Action =>
  ({ type:'RESOLVE_PELT',questId:currentQuest(s)!.id,round:s.round,decision,replacedItemId });

describe('The Hunter', () => {
  it('enters only the new ordinary registry and leaves all ordinary Item pools intact', () => {
    const s = start('huntChapter');
    expect(liveQuestRegistry(9).hunter).toBeUndefined();
    expect(liveQuestRegistry(10).hunter).toBeDefined();
    expect(currentQuest(act(s,{type:'NEXT_CHAPTER'}))?.character).toBe('hunter');
    expect(ITEM_TYPES).toHaveLength(20); expect(itemSellValue(ITEMS.pelt)).toBe(10);
    expect(eligibleItemTypes(s,true)).not.toContain('pelt'); expect(eligibleItemTypes(s)).not.toContain('pelt');
  });
  it('places once after opening and separates movement draws from Dice RNG', () => {
    const a=start('huntChapter');
    const offered=act(a,{type:'NEXT_CHAPTER'}), questId=currentQuest(offered)!.id;
    const shown=act(offered,{type:'SHOW_QUEST_OFFER',questId});
    const declined=act(shown,{type:'DECLINE_QUEST',questId});
    const s=act(shown,{type:'ACCEPT_QUEST',questId});
    expect(s.prey!.step).toBe(0); expect(preyHands(s)).toContain(s.prey!.hand);
    expect(s.dice).toEqual(declined.dice); expect(s.randomState).toEqual(declined.randomState);
    expect(heldPelts(s)).toBe(0); expect(declined.quests!.favor.hunter).toBe(0);
    const again=act(shown,{type:'ACCEPT_QUEST',questId});expect(again.prey).toEqual(s.prey);
  });
  it('uses contiguous scorecard order, reflects at boundaries and skips gaps', () => {
    const order=['ones','chance','pair','fullHouse'] as const;
    const step=(hand:typeof order[number],down:boolean) => adjacentPrey([...order],[...order],hand,down);
    expect(step('chance',true)).toBe('pair'); expect(step('pair',false)).toBe('chance');
    expect(step('ones',false)).toBe('chance');expect(step('fullHouse',true)).toBe('pair');
    expect(adjacentPrey([...order],['chance','fullHouse'],'chance',true)).toBe('fullHouse');
    expect(adjacentPrey([...order],['chance'],'chance',true)).toBe('chance');
    expect(adjacentPrey([...order],[],'chance',true)).toBeNull();
    const s=start('huntSkipped'); expect(preyHands(s)).not.toContain('pair');expect(preyHands(s)).not.toContain('fiveKind');
    const original=start('huntLeft');expect(preyHands(original)).toContain('fullHouse');
    s.consumed=preyHands(s).concat(s.consumed);trackPrey(s,false); expect(s.prey?.hand).toBeNull();
  });
  it('moves once per real batch and never for restraint-only selections', () => {
    const s=start('huntGroup'), ids=rosterDice(s).map(d=>d.id);
    const group=act(s,{type:'MANUAL_REROLL',dieIds:ids});
    expect(group.prey!.step).toBe(1);
    const die=rosterDice(s)[0];die.effects.push(createDieEffect(die.id,'heavyCargo'));
    s.dieRoundState=resetDieRoundState(rosterDice(s));
    expect(act(s,{type:'MANUAL_REROLL',dieIds:[die.id]}).prey!.step).toBe(0);
    expect(act(s,{type:'MANUAL_REROLL',dieIds:ids}).prey!.step).toBe(1);
    const cargo=start('huntCargo'); const play=hunterPlay(cargo)!; cargo.prey!.hand='pair';
    const next=act(cargo,play);
    expect(next.prey!.step).toBe(2);
  });
  it('captures genuine Free Plays, and captures a winning Hand before its settle roll', () => {
    const s=start('huntFree'); const free=act(s,{type:'MANUAL_REROLL',dieIds:[s.dice[0].id]});
    expect(free.prey).toMatchObject({captured:true,step:0});expect(heldPelts(free)).toBe(1);
    const winning=start('huntClear');const end=act(winning,hunterPlay(winning)!);
    expect(end.phase).toBe('roundSummary');expect(heldPelts(end)).toBe(1);
    expect(end.historyV2.filter(e=>e.kind==='quest_lifecycle' && e.hunt?.type==='capture')).toHaveLength(1);
  });
  it.each(['sell','leave','replace'] as const)('resumes a full-inventory capture and resolves %s exactly once',async decision=>{
    const steps=hunterScenario('huntFull');const s=steps.at(-1)!.state;const first=dispatch(s,hunterPlay(s)!);
    const repo=new MemoryRunRepository();await repo.commit('normal',first.session,[...steps.map(step=>step.ledgerChunk),first.ledgerChunk]);
    const dest=new MemoryRunRepository();await dest.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    const pending=(await dest.load('normal'))!.session.state;
    expect(pending.prey).toMatchObject({captured:true});expect(currentQuest(pending)?.hunt?.pendingRound).toBe(s.round);
    expect(dispatch(pending,{type:'SELL_ITEM',itemId:pending.itemInventory.slots[0]!.id,expectedActionId:pending.nextActionId}).error).toBeTruthy();
    const bad=dispatch(pending,decide(pending,'replace',999));expect(bad.error).toBeTruthy();expect(bad.state.itemInventory).toEqual(pending.itemInventory);
    const outgoing=pending.itemInventory.slots[0]!;
    const cmd=decide(pending,decision,decision==='replace'?outgoing.id:undefined);
    const end=act(pending,cmd);
    expect(heldPelts(end)).toBe(Number(decision==='replace'));
    expect(end.gold-s.gold).toBe(decision==='leave'?0:decision==='sell'?10:itemSellValue(ITEMS[outgoing.type]));
    expect(currentQuest(end)?.hunt?.pendingRound).toBeUndefined(); expect(dispatch(end,cmd).error).toBeTruthy();
    new Resolver(end).retreat();expect(heldPelts(end)).toBe(Number(decision==='replace'));
    placePrey(end); expect(end.prey?.captured).toBe(true);
  });
  it('moves for separate Jumping Bean follow-up batches and ignores Jealous scoring retriggers', () => {
    const s=start('huntGroup'), die=rosterDice(s)[0];
    die.effects=[createDieEffect(die.id,'jumpingBean',1)];
    die.effects[0].persistent.jumpingBeanNumber=1;
    s.dieRoundState=resetDieRoundState(rosterDice(s));
    // Starting far from Ones keeps the Bean's genuine rank plays distinct from captures.
    s.prey!.hand='fiveKind';
    const resolver=new Resolver(s,{next:()=>0});
    resolver.rollBatch([die.id],'Test grouped roll','gameplay');resolver.drain();
    const rolls=s.historyV2.filter(e=>e.kind==='roll_batch' && e.actionId===s.nextActionId && e.reason==='jumping_bean_followup');
    expect(rolls.length).toBeGreaterThan(0);
    expect(s.prey!.step).toBe(1+rolls.length);
    const j=start('huntGroup'), jealous=rosterDice(j)[0];
    jealous.effects=[createDieEffect(jealous.id,'jealous',1)];
    j.dieRoundState=resetDieRoundState(rosterDice(j));
    const played=act(j,hunterPlay(j)!);
    expect(heldPelts(played)).toBe(1);
    expect(played.historyV2.filter(e=>e.kind==='quest_lifecycle' && e.hunt?.type==='capture')).toHaveLength(1);
  });

  it('protects all-active capacity and keeps sale warnings consistent with the actual net count',()=>{
    const s=start('huntActive'), pending=act(s,hunterPlay(s)!);
    expect(dispatch(pending,decide(pending,'replace',s.itemInventory.slots[0]!.id)).error).toBeTruthy();
    expect(act(pending,decide(pending,'sell')).itemInventory.slots).toEqual(s.itemInventory.slots);
    const held=start('huntSale');expect(hunterSaleWarning(held)).toMatch(/50G to 25G.*2?1.*1 to 0/);
    expect(hunterSaleWarning(held,true)).toContain('stays the same');
    const pelt=held.itemInventory.slots[0]!;
    expect(dispatch(held,{type:'ACTIVATE_ITEM',itemId:pelt.id}).error).toBeTruthy();
    const sold=act(held,{type:'SELL_ITEM',itemId:pelt.id,expectedActionId:held.nextActionId});
    expect(heldPelts(sold)).toBe(1);expect(sold.gold-held.gold).toBe(10);
  });
  it('replaces a previously held Pelt without reducing delivery quantity or restoring the capture', () => {
    const s=start('huntMaximum'), outgoing=s.itemInventory.slots.find(i=>i?.type==='pelt')!;
    const pending=act(s,hunterPlay(s)!);
    expect(hunterSaleWarning(pending,true)).toContain('still hold 1 Pelt');
    const end=act(pending,decide(pending,'replace',outgoing.id));
    expect(heldPelts(end)).toBe(1);
    expect(end.itemInventory.slots.find(i=>i?.type==='pelt')!.id).not.toBe(outgoing.id);
    expect(end.gold).toBe(s.gold+10);
    expect(end.prey?.captured).toBe(true);
  });

  it('uses slots freed during the scoring sequence and never offers the Pelt a second time', () => {
    const s=start('huntFull');
    const playbook=s.itemInventory.slots.find(i=>i?.type==='playbook')!;
    new Resolver(s).activateItem(playbook.id);
    const end=act(s,hunterPlay(s)!);
    expect(currentQuest(end)?.hunt?.pendingRound).toBeUndefined();
    expect(heldPelts(end)).toBe(1);
    expect(dispatch(end,decide(end,'sell')).error).toBeTruthy();
  });

  it('applies the accepted Favor tier, includes unlocked Hands and consumes no gameplay RNG when tracking', () => {
    const s=start('huntChapter');
    const offered=act(s,{type:'NEXT_CHAPTER'}), q=currentQuest(offered)!;
    expect(q.hunt?.favored).toBe(false);
    const shown=act(offered,{type:'SHOW_QUEST_OFFER',questId:q.id});
    shown.quests!.favor.hunter=2;
    const active=act(shown,{type:'ACCEPT_QUEST',questId:q.id});
    expect(currentQuest(active)!.hunt!.favored).toBe(true);
    active.infernoRewards.unlockedHands.push('twoPair');
    expect(preyHands(active)).toContain('twoPair');
    const original=structuredClone(active.randomState), rng=active.rngState;
    let down=0;
    for(let i=0;i<1000;i++){active.prey!.hand='chance';trackPrey(active,true);down+=Number(Object.is(active.prey!.hand, 'pair'));}
    expect(down).toBeGreaterThan(440);expect(down).toBeLessThan(560);
    expect(active.randomState).toEqual(original);expect(active.rngState).toBe(rng);
  });

  it('keeps a partially claimed Hunter reward and its prepared Shop across a repository transfer', async()=>{
    const steps=hunterScenario('huntFavored');
    const settle=dispatch(steps.at(-1)!.state,{type:'SETTLE_QUEST',questId:currentQuest(steps.at(-1)!.state)!.id});
    expect(settle.error).toBeUndefined(); const session=settle.state.specialOffer!;
    const take=dispatch(settle.state,{type:'CHOOSE_SPECIAL_OFFER',offerId:session.offers[0].id,scope:itemRewardScope(session)});
    expect(take.error).toBeUndefined();
    const repo=new MemoryRunRepository();
    await repo.commit('normal',take.session,[...steps.map(s=>s.ledgerChunk),settle.ledgerChunk,take.ledgerChunk]);
    const device=new MemoryRunRepository();await device.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    const restored=(await device.load('normal'))!.session.state;
    expect(restored.specialOffer).toEqual(take.state.specialOffer);expect(restored.quests).toEqual(take.state.quests);
    expect(heldPelts(restored)).toBe(0);expect(restored.gold).toBe(take.state.gold);expect(restored.shop).toEqual(take.state.shop);
  });

  it('retains independent copies and a spent capture on retreat and rewind',()=>{
    const retry=start('huntRetry');expect(heldPelts(retry)).toBe(1);
    const busted=start('huntBust');
    expect(busted.lives).toBeLessThan(retry.lives);expect(heldPelts(busted)).toBe(1);
    const s=start('huntRewind');expect(s.round).toBe(9);const p=s.itemInventory.slots.find(i=>i?.type==='pelt')!;
    const sold=act(s,{type:'SELL_ITEM',expectedActionId:s.nextActionId,itemId:p.id});
    const time=sold.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
    const rewind=act(sold,{type:'ACTIVATE_ITEM',itemId:time.id});
    expect(rewind.prey?.captured).toBe(true);expect(heldPelts(rewind)).toBe(0);expect(rewind.gold).toBe(s.gold+10);
  });
  it.each([0,1,2,3,4,5,6])('quotes and settles tier %i, freezes Favor and releases slots before rewards', n=>{
    for(const favored of [false,true]){
      const gold=[0,25,50,100,150,200,250][n], count=(favored?[0,0,2,2,3,3,3]:[0,0,1,1,2,3,3])[n];
      const delta=[-1,0,1,1,2,2,2][n];
      expect(hunterReward(n,favored)).toEqual({gold,selections:count,favor:delta});
      if(n>5) continue; // The normal inventory has at most five slots.
      const s=start((['huntZero','huntOne','huntTwo','huntThree','huntFour','huntFive'] as const)[n]);
      const q=currentQuest(s)!;q.hunt!.favored=favored;s.quests!.favor.hunter=favored?2:1;
      const cmd={type:'SETTLE_QUEST' as const,questId:q.id};
      if(favored)s.npcProgression.characters.Hunter.rate=6;
      const end=act(s,cmd);
      expect(end.npcProgression.characters.Hunter.rate).toBe(favored?6:n>=4?5:4);
      expect(dispatch(end,cmd).state.npcProgression).toEqual(end.npcProgression);
      expect(heldPelts(end)).toBe(0);expect(end.gold-s.gold).toBe(gold);
      expect(end.quests!.favor.hunter).toBe(Math.min(3,(favored?2:1)+delta));
      expect(end.specialOffer?.reward?.allowance??0).toBe(count);expect(dispatch(end,cmd).error).toBeTruthy();
      if(count){
        const shopId=s.shop!.visitId, after=act(end,{type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(end.specialOffer!)});
        expect(after.phase).toBe('shop');expect(after.shop!.visitId).toBe(shopId);
      }
    }
  });
});
