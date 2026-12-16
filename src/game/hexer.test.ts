import { describe, expect, it } from 'vitest';
import { BOSS_TYPES, bossSchedule } from './bosses';
import { createCollectibleDie } from './dice';
import { dispatch, newRun, normalizeGameState } from './engine';
import {
  activateHexer, HEXER_CURSES, hexerDialogue, hexerDrawbackDescription, processHexerRound,
} from './hexer';
import { compactGameStateForPersistence } from './persistence';
import { createDieEffect, effectOf, resetDieRoundState } from './specialDice';
import { syncActiveDiceProjection } from './inventory';
import { hexerCooldownFixture, hexerFixture } from './hexerFixtures';
import type { GameState, RandomSource } from './types';

const constant = (value: number): RandomSource => ({ next: () => value });
const throwing: RandomSource = { next: () => { throw new Error('RNG should not be consumed.'); } };

function activeState(): GameState {
  const state = newRun('hexer-phase-3', constant(.37), {rulesRevision:10}).state;
  activateHexer(state, constant(.37));
  return state;
}

function nextClear(state: GameState): void {
  state.round++;
  state.roundAttemptNumber = 1;
  state.roundPlayCount = 5;
}

function fillStorage(state: GameState): void {
  for (let slot = 0; slot < state.diceInventory.storage.length; slot++) if (state.diceInventory.storage[slot] === null) {
    const die = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[die.id] = die;
    state.diceInventory.storage[slot] = die.id;
  }
}

describe('Phase 3 Hexer lifecycle', () => {
  it('provides deterministic development fixtures for every cooldown boundary and refresh reveal', () => {
    expect(Array.from({ length: 7 }, (_, remaining) => hexerCooldownFixture(remaining).hexer.cooldownRemaining))
      .toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(hexerFixture('forced-success').hexer.accumulatedBaseChanceBps).toBe(10_000);
    expect(hexerFixture('pending-refresh')).toMatchObject({ phase: 'hexer',
      hexer: { pendingEncounter: { presentationPending: false } } });
  });

  it('retires the Hexer boss from every generated schedule', () => {
    expect(BOSS_TYPES).not.toContain('hexer');
    for (let index = 0; index < 50; index++)
      expect(Object.values(bossSchedule(`retired-${index}`, 120))).not.toContain('hexer');
  });

  it('activates once with a shuffled six-Curse bag and excludes the activating Round', () => {
    const state = newRun('activation', constant(.2), {rulesRevision:10}).state;
    expect(activateHexer(state, constant(.2))).toBe(true);
    expect(activateHexer(state, throwing)).toBe(false);
    expect(state.hexer).toMatchObject({ activated: true, cooldownRemaining: 6,
      accumulatedBaseChanceBps: 0, encounterCount: 0 });
    expect(new Set(state.hexer.curseBag)).toEqual(new Set(HEXER_CURSES));
    expect(processHexerRound(state, throwing, true).reason).toBe('duplicate');
  });

  it('protects exactly six subsequent successful Rounds and checks on the seventh', () => {
    const state = activeState();
    for (let count = 0; count < 6; count++) {
      nextClear(state);
      expect(processHexerRound(state, throwing, false).reason).toBe('cooldown');
      expect(state.hexer.cooldownRemaining).toBe(5 - count);
    }
    nextClear(state);
    state.roundPlayCount = 4;
    expect(processHexerRound(state, constant(0), false).reason).toBe('encounter');
    expect(state.hexer.cooldownRemaining).toBe(6);
  });

  it('does not advance on a duplicate transition and defers an eligible Inferno Deal without RNG or base drift', () => {
    const state = activeState();
    nextClear(state);
    expect(processHexerRound(state, throwing, false).reason).toBe('cooldown');
    const cooldown = state.hexer.cooldownRemaining;
    expect(processHexerRound(state, throwing, false).reason).toBe('duplicate');
    expect(state.hexer.cooldownRemaining).toBe(cooldown);
    nextClear(state);
    state.hexer.cooldownRemaining = 0;
    state.hexer.accumulatedBaseChanceBps = 600;
    expect(processHexerRound(state, throwing, true).reason).toBe('inferno_deferred');
    expect(state.hexer.accumulatedBaseChanceBps).toBe(600);
  });

  it('uses committed Play count for the temporary bonus and accumulates two percent only on a miss', () => {
    const state = activeState();
    nextClear(state);
    state.hexer.cooldownRemaining = 0;
    state.roundPlayCount = 4;
    expect(processHexerRound(state, constant(.9), false).reason).toBe('chance_miss');
    expect(state.hexer.accumulatedBaseChanceBps).toBe(200);
    const check = [...state.stats.hexerEvents].reverse().find(event => event.kind === 'check')!;
    expect(check).toMatchObject({ baseChanceBps: 0, performanceBonusBps: 500, finalChanceBps: 500, success: false });
  });

  it('accumulates repeated misses and caps the combined chance at one hundred percent', () => {
    const state = activeState();
    state.hexer.cooldownRemaining = 0;
    for (const expectedBase of [200, 400, 600]) {
      nextClear(state); state.roundPlayCount = 4;
      expect(processHexerRound(state, constant(.99), false).reason).toBe('chance_miss');
      expect(state.hexer.accumulatedBaseChanceBps).toBe(expectedBase);
    }
    nextClear(state); state.roundPlayCount = 0; state.hexer.accumulatedBaseChanceBps = 9_900;
    expect(processHexerRound(state, constant(.9999), false).reason).toBe('encounter');
    const check = [...state.stats.hexerEvents].reverse().find(event => event.kind === 'check')!;
    expect(check.finalChanceBps).toBe(10_000);
  });
});

