import { describe, expect, it } from 'vitest';
import { activeFace, distinctDieOutcomes, reconcileDieRankPool } from './dice';
import { Resolver } from './effects';
import { dispatch, newRun, validateAction } from './engine';
import {
  briberyFactor, burnItDownChargeGain, dareDevilMultiplier, FLAME_IDS, greaseTheEngineChargeGain,
  hotPotatoClockChargeGain, lightningStrikeChargeGain, placeFlameInstance, recalculateMaxCharge,
} from './flames';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from './specialDice';
import type { Flame, GameState, HandId, RandomSource, Rank, SpecialDieType } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });
const PASS_3A_FLAMES = ['burnItDown', 'greaseTheEngine', 'lightningStrike', 'hotPotatoClock', 'dareDevil'] as const;
const prediction = (dieId: number, rank: Rank) => [{ dieId, outcome: { kind: 'rank' as const, rank } }];

function game(values: Rank[] = [1, 2, 3, 4, 5]): GameState {
  const state = newRun('flame-update-pass-3a', constant(.8)).state;
  state.target = 100n;
  state.stats.rounds.at(-1)!.target = state.target;
  values.forEach((value, index) => { state.dice[index].value = value; });
  return state;
}

function own(state: GameState, flame: Flame, investment = 100): void {
  placeFlameInstance(state, flame, investment);
  recalculateMaxCharge(state);
}

function effects(state: GameState, dieIndex: number, values: Array<[SpecialDieType, number]>): void {
  const die = rosterDice(state)[dieIndex];
  die.effects = values.map(([type, level]) => createDieEffect(die.id, type, level));
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
}

function factor(state: GameState, flame: Flame): number | undefined {
  return state.stats.handScores.at(-1)?.xMultFactors.find(item => item.source === flame)?.value;
}

function startFromShop(state: GameState, retry = false): void {
  state.phase = 'shop';
  state.shop = { stage: 'shop', offers: [], offerRerolls: 0, lifeRestores: 0 };
  new Resolver(state, constant()).startRound(retry);
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
}

describe('Flame Update Pass 3A catalog and formulas', () => {
  it('retains exactly the five Pass 3A Flames without later interactive Flames', () => {
    expect(FLAME_IDS.filter(id => (PASS_3A_FLAMES as readonly string[]).includes(id))).toEqual(PASS_3A_FLAMES);
  });

  it('centralizes the exact initial scaling', () => {
    expect([.1, .25, .5, .75, 1].map(fraction => burnItDownChargeGain(100, fraction)))
      .toEqual([1.3, 1.75, 2.5, 3.25, 4]);
    [1.5, 4 / 3, 1.25, 1.2, 7 / 6].forEach((expected, gold) =>
      expect(greaseTheEngineChargeGain(100, gold)).toBeCloseTo(expected, 12));
    expect(greaseTheEngineChargeGain(100, 0, 5)).toBe(3.5);
    expect([0, 25, 40, 50, 100].map(investment => greaseTheEngineChargeGain(investment, 0, 5)))
      .toEqual([0, 25, 40, 50, 100].map(investment => briberyFactor(investment, 5)));
    expect(lightningStrikeChargeGain(100)).toBe(3);
    expect([1, 2, 3].map(streak => hotPotatoClockChargeGain(100, streak))).toEqual([1.2, 1.4, 1.6]);
    expect([1, 2, 3, 4, 5].map(count => dareDevilMultiplier(100, count))).toEqual([3, 5, 7, 9, 9]);

    const state = game();
    for (const flame of ['burnItDown', 'greaseTheEngine', 'lightningStrike', 'hotPotatoClock'] as const) own(state, flame);
    expect(state.maxCharge).toBe(35);
  });
});

