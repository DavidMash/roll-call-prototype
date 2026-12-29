import { expect, test } from '@playwright/test';
import { itemSaleStart } from '../src/dev/characters/itemSaleFixtures';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { enterRun, installRunState, readRunState } from './uiHelpers';

for (const width of [320, 390, 430, 768, 1280]) {
  test(`sell a held Item, keep its active neighbor and restore the payment at ${width}px`, async ({ page }, info) => {
    const shop = width === 390 || width === 768;
    const initial = itemSaleStart(shop ? 'saleShop' : 'saleRound').state;
    if (shop) initial.gold = 0;
    await page.setViewportSize({ width, height: 880 });
    await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
    await installRunState(page, initial, 'sequenced');
    await enterRun(page);
    // Camp unlocks its exit with a separate engine transaction after arrival.
    // Exercise an ordinary inventory sale once that transition has committed.
    if (shop) await expect.poll(async () => (await readRunState(page))?.shop?.exitUnlocked).toBe(true);
    const mobile = page.getByTestId('item-inventory-mobile');
    await (await mobile.isVisible() ? mobile : page.getByTestId('item-slot-1')).click();
    const dialog = page.getByRole('dialog', { name: 'ITEM INVENTORY' });
    const type = shop ? 'lifeInsurance' : 'timeMachine';
    const name = shop ? 'Life Insurance' : 'Time Machine';
    const price = shop ? 10 : 20;
    const heldCard = dialog.getByTestId('inventory-item-' + type).first();
    await expect(heldCard.getByRole('button', { name: 'Use ' + name })).toBeDisabled();
    const active = dialog.locator('.item-inventory-card.state-active');
    await expect(active).toContainText('ACTIVE');
    await expect(active.getByRole('button', { name: /sell/i })).toHaveCount(0);
    await heldCard.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('details.png'), animations: 'disabled' });
    await heldCard.getByRole('button', { name: `Sell ${name} for ${price} Gold` }).click();
    const confirm = page.getByRole('dialog', { name: 'SELL ITEM' });
    await expect(confirm).toContainText(name);
    if (width === 390) await page.screenshot({ path: info.outputPath('standalone-confirmation.png') });
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    expect((await readRunState(page))!.gold).toBe(initial.gold);
    await heldCard.getByRole('button', { name: /sell/i }).click();
    await page.evaluate(() => {
      new MutationObserver((_, observer) => {
        if (document.querySelector('[data-source="itemSale"][data-direction="gain"]')) {
          document.documentElement.dataset.itemSaleFlight = 'seen';
          observer.disconnect();
        }
      }).observe(document.body, { childList: true, subtree: true });
    });
    await confirm.getByRole('button', { name: `Sell for ${price} Gold` }).click();
    if (width === 1280) await page.screenshot({ path: info.outputPath('gold-transfer.png') });
    await expect(page.locator('html')).toHaveAttribute('data-item-sale-flight', 'seen');
    await expect(page.getByTestId('stat-gold')).toContainText(String(initial.gold + price));
    await expect.poll(async () => (await readRunState(page))?.gold).toBe(initial.gold + price);
    let remainingGold = initial.gold + price;
    if (shop) {
      await page.getByRole('button', { name: 'Refresh Dice offers for 3 Gold' }).click();
      remainingGold -= 3;
      await expect.poll(async () => (await readRunState(page))?.gold).toBe(remainingGold);
    }
    await page.reload();
    await enterRun(page);
    const restored = (await readRunState(page))!;
    expect(restored.gold).toBe(remainingGold);
    expect(restored.itemInventory.slots[shop ? 1 : 3]).toBeNull();
    expect(restored.itemInventory.slots[4]).toEqual(initial.itemInventory.slots[4]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
