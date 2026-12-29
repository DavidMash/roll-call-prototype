import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { HAND_IDS } from '../src/game/hands';
import type { GameState, Rank } from '../src/game/types';
import { enterRun, installRunState } from './uiHelpers';

function cycleState(seed: string): GameState {
  const state = newRun(seed, { next: () => 0 }).state;
  state.target = 1_000_000n;
  state.stats.rounds[0].target = state.target;
  state.score = 73n;
  state.gold = 19;
  state.manualRerollsRemaining = 2;
  state.targetPracticeHand = 'ones';
  state.consumed = HAND_IDS.filter(hand => hand !== 'ones');
  state.scorecardCycleConsumed = [...state.consumed];
  state.dice.forEach((die, index) => { die.value = (index + 1) as Rank; });
  // Keep Ones playable after the automatic reroll so the refresh can re-enable this specific row.
  state.dice[0].faces.forEach(face => { face.rank = 1; });
  return state;
}

async function install(page: Page, state: GameState, speed: 'sequenced' | 'instant') {
  await installRunState(page, state, speed);
  await enterRun(page);
}

async function playFinalHand(page: Page) {
  await page.getByTestId('scorecard-row-ones').click();
  await page.getByTestId('play-action').click();
}

test('filled scorecard reactivates Used rows and shows the exact accessible celebration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await install(page, cycleState('scorecard-cycle-ui'), 'sequenced');
  await expect(page.locator('.scorecard-row.consumed')).toHaveCount(HAND_IDS.length - 1);

  await playFinalHand(page);
  const celebration = page.getByTestId('scorecard-refresh-celebration');
  await expect(celebration).toBeVisible({ timeout: 15_000 });
  await expect(celebration.getByText('BOARD REFRESH', { exact: true })).toBeVisible();
  await expect(celebration.locator('strong')).toHaveText('+2T · ALL HANDS REFRESHED');
  await expect(celebration).toHaveAccessibleName('Board refresh. Plus 2 Temper. All hands refreshed.');
  await expect(page.locator('.scorecard-row.consumed')).toHaveCount(0);
  await expect(page.getByText('USED', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('scorecard-row-ones')).toContainText('TARGET');
  expect(await celebration.evaluate(element => getComputedStyle(element).animationName)).toContain('scorecard-refresh-celebration');
  expect(await page.locator('.scorecard-panel.is-refreshing .scorecard-row').first()
    .evaluate(element => getComputedStyle(element).animationName)).toContain('scorecard-row-reactivate');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
    && document.documentElement.scrollHeight <= innerHeight)).toBe(true);

  await expect(celebration).toHaveCount(0, { timeout: 2_000 });
  await expect(page.getByTestId('scorecard-row-ones')).not.toBeDisabled();
  await expect(page.getByTestId('round-score-progress')).toContainText('74');
  await expect(page.getByTestId('stat-gold')).toContainText('19');
  await expect(page.getByTestId('manual-reroll')).toHaveAccessibleName(/2 REROLLS LEFT/);
});

for (const speed of ['sequenced', 'instant'] as const) {
  test(`${speed} playback respects the refresh hold`, async ({ page }) => {
    await install(page, cycleState(`scorecard-cycle-${speed}`), speed);
    await page.clock.install();
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    await playFinalHand(page);
    const celebration = page.getByTestId('scorecard-refresh-celebration');
    if (speed === 'instant') {
      await expect(celebration).toHaveCount(0);
      await expect(page.getByTestId('scorecard-row-ones')).toBeEnabled();
      await expect(page.getByTestId('round-score-progress')).toContainText('74');
      return;
    }
    for (let step = 0; step < 100 && await celebration.count() === 0; step++) await page.clock.runFor(50);
    await expect(celebration).toHaveText('BOARD REFRESH+2T · ALL HANDS REFRESHED');
    await page.clock.runFor(1000);
    await expect(celebration).toHaveCount(0);
  });
}

test('reduced motion keeps the refresh announcement while removing sweep animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await install(page, cycleState('scorecard-cycle-reduced-motion'), 'sequenced');
  await playFinalHand(page);
  const refreshSnapshot = await page.waitForFunction(() => {
    const celebration = document.querySelector<HTMLElement>('[data-testid="scorecard-refresh-celebration"]');
    const row = document.querySelector<HTMLElement>('.scorecard-panel .scorecard-row');
    if (!celebration || !row || celebration.getClientRects().length === 0) return null;
    return {
      accessibleName: celebration.getAttribute('aria-label'),
      celebrationAnimation: getComputedStyle(celebration).animationName,
      rowAnimation: getComputedStyle(row).animationName,
    };
  });
  const snapshot = await refreshSnapshot.jsonValue();
  expect(snapshot).not.toBeNull();
  if (!snapshot) throw new Error('Scorecard refresh snapshot was not captured.');
  expect(snapshot.accessibleName).toBe('Board refresh. Plus 2 Temper. All hands refreshed.');
  expect(['', 'none']).toContain(snapshot.celebrationAnimation);
  expect(['', 'none']).toContain(snapshot.rowAnimation);
});