describe('Burn It Down', () => {
  it.each([[10n, 1.3], [25n, 1.75], [50n, 2.5], [75n, 3.25]] as const)(
    'sacrifices %s%% of a 100 target for a %s Charge factor at Bonfire', (score, expectedFactor) => {
      const state = game(); own(state, 'burnItDown'); state.score = score;
      const result = dispatch(state, { type: 'ACTIVATE_BURN_IT_DOWN' }, constant()).state;
      expect(result.score).toBe(0n);
      expect(result.chargeXMult).toBe(expectedFactor);
      expect(result.historyV2.at(-1)).toMatchObject({ kind: 'flame_action', flame: 'burnItDown',
        action: { type: 'burn_it_down', scoreSacrificed: score, target: 100n,
          chargeRequested: expectedFactor, chargeGained: Number((expectedFactor - 1).toFixed(12)), useCount: 1 } });
    },
  );

  it('can repeat without rewinding any non-score gameplay state and respects the Charge cap', () => {
    let state = game(); own(state, 'burnItDown');
    state.score = 25n; state.consumed = ['ones']; state.handPlayCounts.ones = 4; state.gold = 17; state.dice[0].value = 6;
    state = dispatch(state, { type: 'ACTIVATE_BURN_IT_DOWN' }, constant()).state;
    expect(state).toMatchObject({ score: 0n, consumed: ['ones'], gold: 17 });
    expect(state.handPlayCounts.ones).toBe(4);
    expect(state.dice[0].value).toBe(6);
    state.score = 25n;
    state = dispatch(state, { type: 'ACTIVATE_BURN_IT_DOWN' }, constant()).state;
    expect(state.interactiveFlames.burnItDownUses).toBe(2);
    expect(state.chargeXMult).toBe(3.0625);
    state.chargeXMult = state.maxCharge; state.score = 10n;
    expect(validateAction(state, { type: 'ACTIVATE_BURN_IT_DOWN' })).toContain('already full');
    state.chargeXMult = 1; state.score = 0n;
    expect(validateAction(state, { type: 'ACTIVATE_BURN_IT_DOWN' })).toContain('Build Round Score');
    state.phase = 'roundSummary'; state.score = 50n;
    expect(validateAction(state, { type: 'ACTIVATE_BURN_IT_DOWN' })).toContain('active Round');
    state.phase = 'round'; state.score = state.target;
    expect(validateAction(state, { type: 'ACTIVATE_BURN_IT_DOWN' })).toContain('already resolved');
  });

  it('keeps ownership but resets ordinary attempt state on retry', () => {
    const state = game(); own(state, 'burnItDown'); state.score = 20n;
    const used = dispatch(state, { type: 'ACTIVATE_BURN_IT_DOWN' }, constant()).state;
    startFromShop(used, true);
    expect(used.flameSlots.some(slot => slot?.type === 'burnItDown')).toBe(true);
    expect(used.interactiveFlames.burnItDownUses).toBe(0);
    expect(used.score).toBe(0n);
  });
});

describe('Grease the Engine', () => {
  it('invests 1 Gold at a time with diminishing multiplicative returns', () => {
    let state = game(); own(state, 'greaseTheEngine'); state.gold = 500;
    for (let index = 0; index < 5; index++) {
      const beforeGold = state.gold;
      state = dispatch(state, { type: 'ACTIVATE_GREASE_THE_ENGINE' }, constant()).state;
      expect(state.gold).toBe(beforeGold - 1);
      expect(state.interactiveFlames.greaseTheEngineGoldSpentThisRound).toBe(index + 1);
    }
    expect(state.chargeXMult).toBe(3.5);
    expect(state.stats.goldSpentBySource.greaseTheEngine).toBe(5);
    expect(state.historyV2.filter(event => event.kind === 'flame_action' && event.flame === 'greaseTheEngine')).toHaveLength(5);
    const finalInvestment = state.historyV2.at(-1);
    expect(finalInvestment).toMatchObject({ kind: 'flame_action', flame: 'greaseTheEngine',
      action: { type: 'grease_invested', amount: 1, source: 'on_command', goldSpentThisRound: 5,
        chargeAfter: 3.5 } });
    if (finalInvestment?.kind !== 'flame_action' || finalInvestment.action.type !== 'grease_invested')
      throw new Error('Expected final Grease investment event.');
    expect(finalInvestment.action.chargeBefore).toBeCloseTo(3, 12);
    expect(finalInvestment.action.chargeRequested).toBeCloseTo(7 / 6, 12);
    expect(finalInvestment.action.chargeGained).toBeCloseTo(.5, 12);
  });

  it('disables for insufficient Gold, zero investment, or full Charge and resets price each attempt', () => {
    const poor = game(); own(poor, 'greaseTheEngine'); poor.gold = 0;
    expect(validateAction(poor, { type: 'ACTIVATE_GREASE_THE_ENGINE' })).toContain('Not enough Gold');
    const cold = game(); own(cold, 'greaseTheEngine', 0);
    expect(validateAction(cold, { type: 'ACTIVATE_GREASE_THE_ENGINE' })).toContain('needs investment');
    const full = game(); own(full, 'greaseTheEngine'); full.chargeXMult = full.maxCharge;
    expect(validateAction(full, { type: 'ACTIVATE_GREASE_THE_ENGINE' })).toContain('already full');
    const used = game(); own(used, 'greaseTheEngine'); used.gold = 100;
    const after = dispatch(used, { type: 'ACTIVATE_GREASE_THE_ENGINE' }, constant()).state;
    startFromShop(after, true);
    expect(after.interactiveFlames.greaseTheEngineGoldSpentThisRound).toBe(0);
  });
});

