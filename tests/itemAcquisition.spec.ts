import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { grantItem } from '../src/game/items';
import type { GameState, InfernoRewardOfferId, ItemType } from '../src/game/types';
import { enterRun, installRunState, readRunState } from './uiHelpers';

function itemOffer(seed: string, itemType: ItemType): GameState {
  const state = newRun(seed, undefined, { rulesRevision: 23 }).state;
  state.phase = 'specialOffer';
  state.round = 3;
  state.shop = null;
  state.specialOffer = { offers: [{ id: 801, type: 'item', itemType }], acquired: false,
    pendingItemOfferId: null, screenOrdinal: 1 };
  state.specialOfferRepetition = { screenOrdinal: 1,
    lastPresented: { screenOrdinal: 1, identities: [`item:${itemType}`] }, recentAccepted: [] };
  return state;
}

function infernoOffer(seed: string, offers: InfernoRewardOfferId[]): GameState {
  const state = newRun(seed, undefined, { rulesRevision: 23 }).state;
  state.phase = 'infernoReward';
  state.infernoRewards.screenCount = 1;
  state.infernoRewards.pending = { screenNumber: 1, offers, recycledOfferIds: [], makeRoomOfferId: null,
    claimCount: 1, claimedOnScreen: [] };
  return state;
}

test('item Special Offer shows canonical information and acquires into an empty slot', async ({ page }) => {
  await installRunState(page, itemOffer('item-offer-browser', 'refreshment'));
  await enterRun(page);
  const card = page.getByRole('heading', { name: 'Refreshment', exact: true }).locator('..');
  await expect(card.locator('[data-item-icon="refreshment"]')).toBeVisible();
  await expect(card).toContainText('Restore all spent Hands.');
  await card.getByRole('button', { name: 'Inspect Refreshment' }).click();
  await expect(page.getByRole('dialog', { name: 'Refreshment' }).locator('.item-canonical-description')).toHaveText('Refresh the entire Scorecard, restoring all consumed Hand uses. Single use.');
  await page.keyboard.press('Escape');
  await card.getByRole('button', { name: 'TAKE', exact: true }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  expect((await readRunState(page))!.itemInventory.slots[0]).toMatchObject({ type: 'refreshment', state: 'held' });
  expect((await readRunState(page))!.specialOfferRepetition.recentAccepted)
    .toContainEqual({ screenOrdinal: 1, identity: 'item:refreshment' });
});

test('full item inventory persists replacement, protects active items, cancels, and commits atomically', async ({ page }) => {
  const state = itemOffer('item-replacement-browser', 'cherryBomb');
  const first = grantItem(state, 'emergencyPack');
  const active = grantItem(state, 'lifeInsurance');
  active.state = 'active'; active.active = { kind: 'lifeInsurance' };
  grantItem(state, 'rewinder');
  await installRunState(page, state);
  await enterRun(page);
  await page.getByRole('heading', { name: 'Cherry Bomb', exact: true }).locator('..')
    .getByRole('button', { name: 'TAKE', exact: true }).click();
  const modal = page.getByRole('dialog', { name: /^Make room for / });
  await expect(modal).toBeVisible();
  await expect(modal.getByText('Life Insurance').locator('..').getByRole('button', { name: 'ACTIVE' })).toBeDisabled();
  await expect(modal.getByRole('button', { name: 'CANCEL', exact: true })).toBeVisible();
  await expect(modal.getByRole('button', { name: 'Sell & Take' })).toBeDisabled();
  await page.waitForTimeout(300);
  await page.screenshot({ path: test.info().outputPath('item-replacement-desktop.png'), fullPage: true });

  const pending = (await readRunState(page))!;
  expect(pending.specialOffer?.pendingItemOfferId).toBe(801);
  expect(pending.specialOfferRepetition.recentAccepted).toEqual([]);
  await page.reload();
  await enterRun(page);
  await expect(page.getByRole('dialog', { name: /^Make room for / })).toBeVisible();
  await page.getByRole('button', { name: 'CANCEL', exact: true }).click();
  await expect(page.getByRole('dialog', { name: /^Make room for / })).toBeHidden();
  expect((await readRunState(page))!.itemInventory).toEqual(pending.itemInventory);
  expect((await readRunState(page))!.gold).toBe(pending.gold);
  expect((await readRunState(page))!.specialOfferRepetition).toEqual(pending.specialOfferRepetition);

  await page.getByRole('heading', { name: 'Cherry Bomb', exact: true }).locator('..')
    .getByRole('button', { name: 'TAKE', exact: true }).click();
  await page.getByRole('dialog', { name: /^Make room for / }).getByText('Emergency Pack').locator('..')
    .getByRole('button', { name: 'SELECT TO SELL' }).click();
  await page.getByRole('button', { name: /Sell for .*Take/i }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  const committed = (await readRunState(page))!;
  expect(committed.gold).toBe(pending.gold + 5);
  expect(committed.itemInventory.slots.some(item => item?.id === first.id)).toBe(false);
  expect(committed.itemInventory.slots.some(item => item?.type === 'cherryBomb')).toBe(true);
  expect(committed.itemInventory.slots.some(item => item?.id === active.id && item.state === 'active')).toBe(true);
  expect(committed.specialOfferRepetition.recentAccepted)
    .toContainEqual({ screenOrdinal: 1, identity: 'item:cherryBomb' });
});

test('Inferno item rewards present and settle Stockpile and Bigger Backpack', async ({ page }) => {
  await installRunState(page, infernoOffer('stockpile-browser', ['itemStockpile', 'biggerBackpack']));
  await enterRun(page);
  await expect(page.getByRole('heading', { name: 'Item Stockpile', exact: true })).toBeVisible();
  await expect(page.getByText('Fill empty Item slots with random Items.', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bigger Backpack', exact: true })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('inferno-item-rewards-desktop.png'), fullPage: true });
  await page.getByRole('heading', { name: 'Item Stockpile', exact: true }).locator('..').locator('..')
    .getByRole('button', { name: 'CLAIM', exact: true }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  const stockpiled = (await readRunState(page))!;
  expect(stockpiled.itemInventory.slots.every(Boolean)).toBe(true);

  await installRunState(page, infernoOffer('backpack-browser', ['biggerBackpack']));
  await page.reload();
  await enterRun(page);
  await page.getByRole('button', { name: 'CLAIM', exact: true }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  expect((await readRunState(page))!.itemInventory).toMatchObject({ capacity: 4 });
});
