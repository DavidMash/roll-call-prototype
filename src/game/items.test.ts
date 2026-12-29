import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createCollectibleDie, reconcileDieRankPool } from './dice';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import { availableHandIds } from './hands';
import { activateHexer } from './hexer';
import {
  activeItems, clonePlacement, discountedDicePrice, eligibleItemTypes, generateItemType, grantItem,
  rewinderRestorableUses, increaseItemCapacity, infernoLureFactor, INITIAL_ITEM_CAPACITY, itemActivationAvailability, ITEMS, ITEM_RARITY_WEIGHTS,
  ITEM_TYPES, littleInfernoFactor, MAX_ITEM_CAPACITY,
} from './items';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { canonicalPlayPreview } from './playPreview';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from './specialDice';
import type { GameState, ItemTarget, ItemType, RandomSource, SpecialDieType } from './types';

const constant = (value = .1): RandomSource => ({ next: () => value });

class MemoryStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

function game(seed = 'items-phase-one'): GameState {
  const state = newRun(seed, constant(), { rulesRevision: 23 }).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  return state;
}

function shop(state: GameState): void {
  new Resolver(state, constant()).openShop();
  state.shop!.exitUnlocked = true;
}

function equip(state: GameState, dieId: number, effects: Array<[SpecialDieType, number]>) {
  const die = state.diceInventory.instances[dieId];
  die.effects = effects.map(([type, level]) => createDieEffect(die.id, type, level));
  reconcileDieRankPool(die);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  syncActiveDiceProjection(state);
  return die;
}

function use(state: GameState, type: ItemType, target?: ItemTarget) {
  const item = grantItem(state, type);
  return dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id, target }, constant());
}

function forceBust(state: GameState): void {
  state.consumed = [...availableHandIds(state)];
  state.scorecardCycleConsumed = [...state.consumed];
  state.manualRerollsRemaining = 0;
  new Resolver(state, constant(.99)).evaluate();
}