describe('Lightning Strike', () => {
  it('uses one canonical normal or Care Package Manual Reroll and checks the final face', () => {
    for (const reserve of [false, true]) {
      let state = game(); own(state, 'lightningStrike'); state.dice[0].value = 1;
      if (reserve) { state.manualRerollsRemaining = 0; state.specialOfferEffects.carePackageRerolls = 1; }
      const beforeNormal = state.manualRerollsRemaining;
      state = dispatch(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: prediction(0, 2) }, constant()).state;
      expect(activeFace(state.dice[0]).rank).toBe(2);
      expect(state.chargeXMult).toBe(3);
      expect(state.manualRerollsUsedThisRound).toBe(1);
      expect(reserve ? state.specialOfferEffects.carePackageRerolls : state.manualRerollsRemaining)
        .toBe(reserve ? 0 : beforeNormal - 1);
      expect(state.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'lightningStrike'))
        .toMatchObject({ action: { type: 'lightning_strike', hit: true,
          normalRerollsSpent: reserve ? 0 : 1, carePackageRerollsSpent: reserve ? 1 : 0, chargeGained: 2,
          predictions: [{ dieId: 0, predictedOutcome: { kind: 'rank', rank: 2 },
            actualOutcome: { kind: 'rank', rank: 2 }, hit: true }] } });
    }
  });

  it('awards nothing on a miss and is disabled without a reroll resource', () => {
    let state = game(); own(state, 'lightningStrike'); state.dice[0].value = 1;
    state = dispatch(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: prediction(0, 6) }, constant()).state;
    expect(state.chargeXMult).toBe(1);
    expect(state.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'lightningStrike'))
      .toMatchObject({ action: { type: 'lightning_strike', hit: false, chargeGained: 0 } });
    state.manualRerollsRemaining = 0; state.specialOfferEffects.carePackageRerolls = 0;
    expect(validateAction(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: prediction(0, 1) }))
      .toContain('Not enough manual rerolls');
  });

  it('preserves Jump Start, Casual, Hail Mary, Curtain Call, and roll-controller semantics', () => {
    let state = game([1, 1, 1, 1, 1]);
    own(state, 'lightningStrike'); own(state, 'jumpStart'); own(state, 'casual');
    state.manualRerollsRemaining = 1;
    state = dispatch(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: prediction(0, 2) }, constant()).state;
    expect(state.chargeXMult).toBe(4.5);
    state.dice.forEach(die => { die.value = 1; });
    new Resolver(state, constant()).play('fiveKind', [0, 1, 2, 3, 4]);
    expect(factor(state, 'casual')).toBeUndefined();

    const hail = game([1, 1, 1, 1, 1]); own(hail, 'lightningStrike'); own(hail, 'hailMary');
    hail.manualRerollsRemaining = 1;
    new Resolver(hail, constant()).lightningStrike(prediction(0, 2));
    hail.dice.forEach(die => { die.value = 1; });
    new Resolver(hail, constant()).play('fiveKind', [0, 1, 2, 3, 4]);
    expect(factor(hail, 'hailMary')).toBe(5);

    const curtain = game(); effects(curtain, 0, [['freePlay', 1]]); own(curtain, 'lightningStrike');
    new Resolver(curtain, constant()).lightningStrike(prediction(0, 2));
    expect(curtain.stats.handScores.some(score => score.playSource === 'freePlay')).toBe(true);

    const magic = game(); effects(magic, 0, [['magic', 1]]); own(magic, 'lightningStrike');
    new Resolver(magic, constant()).lightningStrike(prediction(0, 6), [{ dieId: 0, outcome: { kind: 'rank', rank: 6 } }]);
    expect(activeFace(magic.dice[0]).rank).toBe(6);
    expect(magic.chargeXMult).toBe(3);
  });

  it('evaluates a mixed batch independently, compounds every hit, and consumes one split-cost Manual Reroll', () => {
    let state = game([1, 2, 3, 4, 5]); own(state, 'lightningStrike'); own(state, 'momentum');
    state.manualRerollsRemaining = 1; state.specialOfferEffects.carePackageRerolls = 2;
    const resolved = dispatch(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: [
      ...prediction(0, 2), ...prediction(1, 1), ...prediction(2, 6),
    ] }, constant());
    state = resolved.state;
    expect(state.chargeXMult).toBe(9);
    expect(state.manualRerollsUsedThisRound).toBe(1);
    expect(state.manualRerollsRemaining).toBe(0);
    expect(state.specialOfferEffects.carePackageRerolls).toBe(0);
    expect(state.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'lightningStrike'))
      .toMatchObject({ action: { type: 'lightning_strike', hitDieIds: [0, 1],
        normalRerollsSpent: 1, carePackageRerollsSpent: 2, perPredictionFactor: 3,
        combinedFactorRequested: 9, combinedFactorApplied: 9, chargeBefore: 1, chargeAfter: 9,
        chargeGained: 8, predictions: [{ hit: true }, { hit: true }, { hit: false }] } });
    expect(state.chargeEvents.filter(event => event.sourceFlame === 'lightningStrike')).toHaveLength(2);
    expect(resolved.events.at(-1)).toMatchObject({ type: 'ABILITY_EVALUATED', flame: 'lightningStrike',
      message: 'Lightning Strike: 2/3 correct · Charge ×1 → ×9 · requested ×9',
      flameDiagnostics: { predictionCount: 3, successfulPredictions: 2, chargeBefore: 1, chargeAfter: 9,
        combinedChargeFactorRequested: 9 } });
  });

  it('applies each successful multiplier in order while respecting the Charge cap', () => {
    let state = game([1, 2, 3, 4, 5]); own(state, 'lightningStrike');
    state.manualRerollsRemaining = 2;
    state = dispatch(state, { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: [
      ...prediction(0, 2), ...prediction(1, 1),
    ] }, constant()).state;
    expect(state.maxCharge).toBe(5);
    expect(state.chargeXMult).toBe(5);
    const events = state.chargeEvents.filter(event => event.sourceFlame === 'lightningStrike');
    expect(events).toHaveLength(2);
    expect(events.map(event => event.factorRequested)).toEqual([3, 3]);
    expect(events[1]).toMatchObject({ before: 3, after: 5 });
    expect(events[1]!.factorApplied).toBeCloseTo(5 / 3, 12);
    expect(state.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'lightningStrike'))
      .toMatchObject({ action: { hitDieIds: [0, 1], combinedFactorRequested: 9,
        combinedFactorApplied: 5, chargeBefore: 1, chargeAfter: 5, chargeGained: 4 } });
  });

  it('derives distinct outcomes from duplicate Chameleon faces and supports Pandora rank seven', () => {
    const chameleon = game(); own(chameleon, 'lightningStrike'); effects(chameleon, 0, [['chameleon', 1]]);
    rosterDice(chameleon)[0].faces.forEach((face, index) => { face.rank = ([2, 2, 3, 3, 4, 4] as Rank[])[index]; });
    syncActiveDiceProjection(chameleon);
    expect(distinctDieOutcomes(chameleon.dice[0]).map(outcome => outcome.rank)).toEqual([2, 3, 4]);
    new Resolver(chameleon, constant()).lightningStrike(prediction(0, 2));
    expect(chameleon.chargeXMult).toBe(3);

    const expanded = game(); own(expanded, 'lightningStrike');
    const pandora = rosterDice(expanded)[0];
    pandora.effects = [createDieEffect(pandora.id, 'pandora', 1)];
    reconcileDieRankPool(pandora); syncActiveDiceProjection(expanded);
    expect(distinctDieOutcomes(pandora).map(outcome => outcome.rank)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    new Resolver(expanded, constant(.99)).lightningStrike(prediction(pandora.id, 7));
    expect(activeFace(expanded.dice.find(die => die.id === pandora.id)!).rank).toBe(7);
    expect(expanded.chargeXMult).toBe(3);
  });

});

