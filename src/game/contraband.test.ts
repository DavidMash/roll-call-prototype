import { KINGDOMS, kingdomForChapter, type KingdomId } from './kingdoms';
import { TREASURIES, treasuryForChapter, type TreasuryId } from './treasuries';
import { activeEncounterDice, unavailableEncounterHands } from './bosses';
import { handOptions } from './hands';
import { hunterPlay, hunterScenario } from '../dev/characters/hunterFixtures';
import { sessionForState, chunkForResolution } from './ledger';
import { MemoryRunRepository } from './runRepository';
import { describe, expect, it } from 'vitest';
import { appreciateBlackMarket, beginBootlegCopies, clearBootlegCopies, collectionContraband, contrabandLevels } from './contraband';
import { cargoInventory } from './cargo';
import { cargoFixture } from '../dev/characters/cargoFixtures';
import { createCollectibleDie, createDiceInventory } from './dice';
import { dispatch, newRun, validateAction } from './engine';
import { Resolver } from './effects';
import { contrabandComponentValue, dieSellBreakdown, previewForge } from './forge';
import { grantItem } from './items';
import { canonicalPlayPreview } from './playPreview';
import { createDieEffect, effectOf, SPECIAL_DIE_TYPES, SHOP_SPECIAL_DIE_TYPES, runtimeFor } from './specialDice';
import { loadPersistedRun, savePersistedRun } from './persistence';
import type { GameState, SpecialDieType } from './types';

type Composition = [SpecialDieType, number][];
function board(...slots: Composition[]) {
  return buildBoard(newRun('contraband-test', undefined, { rulesRevision: 23 }).state,...slots);
}
function buildBoard(state: ReturnType<typeof newRun>['state'], ...slots: Composition[]) {
  for (const [id, parts] of slots.entries()) state.diceInventory.instances[id].effects =
    parts.map(([type, level]) => createDieEffect(id, type, level));
  new Resolver(state).startRound();
  state.target = 10n**100n;
  for (const d of state.dice) d.value = d.id < slots.length ? 2 : 3;
  return state;
}
function restore(s: GameState) {
  const data = new Map<string,string>();
  const store = {getItem:(k:string)=>data.get(k) ?? null, setItem:(k:string,v:string)=>{data.set(k,v);}};
  expect(savePersistedRun(store,s)).toBe(true);
  return loadPersistedRun(store,s.seed)!;
}

