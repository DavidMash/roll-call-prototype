import { describe, expect, it } from 'vitest';
import { bossSchedule, createBossRuntime } from './bosses';
import { newRun } from './engine';
import { Resolver } from './effects';
import { activeFace } from './dice';
import { cloneGameState } from './ledger';
import { rosterDice } from './inventory';
import { captureRollbackState, restoreRollbackState } from './rollback';
import { addressedRng, RUN_RANDOM_RULESET, serializeRandomAddress } from './rng';
import { createDieEffect, initialDieRoundRuntime } from './specialDice';

const rollOrdinalKey = (dieId: number) => serializeRandomAddress(['die.roll', dieId]);

describe('addressed-v1 randomness', () => {
  it('replays exact addresses and keeps structured addresses collision-safe', () => {
    const first = addressedRng('seed', 'domain', 'a:b', 'c');
    const replay = addressedRng('seed', 'domain', 'a:b', 'c');
    const formerlyAmbiguous = addressedRng('seed', 'domain', 'a', 'b:c');

    expect(Array.from({ length: 8 }, () => first.next()))
      .toEqual(Array.from({ length: 8 }, () => replay.next()));
    expect(addressedRng('seed', 'shop', 1).next()).not.toBe(addressedRng('seed', 'roll', 1).next());
    expect(formerlyAmbiguous.next()).not.toBe(addressedRng('seed', 'domain', 'a:b', 'c').next());
    expect(serializeRandomAddress(['1', 2])).not.toBe(serializeRandomAddress([1, '2']));
  });

  it('isolates each stable die from other dice in the same or prior batches', () => {
    const alone = newRun('per-die-isolation').state;
    const together = cloneGameState(alone);
    const afterOther = cloneGameState(alone);
    const [dieA, dieB] = alone.dice.map(die => die.id);

    new Resolver(alone).rollBatch([dieA], 'A alone', 'gameplay');
    new Resolver(together).rollBatch([dieA, dieB], 'A with B', 'gameplay');
    new Resolver(afterOther).rollBatch([dieB], 'B first', 'gameplay');
    new Resolver(afterOther).rollBatch([dieA], 'A later', 'gameplay');

    expect(activeFace(alone.dice.find(die => die.id === dieA)!))
      .toEqual(activeFace(together.dice.find(die => die.id === dieA)!));
    expect(activeFace(alone.dice.find(die => die.id === dieA)!))
      .toEqual(activeFace(afterOther.dice.find(die => die.id === dieA)!));
    expect(alone.randomState.roundOrdinals[rollOrdinalKey(dieA)])
      .toBe(together.randomState.roundOrdinals[rollOrdinalKey(dieA)]);
  });

  it('does not advance a die random ordinal for a forced Clockwork result', () => {
    const state = newRun('forced-controller').state;
    const die = rosterDice(state)[0];
    die.effects.push(createDieEffect(die.id, 'clockwork', 1));
    state.dieRoundState[die.id] = initialDieRoundRuntime(die);
    const key = rollOrdinalKey(die.id);
    const before = state.randomState.roundOrdinals[key];

    new Resolver(state).rollBatch([die.id], 'Clockwork', 'gameplay');

    expect(state.randomState.roundOrdinals[key]).toBe(before);
  });

  it('keeps shop content independent from combat random consumption', () => {
    const clean = newRun('offer-domain-isolation').state;
    const noisy = cloneGameState(clean);
    const ids = noisy.dice.map(die => die.id);
    new Resolver(noisy).rollBatch(ids, 'Unrelated combat Roll', 'gameplay');
    new Resolver(noisy).rollBatch(ids.slice(0, 2), 'More unrelated combat', 'gameplay');

    new Resolver(clean).openShop();
    new Resolver(noisy).openShop();

    expect(noisy.shop?.offers.map(offer => offer.dieType))
      .toEqual(clean.shop?.offers.map(offer => offer.dieType));
  });

  it('persists semantic ordinals in rollback snapshots and restores them exactly', () => {
    const state = newRun('ordinal-rollback').state;
    const checkpoint = captureRollbackState(state);
    const dieId = state.dice[0].id;
    new Resolver(state).rollBatch([dieId], 'After checkpoint', 'gameplay');
    expect(state.randomState.roundOrdinals).not.toEqual(checkpoint.board.randomState.roundOrdinals);

    restoreRollbackState(state, checkpoint);

    expect(state.randomState).toEqual(checkpoint.board.randomState);
    expect(state.randomState.ruleset).toBe(RUN_RANDOM_RULESET);
  });

  it('replays boss schedules and boss runtime from semantic boss addresses', () => {
    expect(bossSchedule('boss-address')).toEqual(bossSchedule('boss-address'));
    const context = { playerDieIds: [10, 20, 30, 40, 50] };
    expect(createBossRuntime('boss-address', 6, 'magician', context))
      .toEqual(createBossRuntime('boss-address', 6, 'magician', context));
  });
});
