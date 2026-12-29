import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import type { Flame, GameState, SpecialOfferType } from '../src/game/types';
import { enterRun, goToShopStage, installRunState, readRunState } from './uiHelpers';
import { placeFlameInstance } from '../src/game/flames';

const fixedRandom = { next: () => .25 };

function flameReward(flame: Flame = 'ultimate'): GameState {
  const state = newRun(`browser-flame-${flame}`, fixedRandom, {rulesRevision:23}).state;
  state.phase = 'flameSelection';
  state.shop = null;
  state.roundSummary = null;
  state.specialOffer = null;
  state.flameSelection = { offers: [{ id: 801, flame }], acquired: false };
  return state;
}

function specialReward(type: SpecialOfferType = 'carePackage'): GameState {
  const state = newRun(`browser-special-${type}`, fixedRandom, {rulesRevision:23}).state;
  state.round = 3;
  state.phase = 'specialOffer';
  state.shop = null;
  state.roundSummary = null;
  state.flameSelection = null;
  state.specialOffer = { offers: [{ id: 901, type }], acquired: false };
  return state;
}

function shopState(kind: 'normal' | 'post_boss' = 'normal'): GameState {
  const state = newRun(`browser-shop-lock-${kind}`, fixedRandom, {rulesRevision:23}).state;
  state.gold = 100;
  if (kind === 'post_boss') state.round = 6;
  new Resolver(state, fixedRandom).openShop();
  return state;
}

async function persistedState(page: Page): Promise<GameState> {
  return (await readRunState(page))!;
}

test('Flame selection claims into the first global slot and advances exactly once', async ({ page }) => {
  await installRunState(page, flameReward());
  await enterRun(page);

  await page.getByTestId('flame-offer-ultimate').getByRole('button', { name: 'Select Flame' }).click();
  await expect(page.getByRole('main').getByText('CAMP', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /CONTINUE TO CAMP/i })).toHaveCount(0);

  const saved = await persistedState(page);
  expect(saved.flameSlots[0]).toMatchObject({ type: 'ultimate', investedGold: 0, stage: 'ember' });
  expect(saved.actionJournal.filter(action => action.type === 'CHOOSE_FLAME')).toHaveLength(1);
  expect(saved.historyV2.filter(event => event.kind === 'flame_changed'
    && event.change.type === 'acquired')).toHaveLength(1);
});