describe('Hot Potato Clock', () => {
  const leftByFace: Partial<Record<Rank, HandId>> = {
    1: 'ones', 2: 'twos', 3: 'threes', 4: 'fours', 5: 'fives', 6: 'sixes',
  };

  it('tracks stable identity, grows on avoidance, resets when Played, and moves after every Play', () => {
    const state = game(); own(state, 'hotPotatoClock');
    state.interactiveFlames.hotPotatoDieId = 0;
    for (const expectedStreak of [1, 2, 3]) {
      const target = state.interactiveFlames.hotPotatoDieId!;
      const alternative = state.dice.find(die => die.owner === 'player' && die.id !== target)!;
      const face = activeFace(alternative).rank as Exclude<Rank, 7>;
      const prior = target;
      new Resolver(state, constant()).play(leftByFace[face]!, [alternative.id], 'jumpingBean');
      expect(state.interactiveFlames.hotPotatoStreak).toBe(expectedStreak);
      expect(state.interactiveFlames.hotPotatoDieId).not.toBe(prior);
    }
    expect(state.chargeXMult).toBe(2.688);
    const target = state.interactiveFlames.hotPotatoDieId!;
    const targetDie = state.dice.find(die => die.id === target)!;
    new Resolver(state, constant()).play(leftByFace[activeFace(targetDie).rank]!, [target], 'jumpingBean');
    expect(state.interactiveFlames.hotPotatoStreak).toBe(0);
    expect(state.chargeXMult).toBe(2.688);
    expect(state.historyV2.filter(event => event.kind === 'flame_action' && event.flame === 'hotPotatoClock')).toHaveLength(4);
  });

  it('handles one die, reduced/boss availability, Hitchhikers, and retry reset', () => {
    const one = game();
    for (const index of [1, 2, 3, 4] as const) one.diceInventory.roster[index] = null;
    syncActiveDiceProjection(one); own(one, 'hotPotatoClock'); one.interactiveFlames.hotPotatoDieId = 0;
    new Resolver(one, constant()).play('ones', [0], 'jumpingBean');
    expect(one.interactiveFlames).toMatchObject({ hotPotatoDieId: 0, hotPotatoStreak: 0 });

    const warden = game([1, 2, 3, 4, 5]); own(warden, 'hotPotatoClock');
    warden.boss = { type: 'warden', encounterDieIds: [0, 1, 2, 3, 4], activeDieIds: [2], startingDieId: 2 };
    warden.interactiveFlames.hotPotatoDieId = 0;
    new Resolver(warden, constant()).play('threes', [2], 'jumpingBean');
    expect(warden.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'hotPotatoClock'))
      .toMatchObject({ action: { type: 'hot_potato_play', targetBefore: 2, played: true } });

    const magician = game(); own(magician, 'hotPotatoClock');
    magician.boss = { type: 'magician', missingDieId: 4, calledHands: [], completedHands: [], returned: false };
    magician.interactiveFlames.hotPotatoDieId = 4;
    new Resolver(magician, constant()).play('ones', [0], 'jumpingBean');
    expect(magician.historyV2.find(event => event.kind === 'flame_action' && event.flame === 'hotPotatoClock'))
      .toMatchObject({ action: { type: 'hot_potato_play', targetBefore: expect.not.stringMatching('4') } });

    const hitch = game(); effects(hitch, 0, [['hitchhiker', 1]]); own(hitch, 'hotPotatoClock');
    hitch.interactiveFlames.hotPotatoDieId = 0;
    new Resolver(hitch, constant()).play('twos', [1]);
    expect(hitch.interactiveFlames.hotPotatoStreak).toBe(1);

    startFromShop(hitch, true);
    expect(hitch.interactiveFlames.hotPotatoStreak).toBe(0);
    expect(hitch.interactiveFlames.hotPotatoDieId).not.toBeNull();
  });

  it('chooses a seeded stable-ID target at Round start and scorecard refresh does not reset its streak', () => {
    const first = game(); own(first, 'hotPotatoClock'); startFromShop(first);
    const second = game(); own(second, 'hotPotatoClock'); startFromShop(second);
    expect(first.interactiveFlames.hotPotatoDieId).toBe(second.interactiveFlames.hotPotatoDieId);
    expect(rosterDice(first).map(die => die.id)).toContain(first.interactiveFlames.hotPotatoDieId);

    first.interactiveFlames.hotPotatoDieId = 0;
    first.interactiveFlames.hotPotatoStreak = 2;
    const finishingHand: HandId = 'twos';
    first.dice[1].value = 2;
    first.scorecardCycleConsumed = (Object.keys(first.handLevels) as HandId[]).filter(hand => hand !== finishingHand);
    first.consumed = [...first.scorecardCycleConsumed];
    new Resolver(first, constant()).play(finishingHand, [1]);
    expect(first.scorecardCycleConsumed).toEqual([]);
    expect(first.interactiveFlames.hotPotatoStreak).toBe(3);
  });
});

