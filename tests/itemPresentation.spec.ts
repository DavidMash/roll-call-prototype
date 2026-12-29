import { expect, test } from '@playwright/test';
import { dispatch, newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { availableHandIds } from '../src/game/hands';
import { grantItem } from '../src/game/items';
import type { GameState, RandomSource } from '../src/game/types';
import { enterRun, installRunState, readRunState } from './uiHelpers';

const constant = (value = .1): RandomSource => ({ next: () => value });

function activate(state: GameState, type: 'hotIron' | 'lifeInsurance') {
  const item = grantItem(state, type);
  return dispatch(state, { type: 'ACTIVATE_ITEM', itemId: item.id }, constant()).state;
}

test('stacked Hot Iron appears once in the real Round Summary and remains settled after refresh', async ({ page }) => {
  let state = newRun('phase-4-hot-iron-browser', constant(), { rulesRevision: 23 }).state;
  state.target = 1n; state.stats.rounds.at(-1)!.target = 1n; state.dice[0].value = 1;
  state = activate(state, 'hotIron');
  state = activate(state, 'hotIron');
  state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [0] }, constant()).state;
  await installRunState(page, state, 'instant');
  await enterRun(page);
  const summary = page.getByTestId('round-summary');
  await expect(summary).toBeVisible();
  await expect(summary.getByText('Hot Iron ×2', { exact: true })).toBeVisible();
  await expect(summary.getByTestId('summary-temper-earned')).toContainText('50');
  await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-4/hot-iron-round-summary-desktop.png', fullPage: true });
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('round-summary').getByText('Hot Iron ×2', { exact: true })).toBeVisible();
  expect((await readRunState(page))!.temper).toBe(50);
});

test('Life Insurance appears in restored Bust presentation at desktop and 320px', async ({ page }) => {
  let state = newRun('phase-4-insurance-browser', constant(), { rulesRevision: 23 }).state;
  state = activate(state, 'lifeInsurance');
  state.roundPlayCount = 9;
  state.consumed = [...availableHandIds(state)];
  state.scorecardCycleConsumed = [...state.consumed];
  state.manualRerollsRemaining = 0;
  new Resolver(state, constant(.99)).evaluate();
  state.phase = 'bust';
  await installRunState(page, state, 'instant');
  await enterRun(page);
  const payout = page.getByTestId('bust-life-insurance');
  await expect(payout).toContainText('Life Insurance');
  await expect(payout).toContainText('90');
  await expect(payout).toContainText('9 committed Hands');
  await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-4/life-insurance-bust-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(payout).toBeVisible();
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
  await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-4/life-insurance-bust-mobile-320.png', fullPage: true });
});

test('Cherry Bomb uses direct Score feedback without a synthetic Hand presentation', async ({ page }) => {
  const state = newRun('phase-4-cherry-feedback', constant(), { rulesRevision: 23 }).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  grantItem(state, 'cherryBomb');
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await page.getByTestId('item-slot-1').click();
  await page.getByRole('button', { name: 'Use Cherry Bomb' }).click();
  const resolution = page.locator('.resolution');
  await expect(resolution.getByTestId('round-score-progress')).toHaveText('400,000 / 1M');
  await expect(resolution.getByTestId('hand-accumulator')).toHaveCount(0);
  await expect.poll(async () => (await readRunState(page))!.score).toBe(400000n);
});