describe('item registry, inventory, eligibility, and validation', () => {
  it('defines all 20 unique canonical items and exact centralized rarity weights', () => {
    expect(ITEM_TYPES).toHaveLength(20);
    expect(new Set(ITEM_TYPES.map(type => ITEMS[type].name)).size).toBe(20);
    expect(ITEM_TYPES.every(type => ITEMS[type].description.endsWith('Single use.'))).toBe(true);
    expect(ITEM_RARITY_WEIGHTS).toEqual({ common: 50, uncommon: 32, rare: 15, legendary: 3 });
  });

  it('starts with three stable slots, permits duplicates, and extends only to five', () => {
    const state = game('item-capacity');
    expect(state.itemInventory).toMatchObject({ capacity: INITIAL_ITEM_CAPACITY, nextItemId: 1 });
    const first = grantItem(state, 'rewinder');
    const second = grantItem(state, 'rewinder');
    expect([first.id, second.id]).toEqual([1, 2]);
    expect(() => grantItem(state, 'rewinder')).not.toThrow();
    expect(() => grantItem(state, 'rewinder')).toThrow(/full/i);
    expect(increaseItemCapacity(state)).toBe(4);
    expect(increaseItemCapacity(state)).toBe(MAX_ITEM_CAPACITY);
    expect(() => increaseItemCapacity(state)).toThrow(/maximum/i);
  });

  it('enforces run discovery gates and rarity-first deterministic selection', () => {
    const state = game('item-discovery');
    expect(eligibleItemTypes(state)).not.toEqual(expect.arrayContaining(['firewood', 'infernoLure', 'hexerLure']));
    state.itemDiscovery.chapterOneCompleted = true;
    state.itemDiscovery.infernoEncountered = true;
    state.itemDiscovery.curseReceived = true;
    expect(eligibleItemTypes(state)).toContain('firewood');
    expect(eligibleItemTypes(state)).not.toContain('infernoLure');
    expect(eligibleItemTypes({...state,rulesRevision:14})).toContain('infernoLure');
    expect(eligibleItemTypes(state)).not.toContain('hexerLure');
    expect(eligibleItemTypes({...state, rulesRevision: 10})).toContain('hexerLure');
    expect(generateItemType(state, { next: (() => { const values = [.01, .5]; return () => values.shift()!; })() })).toBeTruthy();
  });

  it('rejects every item in an invalid environment without consuming it', () => {
    for (const type of ITEM_TYPES) {
      const state = game(`wrong-env-${type}`);
      const item = grantItem(state, type);
      state.phase = 'roundSummary';
      const result = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant());
      expect(result.error, type).toMatch(/Round|Camp/i);
      expect(result.state.itemInventory.slots.some(slot => slot?.id === item.id), type).toBe(true);
    }
  });

  it('rejects missing and stale targets atomically', () => {
    const state = game('invalid-target');
    const item = grantItem(state, 'littleInferno');
    const before = structuredClone(state.itemInventory);
    const rejected = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id,
      target: { kind: 'die', dieId: 0 } }, constant());
    expect(rejected.error).toMatch(/Hand/i);
    expect(rejected.state.itemInventory).toEqual(before);
  });

  it('derives player-facing target availability from authoritative validation', () => {
    const hands = game('item-ui-hand-targets');
    const inferno = grantItem(hands, 'littleInferno');
    expect(itemActivationAvailability(hands, inferno.id)).toMatchObject({ error: null });
    expect(itemActivationAvailability(hands, inferno.id).targets.map(target => target.kind))
      .toEqual(Array(availableHandIds(hands).length).fill('hand'));

    const growth = game('item-ui-growth-targets');
    const hormone = grantItem(growth, 'growthHormone');
    shop(growth);
    expect(itemActivationAvailability(growth, hormone.id)).toEqual({
      error: 'No owned Die has an Effect level that can increase.', targets: [],
    });
    equip(growth, growth.diceInventory.roster[0]!, [['bonus', 1]]);
    expect(itemActivationAvailability(growth, hormone.id).targets).toContainEqual({ kind: 'die', dieId: 0 });

    const firewood = game('item-ui-firewood-targets');
    const wood = grantItem(firewood, 'firewood');
    expect(itemActivationAvailability(firewood, wood.id).error).toBe('No Ember is available to Stoke.');
    const ember = placeFlameInstance(firewood, 'missingPair', 70);
    expect(itemActivationAvailability(firewood, wood.id).targets)
      .toContainEqual({ kind: 'ember', flameInstanceId: ember.instanceId });
  });

  it('enforces single-use identity for immediate and continuing items', () => {
    let state = game('single-use-items');
    const immediate = grantItem(state, 'emergencyPack');
    state = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: immediate.id }, constant()).state;
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: immediate.id }, constant()).error).toMatch(/held item/i);
    const continuing = grantItem(state, 'hotIron');
    state = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: continuing.id }, constant()).state;
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: continuing.id }, constant()).error).toMatch(/already active/i);
  });
});