describe('Contraband ownership and copying',()=>{
  it.each(SPECIAL_DIE_TYPES.filter(type=>type!=='bootleg'))('snapshots %s without importing its physical identity',type=>{
    const inv = createDiceInventory();
    inv.instances[0] = createCollectibleDie(0,'bootleg');
    inv.instances[1] = createCollectibleDie(1,type);
    beginBootlegCopies(inv);
    const held=inv.instances[0], copy=effectOf(held,type)!;
    expect(copy).toMatchObject({id:'0:'+type,level:1});
    expect(copy.persistent).not.toBe(inv.instances[1].effects[0].persistent);
    expect(held.effects.map(e=>e.type)).toEqual(['bootleg']);
    clearBootlegCopies(inv);
    expect(effectOf(held,type)).toBeUndefined();
  });
  it('chains right to left, merges overlaps and respects an empty adjacent slot',()=>{
    const s=board([['bootleg',2],['kingpin',1]],[['bootleg',3]],[['kingpin',2]]);
    const inv=s.diceInventory;
    expect(effectOf(inv.instances[0],'kingpin')!.level).toBe(13);
    expect(effectOf(inv.instances[1],'kingpin')!.level).toBe(6);
    inv.instances[2].effects[0].level++;
    expect(effectOf(inv.instances[0],'kingpin')!.level).toBe(13);
    inv.storage[0]=inv.roster[1]; inv.roster[1]=null;
    beginBootlegCopies(inv);
    expect(inv.instances[0].bootlegCopy).toBeUndefined();
    expect(collectionContraband(inv)).toMatchObject({roster:{total:6},storage:{total:3},collection:{kingpin:4}});
    expect(contrabandLevels(inv.instances[1]).total).toBe(3);
  });
  it('keeps copied Cargo counters independent across a reload and outside ownership',()=>{
    const s=board([['bootleg',2]],[['heavyCargo',1],['liveCargo',1],['clockwork',1]]);
    const inv=s.diceInventory;
    expect(cargoInventory(inv).totalLevels).toBe(2);
    const r=dispatch(s,{type:'MANUAL_REROLL',dieIds:[0]});
    expect(r.error).toBeUndefined();
    const resumed=restore(r.state);
    expect(runtimeFor(resumed.diceInventory.instances[0],resumed.dieRoundState[0],'heavyCargo')?.invocationsRemaining).toBe(1);
    expect(runtimeFor(resumed.diceInventory.instances[1],resumed.dieRoundState[1],'heavyCargo')?.invocationsRemaining).toBe(1);
    expect(resumed.historyV2.filter(e=>e.kind==='special_die_activated'&&e.dieType==='bootleg')).toHaveLength(1);
  });
  it.each([false,true])('Fragile break only destroys actual owned levels (overlap %s)',permanent=>{
    const s=cargoFixture('cargoSurvival').state;
    const holder=s.diceInventory.instances[0], source=s.diceInventory.instances[1];
    holder.effects=[createDieEffect(0,'bootleg'),...(permanent?[createDieEffect(0,'fragileCargo',2)]:[])];
    source.effects=[createDieEffect(1,'fragileCargo',20)];
    new Resolver(s).startRound(); for (const die of s.dice) die.value=die.id===0?2:3;s.target=10n**20n;
    new Resolver(s).play('twos',[0],'freePlay');
    expect(holder.effects.find(e=>e.type==='basic')?.level).toBe(permanent?2:undefined);
    expect(effectOf(holder,'basic')?.level).toBe(permanent?22:20);
    expect(s.quests!.contracts.at(-1)?.stage).toBe(permanent?'failed':'active');
    expect(source.effects[0].level).toBe(20);
  });
  it('preserves ordinary generation and excludes all three from offers and Collector requests',()=>{
    for(const t of ['blackMarket','bootleg','kingpin'] as const) expect(SHOP_SPECIAL_DIE_TYPES).not.toContain(t);
    for(let n=0;n<12;n++) {
      const s=newRun('matched-'+n,undefined,{rulesRevision:16}).state;
      const t=newRun('matched-'+n,undefined,{rulesRevision:17}).state;
      expect([s.dice,s.chapterPlans,s.randomState]).toEqual([t.dice,t.chapterPlans,t.randomState]);
      new Resolver(s).openShop();new Resolver(t).openShop();
      expect(s.shop!.offers).toEqual(t.shop!.offers);
    }
  });
});