describe('Dare Devil', () => {
  it('requires playable Ultimate, Rolls only available player dice, preserves Manual Rerolls and caps at four', () => {
    let state = game([5, 5, 5, 5, 5]); own(state, 'dareDevil');
    const rerolls = state.manualRerollsRemaining;
    for (let count = 1; count <= 4; count++) {
      state = dispatch(state, { type: 'ACTIVATE_DARE_DEVIL' }, constant()).state;
      expect(state.interactiveFlames.dareDevilCount).toBe(count);
      expect(state.manualRerollsRemaining).toBe(rerolls);
      expect(state.historyV2.filter(event => event.kind === 'roll_batch').at(-1))
        .toMatchObject({ reason: 'dare_devil', dieIds: [0, 1, 2, 3, 4], spend: null });
    }
    expect(validateAction(state, { type: 'ACTIVATE_DARE_DEVIL' })).toContain('payoff cap');

    const unavailable = game(); own(unavailable, 'dareDevil');
    expect(validateAction(unavailable, { type: 'ACTIVATE_DARE_DEVIL' })).toContain('not currently playable');

    const magician = game([5, 5, 5, 5, 5]); own(magician, 'dareDevil');
    magician.boss = { type: 'magician', missingDieId: 4, calledHands: [], completedHands: [], returned: false };
    new Resolver(magician, constant()).dareDevil();
    expect(magician.historyV2.filter(event => event.kind === 'roll_batch').at(-1))
      .toMatchObject({ reason: 'dare_devil', dieIds: [0, 1, 2, 3] });
  });

  it('stores ×3/×5/×7/×9, follows current Ultimate, and consumes only on Ultimate manual or Free Plays', () => {
    const state = game([5, 5, 5, 5, 5]); own(state, 'dareDevil');
    const resolver = new Resolver(state, constant());
    resolver.dareDevil();
    state.dice.forEach(die => { die.value = 1; });
    resolver.play('ones', [0], 'jumpingBean');
    expect(state.interactiveFlames.dareDevilCount).toBe(1);
    resolver.play('fiveKind', [0, 1, 2, 3, 4], 'jumpingBean');
    expect(factor(state, 'dareDevil')).toBe(3);
    expect(state.interactiveFlames.dareDevilCount).toBe(0);

    state.dice.forEach(die => { die.value = 2; });
    resolver.dareDevil(); resolver.dareDevil();
    state.dice.forEach(die => { die.value = 2; });
    resolver.play('fiveKind', [0, 1, 2, 3, 4]);
    expect(factor(state, 'dareDevil')).toBe(5);
    expect(state.interactiveFlames.dareDevilCount).toBe(0);
  });

  it('uses canonical Roll controllers, keeps Casual eligible, and resets on retry', () => {
    const state = game([5, 5, 5, 5, 5]); effects(state, 0, [['magic', 1]]);
    own(state, 'dareDevil'); own(state, 'casual');
    new Resolver(state, constant()).dareDevil();
    expect(activeFace(state.dice[0]).rank).toBe(1);
    expect(effectRuntime(state.dieRoundState[0], effectOf(rosterDice(state)[0], 'magic'))!.invocationsRemaining).toBe(1);
    expect(state.manualRerollsUsedThisRound).toBe(0);
    state.dice.forEach(die => { die.value = 1; });
    new Resolver(state, constant()).play('fiveKind', [0, 1, 2, 3, 4]);
    expect(factor(state, 'casual')).toBe(3);
    state.interactiveFlames.dareDevilCount = 3;
    startFromShop(state, true);
    expect(state.interactiveFlames.dareDevilCount).toBe(0);
  });
});
