import { describe, expect, it } from 'vitest';
import { newRun } from './engine';
import { CHARGE_FLAME_IDS, flameDetailsPresentation, flameEffectText, maxChargeContribution, placeFlameInstance } from './flames';
import type { Flame } from './types';

const board = () => newRun('flame-details', { next: () => 0 }).state;

describe('shared Flame numeric details', () => {
  it('reports authoritative conditional XMult scaling at Ember and Bonfire strength', () => {
    expect(flameDetailsPresentation('doubleDown', 35, board())).toMatchObject({
      currentLabel: 'Current XMult', currentValue: 'up to ×3.1', maxChargeContribution: null,
    });
    expect(flameDetailsPresentation('doubleDown', 100, board()).currentValue).toBe('up to ×7');
  });

  it.each(CHARGE_FLAME_IDS)('%s reports its authoritative Max Charge contribution', flame => {
    expect(flameDetailsPresentation(flame, 25, board()).maxChargeContribution).toBe(maxChargeContribution(25));
    expect(flameDetailsPresentation(flame, 100, board()).maxChargeContribution).toBe(5);
  });

  it.each<[Flame, string]>([
    ['momentum', '×1.063 Charge per Play'],
    ['thirdRail', '×1.063 Charge per Rolled 3'],
    ['jumpStart', '×1.125 Charge per rerolled die'],
    ['powerSurge', '×2 Charge on highest-level Hand'],
    ['fluxCapacitor', '×1.313 Charge when 1 other die is affected'],
  ])('%s keeps its own Current Effect wording', (flame, currentValue) => {
    expect(flameDetailsPresentation(flame, 25, board())).toMatchObject({ currentLabel: 'Current Effect', currentValue });
  });

  it('uses each scoring-condition Flame\'s authoritative density curve', () => {
    const state = board();
    expect(flameDetailsPresentation('fatCat', 35, state).currentValue).toBe('×1.7 with five matching dice');
    expect(flameDetailsPresentation('vineyard', 35, state).currentValue).toBe('×1.875 with five matching dice');
    expect(flameDetailsPresentation('fetch', 35, state).currentValue).toBe('up to ×2.4');
  });

  it('presents the two new Charge generators without Flux Capacitor wording', () => {
    expect(flameDetailsPresentation('potentialEnergy', 100, board()).currentValue).toBe('×2 Charge per qualifying Play');
    expect(flameDetailsPresentation('allHandsOnDeck', 100, board()).currentValue).toBe('×2 Charge for Playing all 5 available dice');
  });

  it('shows the next Hot Potato multiplier and separates solo Max Charge from pair synergy', () => {
    const state = board();
    placeFlameInstance(state, 'hotPotatoClock', 50);
    placeFlameInstance(state, 'momentum', 25);
    state.interactiveFlames.hotPotatoStreak = 2;
    const copy = flameEffectText('hotPotatoClock', 50, state);
    expect(copy).toContain('×1.1 on the first avoidance, ×1.2 on the second');
    expect(copy).toContain('×1.3 Charge');
    expect(copy).toContain('+2 to Max Charge (×3 solo)');
    expect(copy).toContain('+0.375 more through pair synergy');
    expect(flameDetailsPresentation('hotPotatoClock', 50, state).currentValue).toContain('×1.3');
  });

  it('quotes the marginal Grease rate after feeding and the Bribery rate at partial strength', () => {
    const state = board();
    state.interactiveFlames.greaseTheEngineGoldSpentThisRound = 1;
    expect(flameEffectText('greaseTheEngine', 100, state)).toContain('next Gold multiplies current Charge by ×1.333');
    expect(flameEffectText('bribery', 40, state)).toContain('Each Gold adds +0.2');
    expect(flameEffectText('fluxCapacitor', 50, state)).toContain('×2.25 for two');
  });
});
