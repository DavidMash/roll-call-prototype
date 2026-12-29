import { describe, expect, it } from 'vitest';
import { cargoFixture } from '../dev/characters/cargoFixtures';
import { createBossRuntime } from './bosses';
import { cargoInventory, cargoValue, saleFailsDelivery } from './cargo';
import { createCollectibleDie, reconcileDieRankPool } from './dice';
import { Resolver } from './effects';
import { dispatch } from './engine';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import { previewForge } from './forge';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { MemoryRunRepository } from './runRepository';
import { grantItem, rewinderRestorableUses } from './items';
import { currentQuest } from './quests';
import { createDieEffect, effectOf, initialDieRoundRuntime, runtimeFor, SHOP_SPECIAL_DIE_TYPES } from './specialDice';
import type { Action, GameState, SpecialDieType } from './types';

const fresh = () => cargoFixture('cargoSurvival').state;
function act(s: GameState, action: Action) {
  const result = dispatch(s, action);
  expect(result.error ?? result.state.stats.resolutionError).toBeFalsy();
  return result;
}
function attach(s: GameState, id: number, type: SpecialDieType, level = 1) {
  const d = s.diceInventory.instances[id];
  d.effects.push(createDieEffect(id, type, level));
  s.dieRoundState[id] = initialDieRoundRuntime(d);
}
const remaining = (s: GameState, id: number, type: SpecialDieType) =>
  runtimeFor(s.diceInventory.instances[id], s.dieRoundState[id], type)?.invocationsRemaining;
function reload(s: GameState) {
  const cache = new Map<string,string>();
  const storage = { getItem: (k: string) => cache.get(k) ?? null, setItem: (k: string,v: string) => { cache.set(k,v); } };
  expect(savePersistedRun(storage,s)).toBe(true);
  return loadPersistedRun(storage,s.seed)!;
}