describe('Round item mechanics', () => {
  it('stacks Little Inferno multiplicatively and applies it to manual and automatic free Plays', () => {
    let state = game('little-inferno');
    state.dice.forEach(die => { die.value = 1; });
    state = use(state, 'littleInferno', { kind: 'hand', hand: 'ones' }).state;
    state = use(state, 'littleInferno', { kind: 'hand', hand: 'ones' }).state;
    expect(littleInfernoFactor(state, 'ones')).toBe(25);
    expect(canonicalPlayPreview(state, 'ones', [0]).xMultFactors)
      .toContainEqual(expect.objectContaining({ source: 'littleInferno', value: 25 }));
    const played = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
    expect(played.stats.handScores.at(-1)!.xMult).toBe(25);

    let free = game('little-inferno-free');
    free.dice[0].value = 1;
    free = use(free, 'littleInferno', { kind: 'hand', hand: 'ones' }).state;
    new Resolver(free, constant()).play('ones', [0], 'freePlay');
    expect(free.stats.handScores.at(-1)!.xMult).toBe(5);
  });

  it('multiplies Charge without arming it and rejects activation at Max Charge', () => {
    let state = game('battery');
    placeFlameInstance(state, 'momentum', 100); recalculateMaxCharge(state);
    state.chargeXMult = 2; state.chargeArmed = false;
    state = use(state, 'batteryPack').state;
    expect(state).toMatchObject({ chargeXMult: 5, maxCharge: 5, chargeArmed: false });
    const item = grantItem(state, 'batteryPack');
    state.chargeXMult = state.maxCharge;
    const rejected = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant());
    expect(rejected.error).toMatch(/full/i);
    expect(rejected.state.itemInventory.slots.some(slot => slot?.id === item.id)).toBe(true);
  });

  it('adds ordinary Manual Rerolls without disturbing Care Package or Flywheel', () => {
    let state = game('emergency-pack');
    const die = equip(state, 0, [['flywheel', 2]]);
    state.specialOfferEffects.carePackageRerolls = 3;
    state.manualRerollsRemaining = 2;
    const flywheel = effectRuntime(state.dieRoundState[die.id], effectOf(die, 'flywheel'))!;
    const uses = flywheel.invocationsRemaining;
    state = use(state, 'emergencyPack').state;
    expect(state.manualRerollsRemaining).toBe(7);
    expect(state.specialOfferEffects.carePackageRerolls).toBe(3);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(state.diceInventory.instances[die.id], 'flywheel'))!.invocationsRemaining).toBe(uses);
  });

  it('Refreshment restores unlocked Hand uses without resetting Boss state or unrelated resources', () => {
    let state = game('refreshment');
    state.consumed = ['ones', 'pair']; state.scorecardCycleConsumed = ['ones', 'pair'];
    state.score = 55n;
    state.boss = { type: 'marathon', cooldowns: { pair: 2 } };
    state = use(state, 'refreshment').state;
    expect(state.consumed).toEqual([]);
    expect(state.scorecardCycleConsumed).toEqual([]);
    expect(state.score).toBe(55n);
    expect(state.boss).toEqual({ type: 'marathon', cooldowns: { pair: 2 } });
    const item = grantItem(state, 'refreshment');
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant()).error).toMatch(/No Hand/i);
  });

  it('Rewinder restores invocation and Clockwork counters but not broken Brittle or unrelated runtime', () => {
    let state = game('rewinder');
    const die = equip(state, 0, [['magic', 2], ['clockwork', 2], ['brittle', 1], ['furnace', 1]]);
    const magic = effectRuntime(state.dieRoundState[die.id], effectOf(die, 'magic'))!;
    const clock = effectRuntime(state.dieRoundState[die.id], effectOf(die, 'clockwork'))!;
    const brittle = effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))!;
    const furnace = effectRuntime(state.dieRoundState[die.id], effectOf(die, 'furnace'))!;
    magic.invocationsRemaining = 0; clock.clockworkRolls = 5; brittle.brittleBroken = true; furnace.furnaceGoldFed = 4;
    state = use(state, 'rewinder').state;
    const updated = state.diceInventory.instances[die.id];
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(updated, 'magic'))!.invocationsRemaining).toBe(2);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(updated, 'clockwork'))!.clockworkRolls).toBe(0);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(updated, 'brittle'))!.brittleBroken).toBe(true);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(updated, 'furnace'))!.furnaceGoldFed).toBe(4);
  });

  it('Escape Rope restores the checkpoint without losing a Heart or paying Life Insurance', () => {
    let state = game('escape-rope');
    state.gold = 9; state.roundPlayCount = 7;
    state = use(state, 'lifeInsurance').state;
    const rope = grantItem(state, 'escapeRope');
    const result = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: rope.id }, constant());
    expect(result.error).toBeUndefined();
    expect(result.state).toMatchObject({ phase: 'shop', lives: CONFIG.maxLives, gold: 0 });
    expect(result.state.itemInventory.slots.every(slot => slot === null)).toBe(true);
    expect(result.events.some(event => event.type === 'ROUND_RETREATED')).toBe(true);
  });

  it('keeps consumed identities consumed while rolling temporary item benefits back on Bust', () => {
    let state = game('temporary-item-rollback');
    state = use(state, 'emergencyPack').state;
    state = use(state, 'cherryBomb').state;
    expect(state.manualRerollsRemaining).toBe(8);
    expect(state.score).toBe(400_000n);
    forceBust(state);
    expect(state.manualRerollsRemaining).toBe(CONFIG.manualRerollsPerRound);
    expect(state.score).toBe(0n);
    expect(state.itemInventory.slots.every(slot => slot === null)).toBe(true);
  });

  it('Cherry Bomb uses exact Goal-based direct Score, clears normally, and does not trigger Hot Iron or Jackpot', () => {
    let state = game('cherry-bomb');
    equip(state, 0, [['jackpot', 3]]);
    state.target = 101n; state.stats.rounds.at(-1)!.target = 101n; state.score = 60n;
    state = use(state, 'hotIron').state;
    const result = use(state, 'cherryBomb');
    expect(result.state.score).toBe(101n);
    expect(result.state.phase).toBe('roundSummary');
    expect(result.state.stats.scoreBySource.cherryBomb).toBe(41n);
    expect(result.state.stats.goldBySource.jackpot).toBe(0);
    expect(result.state.stats.temperBySource.hotIron).toBe(0);
  });

  it('Cherry Bomb respects unresolved mandatory Warden setup', () => {
    let state = game('cherry-warden');
    state.target = 100n; state.stats.rounds.at(-1)!.target = 100n; state.score = 60n;
    state.boss = { type: 'warden', encounterDieIds: [0, 1, 2, 3, 4], activeDieIds: [], startingDieId: null };
    state = use(state, 'cherryBomb').state;
    expect(state.score).toBe(100n);
    expect(state.phase).toBe('round');
  });

  it('stacks Cherry Bomb awards additively and routes excess through ordinary Overkill', () => {
    let state = game('cherry-overkill');
    state.target = 100n; state.stats.rounds.at(-1)!.target = 100n;
    state = use(state, 'cherryBomb').state;
    state = use(state, 'cherryBomb').state;
    state = use(state, 'cherryBomb').state;
    expect(state.score).toBe(120n);
    expect(state.roundSummary!.temper.overkill).toBe(1);
    expect(state.stats.scoreBySource.cherryBomb).toBe(120n);
  });

  it('Life Insurance rejects a duplicate policy, pays after Bust restoration, and caps at 100 Gold', () => {
    let state = game('life-insurance');
    const first = grantItem(state, 'lifeInsurance');
    state = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: first.id }, constant()).state;
    const second = grantItem(state, 'lifeInsurance');
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: second.id }, constant()).error).toMatch(/already active/i);
    state.roundPlayCount = 12;
    forceBust(state);
    expect(state).toMatchObject({ phase: 'shop', lives: 2, gold: 100 });
    expect(state.itemInventory.slots.some(slot => slot?.id === first.id)).toBe(false);
    expect(state.itemInventory.slots.some(slot => slot?.id === second.id)).toBe(true);
  });

  it('Life Insurance remains permanent through a Bad Dream relocation without preventing defeat', () => {
    let state = game('life-bad-dream');
    state.lives = 1;
    state.specialOfferEffects.badDreamRounds = 3;
    state.badDreamCheckpoint = { chapter: 1 };
    state = use(state, 'lifeInsurance').state;
    state.roundPlayCount = 2;
    forceBust(state);
    expect(state).toMatchObject({ phase: 'shop', lives: 1, gold: 20 });
    expect(activeItems(state, 'lifeInsurance')).toHaveLength(0);
  });

  it('Hot Iron expires on failure, stacks on a win, and qualifies on a genuine free Play', () => {
    let failed = game('hot-iron-fail');
    failed.dice[0].value = 1;
    failed = use(failed, 'hotIron').state;
    failed = dispatch(failed, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
    expect(failed.stats.temperBySource.hotIron).toBe(0);
    expect(activeItems(failed, 'hotIron')).toHaveLength(0);

    let winning = game('hot-iron-win');
    winning.target = 1n; winning.stats.rounds.at(-1)!.target = 1n; winning.dice[0].value = 1;
    winning = use(winning, 'hotIron').state;
    winning = use(winning, 'hotIron').state;
    winning = dispatch(winning, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
    expect(winning.stats.temperBySource.hotIron).toBe(50);

    let free = game('hot-iron-free');
    free.target = 1n; free.stats.rounds.at(-1)!.target = 1n; free.dice[0].value = 1;
    free = use(free, 'hotIron').state;
    new Resolver(free, constant()).play('ones', [0], 'freePlay');
    expect(free.stats.temperBySource.hotIron).toBe(25);
  });
});