describe('Black Market and Kingpin',()=>{
  it('appreciates once per genuine play, even across retriggers and on the clearing Hand',()=>{
    const s=board([['blackMarket',2],['vintage',1],['jealous',1]]);
    const die=s.diceInventory.instances[0], gold=s.gold;
    canonicalPlayPreview(s,'twos',[0]);
    expect(die.blackMarketAppreciation).toBeUndefined();
    const engine=new Resolver(s);
    engine.play('twos',[0]);
    expect(die.blackMarketAppreciation).toBe(20);
    expect(die.effects[1].persistent.vintageAppreciation).toBe(2);
    expect(s.gold).toBe(gold);
    die.value=1;s.target=1n;engine.play('ones',[0],'freePlay');
    expect(die.blackMarketAppreciation).toBe(40);
    expect(engine.events.filter(e=>e.dieType==='blackMarket' && e.type==='SPECIAL_DIE_EFFECT')).toHaveLength(2);
  });
  it('credits the copying physical Die, preserves prior profit at a lower cap, and merges once',()=>{
    const s=board([['bootleg',2]],[['blackMarket',1]]);
    const [d,source]=[s.diceInventory.instances[0],s.diceInventory.instances[1]];
    source.value=3;
    const engine=new Resolver(s);
    for(let i=0;i<11;i++)engine.play('twos',[0],'freePlay');
    expect(d.blackMarketAppreciation).toBe(200);
    expect(engine.events.filter(e=>e.type==='SPECIAL_DIE_EFFECT'&&e.dieType==='blackMarket')).toHaveLength(10);
    expect(source.blackMarketAppreciation).toBeUndefined();
    clearBootlegCopies(s.diceInventory);
    expect(appreciateBlackMarket(d,1)).toBe(0);
    const result=previewForge(d,source);
    expect(result.result.blackMarketAppreciation).toBe(200);
    expect(result.result.effects.map(e=>e.level)).toEqual([2,1]);
    expect(dieSellBreakdown(d).total).toBe(210);
    expect(contrabandComponentValue(d)).toBe(10);
    expect(result.cost).toBe(40n);
    expect(previewForge(d,d).kind).toBe('fusion');
    new Resolver(s).openShop();
    const id=grantItem(s,'cloneMachine').id;
    const cloned=dispatch(s,{type:'ACTIVATE_ITEM',itemId:id,target:{kind:'die',dieId:d.id}});
    expect(cloned.error).toBeUndefined();
    expect(cloned.state.diceInventory.instances[s.diceInventory.nextDieId]).toMatchObject({effects:[{type:'bootleg',level:2}]});
    expect(cloned.state.diceInventory.instances[s.diceInventory.nextDieId].blackMarketAppreciation).toBeUndefined();
    const sold=dispatch(cloned.state,{type:'SELL_DIE',expectedDieId:d.id,slot:{area:'roster',index:0}});
    expect(sold.state.gold-cloned.state.gold).toBe(210);
  });
  it.each([1,2,1000])('uses exact running PIPS including each natural contribution and retrigger, level %i',level=>{
    const s=board([['bootleg',2]],[['kingpin',level],['jealous',2]]);
    const preview=canonicalPlayPreview(s,'pair',[0,1]);
    const result=dispatch(s,{type:'PLAY',hand:'pair',dieIds:[0,1]});
    expect(result.error).toBeUndefined();
    const hand=[...result.state.historyV2].reverse().find(e=>e.kind==='hand_scored');
    expect(hand?.kind).toBe('hand_scored');
    if(hand?.kind!=='hand_scored')throw Error('Missing scored Hand');
    let pips=0n;
    for(const [factor,repetitions] of [[2*level,5],[level,3]])for(let i=0;i<repetitions;i++)pips=(pips+2n)*BigInt(1+factor);
    expect(hand.score.awarded).toBe(pips*BigInt(hand.score.finalMult));
    expect(preview.score).toBe(hand.score.awarded);
    expect(hand.pipsContributions.filter(c=>c.effectType==='kingpin')).toHaveLength(8);
    expect(restore(result.state).score).toBe(hand.score.awarded);
  });
});

