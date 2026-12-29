import { expect, test } from '@playwright/test';
import { createCollectibleDie } from '../src/game/dice';
import { newRun } from '../src/game/engine';
import { INFERNO_REWARD_OFFERS } from '../src/game/infernoRewards';
import { resetDieRoundState } from '../src/game/specialDice';
import { syncActiveDiceProjection } from '../src/game/inventory';
import type { GameState, HandId, InfernoRewardOfferId } from '../src/game/types';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { readyInfernoDeal } from './infernoFixtures';

function readyInferno(seed: string): GameState {
  return readyInfernoDeal(seed, 25, 23);
}

function pendingReward(seed: string, offers: InfernoRewardOfferId[]): GameState {
  const state = newRun(seed, undefined, { rulesRevision: 23 }).state;
  state.phase = 'infernoReward';
  state.infernoRewards.screenCount = 1;
  state.infernoRewards.pending = { screenNumber: 1, offers, recycledOfferIds: [], makeRoomOfferId: null,
    claimCount: 1, claimedOnScreen: [] };
  return state;
}

test('Engulfment opens one persisted Inferno Reward screen, then claims and continues', async ({ page }) => {
  await installRunState(page, readyInferno('inferno-reward-flow'));
  await enterRun(page);
  await expect(page.getByTestId('inferno-deal')).toBeVisible();
  await page.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click();
  await expect(page.getByTestId('engulfment-success')).toBeVisible();
  await page.getByRole('button', { name: 'CONTINUE', exact: true }).click();
  await expect(page.getByTestId('inferno-reward-screen')).toBeVisible();
  const before = (await readRunState(page))!;
  const offered = [...before.infernoRewards.pending!.offers];
  expect(offered).toHaveLength(3);
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('inferno-reward-screen')).toBeVisible();
  expect((await readRunState(page))!.infernoRewards.pending!.offers).toEqual(offered);
  const chosen = offered.find(id => INFERNO_REWARD_OFFERS[id].category !== 'die')!;
  await page.getByRole('heading', { name: INFERNO_REWARD_OFFERS[chosen].name, exact: true })
    .locator('..').locator('..').getByRole('button', { name: 'CLAIM', exact: true }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  const claimed = (await readRunState(page))!;
  expect(claimed.infernoRewards.claimedOfferIds).toContain(chosen);
  expect(claimed.infernoRewards.pending).toBeNull();
  expect(claimed.historyV2.some(event => event.kind === 'inferno_reward_offered')).toBe(true);
  expect(claimed.historyV2.some(event => event.kind === 'inferno_reward_claimed')).toBe(true);
});

test('full collection curated die Make Room can cancel or replace without sale Gold', async ({ page }) => {
  const state = pendingReward('inferno-make-room-browser', ['dieInvestor', 'goldWindfall']);
  for (let index = 0; index < state.diceInventory.storage.length; index++) {
    const die = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[die.id] = die; state.diceInventory.storage[index] = die.id;
  }
  const replaced = state.diceInventory.storage[0]!;
  await installRunState(page, state); await enterRun(page);
  const investor = page.getByRole('heading', { name: 'New Die: The Investor', exact: true }).locator('..').locator('..');
  await investor.getByRole('button', { name: 'CLAIM', exact: true }).click();
  await expect(page.getByTestId('inferno-make-room')).toBeVisible();
  await expect(page.getByTestId('inferno-make-room').locator('.rive-die-visual')).toHaveCount(10);
  await expect(page.getByTestId('inferno-make-room').locator('[data-rive-initialized="true"]')).toHaveCount(10);
  await page.getByRole('button', { name: 'CANCEL · BACK TO REWARDS', exact: true }).click();
  await expect(page.getByTestId('inferno-reward-screen')).toBeVisible();
  await investor.getByRole('button', { name: 'CLAIM', exact: true }).click();
  const goldBefore = ((await readRunState(page))!).gold;
  await page.getByText(`Storage 1 · Die ${replaced}`, { exact: true }).locator('..')
    .getByRole('button', { name: 'REPLACE WITH REWARD', exact: true }).click();
  const claimed = (await readRunState(page))!;
  expect(claimed.gold).toBe(goldBefore);
  expect(claimed.diceInventory.instances[replaced]).toBeUndefined();
  expect(claimed.infernoRewards.claimedOfferIds).toContain('dieInvestor');
});

test('unlocked scorecard order and seven-die roster remain usable on mobile', async ({ page }) => {
  const state = newRun('inferno-expanded-mobile', undefined, { rulesRevision: 23 }).state;
  const unlocked: HandId[] = ['odds', 'evens', 'twoPair', 'miniStraight', 'oddStraight', 'evenStraight', 'threePair',
    'wideStraight', 'doubleTriple', 'fullerHouse', 'xlStraight', 'sixKind'];
  state.infernoRewards.unlockedHands = unlocked;
  state.infernoRewards.upgrades.rosterCap = 7;
  for (const hand of unlocked) state.handLevels[hand] = 1;
  for (let index = 0; index < 2; index++) {
    const die = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[die.id] = die; state.diceInventory.roster.push(die.id);
  }
  state.dieRoundState = resetDieRoundState(Object.values(state.diceInventory.instances));
  syncActiveDiceProjection(state);
  await page.setViewportSize({ width: 390, height: 844 });
  await installRunState(page, state); await enterRun(page);
  await expect(page.locator('[data-testid^="scorecard-row-"]')).toHaveCount(26);
  const left = await page.locator('#scorecard-left').locator('..').locator('[data-testid^="scorecard-row-"]')
    .evaluateAll(rows => rows.map(row => row.getAttribute('data-testid')));
  expect(left.slice(-3)).toEqual(['scorecard-row-odds', 'scorecard-row-evens', 'scorecard-row-chance']);
  const right = await page.locator('#scorecard-right').locator('..').locator('[data-testid^="scorecard-row-"]')
    .evaluateAll(rows => rows.map(row => row.getAttribute('data-testid')));
  expect(right.indexOf('scorecard-row-pair')).toBeLessThan(right.indexOf('scorecard-row-twoPair'));
  expect(right.indexOf('scorecard-row-twoPair')).toBeLessThan(right.indexOf('scorecard-row-threeKind'));
  const dice = page.getByTestId('dice-dock').locator('.die-slot');
  await expect(dice).toHaveCount(7);
  const viewportWidth = page.viewportSize()!.width;
  for (const box of await dice.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))) {
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth);
  }
});
