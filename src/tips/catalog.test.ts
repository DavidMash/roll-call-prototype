import { describe, expect, it } from 'vitest';
import { Resolver } from '../game/effects';
import { dispatch, newRun } from '../game/engine';
import { HAND_IDS } from '../game/hands';
import type { GameState, RandomSource, Rank } from '../game/types';
import { TIP_CATALOG, evaluateTip, tipSeenKey } from './catalog';
import type { TipsRuntimeFacts } from './types';

const constant = (value = .2): RandomSource => ({ next: () => value });

function game(seed = 'tips'): GameState {
  return newRun(seed, constant(), { rulesRevision: 23 }).state;
}

function facts(state: GameState, overrides: Partial<TipsRuntimeFacts> = {}): TipsRuntimeFacts {
  return {
    state,
    event: null,
    openingStage: 'done',
    scoreSnapshot: null,
    naturalRefreshSeen: false,
    storageSnapshot: null,
    ...overrides,
  };
}

function acknowledgedExcept(...topics: string[]): Set<string> {
  const wanted = new Set(topics);
  return new Set(TIP_CATALOG.filter(entry => !wanted.has(entry.id)).flatMap(entry =>
    entry.trackVariantsSeparately
      ? entry.variants.map(variant => tipSeenKey(entry, variant.id)) : [tipSeenKey(entry)]));
}

function openFirstShop(gold: number): GameState {
  const state = game(`shop-${gold}`);
  state.gold = gold;
  new Resolver(state, constant()).openShop();
  return state;
}

