import { describe, expect, it } from 'vitest';
import { activeFace } from './dice';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { canonicalPlayPreview } from './playPreview';
import {
  createDieEffect, effectOf, effectRuntime, normalizeDieRoundRuntime, resetDieRoundState,
} from './specialDice';
import type { GameState, RandomSource, SpecialDieType } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });

function equip(state: GameState, dieId: number, effects: Array<[SpecialDieType, number]>): void {
  state.diceInventory.instances[dieId].effects = effects.map(([type, level]) => createDieEffect(dieId, type, level));
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
}

function stateWithTank(effects: Array<[SpecialDieType, number]> = [['tank', 1]]): GameState {
  const state = newRun('tank-deployment', constant(.25)).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  state.consumed = [];
  equip(state, 0, effects);
  state.diceInventory.instances[0].value = 1;
  syncActiveDiceProjection(state);
  return state;
}

function tankRuntime(state: GameState, dieId = 0) {
  const die = state.diceInventory.instances[dieId];
  return effectRuntime(state.dieRoundState[dieId], effectOf(die, 'tank'))!;
}

describe('deployed Tank gameplay', () => {
  it('rolls normally until commanded to deploy, then holds ordinary attempts in a mixed batch without changing cost', () => {
    const state = stateWithTank();
    const resolver = new Resolver(state, constant(.99));
    resolver.rollBatch([0], 'Opening Tank Roll', 'gameplay', false, 'initial_round');
    expect(activeFace(state.diceInventory.instances[0]).rank).toBe(6);
    expect(tankRuntime(state).tankDeployed).toBe(false);
    expect(state.historyV2.some(event => event.kind === 'special_die_activated'
      && event.dieType === 'tank' && event.effectCause === 'deployment')).toBe(false);

    const deployed = dispatch(state, { type: 'DEPLOY_TANK', dieId: 0 }, constant(.5));
    expect(deployed.error).toBeUndefined();
    const deployedFace = activeFace(deployed.state.diceInventory.instances[0]).rank;
    expect(tankRuntime(deployed.state).tankDeployed).toBe(true);
    expect(deployed.state.historyV2.some(event => event.kind === 'special_die_activated'
      && event.dieType === 'tank' && event.effectCause === 'deployment')).toBe(true);

    const normalBefore = activeFace(deployed.state.diceInventory.instances[1]).rank;
    const result = dispatch(deployed.state, { type: 'MANUAL_REROLL', dieIds: [0, 1] }, constant(0));
    expect(result.error).toBeUndefined();
    expect(result.state.manualRerollsRemaining).toBe(deployed.state.manualRerollsRemaining - 2);
    expect(activeFace(result.state.diceInventory.instances[0]).rank).toBe(deployedFace);
    expect(activeFace(result.state.diceInventory.instances[1]).rank).not.toBe(normalBefore);
    const batch = [...result.state.historyV2].reverse().find(event => event.kind === 'roll_batch');
    expect(batch?.kind === 'roll_batch' ? batch.results : []).toEqual(expect.arrayContaining([
      expect.objectContaining({ dieId: 0, controller: 'tank', intercepted: true, beforeFace: deployedFace, afterFace: deployedFace }),
      expect.objectContaining({ dieId: 1, controller: 'rng' }),
    ]));
  });

  it('lets Clockwork and Magic change a deployed Tank, then holds each new face', () => {
    const clockworkState = stateWithTank([['tank', 1], ['clockwork', 1]]);
    tankRuntime(clockworkState).tankDeployed = true;
    clockworkState.diceInventory.instances[0].value = 3;
    syncActiveDiceProjection(clockworkState);
    const advanced = dispatch(clockworkState, { type: 'MANUAL_REROLL', dieIds: [0] }, constant(0));
    expect(activeFace(advanced.state.diceInventory.instances[0]).rank).toBe(4);
    const clockwork = effectRuntime(advanced.state.dieRoundState[0], effectOf(advanced.state.diceInventory.instances[0], 'clockwork'))!;
    clockwork.clockworkRolls = 3;
    const heldAfterClockwork = dispatch(advanced.state, { type: 'MANUAL_REROLL', dieIds: [0] }, constant(0));
    expect(activeFace(heldAfterClockwork.state.diceInventory.instances[0]).rank).toBe(4);

    const magicState = stateWithTank([['tank', 1], ['magic', 1]]);
    tankRuntime(magicState).tankDeployed = true;
    const magic = dispatch(magicState, { type: 'MANUAL_REROLL', dieIds: [0],
      magicChoices: [{ dieId: 0, outcome: { kind: 'rank', rank: 5 } }] }, constant(0));
    expect(activeFace(magic.state.diceInventory.instances[0]).rank).toBe(5);
    const heldAfterMagic = dispatch(magic.state, { type: 'MANUAL_REROLL', dieIds: [0] }, constant(0));
    expect(activeFace(heldAfterMagic.state.diceInventory.instances[0]).rank).toBe(5);
  });

  it('keeps preview, committed score, and breakdown in parity for multiple deployed Tanks', () => {
    const state = stateWithTank([['tank', 1]]);
    state.diceInventory.instances[1].effects = [createDieEffect(1, 'tank', 6)];
    state.diceInventory.instances[0].value = 2;
    state.diceInventory.instances[1].value = 2;
    syncActiveDiceProjection(state);
    state.dieRoundState = resetDieRoundState(rosterDice(state));
    tankRuntime(state, 0).tankDeployed = true;
    tankRuntime(state, 1).tankDeployed = true;

    const preview = canonicalPlayPreview(state, 'pair', [0, 1]);
    expect(preview.pips).toBe(144);
    expect(preview.diePips).toEqual(expect.arrayContaining([
      { dieId: 0, pips: 22, role: 'selected' }, { dieId: 1, pips: 122, role: 'selected' },
    ]));
    const committed = dispatch(state, { type: 'PLAY', hand: 'pair', dieIds: [0, 1] }, constant(0));
    const score = committed.state.stats.handScores.at(-1)!;
    expect(score.pips).toBe(preview.pips);
    expect(score.score).toBe(preview.score);
    const history = [...committed.state.historyV2].reverse().find(event => event.kind === 'hand_scored');
    expect(history?.kind === 'hand_scored' ? history.pipsContributions
      .filter(item => item.effectType === 'tank').map(item => item.amount) : []).toEqual([20, 120]);
  });

  it('adds no bonus before deployment and immediately adds +20 Pips per level after deployment', () => {
    const state = stateWithTank([['tank', 3]]);
    state.diceInventory.instances[0].value = 6;
    syncActiveDiceProjection(state);
    expect(canonicalPlayPreview(state, 'sixes', [0]).pips).toBe(6);

    const deployed = dispatch(state, { type: 'DEPLOY_TANK', dieId: 0 }, constant());
    expect(canonicalPlayPreview(deployed.state, 'sixes', [0]).pips).toBe(66);
    const committed = dispatch(deployed.state, { type: 'PLAY', hand: 'sixes', dieIds: [0] }, constant());
    const scored = [...committed.state.historyV2].reverse().find(event => event.kind === 'hand_scored');
    expect(scored?.kind === 'hand_scored' ? scored.pipsContributions
      .filter(item => item.effectType === 'tank').map(item => item.amount) : []).toEqual([60]);
    expect(committed.events.some(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'tank' && event.effectCause === 'score' && event.message.includes('+60'))).toBe(true);
  });

  it('rejects deployment without Tank and prevents redeployment', () => {
    const state = stateWithTank();
    expect(dispatch(state, { type: 'DEPLOY_TANK', dieId: 1 }, constant()).error).toMatch(/cannot perform DEPLOY_TANK/);
    const deployed = dispatch(state, { type: 'DEPLOY_TANK', dieId: 0 }, constant());
    expect(deployed.error).toBeUndefined();
    expect(dispatch(deployed.state, { type: 'DEPLOY_TANK', dieId: 0 }, constant()).error).toBe('Tank is already deployed.');
  });

  it('restores explicit deployment and migrates an old in-round Tank as deployed with no stored-Pips drift', () => {
    const state = stateWithTank();
    const die = state.diceInventory.instances[0];
    const runtime = tankRuntime(state);
    runtime.tankDeployed = true;
    runtime.temporaryPips = 35;
    const restored = normalizeDieRoundRuntime(die, structuredClone(state.dieRoundState[0]));
    expect(effectRuntime(restored, effectOf(die, 'tank'))).toMatchObject({ tankDeployed: true, temporaryPips: 0 });

    const legacy = structuredClone(state.dieRoundState[0]);
    delete (effectRuntime(legacy, effectOf(die, 'tank')) as Partial<typeof runtime>).tankDeployed;
    expect(effectRuntime(normalizeDieRoundRuntime(die, legacy), effectOf(die, 'tank'))?.tankDeployed).toBe(true);
  });
});