describe('Shop and permanent item mechanics', () => {
  it('Discount Card rounds Dice prices upward, affects no listed price, and expires on Round entry', () => {
    let state = game('discount-card');
    shop(state); state.gold = 100;
    const offer = state.shop!.offers[0];
    offer.price = 15;
    state = use(state, 'discountCard').state;
    expect(discountedDicePrice(state, 15)).toBe(8);
    const bought = dispatch(state, { type: 'BUY_DIE', offerId: offer.id }, constant());
    expect(bought.state.gold).toBe(92);
    expect(bought.state.shop!.offers[0].price).toBe(15);
    new Resolver(bought.state, constant()).startRound();
    expect(activeItems(bought.state, 'discountCard')).toHaveLength(0);
  });

  it('Growth Hormone upgrades all eligible Basic, ordinary, and Cursed Effects while honoring caps', () => {
    let state = game('growth-hormone');
    const die = equip(state, 0, [['basic', 1], ['bonus', 2], ['greedy', 3], ['pandora', 3]]);
    shop(state);
    state = use(state, 'growthHormone', { kind: 'die', dieId: die.id }).state;
    expect(state.diceInventory.instances[die.id].effects.map(effect => [effect.type, effect.level]))
      .toEqual([['basic', 2], ['bonus', 3], ['greedy', 4], ['pandora', 3]]);
    const normal = grantItem(state, 'growthHormone');
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: normal.id,
      target: { kind: 'die', dieId: 1 } }, constant()).error).toMatch(/no Effect/i);
  });

  it('Clone Machine deep-clones permanent state into Storage with independent identity', () => {
    let state = game('clone-machine');
    const die = equip(state, 0, [['vintage', 2], ['bonus', 1]]);
    effectOf(die, 'vintage')!.persistent.vintageAppreciation = 40;
    shop(state);
    const destination = clonePlacement(state, die)!;
    expect(destination.area).toBe('storage');
    state = use(state, 'cloneMachine', { kind: 'die', dieId: die.id }).state;
    const cloneId = state.diceInventory.storage.find(id => id !== null)!;
    const clone = state.diceInventory.instances[cloneId];
    expect(clone.id).not.toBe(die.id);
    expect(effectOf(clone, 'vintage')!.persistent.vintageAppreciation).toBe(40);
    effectOf(clone, 'vintage')!.persistent.vintageAppreciation++;
    expect(effectOf(state.diceInventory.instances[die.id], 'vintage')!.persistent.vintageAppreciation).toBe(40);
    expect(clone.effects[0]).not.toBe(state.diceInventory.instances[die.id].effects[0]);
    state.temper = 100; state.forgeUnlocked = true; state.shop!.stage = 'forge';
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: die.id }, constant()).state;
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: clone.id }, constant()).state;
    const forged = dispatch(state, { type: 'CONFIRM_FORGE' }, constant());
    expect(forged.error).toBeUndefined();
    expect(Object.values(forged.state.diceInventory.instances).some(candidate =>
      effectOf(candidate, 'vintage')?.level === 4)).toBe(true);
  });

  it('enforces every relevant Cursed and full-capacity clone placement restriction', () => {
    let state = game('clone-capacity');
    const cursed = equip(state, 0, [['greedy', 1]]);
    shop(state);
    expect(clonePlacement(state, cursed)).toBeNull();
    const blocked = grantItem(state, 'cloneMachine');
    expect(dispatch(state, { type: 'ACTIVATE_ITEM', itemId: blocked.id,
      target: { kind: 'die', dieId: cursed.id } }, constant()).error).toMatch(/Roster/i);

    state.diceInventory.roster[4] = null;
    delete state.diceInventory.instances[4];
    syncActiveDiceProjection(state);
    const allowed = grantItem(state, 'cloneMachine');
    const result = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: allowed.id,
      target: { kind: 'die', dieId: cursed.id } }, constant());
    expect(result.error).toBeUndefined();
    expect(result.state.diceInventory.roster[4]).not.toBeNull();

    const full = game('clone-full');
    for (let slot = 0; slot < full.diceInventory.storage.length; slot++) {
      const die = createCollectibleDie(full.diceInventory.nextDieId++);
      full.diceInventory.instances[die.id] = die;
      full.diceInventory.storage[slot] = die.id;
    }
    shop(full);
    const machine = grantItem(full, 'cloneMachine');
    expect(dispatch(full, { type: 'ACTIVATE_ITEM', itemId: machine.id,
      target: { kind: 'die', dieId: 0 } }, constant()).error).toMatch(/full/i);

    full.diceInventory.roster[4] = null;
    delete full.diceInventory.instances[4];
    syncActiveDiceProjection(full);
    expect(clonePlacement(full, full.diceInventory.instances[0])).toEqual({ area: 'roster', index: 4 });
  });

  it("Andre's Hammer makes exactly one successful Hollow Forge free and survives a rejected Forge", () => {
    let state = game('andres-hammer');
    equip(state, 0, [['hollow', 1], ['bonus', 1]]);
    equip(state, 1, [['hollow', 1], ['golden', 1]]);
    shop(state); state.temper = 0; state.forgeUnlocked = true; state.shop!.stage = 'forge';
    state = use(state, 'andresHammer').state;
    const rejected = dispatch(state, { type: 'CONFIRM_FORGE' }, constant());
    expect(rejected.error).toMatch(/two Forge ingredient/i);
    expect(activeItems(rejected.state, 'andresHammer')).toHaveLength(1);
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: 0 }, constant()).state;
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: 1 }, constant()).state;
    const forged = dispatch(state, { type: 'CONFIRM_FORGE' }, constant());
    expect(forged.error).toBeUndefined();
    expect(forged.state.temper).toBe(0);
    expect(activeItems(forged.state, 'andresHammer')).toHaveLength(0);
  });
});

