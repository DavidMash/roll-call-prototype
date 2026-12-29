import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { grantItem, itemDescription } from '../src/game/items';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { enterRun, installRunState, readRunState } from './uiHelpers';

for (const width of [320, 390, 1280]) test(`take, replace, reload, and use Fairy in a Bottle at ${width}px`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 840 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = newRun('fairy-offer-browser', undefined, { rulesRevision: 23 }).state;
  state.lives = 1;
  state.phase = 'specialOffer';
  state.shop = null; state.round = 3;
  state.specialOffer = { acquired: false, screenOrdinal: 1, offers: [
    { id: 71, type: 'item', itemType: 'fairyInABottle' },
    { id: 72, type: 'item', itemType: 'whistle' },
    { id: 73, type: 'item', itemType: 'playbook' },
  ] };
  state.specialOfferRepetition.screenOrdinal = 1;
  for (const hand of ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'] as const) state.handLevels[hand] = 8;
  const replaced = grantItem(state, 'emergencyPack');
  const armed = grantItem(state, 'playbook');
  armed.state = 'active'; armed.active = { kind: 'playbook' };
  grantItem(state, 'refreshment');
  await installRunState(page, state);
  await enterRun(page);
  const cards = page.locator('.special-offer-card');
  await expect(cards).toHaveCount(3);
  await expect(cards.getByRole('heading')).toHaveText(['Fairy in a Bottle', 'Whistle', 'Playbook']);
  await expect(cards.nth(1)).toContainText('Train your 6 lowest-level Hands once.');
  await cards.nth(1).getByRole('button', { name: 'Inspect Whistle' }).click();
  await expect(page.getByRole('dialog', { name: 'Whistle' })).toContainText(itemDescription('whistle', state));
  await page.keyboard.press('Escape');
  await expect(cards.nth(0)).toContainText('Restore all Hearts.');
  await cards.nth(0).getByRole('button', { name: 'Inspect Fairy in a Bottle' }).click();
  await expect(page.getByRole('dialog', { name: 'Fairy in a Bottle' })).toContainText('Use during a Round or at Camp');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.screenshot({ path: info.outputPath('take-and-whistle.png'), fullPage: true });
  const take = cards.nth(0).getByRole('button', { name: 'TAKE', exact: true });
  await take.click();
  const replace = page.getByRole('dialog', { name: /^Make room for / });
  await expect(replace.getByRole('heading', { name: 'Fairy in a Bottle', exact: true })).toBeVisible();
  await expect(replace.getByRole('button', { name: 'ACTIVE', exact: true })).toBeDisabled();
  await replace.getByRole('button', { name: 'CANCEL', exact: true }).click();
  expect((await readRunState(page))?.specialOfferRepetition.recentAccepted).toEqual([]);
  await take.click();
  await replace.getByText('Emergency Pack').locator('..').getByRole('button').click();
  await page.screenshot({ path: info.outputPath('replacement.png') });
  await replace.getByRole('button', { name: /Sell for .*Take/i }).click();
  await expect(page.getByTestId('dice-shop')).toBeVisible();
  const taken = (await readRunState(page))!;
  expect(taken.lives).toBe(1);
  expect(taken.itemInventory.slots[0]).toMatchObject({ type: 'fairyInABottle', state: 'held' });
  expect(taken.itemInventory.slots.some(item => item?.id === replaced.id)).toBe(false);
  await page.reload();
  await enterRun(page);
  expect((await readRunState(page))!.lives).toBe(1);
  const inventory = width < 600 ? page.getByTestId('item-inventory-mobile') : page.getByTestId('item-slot-1');
  await inventory.click();
  await expect(page.getByTestId('inventory-item-playbook')).toContainText('Armed');
  await page.screenshot({ path: info.outputPath('held-and-armed.png') });
  await page.getByRole('button', { name: 'Use Fairy in a Bottle' }).click();
  await expect.poll(async () => (await readRunState(page))?.lives).toBe(3);
  expect((await readRunState(page))!.itemInventory.slots[0]).toBeNull();
});
