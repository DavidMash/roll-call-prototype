import { describe, expect, it } from 'vitest';
import { dispatch, newRun, normalizeGameState, validateAction } from './engine';
import { Resolver } from './effects';
import { restoreRollbackState } from './rollback';
import type { GameState, RandomSource, RunMode } from './types';

const constant = (value = .2): RandomSource => ({ next: () => value });

function openShopBeforeRound(seed: string, currentRound: number, runMode: RunMode = 'normal'): GameState {
  const state = newRun(seed, constant(), { rulesRevision: 23 }).state;
  state.runMode = runMode;
  state.round = currentRound;
  new Resolver(state, constant()).openShop();
  return state;
}

describe('pre-Shop Boss encounter introduction', () => {
  it.each([
    [2, 'mini-boss'],
    [5, 'boss'],
  ])('creates a persisted introduction before Round %i (%s)', (round, _tier) => {
    const state = openShopBeforeRound(`boss-intro-${round}`, round);
    expect(state.shop?.encounterIntro).toEqual({
      round: round + 1,
      boss: state.bossSchedule[round + 1],
      acknowledged: false,
    });
  });

  it.each<RunMode>(['normal', 'tutorial', 'scenario'])('uses the same gate in %s runs', runMode => {
    const state = openShopBeforeRound(`boss-intro-${runMode}`, 2, runMode);
    expect(state.shop?.encounterIntro?.boss).toBe(state.bossSchedule[3]);
  });

  it('does not create an introduction for ordinary or post-Boss Shops', () => {
    expect(openShopBeforeRound('ordinary-shop-intro', 1).shop?.encounterIntro).toBeNull();
    const postBoss = openShopBeforeRound('post-boss-intro', 6);
    expect(postBoss.shop?.kind).toBe('post_boss');
    expect(postBoss.shop?.encounterIntro).toBeNull();
  });

  it('blocks Shop actions until Continue acknowledges the introduction', () => {
    const state = openShopBeforeRound('boss-intro-gate', 2);
    expect(validateAction(state, { type: 'SET_SHOP_STAGE', stage: 'train' })).toBe('Continue through the Boss encounter introduction first.');
    const continued = dispatch(state, { type: 'CONTINUE_BOSS_INTRO' }, constant());
    expect(continued.error).toBeUndefined();
    expect(continued.state.shop?.encounterIntro?.acknowledged).toBe(true);
    expect(validateAction(continued.state, { type: 'SET_SHOP_STAGE', stage: 'train' })).toBeNull();
    expect(validateAction(continued.state, { type: 'CONTINUE_BOSS_INTRO' }))
      .toBe('There is no pending Boss encounter introduction.');
  });

  it('migrates an older pre-Boss Shop and does not invent a reveal for a returned Bust Shop', () => {
    const oldSave = openShopBeforeRound('boss-intro-old-save', 2);
    delete oldSave.shop!.encounterIntro;
    expect(normalizeGameState(structuredClone(oldSave)).shop?.encounterIntro).toEqual({
      round: 3,
      boss: oldSave.bossSchedule[3],
      acknowledged: false,
    });

    oldSave.bust = { round: 3, attempt: 1, score: 0n, target: 100n, shortfall: 100n, livesBefore: 3, livesAfter: 2 };
    delete oldSave.shop!.encounterIntro;
    expect(normalizeGameState(structuredClone(oldSave)).shop?.encounterIntro).toBeNull();
  });

  it('captures the acknowledged state in the Round checkpoint and preserves it on restoration', () => {
    let state = openShopBeforeRound('boss-intro-checkpoint', 2);
    state = dispatch(state, { type: 'CONTINUE_BOSS_INTRO' }, constant()).state;
    state.shop!.exitUnlocked = true;
    state.shop!.stage = 'train';
    state = dispatch(state, { type: 'NEXT_ROUND' }, constant()).state;
    expect(state.round).toBe(3);
    expect(state.roundCheckpoint?.board.shop?.encounterIntro?.acknowledged).toBe(true);
    restoreRollbackState(state, state.roundCheckpoint!);
    expect(state.shop?.encounterIntro?.acknowledged).toBe(true);
  });
});
