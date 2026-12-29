import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { dispatch, newRun } from '../src/game/engine';
import { HAND_IDS } from '../src/game/hands';
import type { BossType, GameState, RandomSource } from '../src/game/types';
import { enterRun, seedRunSession } from './uiHelpers';
import { placeFlameInstance } from '../src/game/flames';

const constant = (value = .2): RandomSource => ({ next: () => value });

function shopBeforeMini(type: BossType): GameState {
  const state = newRun(`browser-mini-${type}`, constant(), { rulesRevision: 11 }).state;
  state.phase = 'shop';
  state.round = 2;
  state.currentNodeId = 'shop:before-round:3';
  state.shop = { stage: 'flames', offers: [], offerRerolls: 0, lifeRestores: 0 };
  state.bossSchedule[3] = type;
  state.shop.encounterIntro = { round: 3, boss: type, acknowledged: false };
  return state;
}

function acknowledgedShopBeforeMini(type: BossType): GameState {
  const state = shopBeforeMini(type);
  state.shop!.encounterIntro!.acknowledged = true;
  return state;
}

async function install(page: Page, state: GameState) {
  await seedRunSession(page, state);
  await page.reload();
  await expect(page.locator('main')).toBeVisible();
  await enterRun(page);
}

test('Mini-Boss map, preview, encounter label, and Neglected badges reuse the boss presentation', async ({ page }) => {
  const state = shopBeforeMini('neglected');
  for (const hand of HAND_IDS) state.handPlayCounts[hand] = 5;
  state.handPlayCounts.ones = 0;
  state.handPlayCounts.threes = 0;
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto(`/?seed=${state.seed}&speed=instant`);
  await install(page, state);

  await expect(page.getByTestId('boss-encounter-screen')).toContainText('MINI-BOSS');
  await expect(page.getByTestId('boss-encounter-screen')).toContainText('THE NEGLECTED');
  await expect(page.getByTestId('boss-encounter-screen')).toContainText('+15 Gold +2 Temper');
  await page.getByTestId('boss-encounter-continue').click();
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  const map = page.getByTestId('run-map-transition');
  await expect(map).toHaveAttribute('data-destination', 'boss:3');
  await expect(map.locator('[aria-current="step"]')).toHaveClass(/node-mini_boss_round/);
  await expect(map.locator('[aria-current="step"] .node-label')).toHaveText('THE NEGLECTED');
  await expect(map.locator('[aria-current="step"]')).not.toContainText('MINI-BOSS');
  await expect(map.locator('[data-pulse="true"]')).toHaveCount(1);
  expect(await map.locator('[data-pulse="true"] .run-map-node').evaluate(element => getComputedStyle(element).animationName))
    .toContain('map-current-pulse');
  await expect(map.locator('.map-route-segment.completed')).toHaveCount(4);
  await expect(map.locator('.map-route-segment.upcoming')).toHaveCount(7);
  const routeGeometry = await map.locator('.map-route-segment').evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element);
    return { dash: style.strokeDasharray, width: style.strokeWidth, cap: style.strokeLinecap };
  }));
  expect(new Set(routeGeometry.map(segment => segment.dash)).size).toBe(1);
  expect(new Set(routeGeometry.map(segment => segment.width)).size).toBe(1);
  expect(new Set(routeGeometry.map(segment => segment.cap)).size).toBe(1);
  await expect(map.locator('.map-route-progress.completed')).toHaveCount(4);
  await expect.poll(() => page.evaluate(() => {
    const mapRect = document.querySelector<HTMLElement>('[data-testid="run-map-transition"]')!.getBoundingClientRect();
    const dockRect = document.querySelector<HTMLElement>('[data-testid="dice-dock"]')!.getBoundingClientRect();
    return [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight, Math.max(0,mapRect.bottom - dockRect.top - 1)];
  })).toEqual([0,0,0]);
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).evaluate(element => (element as HTMLElement).click());
  await expect(map).toHaveCount(0);

  await expect(page.getByTestId('boss-panel')).toContainText('THE NEGLECTED');
  for (const hand of ['ones', 'threes']) {
    await expect(page.getByTestId(`scorecard-row-${hand}`)).toHaveAttribute('data-state', 'consumed');
    await expect(page.getByTestId(`scorecard-row-${hand}`)).toHaveAttribute('data-strength-tier', /normal|elevated|strongest/);
    await expect(page.getByTestId(`scorecard-row-${hand}`)).toContainText('NEGLECTED');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Magician presents all calls while the missing die is absent', async ({ page }) => {
  const state = dispatch(acknowledgedShopBeforeMini('magician'), { type: 'NEXT_ROUND' }, constant()).state;
  if (state.boss?.type !== 'magician') throw new Error('Magician fixture failed.');
  const magician = state.boss;
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto(`/?seed=${state.seed}&speed=instant`);
  await install(page, state);

  const bossPanel = page.getByTestId('boss-panel');
  await expect(bossPanel).toContainText('THE MAGICIAN');
  await bossPanel.getByRole('button', { name: 'Boss information' }).click();
  await expect(page.getByTestId('magician-calls').locator('.mantine-Badge-root')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-testid^="magician-call-"]')).toHaveCount(3);
  for (const hand of magician.calledHands) {
    const marker = page.getByTestId(`magician-call-${hand}`);
    await expect(marker).toHaveAttribute('data-state', 'called');
    await expect(marker).toHaveAttribute('title', 'Magician called hand');
    await expect(page.getByTestId(`scorecard-row-${hand}`)).toHaveAccessibleName(/Magician call pending/);
  }
  for (const hand of HAND_IDS.filter(hand => !magician.calledHands.includes(hand))) {
    await expect(page.getByTestId(`magician-call-${hand}`)).toHaveCount(0);
  }
  await expect(page.locator('.gameplay-dock .die')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const completed = magician.calledHands[0];
  magician.completedHands = [completed];
  state.consumed.push(completed);
  for (const hand of HAND_IDS) state.handLevels[hand] = 1;
  state.handLevels[completed] = 5;
  placeFlameInstance(state, 'ultimate', 100);
  await install(page, state);
  const completedRow = page.getByTestId(`scorecard-row-${completed}`);
  await expect(completedRow).toHaveAttribute('data-strength-tier', 'strongest');
  await expect(page.getByTestId(`magician-call-${completed}`)).toHaveAttribute('data-state', 'completed');
  await expect(page.getByTestId(`magician-call-${completed}`)).toHaveAttribute('title', 'Magician call completed');
  await expect(completedRow).toContainText('USED');
  await expect(page.getByTestId(`ultimate-badge-${completed}`)).toBeVisible();

  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId(`magician-call-${completed}`)).toHaveAttribute('data-state', 'completed');
  for (const hand of magician.calledHands.slice(1)) {
    await expect(page.getByTestId(`magician-call-${hand}`)).toHaveAttribute('data-state', 'called');
  }

  magician.completedHands = [...magician.calledHands];
  magician.returned = true;
  await install(page, state);
  for (const hand of magician.calledHands) {
    await expect(page.getByTestId(`magician-call-${hand}`)).toHaveAttribute('data-state', 'completed');
  }
  await expect(page.locator('.gameplay-dock .die')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Mini-Boss summary labels its reward and continues to Special Offer', async ({ page }) => {
  let state = dispatch(acknowledgedShopBeforeMini('capitalReturn'), { type: 'NEXT_ROUND' }, constant()).state;
  state.target = 1n;
  state.stats.rounds.at(-1)!.target = 1n;
  state.dice[0].value = 6;
  state = dispatch(state, { type: 'PLAY', hand: 'sixes', dieIds: [0] }, constant()).state;
  await page.goto(`/?seed=${state.seed}&speed=instant`);
  await install(page, state);

  await expect(page.getByRole('heading', { name: 'MINI-BOSS DEFEATED' })).toBeVisible();
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('Mini-Boss Reward');
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('+15');
  await page.getByRole('button', { name: 'CONTINUE', exact: false }).click();
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'SPECIAL OFFER' })).toBeVisible();
  await expect(page.getByText('Mini-Boss Reward', { exact: true })).toBeVisible();
});
