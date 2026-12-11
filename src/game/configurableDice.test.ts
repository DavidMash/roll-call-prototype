import { describe, expect, it } from 'vitest';
import { activeFace, createCollectibleDie, rollWeights, reconcileDieRankPool } from './dice';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { effectDetails } from './specialDiePresentation';
import { createDieEffect, effectOf, effectRuntime, initialEffectRoundRuntime, resetDieRoundState } from './specialDice';
import type { GameState, RandomSource } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });
const sequence = (...values: number[]): RandomSource => {
  let index = 0;
  return { next: () => values[Math.min(index++, values.length - 1)] };
};
function stateWithEffects(effects: Array<['weighted' | 'jumpingBean' | 'magic' | 'chameleon' | 'clockwork', number]>): GameState {
  const state = newRun('configurable-effects', constant(.9)).state;
  state.target = 1_000_000n;
  const die = state.diceInventory.instances[0];
  die.effects = effects.map(([type, level]) => createDieEffect(die.id, type, level));
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  syncActiveDiceProjection(state);
  return state;
}

describe('Weighted physical-face probability', () => {
  it('interpolates each numeric rank using the level-dependent endpoint ratio', () => {
    const die = createCollectibleDie(0, 'weighted');
    for (const level of [1, 2, 3, 5, 8]) {
      const weights = rollWeights(die, undefined, level);
      const bonus = 4 * level / (level + 2);
      weights.forEach((weight, index) => expect(weight).toBeCloseTo(1 + bonus * index / 5, 12));
    }
    const weights = rollWeights(die, undefined, 1);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    expect(weights[0] / total).toBeCloseTo(.10, 12);
    expect(weights[5] / total).toBeCloseTo(7 / 30, 12);
  });

  it('uses the rewritten ranks and excludes only the selected physical face', () => {
    const die = createCollectibleDie(0, 'weighted', 2);
    die.faces[0].rank = 2;
    die.faces[4].rank = 4;
    expect(rollWeights(die, 2, 2)).toEqual([1, 0, 1.5, 2, 2, 3]);
    die.faces.forEach(face => { face.rank = 6; });
    die.value = 4;
    reconcileDieRankPool(die);
    expect(die.value).toBe(4);
    expect(rollWeights(die, undefined, 3)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(rollWeights(die, die.value, 3)).toEqual([1, 1, 1, 0, 1, 1]);
    const single = createCollectibleDie(1, 'diminished', 5);
    expect(rollWeights(single, 1, 3)).toEqual([1]);
  });

  it('samples intermediate ranks with their actual weight and records it', () => {
    const state = stateWithEffects([['weighted', 2]]);
    const result = new Resolver(state, constant(.45)).rollBatch([0], 'Weighted random test', 'gameplay');
    expect(result?.results[0]).toMatchObject({ afterFace: 4, weighted: { destinationWeight: 2.2 } });
  });

  it('does not override deterministic Clockwork resolution', () => {
    const state = stateWithEffects([['weighted', 5], ['clockwork', 1]]);
    const before = activeFace(state.diceInventory.instances[0]).rank;
    effectOf(state.diceInventory.instances[0], 'weighted')!.persistent.weightedFace = 6;
    new Resolver(state, constant(0)).manualReroll([0]);
    expect(activeFace(state.diceInventory.instances[0]).rank).toBe(before === 6 ? 1 : before + 1);
  });
});

describe('automatic Jumping Bean', () => {
  it.each([[1, 3], [2, 6], [3, 9]] as const)('starts and resets Lv%s with %s Uses per Round', (level, uses) => {
    const effect = createDieEffect(0, 'jumpingBean', level);
    const runtime = initialEffectRoundRuntime(effect);
    expect(runtime.invocationsRemaining).toBe(uses);
    runtime.invocationsRemaining = 0;
    expect(initialEffectRoundRuntime(effect).invocationsRemaining).toBe(uses);
  });

  it('ignores legacy configurations and rejects obsolete configuration commands', () => {
    let state = stateWithEffects([['weighted', 1], ['jumpingBean', 2], ['magic', 1]]);
    const die = state.diceInventory.instances[0];
    effectOf(die, 'weighted')!.persistent.weightedFace = 2;
    effectOf(die, 'jumpingBean')!.persistent.jumpingBeanNumber = 6;
    expect(dispatch(state, { type: 'SET_DIE_EFFECT_NUMBER', dieId: 0, effect: 'jumpingBean', number: 3 }).error)
      .toMatch(/determines its rank automatically/);
    expect(dispatch(state, { type: 'ARM_MAGIC', dieId: 0, face: 5 }).error).toMatch(/Manual Reroll/);
    state = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [0], magicChoices: [{ dieId: 0, outcome: { kind: 'rank', rank: 5 } }] }, constant()).state;
    expect(activeFace(state.diceInventory.instances[0]).rank).toBe(5);
  });

  it.each(['initial_round', 'post_hand', 'manual', 'other'] as const)(
    'triggers from a genuine %s Roll and performs Free Play then follow-up Roll', reason => {
      const state = stateWithEffects([['jumpingBean', 1]]);
      const before = state.historyV2.filter(event => event.kind === 'roll_batch').length;
      const resolver = new Resolver(state, constant(0));
      resolver.rollBatch([0], 'Jumping Bean canonical Roll', 'gameplay', false, reason);
      resolver.drain();
      expect(state.stats.jumpingBeanFreePlays).toHaveLength(3);
      expect(effectRuntime(state.dieRoundState[0], effectOf(state.diceInventory.instances[0], 'jumpingBean'))!.invocationsRemaining).toBe(0);
      expect(state.historyV2.filter(event => event.kind === 'roll_batch')).toHaveLength(before + 4);
    });

  it('consumes exactly one of six Lv2 Uses for one activation and reports the remaining count', () => {
    const state = stateWithEffects([['jumpingBean', 2]]);
    const die = state.diceInventory.instances[0];
    die.value = 6;
    const resolver = new Resolver(state, sequence(0, .6));
    resolver.rollBatch([0], 'Single Jumping Bean activation', 'gameplay', false, 'other');
    resolver.drain();
    const effect = effectOf(die, 'jumpingBean')!;
    expect(state.stats.jumpingBeanFreePlays).toHaveLength(1);
    expect(effectRuntime(state.dieRoundState[0], effect)?.invocationsRemaining).toBe(5);
    expect(effectDetails(die, effect, state.dieRoundState[0]).status).toContainEqual({ label: 'Uses Remaining', value: '5' });
    const activation = state.historyV2.find(event => event.kind === 'special_die_activated' && event.dieType === 'jumpingBean');
    expect(activation).toMatchObject({ kind: 'special_die_activated', invocationBefore: 6, invocationAfter: 5 });
  });

  it('does not trigger on Chameleon mutation, then triggers when a later Roll lands on that physical face', () => {
    let state = stateWithEffects([['jumpingBean', 1], ['chameleon', 1]]);
    const die = state.diceInventory.instances[0];
    die.value = 1;
    state.diceInventory.instances[1].value = 3;
    state.diceInventory.instances[2].value = 3;
    syncActiveDiceProjection(state);
    state = dispatch(state, { type: 'INVOKE_CHAMELEON', dieId: 0 }, constant()).state;
    const bean = effectOf(state.diceInventory.instances[0], 'jumpingBean')!;
    expect(effectRuntime(state.dieRoundState[0], bean)!.invocationsRemaining).toBe(3);
    const resolver = new Resolver(state, constant(.2));
    resolver.rollBatch([0], 'Roll mutated face', 'gameplay');
    resolver.drain();
    expect(state.stats.jumpingBeanFreePlays).toHaveLength(3);
  });

  it('chains by numeric final result while Uses remain and stops without recursion', () => {
    const state = stateWithEffects([['jumpingBean', 1]]);
    const die = state.diceInventory.instances[0];
    die.faces.forEach(face => { face.rank = 1; });
    const before = state.historyV2.filter(event => event.kind === 'roll_batch').length;
    const resolver = new Resolver(state, constant(.5));
    resolver.rollBatch([0], 'Jumping Bean chain', 'gameplay');
    resolver.drain();
    expect(state.stats.jumpingBeanFreePlays).toHaveLength(3);
    expect(effectRuntime(state.dieRoundState[0], effectOf(die, 'jumpingBean'))!.invocationsRemaining).toBe(0);
    expect(state.historyV2.filter(event => event.kind === 'roll_batch')).toHaveLength(before + 4);
  });
});