describe('Cargo gameplay', () => {
  it('reserves three Live rolls per level for genuine Hands, including Free Plays, independently of selection', () => {
    const s = fresh();
    s.diceInventory.instances[0].effects[0].level = 2;
    s.dieRoundState[0] = initialDieRoundRuntime(s.diceInventory.instances[0]);
    attach(s, 4, 'loneWolf', 2);
    const resolver = new Resolver(s);
    for (let n = 0; n < 8; n++) resolver.play('twos', [4], 'freePlay');
    expect(remaining(s, 0, 'liveCargo')).toBe(0);
    expect(resolver.events.filter(e => e.rollReason === 'live_cargo' && e.type === 'DICE_REROLL_STARTED').map(e => e.dieIds)).toEqual(Array(6).fill([0]));
    expect(s.manualRerollsRemaining).toBe(12);
    expect(cargoInventory(s.diceInventory).levels.live).toBe(3);
    resolver.startRound();
    expect(remaining(s, 0, 'liveCargo')).toBe(6);
  });

  it('skips Live Cargo after a winning Hand and retains stocked levels in Storage', () => {
    const s = fresh(); s.target = 1n;
    const step = act(s, { type: 'PLAY', hand: 'twos', dieIds: [4] });
    expect(step.events.some(e => e.rollReason === 'live_cargo')).toBe(false);
    expect(cargoInventory(step.state.diceInventory).physicalDice).toBe(5);
  });

  it('prices a mixed selection normally, releases the last restraint without rolling, and restores partial counters', () => {
    let s = fresh();
    attach(s, 1, 'clockwork'); attach(s, 1, 'freePlay'); attach(s, 1, 'magic');
    const initialFace = s.diceInventory.instances[1].value;
    const mixed = act(s,{ type:'MANUAL_REROLL', dieIds:[1,3,4] });
    expect(mixed.events.filter(e => e.type === 'DICE_REROLL_STARTED').map(e => e.dieIds)).toEqual([[4]]);
    expect(mixed.state.manualRerollsRemaining).toBe(9);
    expect(remaining(mixed.state,3,'heavyCargo')).toBe(0);
    s = reload(mixed.state);
    expect(remaining(s,1,'heavyCargo')).toBe(1);
    const held = act(s,{ type:'MANUAL_REROLL', dieIds:[1] });
    expect(held.state.randomState).toEqual(s.randomState);
    expect(held.state.diceInventory.instances[1].value).toBe(initialFace);
    expect(remaining(held.state,1,'magic')).toBe(1);
    expect(held.events.some(e => e.type === 'DICE_REROLL_STARTED' || e.type === 'HAND_STARTED')).toBe(false);
    expect(remaining(held.state,1,'heavyCargo')).toBe(0);
    const unlocked = act(held.state,{ type:'MANUAL_REROLL', dieIds:[1] });
    expect(unlocked.events.some(e => e.rollReason === 'manual' && e.dieIds?.includes(1))).toBe(true);
    new Resolver(unlocked.state).startRound();
    expect(remaining(unlocked.state,1,'heavyCargo')).toBe(2);
  });

  it('lets Flywheel cover a restraint and permits a Live roll while still restrained', () => {
    const s = fresh(); attach(s,1,'flywheel'); attach(s,1,'liveCargo');
    const held = act(s,{type:'MANUAL_REROLL', dieIds:[1]});
    expect(held.state.manualRerollsRemaining).toBe(s.manualRerollsRemaining);
    const played = act(held.state,{type:'PLAY',hand:'twos',dieIds:[4]});
    expect(played.events.find(e => e.rollReason === 'live_cargo' && e.type === 'DICE_REROLL_STARTED')?.dieIds).toEqual([0,1]);
    expect(remaining(played.state,1,'heavyCargo')).toBe(1);
  });

  it('checks each physical participant once after scoring, merges Basic levels, and commits only objective failure', () => {
    const s = cargoFixture('cargoBreak').state;
    attach(s,2,'basic',3); attach(s,2,'loneWolf',2); attach(s,2,'heavyCargo');
    const step = act(s,{type:'PLAY',hand:'twos',dieIds:[2]});
    const checks = step.events.filter(e => e.dieType === 'fragileCargo');
    expect(checks).toHaveLength(1);
    expect(checks[0].effectCause).toBe('cargo_break');
    expect(step.events.findIndex(e => e.type === 'HAND_SCORE_FINALIZED')).toBeLessThan(step.events.indexOf(checks[0]));
    const restored = reload(step.state);
    const die = restored.diceInventory.instances[2];
    expect(die.effects.map(e => [e.type,e.level])).toEqual([['clockwork',1],['basic',23],['loneWolf',2],['heavyCargo',1]]);
    expect(effectOf(restored.roundCheckpoint!.diceInventory.instances[2],'basic')?.level).toBe(20);
    expect(currentQuest(restored)).toMatchObject({stage:'failed',progress:{fragile:0}});
    expect(restored.quests!.favor).toEqual({});
    expect(step.ledgerChunk.events.filter(e => e.kind === 'quest_lifecycle' && e.stage === 'failed')).toHaveLength(1);
  });

  it('uses the Left Hand classification for Free Plays and takes no break draw for Right Hands or nonparticipants', () => {
    const s = fresh();
    const right = act(s,{type:'PLAY', hand:'pair',dieIds:[2,4]});
    expect(Object.keys(right.state.randomState.roundOrdinals).some(k => k.includes('fragileCargo'))).toBe(false);
    expect(right.events.some(e => e.dieType === 'fragileCargo')).toBe(false);
    const left = act(s,{type:'PLAY',hand:'twos',dieIds:[4]});
    expect(left.events.some(e => e.dieType === 'fragileCargo')).toBe(false);
    const resolver = new Resolver(s);
    resolver.play('twos',[2],'freePlay');
    expect(resolver.events.filter(e => e.effectCause === 'cargo_survived')).toHaveLength(1);
    expect(currentQuest(s)?.stage).toBe('active');
  });

  it('preserves permanent ownership across Forge, Fusion, clones, movement, and sale, including Cursed Cargo', () => {
    let s = cargoFixture('cargoShop').state;
    const inv = s.diceInventory;
    const spare = inv.storage[0]!;
    expect(cargoInventory(inv, undefined, s.rulesRevision)).toEqual({ levels:{live:2,heavy:3,fragile:1},totalLevels:6,physicalDice:5,value:90 });
    expect(previewForge(inv.instances[0], inv.instances[spare], s.rulesRevision)).toMatchObject({kind:'fusion',cost:2n});
    expect(previewForge(inv.instances[0], inv.instances[3])).toMatchObject({kind:'forge',combinedHollowLevel:1});
    expect(saleFailsDelivery(inv, spare, currentQuest(s))).toBe(false);
    expect(saleFailsDelivery(inv, 1, currentQuest(s))).toBe(true);
    const cloned = act(s,{type:'ACTIVATE_ITEM',itemId:s.itemInventory.slots[0]!.id,target:{kind:'die',dieId:1}});
    s = cloned.state;
    expect(currentQuest(s)?.progress.heavy).toBe(5);
    expect(saleFailsDelivery(s.diceInventory,1,currentQuest(s))).toBe(false);
    s = act(s,{type:'SELL_DIE',expectedDieId:1,slot:{area:'roster',index:1}}).state;
    expect(currentQuest(s)).toMatchObject({stage:'active',progress:{heavy:3}});
    const sale = {type:'SELL_DIE',expectedDieId:3,slot:{area:'roster',index:3}} as const;
    const failed = act(s,sale);
    expect(currentQuest(failed.state)).toMatchObject({stage:'failed',progress:{heavy:2}});
    expect(dispatch(failed.state,sale).error).toBeTruthy();
    expect(currentQuest(reload(failed.state))?.failure).toBe('Sold required Cargo.');
  });

  it('performs the check for a virtual rank Free Play and counts Hitchhiker once on a Left Hand', () => {
    const s = cargoFixture('cargoBreak').state;
    attach(s,2,'pandora',3);
    attach(s,2,'freePlay');
    const fragile = s.diceInventory.instances[2];
    reconcileDieRankPool(fragile);
    fragile.value = 9;
    const step = act(s,{type:'MANUAL_REROLL',dieIds:[2]});
    expect(step.events.filter(e => e.effectCause === 'cargo_break')).toHaveLength(1);
    expect(step.events.some(e => e.hand === 'nines' && e.playSource === 'freePlay')).toBe(true);
    const hitch = cargoFixture('cargoBreak').state;
    attach(hitch,2,'hitchhiker');
    attach(hitch,2,'conjoined');
    expect(act(hitch,{type:'PLAY',hand:'twos',dieIds:[4]}).events.filter(e => e.effectCause === 'cargo_break')).toHaveLength(1);
  });

  it('resolves automatic Jumping Bean chains within their finite budgets', () => {
    const s = fresh();
    attach(s,0,'jumpingBean');
    s.target = 1000000n;
    const resolver = new Resolver(s,{next:() => 0});
    resolver.play('twos',[4]);
    const cues = resolver.events.filter(e => e.effectCause === 'live_cargo');
    expect(cues.map(e => e.invocationAfter)).toEqual([2,1,0]);
    expect(remaining(s,0,'jumpingBean')).toBe(0);
    expect(resolver.events.length).toBeLessThan(1000);
    expect(s.manualRerollsRemaining).toBe(12);
  });

  it('does not award Lightning or Jump Start for a restraint, even when its face matches the prediction', () => {
    const s = fresh();
    placeFlameInstance(s,'lightningStrike',100);
    placeFlameInstance(s,'jumpStart',100);
    recalculateMaxCharge(s);
    const step = act(s,{type:'ACTIVATE_LIGHTNING_STRIKE',predictions:[{dieId:1,outcome:{kind:'rank',rank:2}}]});
    expect(step.state.chargeXMult).toBe(s.chargeXMult);
    expect(step.state.manualRerollsRemaining).toBe(11);
    expect(remaining(step.state,1,'heavyCargo')).toBe(1);
    expect(step.events.some(e => e.type === 'DICE_REROLL_STARTED')).toBe(false);
  });

  it('keeps the other two Cargo components and Cursed runtime when forged Fragile breaks', () => {
    const s = cargoFixture('cargoBreak').state;
    for (const type of ['liveCargo','heavyCargo','greedy','jealous','brittle','hollow','conjoined'] as const) attach(s,2,type);
    const held = act(s,{type:'MANUAL_REROLL',dieIds:[2]}).state;
    expect(remaining(held,2,'heavyCargo')).toBe(0);
    const step = act(held,{type:'PLAY',hand:'twos',dieIds:[2]});
    const die = step.state.diceInventory.instances[2];
    expect(step.events.filter(e => e.effectCause === 'cargo_break')).toHaveLength(1);
    expect(effectOf(die,'basic')?.level).toBe(20);
    expect(remaining(step.state,2,'heavyCargo')).toBe(0);
    // Brittle has already disabled this physical Die when Live chooses its eligible Roster.
    expect(remaining(step.state,2,'liveCargo')).toBe(3);
    expect(runtimeFor(die,step.state.dieRoundState[2],'brittle')?.brittleBroken).toBe(true);
    expect(step.state.gold).toBe(s.gold-1);
    expect(cargoInventory(step.state.diceInventory)).toMatchObject({physicalDice:5,levels:{live:3,heavy:4,fragile:0}});
  });

  it('settles mixed Lightning predictions when a Curtain Call breaks Brittle before the roll', () => {
    const s = cargoFixture('cargoBreak').state;
    attach(s,2,'brittle'); attach(s,2,'freePlay');
    placeFlameInstance(s,'lightningStrike',100); recalculateMaxCharge(s);
    const step = act(s,{type:'ACTIVATE_LIGHTNING_STRIKE',predictions:[
      {dieId:1,outcome:{kind:'rank',rank:2}}, {dieId:2,outcome:{kind:'rank',rank:2}}]});
    expect(step.state.chargeXMult).toBe(s.chargeXMult);
    expect(remaining(step.state,1,'heavyCargo')).toBe(1);
    expect(currentQuest(step.state)?.stage).toBe('failed');
    expect(step.events.filter(e => e.rollReason === 'manual' && e.type === 'DICE_REROLL_STARTED')).toHaveLength(0);
  });

  it('honors the five-point probability boundaries with one draw per participating physical Die', () => {
    for (const [level, draw, breaks] of [[1,.049,true],[1,.05,false],[2,.099,true],[2,.1,false],[19,.95,false],[100,.999,true]] as const) {
      const s = fresh();
      s.diceInventory.instances[2].effects[0].level = level;
      const resolver = new Resolver(s,{next:() => draw});
      resolver.play('twos',[2],'freePlay');
      expect(resolver.events.filter(e => e.dieType === 'fragileCargo').map(e => e.effectCause))
        .toEqual([breaks ? 'cargo_break' : 'cargo_survived']);
      expect(Object.entries(s.randomState.roundOrdinals).filter(([k]) => k.includes('fragileCargo')).map(([,n]) => n)).toEqual([1]);
    }
  });

  it('honors Boss availability, the scoring face before infection, and a deployed Tank on automatic rolls', () => {
    const s = cargoFixture('cargoBreak').state;
    s.boss = createBossRuntime(s.seed,s.round,'infected');
    attach(s,0,'tank');
    runtimeFor(s.diceInventory.instances[0],s.dieRoundState[0],'tank')!.tankDeployed = true;
    const played = act(s,{type:'PLAY',hand:'twos',dieIds:[2]});
    expect(played.events.some(e => e.effectCause === 'cargo_break')).toBe(true);
    expect(played.events.find(e => e.type === 'DICE_REROLL_STARTED' && e.rollReason === 'live_cargo')?.rollResults)
      .toContainEqual(expect.objectContaining({dieId:0,controller:'tank',intercepted:true}));
    const w = fresh();
    w.boss = { type:'warden', encounterDieIds:w.dice.map(d => d.id), activeDieIds:[4], startingDieId:4 };
    const locked = act(w,{type:'PLAY',hand:'twos',dieIds:[4]});
    expect(locked.events.some(e => e.rollReason === 'live_cargo')).toBe(false);
  });

  it('keeps paid restraints and scheduled Live activations independent of ordinary Rewinder uses', () => {
    const s = fresh();
    attach(s,0,'magnetic');
    const held = act(s,{type:'MANUAL_REROLL',dieIds:[1]}).state;
    const played = act(held,{type:'PLAY',hand:'twos',dieIds:[4]}).state;
    runtimeFor(played.diceInventory.instances[0],played.dieRoundState[0],'magnetic')!.invocationsRemaining = 0;
    const before = remaining(played,0,'liveCargo');
    expect(rewinderRestorableUses(played)).toBeGreaterThan(0);
    const item = grantItem(played,'rewinder');
    const restored = act(played,{type:'ACTIVATE_ITEM',itemId:item.id}).state;
    expect(remaining(restored,0,'magnetic')).toBe(1);
    expect(remaining(restored,0,'liveCargo')).toBe(before);
    expect(remaining(restored,1,'heavyCargo')).toBe(1);
  });

  it('commits only complete Forge operations and preserves the existing Cursed storage lock', () => {
    let s = cargoFixture('cargoShop').state;
    s = act(s,{type:'SET_SHOP_STAGE',stage:'forge'}).state;
    const inventory = cargoInventory(s.diceInventory);
    s = act(s,{type:'SET_FORGE_INGREDIENT',socket:'A',dieId:0}).state;
    s = act(s,{type:'SET_FORGE_INGREDIENT',socket:'B',dieId:3}).state;
    expect(cargoInventory(s.diceInventory)).toEqual(inventory);
    s = act(s,{type:'CONFIRM_FORGE',destination:{area:'roster',index:0}}).state;
    const forged = s.diceInventory.roster[0]!;
    expect(cargoInventory(s.diceInventory)).toEqual({...inventory,physicalDice:inventory.physicalDice-1});
    expect(currentQuest(s)?.stage).toBe('active');
    expect(dispatch(s,{type:'MOVE_DIE',source:{area:'roster',index:0},destination:{area:'storage',index:2},
      expectedSourceDieId:forged,expectedDestinationDieId:null}).error).toMatch(/Cursed/);
    const moved = act(s,{type:'MOVE_DIE',source:{area:'storage',index:0},destination:{area:'roster',index:3},
      expectedSourceDieId:s.diceInventory.storage[0]!,expectedDestinationDieId:null}).state;
    expect(currentQuest(moved)?.progress).toEqual(inventory.levels);
    s = act(moved,{type:'SET_FORGE_INGREDIENT',socket:'A',dieId:forged}).state;
    s = act(s,{type:'SET_FORGE_INGREDIENT',socket:'B',dieId:s.diceInventory.roster[3]!}).state;
    s = act(s,{type:'CONFIRM_FORGE'}).state;
    expect(cargoInventory(s.diceInventory).levels).toEqual(inventory.levels);
  });

  it('retains a break and objective failure through Bust recovery and a Time Machine rewind', () => {
    const step = act(cargoFixture('cargoBreak').state,{type:'PLAY',hand:'twos',dieIds:[2]});
    const s = step.state;
    new Resolver(s).retreat();
    expect(currentQuest(s)?.stage).toBe('failed');
    expect(effectOf(s.diceInventory.instances[2],'basic')?.level).toBe(20);
    const machine = grantItem(s,'timeMachine');
    const rewound = act(s,{type:'ACTIVATE_ITEM',itemId:machine.id}).state;
    expect(currentQuest(rewound)).toEqual(currentQuest(s));
    expect(effectOf(rewound.diceInventory.instances[2],'basic')?.level).toBe(20);
    expect(remaining(rewound,1,'heavyCargo')).toBe(2);
    expect(remaining(rewound,0,'liveCargo')).toBe(3);
  });

  it('restores portable cloud data and replays the same journal with identical Cargo results', async () => {
    const root = cargoFixture('cargoBreak');
    const held = act(root.state,{type:'MANUAL_REROLL',dieIds:[1]});
    const step = act(held.state,{type:'PLAY',hand:'twos',dieIds:[2]});
    const a = new MemoryRunRepository(), b = new MemoryRunRepository();
    await a.commit('normal',step.session,[root.ledgerChunk,held.ledgerChunk,step.ledgerChunk]);
    await b.importSnapshot(JSON.parse(JSON.stringify(await a.exportSnapshot('normal'))),{replaceExisting:false});
    const restored = (await b.load('normal'))!.session.state;
    let replay = cargoFixture('cargoBreak').state;
    for (const command of step.state.actionJournal) replay = act(replay,command).state;
    for (const s of [restored,replay]) {
      expect(s.diceInventory).toEqual(step.state.diceInventory);
      expect(s.dieRoundState).toEqual(step.state.dieRoundState);
      expect(s.quests).toEqual(step.state.quests);
      expect(s.randomState).toEqual(step.state.randomState);
    }
    expect(replay.historyV2).toEqual(step.state.historyV2);
  });

  it('values Cargo components independently of appreciation, complexity and Curses, and excludes Cargo from generation', () => {
    const d = createCollectibleDie(23,'heavyCargo',3);
    d.effects.push(createDieEffect(23,'golden'),createDieEffect(23,'vintage'),createDieEffect(23,'hollow'));
    effectOf(d,'vintage')!.persistent.vintageAppreciation = 90;
    expect(cargoValue(d, 5)).toBe(45);
    expect(cargoValue(d, 6)).toBe(15);
    expect(SHOP_SPECIAL_DIE_TYPES.filter(t => t.endsWith('Cargo'))).toEqual([]);
  });
});
