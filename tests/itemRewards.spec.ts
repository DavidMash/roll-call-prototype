import { expect, test, type Page } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { grantItem, ITEMS, itemSellValue } from '../src/game/items';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { enterRun, installRunState, readRunState } from './uiHelpers';

async function openFixture(page: Page, width: number, allowance: 2 | 3) {
  await page.setViewportSize({ width, height: 840 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = newRun('multi-item-reward-15', undefined, { rulesRevision: 23 }).state;
  const resolver = new Resolver(state);
  resolver.openShop();
  if (allowance === 2) {
    grantItem(state, 'batteryPack');
    grantItem(state, 'emergencyPack');
  }
  resolver.openItemReward({ source: 'quest', heading: 'QUEST REWARDS', allowance, continuation: 'resumeShop' });
  await installRunState(page, state);
  await enterRun(page);
  await expect(page.getByRole('heading', { name: 'QUEST REWARDS' })).toBeVisible();
  const cards = page.locator('.special-offer-card');
  await expect(cards).toHaveCount(3);
  return { state, cards };
}

for (const width of [320, 390, 1280]) {
  test(`choose two, restore and replace at ${width}px`, async ({ page }, info) => {
    const { cards, state } = await openFixture(page, width, 2);
    const heading = page.locator('.special-offer-heading');
    const titles = await cards.getByRole('heading').allTextContents();
    await expect(heading).toContainText('Choose 2 Items');
    const bounds = () => cards.evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect();
      return [box.width, box.height, box.left + scrollX, box.top + scrollY];
    }));
    const initial = await bounds();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath('choose-two.png'), fullPage: true });
    const first = cards.nth(1).getByRole('button', { name: 'TAKE', exact: true });
    if (width === 390) {
      await first.evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
    } else await first.click();
    await expect(cards.nth(1).getByRole('button', { name: 'Taken' })).toBeDisabled();
    await expect(heading).toContainText('Choose 1 more Item');
    expect(await bounds()).toEqual(initial);
    await page.screenshot({ path: info.outputPath('first-taken.png'), fullPage: true });
    await page.reload();
    await enterRun(page);
    await expect(heading).toContainText('Choose 1 more Item');
    await expect(cards.nth(1).getByRole('button', { name: 'Taken' })).toBeDisabled();
    expect(await cards.getByRole('heading').allTextContents()).toEqual(titles);
    const saved = (await readRunState(page))!;
    expect(saved.specialOffer?.offers).toEqual(state.specialOffer!.offers);
    expect(saved.itemInventory.slots[2]?.state).toBe('held');
    await page.screenshot({ path: info.outputPath('restored.png'), fullPage: true });
    const second = cards.nth(0).getByRole('button', { name: 'TAKE', exact: true });
    await second.click();
    const dialog = page.getByRole('dialog', { name: /^Make room for / });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Select to sell' }).last().click();
    await page.screenshot({ path: info.outputPath('replacement.png'), animations: 'disabled' });
    await dialog.getByRole('button', { name: 'CANCEL', exact: true }).click();
    await expect(heading).toContainText('Choose 1 more Item');
    await second.click();
    await dialog.getByRole('button', { name: 'Select to sell' }).last().click();
    await dialog.getByRole('button', { name: /Sell for .*Take/i }).click();
    await expect(page.getByTestId('dice-shop')).toBeVisible();
    const finished = (await readRunState(page))!;
    expect(finished.gold).toBe(saved.gold + itemSellValue(ITEMS[saved.itemInventory.slots[2]!.type]));
    expect(finished.shop).toEqual(state.shop);
    expect(finished.itemInventory.slots[2]?.id).not.toBe(saved.itemInventory.slots[2]!.id);
    expect(finished.specialOfferRepetition.recentAccepted).toHaveLength(2);
  });

  test(`choose three and ${width === 1280 ? 'finish' : 'skip remaining'} at ${width}px`, async ({ page }, info) => {
    const { cards, state } = await openFixture(page, width, 3);
    const heading = page.locator('.special-offer-heading');
    await expect(heading).toContainText('Choose 3 Items');
    await cards.nth(2).getByRole('button', { name: 'TAKE', exact: true }).click();
    await expect(heading).toContainText('Choose 2 more Items');
    await cards.nth(0).getByRole('button', { name: 'TAKE', exact: true }).click();
    await expect(heading).toContainText('Choose 1 more Item');
    await expect(cards.getByRole('button', { name: 'Taken' })).toHaveCount(2);
    await page.screenshot({ path: info.outputPath('two-taken.png'), fullPage: true });
    if (width === 1280) {
      await cards.nth(1).getByRole('button', { name: 'TAKE', exact: true }).click();
    } else {
      await page.getByRole('button', { name: 'Skip Remaining' }).click();
      const skip = page.getByRole('dialog', { name: 'Skip remaining Items?' });
      await skip.getByRole('button', { name: 'Skip Remaining' }).click();
    }
    await expect(page.getByTestId('dice-shop')).toBeVisible();
    const saved = (await readRunState(page))!;
    expect(saved.shop?.visitId).toBe(state.shop?.visitId);
    expect(saved.itemInventory.slots.filter(item => item?.state === 'held')).toHaveLength(width === 1280 ? 3 : 2);
    expect(saved.specialOffer).toBeNull();
  });
}

test('an all-active inventory explains the restriction and can skip the whole reward', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 840 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = newRun('all-active-item-reward', undefined, { rulesRevision: 23 }).state;
  for (let slot = 0; slot < state.itemInventory.capacity; slot++) {
    const book = grantItem(state, 'playbook');
    book.state = 'active';
    book.active = { kind: 'playbook' };
  }
  new Resolver(state).openItemReward({ source: 'quest', allowance: 2, heading: 'QUEST REWARDS', continuation: 'openShop' });
  await installRunState(page, state);
  await enterRun(page);
  await expect(page.getByText('Every inventory slot holds an active Item. Skip to continue.')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('all-active.png') });
  const buttons = page.getByRole('button', { name: 'TAKE', exact: true });
  await expect(buttons).toHaveCount(3);
  for (const button of await buttons.all()) await expect(button).toBeDisabled();
  await page.getByRole('button', { name: 'SKIP REWARD', exact: true }).click();
  await page.getByRole('dialog', { name: 'Skip this reward?' }).getByRole('button', { name: 'SKIP REWARD', exact: true }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  const saved = (await readRunState(page))!;
  expect(saved.itemInventory).toEqual(state.itemInventory);
  expect(saved.specialOfferRepetition.recentAccepted).toEqual([]);
});
