import { describe, expect, it } from 'vitest';
import { newRun, dispatch } from './engine';
import { scoreAnnouncement, scorePresentation, scoreTint } from './scorePresentation';
import { placeFlameInstance } from './flames';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { createDieEffect } from './specialDice';

describe('score resolution presentation', () => {
  it('tints each doubling evenly from violet to pink, capping at sixteen', () => {
    expect([1, 2, 4, 8, 16, 256].map(scoreTint)).toEqual([
      '#7040c8', '#853bb6', '#9a36a4', '#af3092', '#c42b80', '#c42b80',
    ]);
  });
  it('begins at zero Pips and reveals Hand Mult after dice resolve', () => {
    const state = newRun('score-presentation-base').state;
    state.target = 1_000_000n;
    state.dice.forEach((die, index) => { die.value = index < 2 ? 1 : (index + 1) as 1 | 2 | 3 | 4 | 5 | 6; });
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0, 1] });
    const started = result.events.find(event => event.type === 'HAND_STARTED')!;
    const view = scorePresentation(started)!;
    expect(view).toMatchObject({
      pips: 0,
      mult: started.handScore!.handMultiplier,
      showHandMult: false,
      xMult: 1,
      showXMult: false,
      finalScore: null,
    });
  });

  it('uses typed whole-die Bonus contribution values', () => {
    const state = newRun('score-presentation-effects').state;
    state.target = 1_000_000n;
    const die = rosterDice(state)[0];
    die.value = 1;
    die.effects = [createDieEffect(die.id, 'bonus')];
    syncActiveDiceProjection(state);
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] });
    const bonus = result.events.find(event => event.type === 'DIE_PIPS_RESOLVED')!;
    expect(scorePresentation(bonus)).toMatchObject({ pips: 5, callout: expect.stringContaining('+5 PIPS'), activeMetric: 'pips' });
    const mult = result.events.find(event => event.type === 'HAND_MULTIPLIER_CHANGED')!;
    expect(scorePresentation(mult)).toMatchObject({ showHandMult: true, activeMetric: 'mult' });
  });

  it('keeps Hand Mult visible from its reveal through Flame, XMult, Inferno, and the final score', () => {
    const state = newRun('score-presentation-xmult').state;
    state.target = 1_000_000n;
    state.infernoMultiplier = 25n;
    placeFlameInstance(state, 'missingPair', 100);
    const pair = rosterDice(state).slice(0, 2);
    pair.forEach(die => { die.value = 2; });
    syncActiveDiceProjection(state);
    const { events } = dispatch(state, { type: 'PLAY', hand: 'pair', dieIds: pair.map(die => die.id) });
    const handEvents = events.filter(event => event.handScore);
    expect(handEvents.map(event => event.type)).toEqual(expect.arrayContaining([
      'DIE_PIPS_RESOLVED', 'HAND_MULTIPLIER_CHANGED', 'FLAME_TRIGGERED', 'HAND_XMULT_CHANGED',
      'HAND_INFERNO_APPLIED', 'HAND_SCORE_FINALIZED', 'SCORE_ADDED',
    ]));
    const reveal = handEvents.findIndex(event => event.type === 'HAND_MULTIPLIER_CHANGED');
    handEvents.forEach((event, index) => {
      expect(scorePresentation(event), event.type).toMatchObject({ mult: 2, showHandMult: index >= reveal });
    });
    const view = scorePresentation(handEvents.find(event => event.type === 'HAND_XMULT_CHANGED')!)!;
    expect(view).toMatchObject({ showXMult: true, xMult: 3, callout: 'MISSING PAIR ×3', finalScore: null });
    expect(scoreAnnouncement(view)).toContain('Mult 2. XMult 3');
    expect(scoreAnnouncement(view)).not.toContain('Final score');
    const final = handEvents.find(event => event.type === 'HAND_SCORE_FINALIZED')!;
    expect(scorePresentation(final)).toMatchObject({ finalScore: 600n, activeMetric: 'final' });
  });
});
