import { describe, expect, it } from 'vitest';
import { collectorScenario } from '../dev/characters/collectorFixtures';
import { collectorStart, type CollectorFixture } from '../dev/characters/collectorStart';
import { assistCollectorOffers, collectedLevels, collectorPayment, eligibleRequests, generateRequest, naturalAppearance, specimens } from './collector';
import { caravanPayment } from './cargoEconomy';
import { createCollectibleDie } from './dice';
import { createDiceOffers } from './diceEconomy';
import { dispatch, newRun, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { itemRewardScope } from './itemRewards';
import { currentQuest, liveQuestRegistry, questCommand, type QuestAction } from './quests';
import { roundQuestPayment } from './questPayment';
import { addressedRng } from './rng';
import { MemoryRunRepository } from './runRepository';
import { createDieEffect, SHOP_SPECIAL_DIE_TYPES, SPECIAL_DICE } from './specialDice';
import type { Action, GameState } from './types';

const fixture = (p:CollectorFixture) => collectorScenario(p).at(-1)!.state;
const q = (s:GameState) => currentQuest(s)!;
function play(s:GameState, a:Action) {
  const step = dispatch(s,a);
  expect(step.error ?? step.state.stats.resolutionError).toBeFalsy();
  return step.state;
}
const decide = (s:GameState, type:QuestAction['type']) => play(s,questCommand(q(s),type));
const select = (s:GameState,id:number) => play(s,{...questCommand(q(s),'SELECT_SPECIMEN'),dieId:id});
describe('Collector',()=>{
  it.each([[0,0],[1,5],[7.5,10],[15,15],[22.5,25],[37.5,40],[63,65],[97.5,100],[100,100],[105,110],[127,130],[184,180],[495,500],[500,500],[525,550],[535,550],[975,1000],[1000,1000],[1050,1100],[1275,1300]])('rounds %d Gold to %d', (n,v) => {
    expect(roundQuestPayment(BigInt(n*2),2n)).toBe(v);
  });
  it('rounds only revision-seven delivery totals, safely',()=>{
    expect(caravanPayment(53,false,6)).toBe(530); expect(caravanPayment(53,false,7)).toBe(550);
    expect(roundQuestPayment(10n**40n)).toBe(Number.MAX_SAFE_INTEGER);
  });
  it('uses the ordinary Shop catalog and freezes unfulfilled quantities',()=>{
    expect(Object.keys(liveQuestRegistry(6))).toEqual(['caravan']);
    expect(Object.keys(liveQuestRegistry(7))).toEqual(['caravan','collector']);
    const s = fixture('collectorCommon'), offer=q(s);
    expect(offer).toMatchObject({chapter:3,character:'collector', allowance:1,terms:{highRisk:false,expectedGold:25}});
    expect(offer.collection!.type).toBe('golden');
    expect(collectedLevels(s,'golden')).toBe(2);
    const decline=decide(s,'DECLINE_QUEST');
    expect(decline.quests!.favor.collector).toBe(0);
    expect(eligibleRequests(normalizeGameState(decline)).some(c=>c.type==='golden')).toBe(false);
    const other = newRun('exclude').state;
    expect(eligibleRequests(other).map(c=>c.type)).toEqual(SHOP_SPECIAL_DIE_TYPES);
    other.diceInventory.instances[0].effects = SHOP_SPECIAL_DIE_TYPES.map(t=>createDieEffect(0,t,5));
    expect(eligibleRequests(other)).toEqual([]);
    expect(liveQuestRegistry(7).collector!.eligible!(other)).toBe(false);
    other.diceInventory.instances[0].effects = other.diceInventory.instances[0].effects.filter(e=>e.type!=='magic');
    other.quests=structuredClone(decline.quests);
    other.quests!.contracts[0].collection!.type='magic';
    expect(generateRequest(other,-3,{next:()=>0},{next:()=>0})).toEqual({type:'magic',required:1});
  });
  it('selects uniformly among eligible quantities after counting previously owned levels',()=>{
    const s=newRun('quantity').state;
    const die=s.diceInventory.instances[0];
    die.effects=SHOP_SPECIAL_DIE_TYPES.filter(type=>type!=='golden').map(type=>createDieEffect(0,type,5));
    for(const [held,expected] of [[0,[3,4,5]], [3,[4,5]], [4,[5]]] as const) {
      die.effects=die.effects.filter(e=>e.type!=='golden');
      if(held) die.effects.push(createDieEffect(0,'golden',held));
      const results=Array.from({length:expected.length},(_,i)=>generateRequest(s,0,{next:()=>0},
        {next:()=>(i+.5)/expected.length}).required);
      expect(results).toEqual(expected);
    }
  });
  it('uses all seven rarity distributions and proportionally redistributes unavailable weight',()=>{
    const s=newRun('rarities').state;
    function histogram(favor:number) {
      const counts:Record<string,number>={common:0,uncommon:0,rare:0,legendary:0};
      for(let i=0;i<100;i++) {
        const r=generateRequest(s,favor,{next:()=>(i+.5)/100},{next:()=>.51});
        counts[SPECIAL_DICE[r.type].rarity]++;
      }
      return Object.values(counts);
    }
    expect([-3,-2,-1,0,1,2,3].map(histogram)).toEqual([[80,20,0,0],[65,30,5,0],[50,35,15,0],[40,30,25,5],[25,35,30,10],[15,25,40,20],[5,15,45,35]]);
    s.diceInventory.instances[0].effects=SHOP_SPECIAL_DIE_TYPES.filter(t=>SPECIAL_DICE[t].rarity==='common').map(t=>createDieEffect(0,t,5));
    expect(histogram(0)).toEqual([0,50,42,8]);
  });
  it('acceptance leaves existing Dice alone and requests use the frozen allowance',()=>{
    for(const [p,allowance] of [['collectorUncommon',1],['collectorRare',2],['collectorLegendary',2],['collectorFavored',3],['collectorDistrusted',1]] as const) {
      const offer=fixture(p), ids=Object.keys(offer.diceInventory.instances);
      expect(q(offer).allowance).toBe(allowance);
      expect(Object.keys(decide(offer,'ACCEPT_QUEST').diceInventory.instances)).toEqual(ids);
    }
  });
  it('measures set-level appearance probabilities across 40,000 deterministic seeds',()=>{
    const types=['golden','magnetic','tank','magic'] as const;
    const counts=types.map(()=>[0,0,0,0]);
    for(let i=0;i<40000;i++) {
      const seed='collector-simulation-'+i;
      const ordinary=createDiceOffers(addressedRng(seed,'offer.diceShop',13,1),()=>1);
      for(const [k,type] of types.entries()) for(const depth of [0,1,2,3]) {
        const offers=ordinary.map(o=>({...o}));
        assistCollectorOffers(offers,type,depth,addressedRng(seed,'quest.collector.shop',type,1,depth));
        if(offers.some(o=>o.dieType===type)) counts[k][depth]++;
      }
    }
    console.info('COLLECTOR_SIMULATION',JSON.stringify(counts));
    types.forEach((type,k)=>counts[k].forEach((hits,depth)=>{
      const p=naturalAppearance(type), target=depth===0?p:Math.max(p,Math.min(.5,p+[0,.1,.3,.5][depth]));
      expect(Math.abs(hits/40000-target)).toBeLessThan(.012);
    }));
  },30000);
  it('preserves natural sets above the cap and existing requested offers',()=>{
    for(const present of [true,false]) {
      const offers=Array.from({length:30},(_,i)=>({id:i,dieType:present?'golden' as const:'magic' as const,rarity:'common' as const,purchased:false,price:15}));
      const original=structuredClone(offers);
      assistCollectorOffers(offers,'golden',3,{next:()=>{throw new Error('Unnecessary draw');}});
      expect(offers).toEqual(original);
    }
  });
  it.each([
    ['collectorComplete',2,'handover',30,'completed',1], ['collectorComplete',1,'handover',15,'unsuccessful',0],
    ['collectorPartial',1,'handover',15,'unsuccessful',0], ['collectorNone',0,'finish',0,'unsuccessful',0],
    ['collectorPartial',0,'keep',0,'refused',-1], ['collectorComplete',0,'keep',0,'refused',-2],
    ['collectorVintage',2,'handover',30,'completed',1], ['collectorCursed',2,'handover',30,'completed',1],
    ['collectorEmpty',2,'handover',30,'completed',1],
  ] as const)('settles %s with %i selected (%s)',(preset,count,mode,gold,outcome,favor)=>{
    let s=fixture(preset);
    const ids=q(s).collection!.review!.dice.slice(0,count).map(d=>d.id);
    const original=structuredClone(s.diceInventory);
    for(const id of ids) s=select(s,id);
    if(mode!=='finish') s=decide(s,mode==='keep'?'REVIEW_REFUSAL':'REVIEW_HANDOVER');
    const a=questCommand(q(s),mode==='keep'?'REFUSE_QUEST':'SETTLE_QUEST');
    const end=play(normalizeGameState(structuredClone(s)),a);
    const record = end.historyV2.slice().reverse().find(e=>e.kind === 'quest_lifecycle' && !!e.settlementId);
    expect(record).toMatchObject({gold, collection:{required:3, delivered:mode === 'handover' ? count*2 : 0}});
    expect(end.gold-s.gold).toBe(gold);expect(end.quests!.favor.collector).toBe(favor);
    expect(end.quests!.contracts.at(-1)!.settlement).toMatchObject({outcome,gold});
    expect(end.specialOffer?.reward?.allowance).toBe(outcome==='completed'?q(s).allowance:undefined);
    expect(s.shop).toBeNull();
    if (outcome === 'completed') expect(end.shop).toBeNull();
    else expect(end.shop?.visitId).toBe(s.nextShopVisitId);
    ids.forEach(id=>expect(end.diceInventory.instances[id]).toBeUndefined());
    if(mode==='keep') expect(end.diceInventory).toEqual(original);
    if(preset==='collectorEmpty') expect(Object.values(end.diceInventory.instances).map(d=>d.effects[0].type)).toEqual(['basic']);
    expect(dispatch(end,a).error).toBeTruthy();
  });
  it('rejects stale choices and validates all permanent effects before committing',()=>{
    const s=fixture('collectorForged'), review=q(s).collection!.review!;
    const a={...questCommand(q(s),'SELECT_SPECIMEN'),dieId:review.dice[0].id};
    expect(dispatch(s,{...a,dieId:9999}).error).toBeTruthy();
    const selected=play(s,a);
    expect(dispatch(selected,a).error).toBeTruthy();
    const back=select(selected,a.dieId);expect(q(back).collection!.review!.selected).toEqual([]);
    const confirm=decide(selected,'REVIEW_HANDOVER');
    const canceled=decide(confirm,'CANCEL_QUEST_DECISION');
    expect(canceled.diceInventory).toEqual(s.diceInventory);expect(canceled.gold).toBe(s.gold);
    expect(dispatch(canceled,questCommand(q(confirm),'SETTLE_QUEST')).error).toBeTruthy();
    const changed=structuredClone(confirm);
    changed.diceInventory.instances[a.dieId].effects[1].level++;
    expect(dispatch(changed,questCommand(q(confirm),'SETTLE_QUEST')).error).toMatch(/changed/);
    const vintage = fixture('collectorVintage');
    const frozen = decide(select(vintage,0),'REVIEW_HANDOVER');
    frozen.diceInventory.instances[0].effects[0].persistent.vintageAppreciation++;
    expect(dispatch(frozen,questCommand(q(frozen),'SETTLE_QUEST')).error).toMatch(/changed/);
  });
  it('counts physical permanent ownership across cloning, Fusion and mixed components',()=>{
    let s=fixture('collectorReady');
    expect(collectedLevels(s,'golden')).toBe(4);
    const pair=specimens(s,'golden');expect(pair).toHaveLength(2);
    s.forgeUnlocked=true;s=play(s,{type:'SET_SHOP_STAGE',stage:'forge'});
    for(const [i,socket] of (['A','B'] as const).entries()) s=play(s,{type:'SET_FORGE_INGREDIENT',socket,dieId:pair[i].id});
    s=play(s,{type:'CONFIRM_FORGE'});expect(collectedLevels(s,'golden')).toBe(4);expect(specimens(s,'golden')).toHaveLength(1);
    const combined = specimens(s,'golden')[0].id;
    s.diceInventory.instances[1]=createCollectibleDie(1,'fragileCargo');
    s=play(s,{type:'SET_FORGE_INGREDIENT',socket:'A',dieId:combined});
    s=play(s,{type:'SET_FORGE_INGREDIENT',socket:'B',dieId:1});
    s=play(s,{type:'CONFIRM_FORGE',destination:{area:'roster',index:1}});
    expect(s.diceInventory.instances[s.diceInventory.roster[1]!].effects.map(e=>e.type)).toEqual(expect.arrayContaining(['golden','fragileCargo']));
    expect(collectedLevels(s,'golden')).toBe(4);
    s.dice.push(createCollectibleDie(999,'golden',5));expect(collectedLevels(s,'golden')).toBe(4);
    expect(collectorPayment('golden',3)).toBe(25);
  });
  it('rounds one partial handover of two separate Golden I Dice to 15 Gold',()=>{
    const active=fixture('collectorShop'), bag=active.diceInventory;
    bag.instances[0]=createCollectibleDie(0,'golden');bag.instances[1]=createCollectibleDie(1,'golden');
    active.round=18;
    new Resolver(active).beginQuestSettlement();
    let s=select(active,0);
    s=select(s,1);s=decide(s,'REVIEW_HANDOVER');
    const end=decide(s,'SETTLE_QUEST');
    expect(end.gold-active.gold).toBe(15);
    expect(end.quests!.contracts[0].settlement!.outcome).toBe('unsuccessful');
  });
  it('uses the visit depth for paid and free rerolls and recomputes assistance on ownership changes',()=>{
    let s=fixture('collectorShop');
    s.infernoRewards.upgrades.freeShopRerolls=1;
    const type=q(s).collection!.type;
    const ordinary=(state:GameState, depth:number)=>createDiceOffers(addressedRng(state.seed,'offer.diceShop',state.round,depth),()=>0);
    const shape=(offers:ReturnType<typeof ordinary>)=>offers.map(o=>[o.dieType,o.price,o.rarity]);
    expect(shape(s.shop!.offers)).toEqual(shape(ordinary(s,0)));
    const checkReroll=(state:GameState,depth:number,eligible:boolean)=>{
      const expected=ordinary(state,depth);
      if(eligible) assistCollectorOffers(expected,type,depth,addressedRng(state.seed,'quest.collector.shop',q(state).id,state.shop!.visitId!,depth));
      const after=play(state,{type:'REROLL_OFFERS'});
      expect(shape(after.shop!.offers)).toEqual(shape(expected));
      expect(after.shop!.offers.map(o=>o.id)).toEqual([state.nextOfferId,state.nextOfferId+1,state.nextOfferId+2]);
      return after;
    };
    const gold=s.gold;
    s=checkReroll(s,1,true);
    expect(s.gold).toBe(gold);expect(s.shop!.freeOfferRerollsUsed).toBe(1);
    s=checkReroll(normalizeGameState(structuredClone(s)),2,true);expect(s.gold).toBeLessThan(gold);
    const frozen=structuredClone(s.shop!.offers);
    const clone=s.itemInventory.slots.find(i=>i?.type==='cloneMachine')!;
    s=play(s,{type:'ACTIVATE_ITEM',itemId:clone.id,target:{kind:'die',dieId:0}});
    expect(s.shop!.offers).toEqual(frozen);
    s=checkReroll(s,3,false);
    s=play(s,{type:'SELL_DIE',slot:{area:'storage',index:0},expectedDieId:s.diceInventory.storage[0]!});
    expect(q(s).stage).toBe('active');s=checkReroll(s,4,true);
    new Resolver(s).openShop();
    expect(shape(s.shop!.offers)).toEqual(shape(ordinary(s,0)));
    expect(s.shop!.offerRerolls).toBe(0);expect(s.shop!.freeOfferRerollsUsed).toBe(0);
  });
  it('preserves contracts and receipts through retreat and Time Machine',()=>{
    let s=fixture('collectorRewind');
    const original=structuredClone(s.quests);
    const rewind=(state:GameState)=>play(state,{type:'ACTIVATE_ITEM',itemId:state.itemInventory.slots.find(i=>i?.type==='timeMachine')!.id});
    s=rewind(s);expect(s.quests).toEqual(original);
    new Resolver(s).retreat();expect(q(s).stage).toBe('active');expect(q(s).failure).toBeUndefined();
    const reward=fixture('collectorRewards');
    const end=play(reward,{type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(reward.specialOffer!)});
    const after=rewind(end);expect(after.quests).toEqual(end.quests);expect(after.gold).toBe(end.gold);
    // Rewind performs a fresh opening roll on each equipped Die.
    const build = (s:GameState) => ({...s.diceInventory, instances:Object.values(s.diceInventory.instances).map(({value: _face,...die})=>die)});
    expect(build(after)).toEqual(build(end));
  });
  it('restores a partial reward and deterministically replays the original contract and settlement',async()=>{
    const steps=collectorScenario('collectorRewards'), end=steps.at(-1)!;
    const a=new MemoryRunRepository(),b=new MemoryRunRepository();
    await a.commit('normal',end.session,steps.map(x=>x.ledgerChunk));
    await b.importSnapshot(JSON.parse(JSON.stringify(await a.exportSnapshot('normal'))),{replaceExisting:false});
    const restored=(await b.load('normal'))!.session.state;
    let replay=collectorStart('collectorRewards').state;
    for(const action of end.state.actionJournal) replay=play(replay,action);
    expect(restored.specialOffer).toEqual(end.state.specialOffer);expect(restored.specialOffer!.reward!.claimedOfferIds).toHaveLength(1);
    expect(replay.historyV2).toEqual(end.state.historyV2);expect(replay.quests).toEqual(restored.quests);
  });
});