describe('tip catalog', () => {
  it('serializes Welcome and Round Goal as the opening sequence', () => {
    const state = game('opening');
    const opening = facts(state, { openingStage: 'welcome' });
    expect(evaluateTip(opening, new Set())?.topicId).toBe('welcome');
    expect(evaluateTip({ ...opening, openingStage: 'goal' }, new Set(['welcome@1']))).toMatchObject({
      topicId: 'round-goal',
      message: expect.stringContaining('Reach the Round Goal to clear the Round.'),
    });
  });

  it('uses catalog revisions as intentional replay boundaries', () => {
    const state = game('revision');
    expect(evaluateTip(facts(state, { openingStage: 'welcome' }), new Set(['welcome@999']))).toMatchObject({
      topicId: 'welcome', seenKey: 'welcome@1',
    });
  });

  it('uses a frozen score snapshot and prioritizes score reading over Used hands', () => {
    const state = game('score');
    state.consumed = ['pair'];
    const scoreFacts = facts(state, { scoreSnapshot: {
      hand: 'pair', handName: 'Pair',
      pipsCount: 8, handMultiplier: 2.5, consumed: true,
    } });
    const eligible = acknowledgedExcept('read-score', 'used-hands');
    expect(evaluateTip(scoreFacts, eligible)).toMatchObject({
      topicId: 'read-score',
      message: expect.stringContaining('8 PIPS × 2.5 MULT'),
    });
    eligible.add('read-score@1');
    expect(evaluateTip(scoreFacts, eligible)).toMatchObject({ topicId: 'used-hands' });
  });

  it('offers a recovery reroll on a dead board before the first play', () => {
    const state = game('reroll-selection');
    state.dice.forEach((die, index) => { die.value = ([1, 1, 3, 4, 5] as Rank[])[index]; });
    state.manualRerollsRemaining = 1;
    expect(evaluateTip(facts(state), acknowledgedExcept('reroll-dice'))).toBeNull();

    state.consumed = [...HAND_IDS];
    expect(evaluateTip(facts(state), acknowledgedExcept('reroll-dice'))).toMatchObject({ topicId: 'reroll-dice' });
  });

  it('selects exactly one first-Shop affordability variant and skips when neither applies', () => {
    expect(evaluateTip(facts(openFirstShop(100)), acknowledgedExcept('first-shop'))).toMatchObject({
      topicId: 'first-shop', variantId: 'buy-die',
    });
    expect(evaluateTip(facts(openFirstShop(2)), acknowledgedExcept('first-shop'))).toMatchObject({
      topicId: 'first-shop', variantId: 'train-or-save',
    });
    expect(evaluateTip(facts(openFirstShop(1)), acknowledgedExcept('first-shop'))).toBeNull();
  });

  it('tracks the two first-Shop variants independently', () => {
    expect(evaluateTip(facts(openFirstShop(100)), new Set(['first-shop/buy-die@1']))).not
      .toMatchObject({ topicId: 'first-shop' });
    expect(evaluateTip(facts(openFirstShop(2)), new Set(['first-shop/buy-die@1']))).toMatchObject({
      topicId: 'first-shop', variantId: 'train-or-save', seenKey: 'first-shop/train-or-save@1',
    });
  });

  it.each([
    [2, 'mini-boss'],
    [5, 'chapter boss'],
  ] as const)('shows Boss Rounds after the Round %i %s intro is acknowledged', (round, _tier) => {
    let state = game(`boss-tip-${round}`);
    state.round = round;
    new Resolver(state, constant()).openShop();
    expect(state.shop?.encounterIntro).toMatchObject({
      round: round + 1,
      boss: state.bossSchedule[round + 1],
      acknowledged: false,
    });
    expect(evaluateTip(facts(state), acknowledgedExcept('boss-rounds'))).toBeNull();

    state = dispatch(state, { type: 'CONTINUE_BOSS_INTRO' }, constant()).state;
    expect(evaluateTip(facts(state), acknowledgedExcept('boss-rounds'))).toMatchObject({ topicId: 'boss-rounds' });
  });

  it('does not wait until after the Boss has been defeated', () => {
    const state = game('boss-tip-cleared');
    state.round = 3;
    new Resolver(state, constant()).openShop();
    const boss = state.bossSchedule[state.round];
    expect(boss).toBeDefined();
    state.stats.bossEncounters.push({ boss: boss!, round: state.round, attempt: 1,
      started: true, cleared: true, busted: false });
    expect(evaluateTip(facts(state), acknowledgedExcept('boss-rounds'))).toBeNull();
  });

  it('only explains the natural all-hands-used refresh cause', () => {
    const state = game('refresh');
    expect(evaluateTip(facts(state), acknowledgedExcept('scorecard-refresh'))).toBeNull();
    expect(evaluateTip(facts(state, { naturalRefreshSeen: true }), acknowledgedExcept('scorecard-refresh')))
      .toMatchObject({ topicId: 'scorecard-refresh' });
  });

  it('introduces Temper when a natural refresh first credits it mid-round', () => {
    const state = game('early-temper');
    state.roundTemper.boardRefresh = 2;
    state.temper = 2;
    const tip = evaluateTip(facts(state), acknowledgedExcept('first-temper'));
    expect(tip?.message).toContain('2 Temper from refreshing the Scorecard');
    expect(tip?.copy).toContainEqual(expect.objectContaining({ kind: 'term', id: 'forge' }));
    state.roundTemper.boardRefresh = 0;
    expect(evaluateTip(facts(state), acknowledgedExcept('first-temper'))).toBeNull();
  });

  it('uses different Bust guidance for recoverable and terminal results', () => {
    const recoverable = game('recoverable-bust');
    recoverable.phase = 'shop';
    recoverable.bust = { round: 1, attempt: 1, target: 100n, score: 30n, shortfall: 70n,
      livesBefore: 3, livesAfter: 2, reason: 'bust', manualRerollsRemaining: 0, playableHandsRemaining: 0 };
    expect(evaluateTip(facts(recoverable), acknowledgedExcept('bust'))?.message).toContain('2 Hearts remaining');

    const terminal = game('terminal-bust');
    terminal.phase = 'lost';
    terminal.bust = { round: 1, attempt: 1, target: 100n, score: 30n, shortfall: 70n,
      livesBefore: 1, livesAfter: 0, reason: 'bust', manualRerollsRemaining: 0, playableHandsRemaining: 0 };
    expect(evaluateTip(facts(terminal), acknowledgedExcept('bust'))?.message).toContain('final Heart');
  });
});