describe('Inferno, Hexer, Firewood, restoration, and persistence', () => {
  it('stacks Inferno Lures multiplicatively and expires them when cooldown blocks evaluation', () => {
    let state = newRun('inferno-lure',constant(),{rulesRevision:14}).state;
    placeFlameInstance(state, 'ultimate', 50);
    state.itemDiscovery.infernoEncountered = true;
    state = use(state, 'infernoLure').state;
    state = use(state, 'infernoLure').state;
    expect(infernoLureFactor(state)).toBe(2.7225);
    state.infernoDealCooldownRounds = 2;
    state.score = state.target;
    new Resolver(state, constant()).evaluate();
    expect(activeItems(state, 'infernoLure')).toHaveLength(0);
    expect(state.infernoDealCooldownRounds).toBe(1);
  });

  it('applies Hexer Lure cooldown reduction and excess base chance before the one real check', () => {
    let state = newRun('hexer-lure', constant(), {rulesRevision:10}).state;
    activateHexer(state, constant(.2));
    state.hexer.lastProcessedRoundKey = null;
    state.hexer.cooldownRemaining = 2;
    state.hexer.accumulatedBaseChanceBps = 100;
    state.itemDiscovery.curseReceived = true;
    state = use(state, 'hexerLure').state;
    state.score = state.target;
    new Resolver(state, constant(.99)).evaluate();
    state = dispatch(state, { type: 'CONTINUE_ROUND_SUMMARY' }, constant(.99)).state;
    expect(state.hexer.cooldownRemaining).toBe(0);
    expect(state.hexer.accumulatedBaseChanceBps).toBe(900); // 100 + 3×200 simulated + 200 real miss
    expect(activeItems(state, 'hexerLure')).toHaveLength(0);
  });

  it('Firewood creates a Bonfire and preserves Stoke, Temper, and consumption through repeated restoration', () => {
    let state = game('firewood');
    const flame = placeFlameInstance(state, 'ultimate', 80);
    recalculateMaxCharge(state);
    state.itemDiscovery.chapterOneCompleted = true;
    state = use(state, 'firewood', { kind: 'ember', flameInstanceId: flame.instanceId }).state;
    expect(state.flameSlots[0]).toMatchObject({ investedGold: 100, stage: 'bonfire' });
    expect(state.temper).toBe(10);
    expect(state.stats.flameStokes.at(-1)).toMatchObject({ source: 'firewood', amount: 20, from: 80, total: 100 });
    expect(state.stats.totalFlameInvestment).toBe(0);
    forceBust(state);
    expect(state.flameSlots[0]).toMatchObject({ investedGold: 100, stage: 'bonfire' });
    expect(state.temper).toBe(10);
    expect(state.itemInventory.slots.every(slot => slot?.type !== 'firewood')).toBe(true);
    const restore = [...state.historyV2].reverse().find(event => event.kind === 'checkpoint_restored')!;
    const retained = new Set(restore.kind === 'checkpoint_restored' ? restore.retainedSeqs : []);
    expect(state.historyV2.some(event => retained.has(event.seq) && event.kind === 'item_lifecycle')).toBe(true);
    expect(state.historyV2.some(event => retained.has(event.seq) && event.kind === 'flame_changed'
      && event.change.type === 'bonfire_created')).toBe(true);
    expect(state.historyV2.some(event => retained.has(event.seq) && event.kind === 'temper_changed'
      && event.source === 'bonfire')).toBe(true);
    new Resolver(state, constant()).startRound(true);
    forceBust(state);
    expect(state.temper).toBe(10);
    expect(state.stats.temperBySource.bonfire).toBe(10);
  });

  it('persists held and active items, stable IDs, targets, capacity, and discovery state', () => {
    let state = game('item-persistence');
    state = use(state, 'littleInferno', { kind: 'hand', hand: 'ones' }).state;
    grantItem(state, 'rewinder');
    increaseItemCapacity(state);
    state.itemDiscovery = { chapterOneCompleted: true, infernoEncountered: true, curseReceived: true };
    const storage = new MemoryStorage();
    expect(savePersistedRun(storage, state)).toBe(true);
    const loaded = loadPersistedRun(storage, state.seed)!;
    expect(loaded.itemInventory).toEqual(state.itemInventory);
    expect(loaded.itemDiscovery).toEqual(state.itemDiscovery);
    expect(activeItems(loaded, 'littleInferno')[0].active).toEqual({ kind: 'littleInferno', hand: 'ones', factor: 5 });
  });
});

