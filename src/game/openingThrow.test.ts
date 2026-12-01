import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { createOpeningThrowPresentation, isRoundOpeningRoll, openingThrowIdentity,
  OpeningThrowPlaybackGate, settledOpeningRollBoard } from './openingThrow';

describe('round-opening throw presentation', () => {
  it('recognizes only initial and Warden roll batches', () => {
    expect(isRoundOpeningRoll({ type: 'DICE_REROLL_STARTED', rollReason: 'initial_round' } as never)).toBe(true);
    expect(isRoundOpeningRoll({ type: 'DICE_REROLL_STARTED', rollReason: 'warden_opening' } as never)).toBe(true);
    expect(isRoundOpeningRoll({ type: 'DICE_REROLL_STARTED', rollReason: 'manual' } as never)).toBe(false);
    expect(isRoundOpeningRoll({ type: 'ROUND_STARTED' } as never)).toBe(false);
  });

  it('keys the one-shot presentation to the run timeline, round, attempt, and event', () => {
    const state = newRun('opening-identity').state;
    const event = { id: 41 } as never;
    expect(openingThrowIdentity('run-a', state, event)).toBe('run-a:0:1:1:41');
    state.roundAttemptNumber = 2;
    expect(openingThrowIdentity('run-a', state, event)).toBe('run-a:0:1:2:41');
  });

  it('allows one active owner and never replays a consumed identity', () => {
    const consumed = new Set<string>();
    const gate = new OpeningThrowPlaybackGate(consumed);
    expect(gate.canPresent('round-a')).toBe(true);
    expect(gate.begin('round-a')).toBe(true);
    expect(gate.canPresent('round-a')).toBe(true);
    expect(gate.begin('round-b')).toBe(false);
    gate.finish('round-a');
    expect(gate.canPresent('round-a')).toBe(false);
    expect(gate.begin('round-a')).toBe(false);
    expect(gate.begin('round-b')).toBe(true);
    gate.finish('round-b');
    expect(new OpeningThrowPlaybackGate(consumed).canPresent('round-b')).toBe(false);
  });

  it('projects settled physical faces without mutating canonical events', () => {
    const resolution = newRun('opening-settlement');
    const index = resolution.events.findIndex(isRoundOpeningRoll);
    const event = resolution.events[index];
    const before = structuredClone(resolution.events);
    const board = settledOpeningRollBoard(resolution.events, index, resolution.state);
    const openingIds = new Set(event.dieIds);

    expect(index).toBeGreaterThanOrEqual(0);
    expect(board.dice.filter(die => openingIds.has(die.id)).map(die => die.value))
      .toEqual(resolution.state.dice.filter(die => openingIds.has(die.id)).map(die => die.value));
    expect(resolution.events).toEqual(before);
  });

  it('uses the fixed authored timing contract', () => {
    const resolution = newRun('opening-timing');
    const event = resolution.events.find(isRoundOpeningRoll)!;
    expect(createOpeningThrowPresentation(resolution.session.ledger.runId, resolution.state, event)).toMatchObject({
      eventId: event.id, durationMs: 600, staggerMs: 60, readyTimeoutMs: 1_500,
    });
  });

  it('recognizes the fresh opening batch created for a retry attempt', () => {
    const state = newRun('opening-retry').state;
    state.phase = 'shop';
    state.shop = { stage: 'flames', offers: [], offerRerolls: 0, lifeRestores: 0 };
    state.bust = { round: 1, attempt: 1, score: 0n, target: 100n,
      shortfall: 100n, livesBefore: 3, livesAfter: 2 };
    state.roundAttemptNumber = 2;
    const retry = dispatch(state, { type: 'RETRY_ROUND' }, { next: () => .5 });
    expect(retry.error).toBeUndefined();
    expect(retry.events.some(isRoundOpeningRoll)).toBe(true);
  });
});