describe('Contraband recovery and valuation', () => {
  it('retains committed value across device transfer and Time Machine, then restores the retry checkpoint', async () => {
    const state = buildBoard(newRun('contraband-test',undefined,{rulesRevision:17}).state,[['bootleg', 2]], [['blackMarket', 1], ['vintage', 1]]);
    state.dice[1].value = 3;
    new Resolver(state).play('twos', [0]);
    const repository = new MemoryRunRepository();
    await repository.commit('normal', sessionForState(state), [chunkForResolution(state, null, null, 0)]);
    const device = new MemoryRunRepository();
    await device.importSnapshot((await repository.exportSnapshot('normal'))!, {replaceExisting: false});
    const restored = (await device.load('normal'))!.session.state;
    expect(restored.diceInventory.instances[0]).toMatchObject({
      blackMarketAppreciation: 20, copiedVintageAppreciation: 2, bootlegCopy: {sourceId: 1},
    });
    const shop = new Resolver(restored);
    restored.round = 4;
    shop.openShop();
    const holder = restored.diceInventory.instances[0];
    expect(holder.bootlegCopy).toBeUndefined();
    expect(dieSellBreakdown(holder).total).toBe(32);
    const rewind = grantItem(restored, 'timeMachine');
    const next = dispatch(restored, {type:'ACTIVATE_ITEM', itemId:rewind.id});
    expect(next.error).toBeUndefined();
    expect(next.state.round).toBe(1);
    expect(next.state.diceInventory.instances[0].blackMarketAppreciation).toBe(20);
    const rope = grantItem(next.state, 'escapeRope');
    const retreat = dispatch(next.state, {type:'ACTIVATE_ITEM', itemId:rope.id});
    expect(retreat.error).toBeUndefined();
    expect(retreat.state.diceInventory.instances[0].bootlegCopy).toBeUndefined();
    expect(dieSellBreakdown(retreat.state.diceInventory.instances[0]).total).toBe(32);
  });
  it('rewinds spent copied Clockwork uses without transferring charge to the source', () => {
    const state = board([['bootleg', 2]], [['clockwork', 1]]);
    const rolled = dispatch(state, {type:'MANUAL_REROLL', dieIds:[0]});
    expect(rolled.error).toBeUndefined();
    const restored = restore(rolled.state);
    const counter = (s:GameState, id:number) => s.dieRoundState[id].effects[id + ':clockwork'].clockworkRolls;
    expect(counter(restored, 0)).toBe(1);
    expect(counter(restored, 1)).toBe(0);
    const rewinder = grantItem(restored, 'rewinder');
    const used = dispatch(restored, {type:'ACTIVATE_ITEM', itemId:rewinder.id});
    expect(used.error).toBeUndefined();
    expect(counter(used.state, 0)).toBe(0);
    expect(effectOf(used.state.diceInventory.instances[0], 'clockwork')!.level).toBe(2);
    expect(used.state.diceInventory.instances[0].effects.map(e => e.type)).toEqual(['bootleg']);
  });
  it('uses physical roster order irrespective of selection order', () => {
    const first = board([['kingpin', 1]], [['basic', 1]]);
    const last = board([['basic', 1]], [['kingpin', 1]]);
    for (const [s, pips] of [[first, 6], [last, 8]] as const) {
      const preview = canonicalPlayPreview(s, 'pair', [1, 0]);
      const result = dispatch(s, {type:'PLAY', hand:'pair', dieIds:[1,0]});
      expect(result.error).toBeUndefined();
      expect(preview.pips).toBe(pips);
      expect(result.state.score).toBe(preview.score);
    }
  });
  it('enforces the physical Vintage cap when permanent and copied levels overlap', () => {
    const state = board([['bootleg', 2], ['vintage', 1]], [['vintage', 1]]);
    const die = state.diceInventory.instances[0];
    die.effects[1].persistent.vintageAppreciation = 90;
    state.dice[1].value = 3;
    new Resolver(state).play('twos', [0]);
    expect(restore(state).diceInventory.instances[0]).toMatchObject({copiedVintageAppreciation: 3});
    expect(die.effects[1].persistent.vintageAppreciation).toBe(90);
  });
  it('rejects a copied retrigger chain beyond the engine work budget before mutation', () => {
    const state = board([['bootleg', 2000]], [['jealous', 1], ['kingpin', 1]]);
    const result = dispatch(state, {type:'PLAY', hand:'pair', dieIds:[0,1]});
    expect(result.error).toContain('scoring events');
    expect(result.events).toEqual([]);
    expect(result.state.score).toBe(state.score);
    expect(result.state.randomState).toEqual(state.randomState);
  });
  it('plays a 400-digit Kingpin score and preserves exact contributions through the portable save', () => {
    const level = 100_000;
    const state = board([['kingpin', level], ['jealous', 80]]);
    const preview = canonicalPlayPreview(state, 'twos', [0]);
    const played = dispatch(state, {type:'PLAY', hand:'twos', dieIds:[0]});
    expect(played.error).toBeUndefined();
    expect(played.state.phase).not.toBe('error');
    let expected = 0n;
    for (let i=0;i<81;i++) expected = (expected + 2n) * 100_001n;
    expect(preview.exactPips).toBe(expected.toString());
    expect(preview.score.toString().length).toBeGreaterThan(400);
    expect(restore(played.state).score).toBe(preview.score);
  });
});

