import { caravanPayment } from './cargoEconomy';
import { describe, expect, it } from 'vitest';
import { caravanScenario, caravanStart, type CaravanFixture } from '../dev/characters/caravanFixtures';
import { advanceFixture } from '../dev/characters/questFixtures';
import { generateShipment, cargoSnapshot, availableCargoSlots } from './caravan';
import { quoteDieDisposal } from './dieManagement';
import { previewForge } from './forge';
import { cargoInventory } from './cargo';
import { createCollectibleDie } from './dice';
import { dispatch, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { grantItem } from './items';
import { syncActiveDiceProjection } from './inventory';
import { currentQuest, liveQuestRegistry, offerChapterQuest, questCommand, questRandom, type QuestAction } from './quests';
import { MemoryRunRepository } from './runRepository';
import { createDieEffect } from './specialDice';
import type { Action, GameState } from './types';

const fixture = (preset: CaravanFixture) => caravanScenario(preset).at(-1)!.state;
function act(state: GameState, action: Action) {
  const step = dispatch(state,action);
  expect(step.error ?? step.state.stats.resolutionError).toBeFalsy();
  return step.state;
}
const decide = (s: GameState, type:QuestAction['type']) => act(s,questCommand(currentQuest(s)!,type));
const settle = (s: GameState) => decide(decide(s,'REVIEW_HANDOVER'),'SETTLE_QUEST');
describe('Caravan delivery', () => {
  it('pins registration to revision 5 and generates one optional Chapter opportunity', () => {
    for (const r of [1,2,3,4] as const) expect(liveQuestRegistry(r)).toEqual({});
    expect(Object.keys(liveQuestRegistry(5))).toEqual(['caravan']);
    const s = caravanStart('caravanFirst').state;
    expect(offerChapterQuest(s,1,liveQuestRegistry(5))).toBeUndefined();
    const intro = dispatch(s,{type:'NEXT_CHAPTER'});
    expect(intro.events.filter(e=>['CHAPTER_STARTED','MAP_TRANSITION'].includes(e.type)).map(e=>e.type)).toEqual(['CHAPTER_STARTED']);
    const offer = decide(intro.state,'SHOW_QUEST_OFFER');
    const declined = decide(offer,'DECLINE_QUEST');
    expect(declined.gold).toBe(s.gold); expect(cargoInventory(declined.diceInventory).totalLevels).toBe(0);
    expect(declined.quests!.favor.caravan).toBe(0);
    expect(offerChapterQuest(declined,2,liveQuestRegistry(5))).toBeUndefined();
  });
  it('uses exact relationship weights and bounded, repeatable type selection', () => {
    for (const [favor, frequencies] of [[0,[50,30,15,5]],[2,[0,20,45,35]],[-2,[100,0,0,0]]] as const) {
      const counts = [0,0,0,0];
      for (let i=0;i<100;i++) {
        const generate = () => generateShipment(questRandom(String(i),2,'parameters'),{next:()=>(i+.5)/100},favor);
        const a=generate(); counts[a.length-3]++;
        expect(a).toEqual(generate()); expect(new Set(a).size).toBeGreaterThan(1);
        expect(a.filter(t=>t==='fragileCargo').length).toBeLessThanOrEqual(2);
      }
      expect(counts).toEqual(frequencies);
    }
  });
  it.each(['caravanThree','caravanFour','caravanFive','caravanSix','caravanFavored','caravanDistrusted'] as const)
    ('atomically grants the complete %s shipment, Storage first', preset => {
      const offer=fixture(preset), q=currentQuest(offer)!;
      const s=decide(offer,'ACCEPT_QUEST'), d=currentQuest(s)!.delivery!;
      expect(d.issued?.length).toBe(d.shipment.length);
      expect(d.issued?.slice(0,5)).toEqual(s.diceInventory.storage.filter(x=>x!==null));
      expect(cargoSnapshot(s).totalLevels).toBe(d.shipment.length);
      expect(q.terms.expectedGold).toBe(d.shipment.length*20);
      expect(q.allowance).toBe(1+Number(d.shipment.length>=5)+Number(preset==='caravanFavored'));
      expect(dispatch(s,{type:'ACCEPT_QUEST',questId:q.id}).error).toBeTruthy();
    });
  it('persists room management, validates signed sales, and keeps confirmed sales when leaving', () => {
    let s=fixture('caravanRoom'); const q=currentQuest(s)!;
    expect(q.delivery?.room).toBe(true); expect(q.delivery?.issued).toBeUndefined();
    s=normalizeGameState(structuredClone(s));
    const sale:Action={type:'SELL_DIE',questId:q.id,epoch:q.delivery?.epoch,expectedDieId:0,slot:{area:'roster',index:0}};
    expect(dispatch({...s,gold:0},sale).error).toMatch(/Gold/);
    const sold=act(s,sale); expect(sold.gold).toBeLessThan(s.gold);
    expect(dispatch(sold,sale).error).toBeTruthy();
    const restored=decide(sold,'CANCEL_QUEST_DECISION');
    const reopened=decide(restored,'ACCEPT_QUEST');
    expect(dispatch(reopened,questCommand(currentQuest(sold)!,'CANCEL_QUEST_DECISION')).error).toMatch(/expired/);
    expect(dispatch(restored,sale).error).toBeTruthy();
    const final=decide(restored,'DECLINE_QUEST'); expect(final.diceInventory.instances[0]).toBeUndefined();
    expect(currentQuest(final)).toBeUndefined(); expect(final.gold).toBe(sold.gold);
  });
  it.each(['caravanSuccess','caravanForged','caravanCursed','caravanClone','caravanRetained'] as const)
    ('removes all %s Cargo, preserves the prepared Shop and pays only Cargo value', preset=>{
      const s=fixture(preset), q=currentQuest(s)!, snapshot=cargoSnapshot(s);
      const after=settle(s);
      expect(after.gold-s.gold).toBe(snapshot.totalLevels*20);
      expect(after.specialOffer!.reward!.allowance).toBe(q.allowance);
      expect(after.shop).toEqual(s.shop); expect(after.quests!.favor.caravan).toBe(1);
      expect(cargoInventory(after.diceInventory).totalLevels).toBe(0);
      snapshot.dice.forEach(d=>expect(after.diceInventory.instances[d.id]).toBeUndefined());
      expect(dispatch(after,{type:'SETTLE_QUEST',questId:q.id}).error).toBeTruthy();
    });
  it.each(['caravanSale','caravanBust','caravanBreak'] as const)('preserves committed %s failure and pays per remaining Cargo level', preset=>{
    const failed=fixture(preset), initial=currentQuest(failed)!;
    expect(initial.stage).toBe('failed'); expect(initial.failure).toBeTruthy(); expect(failed.quests!.favor.caravan).toBe(0);
    const s=advanceFixture(failed,preset,'settlement').at(-1)!.state;
    const after=settle(s); expect(after.gold-s.gold).toBe(cargoInventory(s.diceInventory).totalLevels*10);
    expect(after.quests!.favor.caravan).toBe(-1); expect(after.specialOffer).toBeNull();
    expect(after.quests!.contracts.at(-1)!.failure).toBe(initial.failure);
  });
  it('preserves the contract through a safe retreat, and a Standard Bust',()=>{
    for (const [preset,safe] of [['caravanFive',true],['caravanThree',false]] as const) {
      let s=decide(fixture(preset),'ACCEPT_QUEST');
      if (safe) { const rope=grantItem(s,'escapeRope'); s=act(s,{type:'ACTIVATE_ITEM',itemId:rope.id}); }
      else new Resolver(s).retreat();
      expect(currentQuest(s)?.stage).toBe('active');
    }
  });
  it('includes retained goods in the next contract and issues its entire new shipment',()=>{
    let refused=decide(caravanScenario('caravanRefusal',10).at(-1)!.state,'REFUSE_QUEST');
    const retained=cargoSnapshot(refused);
    // Move to a later Chapter boundary in this same run. Each opportunity uses its real seeded roll.
    for(let chapter=3;chapter<=24;chapter++) {
      refused.round=(chapter-1)*6+1;
      new Resolver(refused).startChapterRound();
      if (currentQuest(refused)?.delivery) break;
      if (refused.phase === 'quest') refused = decide(decide(refused, 'SHOW_QUEST_OFFER'), 'DECLINE_QUEST');
      new Resolver(refused).openShop();
    }
    const q=currentQuest(refused)!;
    expect(q.stage).toBe('encounter'); expect(q.delivery!.shipment).toHaveLength(3);
    const active=decide(decide(refused,'SHOW_QUEST_OFFER'),'ACCEPT_QUEST');
    // The original collection still has five equipped Dice and the retained stock occupies Storage.
    let ready=active;
    if(currentQuest(ready)!.delivery!.room) {
      ready=act(ready,{type:'SELL_DIE',expectedDieId:ready.diceInventory.roster[0]!,slot:{area:'roster',index:0},questId:q.id,epoch:currentQuest(ready)!.delivery!.epoch});
      ready=decide(ready,'ACCEPT_QUEST');
    }
    expect(currentQuest(ready)!.stage).toBe('active');
    expect(cargoSnapshot(ready).totalLevels).toBe(retained.totalLevels+3);
    for(const d of retained.dice) expect(ready.diceInventory.instances[d.id]).toBeDefined();
  });
  it('requires confirmation, allows cancellation and applies only the refusal penalty',()=>{
    const s=fixture('caravanRefusal'); expect(currentQuest(s)!.delivery!.decision).toBe('keep');
    const back=decide(s,'CANCEL_QUEST_DECISION');
    expect(dispatch(back,{type:'REFUSE_QUEST',questId:currentQuest(s)!.id}).error).toBeTruthy();
    const reviewAgain=decide(back,'REVIEW_REFUSAL');
    expect(dispatch(reviewAgain,questCommand(currentQuest(s)!,'REFUSE_QUEST')).error).toMatch(/expired/);
    const refused=decide(s,'REFUSE_QUEST'); expect(refused.gold).toBe(s.gold); expect(refused.diceInventory).toEqual(s.diceInventory);
    expect(refused.quests!.favor.caravan).toBe(-3);
    const empty=fixture('caravanEmpty');
    expect(dispatch(empty,{type:'REVIEW_REFUSAL',questId:currentQuest(empty)!.id}).error).toBeTruthy();
    const end=decide(empty,'SETTLE_QUEST'); expect(end.gold).toBe(empty.gold); expect(end.quests!.favor.caravan).toBe(-1);
  });
  it('prevents stale handovers and preserves a playable Roster after handing over every equipped Die',()=>{
    for (const spare of [true,false]) {
      const s=decide(fixture('caravanThree'),'ACCEPT_QUEST');
      const bag=s.diceInventory;
      for(const id of bag.roster) if (id!==null) bag.instances[id]=createCollectibleDie(id,'heavyCargo');
      if(spare) {const d=createCollectibleDie(bag.nextDieId++,'golden');bag.storage[4]=d.id;bag.instances[d.id]=d;}
      syncActiveDiceProjection(s);
      const last=advanceFixture(s,'caravanThree','settlement').at(-1)!.state;
      const review=decide(last,'REVIEW_HANDOVER');
      const changed=structuredClone(review);changed.diceInventory.instances[0].effects.push(createDieEffect(0,'magic'));
      expect(dispatch(changed,questCommand(currentQuest(review)!,'SETTLE_QUEST')).error).toMatch(/changed/);
      const end=decide(review,'SETTLE_QUEST');
      expect(availableCargoSlots(end.diceInventory)).toBe(9); expect(end.diceInventory.instances[end.diceInventory.roster[0]!].effects[0].type).toBe(spare?'golden':'basic');
    }
  });
  it('restores a partial reward across repositories and replays a delivery from its starting Shop',async()=>{
    const steps=caravanScenario('caravanPartial'), end=steps.at(-1)!.state;
    const a=new MemoryRunRepository(), b=new MemoryRunRepository();
    await a.commit('normal',steps.at(-1)!.session,steps.map(x=>x.ledgerChunk));
    await b.importSnapshot(JSON.parse(JSON.stringify(await a.exportSnapshot('normal'))),{replaceExisting:false});
    const saved=(await b.load('normal'))!.session.state;
    expect(saved.specialOffer).toEqual(end.specialOffer); expect(saved.quests).toEqual(end.quests);
    let replay=caravanStart('caravanPartial').state;
    for(const action of end.actionJournal) replay=act(replay,action);
    expect(replay.historyV2).toEqual(end.historyV2); expect(replay.diceInventory).toEqual(end.diceInventory);
  });
  it.each(['caravanBeforeRewind','caravanAfterRewind'] as const)('preserves receipts, Gold and Cargo through %s',preset=>{
    const s=fixture(preset);const machine=s.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
    const after=act(s,{type:'ACTIVATE_ITEM',itemId:machine.id});expect(after.gold).toBe(s.gold);
    expect(after.quests).toEqual(s.quests);expect(cargoSnapshot(after)).toEqual(cargoSnapshot(s));
    expect(offerChapterQuest(after,2,liveQuestRegistry(5))).toBeUndefined();
  });
  it('makes enough room with individually committed sales before granting all six together',()=>{
    let s=fixture('caravanRoom');
    const id=currentQuest(s)!.id;
    for (const [area,index] of [['storage',0],['storage',1],['storage',2],['roster',1]] as const) {
      s=act(s,{type:'SELL_DIE',slot:{area,index},expectedDieId:s.diceInventory[area][index]!,questId:id,epoch:currentQuest(s)!.delivery?.epoch});
      expect(currentQuest(s)!.delivery!.issued).toBeUndefined();
    }
    s=decide(s,'ACCEPT_QUEST');
    expect(currentQuest(s)!.delivery!.issued).toHaveLength(6);
    expect(availableCargoSlots(s.diceInventory)).toBe(0);
  });
  it('cannot substitute surplus types for a shortage or cure a committed failure with replacement Cargo',()=>{
    for (const failedAlready of [false,true]) {
      const s=failedAlready ? fixture('caravanSale') : decide(fixture('caravanThree'),'ACCEPT_QUEST');
      const q=currentQuest(s)!, bag=s.diceInventory;
      if (failedAlready) {
        const replacement=createCollectibleDie(bag.nextDieId++,q.delivery!.shipment[0]);
        bag.instances[replacement.id]=replacement;bag.storage[bag.storage.indexOf(null)]=replacement.id;
      } else {
        const target=bag.instances[q.delivery!.issued![0]];
        const other=q.delivery!.shipment.find(type=>type!==target.effects[0].type)!;
        bag.instances[target.id]=createCollectibleDie(target.id,other,10);
      }
      const quote=advanceFixture(s,'caravanThree','settlement').at(-1)!.state;
      const result=settle(quote);
      expect(result.specialOffer).toBeNull();
      expect(result.quests!.contracts.at(-1)!.failure).toMatch(failedAlready ? /Sold/ : /incomplete/);
      expect(result.gold-quote.gold).toBe(caravanPayment(cargoSnapshot(quote).totalLevels,false,6));
    }
  });
  it.each([
    [3, 15, 30, 60], [4, 20, 40, 80], [5, 25, 50, 100], [6, 30, 60, 120],
  ])('prices a %i-level shipment for sale, failed return and successful return', (levels, sale, failed, success) => {
    for (const type of ['liveCargo','heavyCargo','fragileCargo'] as const) {
      expect(quoteDieDisposal(createCollectibleDie(0, type, levels), 0, 6).proceeds).toBe(sale);
    }
    expect(caravanPayment(levels, false, 6)).toBe(failed);
    expect(caravanPayment(levels, true, 6)).toBe(success);
  });

  it.each([[5, 15, 90, 38], [6, 5, 60, 20]] as const)(
    'applies revision %i throughout a Shop sale and restored handover', async (revision, price, expected, partial) => {
      const steps = caravanScenario('caravanSale', revision);
      const sold = steps.at(-1)!.state;
      expect(sold.gold - steps.at(-2)!.state.gold).toBe(price);
      expect(currentQuest(sold)!.terms.expectedGold).toBe(expected);
      const chapterEnd = advanceFixture(sold, 'caravanSale', 'settlement');
      const pending = chapterEnd.at(-1)!.state;
      const review = dispatch(pending, questCommand(currentQuest(pending)!, 'REVIEW_HANDOVER'));
      expect(currentQuest(review.state)!.settlementGold).toBe(partial);
      const a = new MemoryRunRepository(), b = new MemoryRunRepository();
      await a.commit('normal', review.session, [...steps, ...chapterEnd, review].map(step => step.ledgerChunk));
      await b.importSnapshot(JSON.parse(JSON.stringify(await a.exportSnapshot('normal'))), {replaceExisting:false});
      const restored = (await b.load('normal'))!.session.state;
      const after = decide(restored, 'SETTLE_QUEST');
      expect(after.gold - restored.gold).toBe(partial);
      expect(after.quests!.favor.caravan).toBe(-1);
      expect(after.specialOffer).toBeNull();
      expect(dispatch(after, questCommand(currentQuest(restored)!, 'SETTLE_QUEST')).error).toBeTruthy();
  });
  it('keeps the Forge and Fusion prices while repricing the Cargo components of the result', () => {
    const live = createCollectibleDie(0, 'liveCargo');
    const heavy = createCollectibleDie(1, 'heavyCargo');
    const old = previewForge(live, heavy, 5), current = previewForge(live, heavy, 6);
    expect(old.cost).toBe(25n); expect(current.cost).toBe(old.cost);
    expect(old.sellValue - current.sellValue).toBe(20);
    expect(previewForge(live, createCollectibleDie(1, 'liveCargo'), 6).cost).toBe(2n);
  });
  it('preserves revision-five rounding on the combined shipment',()=>{expect(caravanPayment(3,false,5)).toBe(57);expect(caravanPayment(0,false,5)).toBe(0);});
});