describe('Phase 3 Hexer distribution transactions', () => {
  it('manifests into an open Roster slot without creating a choice or consuming Storage', () => {
    const state = activeState();
    const moved = state.diceInventory.roster.at(-1)!;
    state.diceInventory.roster[state.diceInventory.roster.length - 1] = null;
    state.diceInventory.storage[0] = moved;
    syncActiveDiceProjection(state);
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    state.hexer.curseBag = ['jealous', 'brittle', 'greedy', 'hollow', 'pandora', 'diminished'];
    const result = processHexerRound(state, constant(0), false);
    expect(result.encounter).toMatchObject({ kind: 'manifestation', curse: 'jealous', displacedDieId: null,
      previousLevel: 0, resultingLevel: 1 });
    expect(state.itemDiscovery.curseReceived).toBe(true);
    expect(effectOf(state.diceInventory.instances[result.encounter!.dieId], 'jealous')?.level).toBe(1);
  });

  it('atomically displaces the last ordinary Roster die into first open Storage', () => {
    const state = activeState();
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    state.hexer.curseBag = ['brittle', 'jealous', 'greedy', 'hollow', 'pandora', 'diminished'];
    const displaced = state.diceInventory.roster.at(-1)!;
    const result = processHexerRound(state, constant(0), false);
    expect(result.encounter).toMatchObject({ kind: 'manifestation', curse: 'brittle', displacedDieId: displaced });
    expect(state.diceInventory.storage[0]).toBe(displaced);
    expect(state.diceInventory.instances[displaced]).toBeDefined();
  });

  it('falls back to Affliction when inventory is full and preserves target identity and investments', () => {
    const state = activeState();
    fillStorage(state);
    const target = state.diceInventory.instances[state.diceInventory.roster[0]!];
    target.effects = [createDieEffect(target.id, 'vintage', 2)];
    target.effects[0].persistent.vintageAppreciation = 17;
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    state.hexer.curseBag = ['greedy', 'jealous', 'brittle', 'hollow', 'pandora', 'diminished'];
    const result = processHexerRound(state, constant(0), false);
    expect(result.encounter).toMatchObject({ kind: 'affliction', curse: 'greedy', targetDieId: target.id,
      previousLevel: 0, resultingLevel: 1 });
    expect(state.itemDiscovery.curseReceived).toBe(true);
    expect(state.diceInventory.instances[target.id]).toBe(target);
    expect(effectOf(target, 'vintage')?.persistent.vintageAppreciation).toBe(17);
  });

  it('afflicts an all-Cursed full Roster even when Storage has an open slot', () => {
    const state = activeState();
    for (const id of state.diceInventory.roster) if (id !== null)
      state.diceInventory.instances[id].effects = [createDieEffect(id, 'jealous')];
    syncActiveDiceProjection(state);
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    state.hexer.curseBag = ['hollow', 'jealous', 'brittle', 'greedy', 'pandora', 'diminished'];
    const result = processHexerRound(state, constant(0), false);
    expect(result.encounter).toMatchObject({ kind: 'affliction', curse: 'hollow', displacedDieId: null });
    expect(state.diceInventory.storage.every(id => id === null)).toBe(true);
  });

  it('skips a capped bag Curse without consuming it and applies the first eligible later Curse', () => {
    const state = activeState();
    fillStorage(state);
    for (const id of state.diceInventory.roster) if (id !== null) {
      const die = state.diceInventory.instances[id];
      die.effects = [createDieEffect(id, 'pandora', 3)];
    }
    syncActiveDiceProjection(state);
    state.dieRoundState = resetDieRoundState(state.dice.filter(die => die.owner === 'player'));
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    state.hexer.curseBag = ['pandora', 'diminished', 'jealous', 'brittle', 'greedy', 'hollow'];
    const result = processHexerRound(state, constant(0), false);
    expect(result.encounter?.curse).toBe('diminished');
    expect(state.hexer.curseBag).toContain('pandora');
    expect(state.hexer.curseBag).not.toContain('diminished');
  });

  it('draws without replacement, replenishes the bag, and prevents a cycle-boundary repeat', () => {
    const state = activeState();
    const inflicted: string[] = [];
    for (let encounter = 0; encounter < 6; encounter++) {
      nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
      const result = processHexerRound(state, constant(0), false);
      inflicted.push(result.encounter!.curse);
    }
    expect(new Set(inflicted)).toEqual(new Set(HEXER_CURSES));
    expect(state.hexer.curseBag).toHaveLength(6);
    expect(state.hexer.curseBag[0]).not.toBe(inflicted.at(-1));
  });
});