describe('Contraband encounter integration', () => {
  const chapter = 5;
  const trials = Object.keys(KINGDOMS).map(id => ({id:id as KingdomId, trial:true}));
  const treasuries = Object.keys(TREASURIES).map(id => ({id:id as TreasuryId, trial:false}));
  it.each([...trials, ...treasuries])('runs a restored physical Contraband board through $id', ({id,trial}) => {
    let seed = '';
    for (let n = 0; n < 1000; n++) {
      const candidate = 'contraband-encounter-' + n;
      if ((trial ? kingdomForChapter(candidate, chapter) : treasuryForChapter(candidate, chapter)) === id) {
        seed = candidate;
        break;
      }
    }
    expect(seed).not.toBe('');
    let state = newRun(seed, undefined, { rulesRevision: 23 }).state;
    state.round = (chapter - 1) * 6 + (trial ? 6 : 3);
    state.diceInventory.instances[0].effects = [createDieEffect(0, 'bootleg', 2)];
    state.diceInventory.instances[1].effects = [createDieEffect(1, 'kingpin'), createDieEffect(1, 'blackMarket')];
    new Resolver(state).startRound();
    state = restore(state);
    expect(effectOf(state.diceInventory.instances[0], 'kingpin')!.level).toBe(2);
    if (trial) expect(state.boss?.type).toBe(KINGDOMS[id as KingdomId].mechanic);
    else expect(state.treasury?.id).toBe(id);
    if (state.boss?.type === 'warden') state = dispatch(state, {type:'UNLOCK_WARDEN_DIE', dieId:0}).state;
    const options = handOptions(activeEncounterDice(state), unavailableEncounterHands(state), [], state.dieRoundState)
      .filter(option => !option.consumed).flatMap(option => option.combinations.map(dieIds =>
        ({type:'PLAY' as const, hand:option.id, dieIds})));
    const action = options.find(option => option.dieIds.some(dieId => dieId <= 1) && !validateAction(state, option));
    expect(action).toBeDefined();
    if (!action) throw Error('Missing legal Contraband Hand');
    const preview = canonicalPlayPreview(state, action.hand, action.dieIds);
    const result = dispatch(state, action);
    expect(result.error).toBeUndefined();
    expect(result.state.phase).not.toBe('error');
    const scored = result.state.historyV2.filter(event => event.kind === 'hand_scored').at(-1);
    expect(scored?.kind === 'hand_scored' && scored.score.awarded).toBe(preview.score);
  });
  it('captures one PREY when a participating Black Market and Kingpin Die retriggers', () => {
    const state = hunterScenario('huntClear').at(-1)!.state;
    const action = hunterPlay(state);
    if (action?.type !== 'PLAY') throw Error('Expected a playable Hunt');
    const id = action.dieIds[0];
    state.diceInventory.instances[id].effects = ['blackMarket','kingpin','doubleTime'].map(type =>
      createDieEffect(id,type as SpecialDieType));
    const result = dispatch(state,action);
    expect(result.error).toBeUndefined();
    expect(result.state.diceInventory.instances[id].blackMarketAppreciation).toBe(10);
    expect(Object.keys(result.state.quests!.contracts.at(-1)!.hunt!.captures)).toHaveLength(1);
  });
});
