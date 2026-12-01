import { describe, expect, it } from 'vitest';
import { activeFace, reconcileDieRankPool } from './dice';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from './specialDice';
import type { GameState, RandomSource, SpecialDieType } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });

function game(seed: string): GameState {
  const state = newRun(seed, constant(.37)).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  state.consumed = [];
  state.scorecardCycleConsumed = [];
  return state;
}

function equip(state: GameState, dieId: number, effects: Array<[SpecialDieType, number]>) {
  const die = state.diceInventory.instances[dieId];
  die.effects = effects.map(([type, level]) => createDieEffect(die.id, type, level));
  reconcileDieRankPool(die);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  syncActiveDiceProjection(state);
  return die;
}

function expandedLowRank(state: GameState, rank: 7 | 8 | 9, extra: Array<[SpecialDieType, number]>) {
  return equip(state, 0, [['pandora', 3], ['diminished', rank - 4], ...extra]);
}

function handScores(state: GameState, source: 'jumpingBean' | 'freePlay') {
  return state.historyV2.filter(event => event.kind === 'hand_scored' && event.playSource === source);
}

describe('rank-specific virtual Free Plays', () => {
  it.each([
    [7, 'sevens'], [8, 'eights'], [9, 'nines'],
  ] as const)('Jumping Bean Free Plays rank %s without adding a Scorecard hand', (rank, hand) => {
    const state = game(`bean-virtual-${rank}`);
    const die = expandedLowRank(state, rank, [['jumpingBean', 1]]);
    const resolver = new Resolver(state, constant(0));

    resolver.rollBatch([die.id], `Force lowest rank ${rank}`, 'gameplay', false, 'other');
    resolver.drain();

    expect(handScores(state, 'jumpingBean')).toHaveLength(3);
    expect(handScores(state, 'jumpingBean').every(event => event.kind === 'hand_scored' && event.hand === hand)).toBe(true);
    expect(state.score).toBe(BigInt(rank * 3));
    expect(state.effectScore).toBe(state.score);
    expect(state.scoreByHand[hand]).toBeUndefined();
    expect(state.consumed).not.toContain(hand);
    expect(state.handPlayCounts[hand]).toBe(rank === 7 ? 0 : undefined);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'jumpingBean'))?.invocationsRemaining).toBe(0);
  });

  it.each([
    [7, 'sevens'], [8, 'eights'], [9, 'nines'],
  ] as const)('Curtain Call Free Plays rank %s before its committed reroll', (rank, hand) => {
    const state = game(`curtain-virtual-${rank}`);
    const die = expandedLowRank(state, rank, [['freePlay', 2]]);
    die.value = 1;
    syncActiveDiceProjection(state);

    new Resolver(state, constant(0)).manualReroll([die.id]);

    const scores = handScores(state, 'freePlay');
    expect(scores).toHaveLength(1);
    expect(scores[0]).toMatchObject({ kind: 'hand_scored', hand, playSource: 'freePlay' });
    expect(scores[0]?.kind === 'hand_scored' ? scores[0].score.finalPips : 0).toBe(rank * 2);
    expect(state.scoreByHand[hand]).toBeUndefined();
    expect(state.consumed).not.toContain(hand);
  });

  it('keeps ordinary-rank Free Plays on their existing Scorecard category', () => {
    const state = game('bean-ordinary-rank');
    const die = equip(state, 0, [['jumpingBean', 1]]);
    for (const other of rosterDice(state).filter(item => item.id !== die.id)) other.value = 6;
    syncActiveDiceProjection(state);
    const resolver = new Resolver(state, constant(0));
    resolver.rollBatch([die.id], 'Force ordinary Jumping Bean', 'gameplay', false, 'other');
    resolver.drain();

    expect(handScores(state, 'jumpingBean')).toHaveLength(3);
    expect(state.scoreByHand.ones).toBe(3n);
    expect(state.effectScore).toBe(0n);
    expect(state.handPlayCounts.ones).toBe(3);
    expect(state.consumed).not.toContain('ones');
  });
});