test('Flame replacement finishes its confirmation before automatic progression', async ({ page }) => {
  const state = flameReward('ultimate');
  (['doubleDown', 'minigun', 'hailMary', 'fullOfGrace', 'momentum'] as const)
    .forEach((flame, slot) => placeFlameInstance(state, flame, slot === 0 ? 40 : 0, slot as 0 | 1 | 2 | 3 | 4));
  await installRunState(page, state);
  await enterRun(page);

  await page.getByTestId('flame-offer-ultimate').getByRole('button', { name: 'SELECT TO REPLACE' }).click();
  await page.getByTestId('flame-replacement-picker').getByRole('button', { name: /Double Down/ }).click();
  const replacement = page.getByRole('dialog', { name: 'REPLACE A FLAME?' });
  await expect(replacement).toContainText('Double Down');
  await replacement.getByRole('button', { name: 'CANCEL', exact: true }).click();
  await expect(page.getByRole('main').getByText('Choose a Flame', { exact: true })).toBeVisible();

  await page.getByTestId('flame-replacement-picker').getByRole('button', { name: /Double Down/ }).click();
  await replacement.getByRole('button', { name: 'REPLACE', exact: true }).evaluate(element => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await expect(page.getByRole('main').getByText('CAMP', { exact: true })).toBeVisible();
  const saved = await persistedState(page);
  expect(saved.flameSlots[0]).toMatchObject({ type: 'ultimate', investedGold: 0, stage: 'ember' });
  expect(saved.actionJournal.filter(action => action.type === 'CHOOSE_FLAME')).toHaveLength(1);
});

test('reward skipping is keyboard-safe, cancelable, and single-submit on both reward screens', async ({ page }) => {
  await installRunState(page, flameReward());
  await enterRun(page);

  const skip = page.getByRole('button', { name: 'SKIP REWARD', exact: true });
  await skip.focus();
  await page.keyboard.press('Enter');
  let confirmation = page.getByRole('dialog', { name: 'Skip this reward?' });
  await expect(confirmation.getByRole('button', { name: 'GO BACK', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByTestId('flame-offer-ultimate')).toBeVisible();

  await skip.click();
  await page.keyboard.press('Escape');
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByRole('main').getByText('Choose a Flame', { exact: true })).toBeVisible();

  await skip.click();
  confirmation = page.getByRole('dialog', { name: 'Skip this reward?' });
  await confirmation.getByRole('button', { name: 'SKIP REWARD', exact: true }).evaluate(element => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await expect(page.getByRole('main').getByText('CAMP', { exact: true })).toBeVisible();
  let saved = await persistedState(page);
  expect(saved.actionJournal.filter(action => action.type === 'SKIP_FLAME_SELECTION')).toHaveLength(1);
  expect(saved.historyV2.filter(event => event.kind === 'flame_changed'
    && event.change.type === 'skipped')).toHaveLength(1);

  await installRunState(page, specialReward());
  await enterRun(page);
  await page.getByRole('button', { name: 'SKIP REWARD', exact: true }).click();
  confirmation = page.getByRole('dialog', { name: 'Skip this reward?' });
  await confirmation.getByRole('button', { name: 'GO BACK', exact: true }).click();
  await expect(page.getByRole('main').getByText('SPECIAL OFFER', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'SKIP REWARD', exact: true }).click();
  await confirmation.getByRole('button', { name: 'SKIP REWARD', exact: true }).click();
  await expect(page.getByRole('main').getByText('CAMP', { exact: true })).toBeVisible();
  saved = await persistedState(page);
  expect(saved.actionJournal.filter(action => action.type === 'SKIP_SPECIAL_OFFER')).toHaveLength(1);
  expect(saved.chapterLifecycle[1]?.specialOfferConsumed).toBe(true);
});

test('Special Offers apply and advance atomically under repeated input', async ({ page }) => {
  await installRunState(page, specialReward());
  await enterRun(page);
  await page.getByRole('button', { name: 'CHOOSE', exact: true }).evaluate(element => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await expect(page.getByRole('main').getByText('CAMP', { exact: true })).toBeVisible();
  await expect(page.getByTestId('shop-stage-shop')).toHaveAttribute('data-active', 'true');
  await expect(page.getByTestId('shop-stage-continue')).toContainText('CONTINUE TO TRAINING');
  const saved = await persistedState(page);
  expect(saved.specialOfferEffects.carePackageRerolls).toBe(3);
  expect(saved.actionJournal.filter(action => action.type === 'CHOOSE_SPECIAL_OFFER')).toHaveLength(1);
  expect(saved.chapterLifecycle[1]?.specialOfferConsumed).toBe(true);
});

test('Shop exit stays disabled for one second and Shop interactions do not restart it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const clockStart = new Date('2026-10-12T12:00:00Z');
  await page.clock.install({ time: new Date(clockStart.getTime()-10000) });
  await page.clock.pauseAt(clockStart);
  const state = shopState();
  await installRunState(page, state);
  await enterRun(page);

  await page.clock.fastForward(500);
  const offer = state.shop!.offers[0];
  await page.getByTestId(`dice-offer-${offer.id}`).getByRole('button', { name: /buy/i }).click();
  await expect(page.getByTestId(`dice-offer-${offer.id}`)).toContainText('PURCHASED');

  await goToShopStage(page, 'flames');
  const next = page.getByTestId('shop-progression-action');
  await expect(next).toBeDisabled();

  await page.clock.fastForward(499);
  await expect(next).toBeDisabled();
  await page.clock.fastForward(1);
  await expect(next).toBeEnabled();

  const saved = await persistedState(page);
  expect(saved.shop?.exitUnlocked).toBe(true);
  expect(saved.actionJournal.filter(action => action.type === 'UNLOCK_SHOP_EXIT')).toHaveLength(1);
});

test('post-Boss Shop locks NEXT CHAPTER on entry', async ({ page }) => {
  const clockStart = new Date('2026-10-12T12:00:00Z');
  await page.clock.install({ time: new Date(clockStart.getTime()-10000) });
  await page.clock.pauseAt(clockStart);
  await installRunState(page, shopState('post_boss'));
  await enterRun(page);
  await goToShopStage(page, 'flames');
  const next = page.getByRole('button', { name: 'NEXT CHAPTER', exact: true });
  await expect(next).toBeDisabled();
  await page.clock.fastForward(1000);
  await expect(next).toBeEnabled();
});