describe('Phase 3 Hexer presentation persistence and copy', () => {
  it('stores exact first dialogue, stable later dialogue, and Affliction-appropriate second lines', () => {
    expect(hexerDialogue(1, 'manifestation')).toEqual({ id: 'manifestation:1',
      firstLine: 'I have been sent to stop you from going further.', secondLine: "Here's a little gift..." });
    expect(hexerDialogue(8, 'manifestation')).toEqual(hexerDialogue(8, 'manifestation'));
    expect(hexerDialogue(1, 'affliction').firstLine).toBe('I have been sent to stop you from going further.');
    expect(hexerDialogue(1, 'affliction').secondLine).not.toContain('gift');
  });

  it('builds accurate dynamic drawback-only copy and closes the Roster restriction exactly once', () => {
    const die = createCollectibleDie(99);
    die.effects = [createDieEffect(die.id, 'greedy', 3), createDieEffect(die.id, 'pandora', 3),
      createDieEffect(die.id, 'diminished', 5), createDieEffect(die.id, 'hollow', 2)];
    const copy = hexerDrawbackDescription(die);
    expect(copy).toContain('Consumes 3 Gold');
    expect(copy).toContain('Can only roll rank 9.');
    expect(copy).toContain('Contributes no natural scoring pips.');
    expect(copy.match(/This die cannot be removed from the Roster\./g)).toHaveLength(1);
    expect(copy).not.toMatch(/multiplier|discount|Vintage/i);
  });

  it('persists a committed outcome, resumes refresh at reveal, and continues exactly once', () => {
    const state = activeState();
    nextClear(state); state.hexer.cooldownRemaining = 0; state.roundPlayCount = 0;
    processHexerRound(state, constant(0), false);
    state.phase = 'hexer';
    const encounter = structuredClone(state.hexer.pendingEncounter);
    const started = dispatch(state, { type: 'START_HEXER_PRESENTATION' }, constant(.99));
    expect(started.error).toBeUndefined();
    expect(started.state.hexer.pendingEncounter).toMatchObject({ ...encounter, presentationPending: false });
    const restored = normalizeGameState(compactGameStateForPersistence(started.state));
    expect(restored.hexer.pendingEncounter).toEqual(started.state.hexer.pendingEncounter);
    expect(restored.diceInventory.instances[encounter!.dieId]).toBeDefined();
    const continued = dispatch(restored, { type: 'CONTINUE_HEXER_ENCOUNTER' }, constant(.99));
    expect(continued.error).toBeUndefined();
    expect(continued.state.hexer.pendingEncounter).toBeNull();
    expect(continued.state.phase).toBe('shop');
    expect(dispatch(continued.state, { type: 'CONTINUE_HEXER_ENCOUNTER' }, constant(.99)).error).toBeDefined();
  });

  it('is deterministic from identical state and RNG streams', () => {
    const original = activeState();
    fillStorage(original);
    nextClear(original); original.hexer.cooldownRemaining = 0; original.roundPlayCount = 0;
    const left = structuredClone(original), right = structuredClone(original);
    processHexerRound(left, constant(.01), false);
    processHexerRound(right, constant(.01), false);
    expect(left.hexer).toEqual(right.hexer);
    expect(left.diceInventory).toEqual(right.diceInventory);
  });
});