describe('Cursed Free Play interactions', () => {
  it("bounds Pandora's III + Diminished V + Jumping Bean by available Uses", () => {
    const state = game('pandora-diminished-bean');
    const die = expandedLowRank(state, 9, [['jumpingBean', 1]]);
    const resolver = new Resolver(state, constant(.99));
    resolver.rollBatch([die.id], 'Guaranteed nine', 'gameplay', false, 'other');
    resolver.drain();

    expect(activeFace(die).rank).toBe(9);
    expect(handScores(state, 'jumpingBean')).toHaveLength(3);
    expect(state.historyV2.filter(event => event.kind === 'roll_batch'
      && (event.reason === 'other' || event.reason === 'jumping_bean_followup'))).toHaveLength(4);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'jumpingBean'))?.invocationsRemaining).toBe(0);
  });

  it('finishes every Jumping Bean score occurrence, then Brittle breaks and blocks the follow-up', () => {
    const state = game('bean-brittle');
    const die = expandedLowRank(state, 9, [
      ['jumpingBean', 1], ['jealous', 1], ['hollow', 1], ['brittle', 1], ['bonus', 1],
    ]);
    const resolver = new Resolver(state, constant(0));
    resolver.rollBatch([die.id], 'Brittle Jumping Bean', 'gameplay', false, 'other');
    resolver.drain();

    const score = handScores(state, 'jumpingBean')[0];
    expect(score?.kind === 'hand_scored' ? score.scoreOccurrences : []).toHaveLength(2);
    // Hollow removes rank 9; Bonus I contributes 4 and Brittle I doubles it, twice through Jealous.
    expect(score?.kind === 'hand_scored' ? score.score.finalPips : 0).toBe(16);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))?.brittleBroken).toBe(true);
    expect(state.stats.jumpingBeanFreePlays).toHaveLength(1);
    expect(state.stats.jumpingBeanFreePlays[0].followupRerolled).toBe(false);
    expect(state.historyV2.filter(event => event.kind === 'roll_batch'
      && (event.reason === 'other' || event.reason === 'jumping_bean_followup'))).toHaveLength(1);
  });

  it('commits Curtain Call scoring and reroll cost, then Brittle blocks the associated reroll', () => {
    const state = game('curtain-brittle');
    const die = expandedLowRank(state, 9, [
      ['freePlay', 2], ['hollow', 1], ['brittle', 1], ['bonus', 1],
    ]);
    const rerollsBefore = state.manualRerollsRemaining;
    const batch = new Resolver(state, constant(0)).manualReroll([die.id]);

    const score = handScores(state, 'freePlay')[0];
    expect(score?.kind === 'hand_scored' ? score.score.finalPips : 0).toBe(16);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))?.brittleBroken).toBe(true);
    expect(state.manualRerollsRemaining).toBe(rerollsBefore - 1);
    expect(batch.dieIds).toEqual([]);
    expect(batch.results).toEqual([]);
    expect(state.historyV2.filter(event => event.kind === 'roll_batch').at(-1)?.dieIds).toEqual([]);
  });

  it('charges Greedy once per Jumping Bean Free Play while Jealous multiplies scoring', () => {
    const state = game('bean-greedy-jealous');
    const die = equip(state, 0, [['diminished', 5], ['jumpingBean', 1], ['greedy', 2], ['jealous', 2]]);
    state.gold = 20;
    const resolver = new Resolver(state, constant(0));
    resolver.rollBatch([die.id], 'Greedy Jealous chain', 'gameplay', false, 'other');
    resolver.drain();

    const scores = handScores(state, 'jumpingBean');
    expect(scores).toHaveLength(3);
    expect(scores.every(event => event.kind === 'hand_scored' && event.scoreOccurrences.length === 3)).toBe(true);
    expect(state.gold).toBe(14);
    expect(state.stats.goldSpentBySource.greedy).toBe(6);
  });

  it('exempts automatic single-die Free Plays from unrelated Jealous dice only', () => {
    const state = game('bean-unrelated-jealous');
    const bean = equip(state, 0, [['jumpingBean', 1]]);
    const jealous = equip(state, 1, [['jealous', 1]]);
    bean.value = 6;
    jealous.value = 6;
    for (const other of rosterDice(state).filter(item => item.id !== bean.id)) other.value = 6;
    syncActiveDiceProjection(state);

    const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [bean.id] }, constant(0));

    expect(result.error).toBeUndefined();
    expect(handScores(result.state, 'jumpingBean')).toHaveLength(3);
    expect(handScores(result.state, 'jumpingBean').every(event => event.kind === 'hand_scored'
      && event.selectedDice.includes(bean.id) && !event.selectedDice.includes(jealous.id))).toBe(true);
    expect(dispatch(result.state, { type: 'PLAY', hand: 'ones', dieIds: [bean.id] }, constant()).error)
      .toContain('required');
  });

  it('completes the Round during a Brittle Free Play without rolling the broken die afterward', () => {
    const state = game('bean-round-completion');
    const die = equip(state, 0, [['diminished', 5], ['jumpingBean', 1], ['brittle', 1]]);
    state.target = 1n;
    state.stats.rounds.at(-1)!.target = state.target;
    const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [die.id] }, constant(0));

    expect(result.error).toBeUndefined();
    expect(result.state.phase).toBe('roundSummary');
    expect(handScores(result.state, 'jumpingBean')).toHaveLength(1);
    expect(result.state.stats.jumpingBeanFreePlays[0]).toMatchObject({ followupRerolled: false, roundCleared: true });
    expect(result.state.historyV2.filter(event => event.kind === 'roll_batch'
      && (event.reason === 'manual' || event.reason === 'jumping_bean_followup'))).toHaveLength(1);
    const broke = result.events.findIndex(event => event.type === 'BRITTLE_BROKEN');
    const repaired = result.events.findIndex(event => event.type === 'BRITTLE_REPAIRED');
    expect(broke).toBeGreaterThanOrEqual(0);
    expect(repaired).toBeGreaterThan(broke);
  });

  it('restores an already committed Free Play without replaying its score or costs', () => {
    let state = game('bean-save-refresh');
    const die = equip(state, 0, [['diminished', 5], ['jumpingBean', 1], ['greedy', 1]]);
    state.gold = 10;
    state = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [die.id] }, constant(0)).state;
    const committed = {
      score: state.score,
      gold: state.gold,
      uses: effectRuntime(state.dieRoundState[die.id], effectOf(state.diceInventory.instances[die.id], 'jumpingBean'))?.invocationsRemaining,
      scored: handScores(state, 'jumpingBean').length,
    };
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
    };

    expect(savePersistedRun(storage, state)).toBe(true);
    const loaded = loadPersistedRun(storage, state.seed)!;

    expect({
      score: loaded.score,
      gold: loaded.gold,
      uses: effectRuntime(loaded.dieRoundState[die.id], effectOf(loaded.diceInventory.instances[die.id], 'jumpingBean'))?.invocationsRemaining,
      scored: handScores(loaded, 'jumpingBean').length,
    }).toEqual(committed);
  });
});
