import { describe, expect, it } from 'vitest';
import { riveCuesForEvent } from '../RiveDice';
import { reconcileDieRankPool } from './dice';
import { dispatch, newRun } from './engine';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { MAX_RIVE_REPEATED_BEATS, projectRiveDicePlayback } from './riveDicePresentation';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from './specialDice';
import type { GameState, SpecialDieType } from './types';

const constant = (value = 0) => ({ next: () => value });

function equip(state: GameState, slot: number, effects: Array<[SpecialDieType, number]>) {
  const die = rosterDice(state)[slot];
  die.effects = effects.map(([type, level]) => createDieEffect(die.id, type, level));
  reconcileDieRankPool(die);
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  return die;
}

describe('Cursed Rive authoritative playback integration', () => {
  it('cues Greedy once and Jealous/Hollow once per attributable score occurrence', () => {
    const state = newRun('cursed-rive-score').state;
    state.target = 1_000_000n;
    state.gold = 10;
    const die = equip(state, 0, [['greedy', 3], ['jealous', 2], ['hollow', 4], ['brittle', 1]]);
    die.value = 1;
    syncActiveDiceProjection(state);

    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant());
    const original = result.events.map(event => ({ id: event.id, type: event.type,
      dieType: event.dieType, riveCueTypes: event.riveCueTypes }));
    const projected = projectRiveDicePlayback(result);
    const cueCounts = new Map<string, number>();
    for (const event of projected.events) for (const cue of riveCuesForEvent(die.id, event))
      cueCounts.set(cue, (cueCounts.get(cue) ?? 0) + 1);

    expect(cueCounts.get('triggerGreedy')).toBe(1);
    expect(cueCounts.get('triggerJealous')).toBe(2);
    expect(cueCounts.get('triggerHollow')).toBe(3);
    expect(result.state.stats.goldSpentBySource.greedy).toBe(3);
    const pips = result.events.findIndex(event => event.type === 'DIE_PIPS_RESOLVED' && event.dieIds?.includes(die.id));
    const broke = result.events.findIndex(event => event.type === 'BRITTLE_BROKEN' && event.dieIds?.includes(die.id));
    expect(broke).toBeGreaterThan(pips);
    expect(result.events.map(event => ({ id: event.id, type: event.type,
      dieType: event.dieType, riveCueTypes: event.riveCueTypes }))).toEqual(original);
  });

  it('groups Pandora and Diminished on one completed-roll presentation beat', () => {
    const state = newRun('cursed-rive-roll').state;
    const die = equip(state, 0, [['pandora', 3], ['diminished', 5]]);
    die.value = 1;
    syncActiveDiceProjection(state);
    const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [die.id] }, constant(.75));
    const canonical = result.events.filter(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieIds?.includes(die.id) && event.effectCause === 'post_roll');
    expect(canonical.map(event => event.dieType)).toEqual(['pandora', 'diminished']);
    expect(canonical.map(event => event.face)).toEqual([9, 9]);

    const projected = projectRiveDicePlayback(result);
    const beat = projected.events.find(event => event.riveCueTypes?.includes('pandora'))!;
    expect(beat.riveCueTypes).toEqual(['pandora', 'diminished']);
    expect(riveCuesForEvent(die.id, beat)).toEqual(['triggerPandora', 'triggerDiminished']);
    expect(projected.events.filter(event => event.riveCueTypes?.includes('diminished'))).toHaveLength(1);
  });

  it('does not emit a completed-roll Curse cue when deployed Tank intercepts the attempt', () => {
    const state = newRun('cursed-rive-intercept').state;
    const die = equip(state, 0, [['diminished', 2], ['tank', 1]]);
    effectRuntime(state.dieRoundState[die.id], effectOf(die, 'tank'))!.tankDeployed = true;
    const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [die.id] }, constant());
    expect(result.events.some(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'diminished' && event.dieIds?.includes(die.id))).toBe(false);
    const rollBeat = result.events.find(event => event.type === 'DICE_REROLL_STARTED')!;
    expect(riveCuesForEvent(die.id, rollBeat)).toEqual(['triggerTankBudge']);
  });

  it('repairs all broken dice on one visible beat before Round results', () => {
    const state = newRun('cursed-rive-repair').state;
    state.target = 1n;
    state.stats.rounds.at(-1)!.target = 1n;
    const first = equip(state, 0, [['brittle', 2]]);
    const second = rosterDice(state)[1];
    second.effects = [createDieEffect(second.id, 'brittle', 7)];
    first.value = 1;
    second.value = 1;
    syncActiveDiceProjection(state);
    state.dieRoundState = resetDieRoundState(rosterDice(state));

    const result = dispatch(state, { type: 'PLAY', hand: 'pair', dieIds: [first.id, second.id] }, constant());
    const repairs = result.events.filter(event => event.type === 'BRITTLE_REPAIRED');
    expect(repairs).toHaveLength(1);
    expect(repairs[0].dieIds).toEqual([first.id, second.id]);
    for (const die of [first, second])
      expect(effectRuntime(repairs[0].board.dieRoundState[die.id], effectOf(die, 'brittle'))?.brittleBroken).toBe(false);
    const finalBreak = result.events.reduce((found, event, index) => event.type === 'BRITTLE_BROKEN' ? index : found, -1);
    const repair = result.events.findIndex(event => event.type === 'BRITTLE_REPAIRED');
    const cleared = result.events.findIndex(event => event.type === 'ROUND_CLEARED');
    expect(finalBreak).toBeLessThan(repair);
    expect(repair).toBeLessThan(cleared);
  });

  it('compresses only decorative playback for high unlimited Jealous multiplicity', () => {
    const state = newRun('cursed-rive-compression').state;
    state.target = 1_000_000n;
    const die = equip(state, 0, [['jealous', 30], ['hollow', 12], ['workout', 4]]);
    die.value = 1;
    syncActiveDiceProjection(state);
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant());
    const canonicalJealous = result.events.filter(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'jealous' && event.effectCause === 'score_retrigger');
    const projected = projectRiveDicePlayback(result);
    const presentedJealous = projected.events.filter(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'jealous' && event.effectCause === 'score_retrigger');
    const presentedPips = projected.events.filter(event => event.type === 'DIE_PIPS_RESOLVED'
      && event.dieIds?.includes(die.id));

    expect(canonicalJealous).toHaveLength(30);
    expect(presentedJealous).toHaveLength(MAX_RIVE_REPEATED_BEATS);
    expect(presentedPips).toHaveLength(MAX_RIVE_REPEATED_BEATS);
    expect(presentedPips.at(-1)?.resolvedDiePips?.runningPipsAfter)
      .toBe(result.events.find(event => event.type === 'DIE_PIPS_RESOLVED')?.resolvedDiePips?.runningPipsAfter);
  });
});