describe('Rewinder and Clockwork spent rolls', () => {
  it.each([0, 1, 2, 3])('restores exactly %i spent Level I rolls', spent => {
    const state = game('clockwork-rewind');
    const die = equip(state, 0, [['clockwork', 1]]);
    const clock = effectOf(die, 'clockwork')!;
    effectRuntime(state.dieRoundState[die.id], clock)!.clockworkRolls = spent;
    const item = grantItem(state, 'rewinder');
    const action = { type: 'ACTIVATE_ITEM' as const, itemId: item.id };
    expect(rewinderRestorableUses(state)).toBe(spent);
    expect(itemActivationAvailability(state, item.id).error).toBe(spent ? null : 'No limited-use Dice Effects can be restored.');
    const result = dispatch(state, action);
    expect(!!result.error).toBe(spent === 0);
    expect(result.state.itemInventory.slots.some(slot => slot?.id === item.id)).toBe(spent === 0);
    expect(effectRuntime(result.state.dieRoundState[die.id], clock)!.clockworkRolls).toBe(0);
    expect(effectOf(result.state.diceInventory.instances[die.id], 'clockwork')!.level).toBe(1);
    expect(dispatch(result.state, action).error).toBeTruthy();
  });
  it.each([
    'hitchhiker', 'magnetic', 'chameleon', 'flywheel', 'mirror', 'missingLink',
    'jumpingBean', 'sustainable', 'magic', 'conjoined',
  ] as const)('restores spent %s invocations alongside a fully stocked Clockwork', type => {
    const state = game('rewind-' + type);
    const die = equip(state, 0, [[type, 2], ['clockwork', 1]]);
    const runtime = effectRuntime(state.dieRoundState[die.id], effectOf(die, type))!;
    const maximum = type === 'jumpingBean' ? 6 : 2;
    expect(runtime.invocationsRemaining).toBe(maximum);
    expect(rewinderRestorableUses(state)).toBe(0);
    runtime.invocationsRemaining--;
    expect(rewinderRestorableUses(state)).toBe(1);
    const result = use(state, 'rewinder');
    expect(result.error).toBeUndefined();
    expect(effectRuntime(result.state.dieRoundState[die.id], effectOf(die, type))!.invocationsRemaining).toBe(maximum);
    expect(rewinderRestorableUses(result.state)).toBe(0);
  });

  it('round-trips multiple Clockworks and counts depleted effects on a Forged Die independently', () => {
    const state = game('forged-rewind');
    const first = equip(state, 0, [['clockwork', 2], ['magic', 1]]);
    const second = equip(state, 1, [['clockwork', 1]]);
    effectRuntime(state.dieRoundState[0], effectOf(first, 'clockwork'))!.clockworkRolls = 6;
    effectRuntime(state.dieRoundState[1], effectOf(second, 'clockwork'))!.clockworkRolls = 1;
    const storage = new MemoryStorage();
    const item = grantItem(state, 'rewinder');
    expect(savePersistedRun(storage, state)).toBe(true);
    const restored = loadPersistedRun(storage, state.seed)!;
    expect(rewinderRestorableUses(restored)).toBe(7);
    const result = dispatch(restored, {type:'ACTIVATE_ITEM', itemId:item.id});
    expect(result.error).toBeUndefined();
    expect(savePersistedRun(storage, result.state)).toBe(true);
    expect(rewinderRestorableUses(loadPersistedRun(storage, state.seed)!)).toBe(0);
  });
});
