import { expect, test } from '@playwright/test';
import { liveMerchantFixture } from '../src/dev/merchant/liveFixture';
import { enterRun, installRunState, readRunState } from './uiHelpers';
test.use({ hasTouch: true, video: 'on' });
for (const width of [320, 390, 430, 768, 1280])
  test('real Merchant restores purchases at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 850 });
    await page.emulateMedia({ reducedMotion: width === 390 ? 'no-preference' : 'reduce' });
    const start = liveMerchantFixture(4, width === 390 ? 'full' : 'premium', width === 390 ? 21 : undefined);
    await installRunState(page, start);
    await enterRun(page);
    const wallet = page.getByTestId('stat-gold');
    await expect(wallet).toBeVisible();
    await expect(page.getByTestId('stat-temper')).toBeVisible();
    await expect(page.locator('.merchant-speaker,.merchant-wallet,.encounter-intro')).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('visit-' + width + '.png'), fullPage: true });
    await page.reload();
    await enterRun(page);
    await expect(wallet).toBeVisible();
    if (width === 390) {
      const buy = page.getByRole('button', { name: 'Buy Playbook for 45 Gold' });
      await buy.tap();
      const modal = page.getByRole('dialog', { name: 'Make room for Playbook' });
      await modal.getByRole('button', { name: /Whistle/ }).tap();
      await expect(modal).toContainText('Balance after purchase · 0G');
      await page.screenshot({ path: info.outputPath('sell-buy.png') });
      await page.reload();
      await enterRun(page);
      await expect(wallet).toContainText('35');
      await buy.tap();
      await modal.getByRole('button', { name: /Whistle/ }).tap();
      await modal.getByRole('button', { name: 'Sell & Buy' }).tap();
      await expect(wallet).toContainText('0G');
    } else {
      await page.getByRole('button', { name: /^Buy / }).first().tap();
      await expect(page.getByRole('button', { name: / sold$/ })).toBeDisabled();
      await page.screenshot({ path: info.outputPath('purchased.png') });
      await page.getByRole('button', { name: 'Refresh · Free' }).tap();
      await expect(page.getByRole('button', { name: /Refresh · 5/ })).toBeVisible();
    }
    await page.reload();
    await enterRun(page);
    expect((await readRunState(page))!.merchant!.purchases).toBe(1);
    await page.getByRole('button', { name: /CONTINUE TO CAMP/ }).tap();
    await expect.poll(async () => (await readRunState(page))?.phase).toBe('shop');
    if (width === 1280) {
      await expect(page.getByRole('tab', { name: 'CAMP', exact: true })).toBeVisible();
      await page.screenshot({ path: info.outputPath('camp.png') });
    }
  });

test('held Pelt and all-active visits use the real sale restrictions', async ({ page }, info) => {
  await page.goto('/merchant-lab?round=3&fixture=active');
  await expect(page.getByText(/Every slot holds an active Item/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Buy / }).first()).toBeDisabled();
  await page.screenshot({ path: info.outputPath('active.png') });
  await page.getByRole('button', { name: /CONTINUE TO CAMP/ }).click();
  await page.goto('/merchant-lab?round=3&fixture=pelt');
  await page.getByRole('button', { name: /Inventory ·/ }).click();
  await page
    .getByRole('button', { name: /Sell ·/ })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toContainText('Your Hunter payment will decrease');
  await page.getByRole('button', { name: /Sell for/ }).click();
  await expect(page.getByTestId('merchant-gold')).toHaveText('260G');
});

test('keyboard inspection, unconfirmed sale and departure survive refresh', async ({ page }) => {
  const start = liveMerchantFixture(3, 'pelt');
  await installRunState(page, start);
  await enterRun(page);
  const inspect = page.getByRole('button', {name:/^Inspect /}).first();
  await inspect.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await enterRun(page);
  await page.getByRole('button', {name:/Open item inventory/i}).first().click();
  await page.getByRole('button', {name:/Sell Pelt for 10 Gold/}).first().click();
  await expect(page.getByRole('dialog')).toContainText('Your Hunter payment will decrease');
  await page.reload();
  await enterRun(page);
  const resumed=(await readRunState(page))!;
  expect(resumed.gold).toBe(start.gold);
  expect(resumed.itemInventory).toEqual(start.itemInventory);
  expect(resumed.merchant).toEqual(start.merchant);
  await page.getByRole('button', {name:/CONTINUE TO CAMP/}).press('Enter');
  await expect.poll(async ()=>(await readRunState(page))?.phase).toBe('shop');
  await page.reload();
  await enterRun(page);
  expect((await readRunState(page))!.merchant?.complete).toBe(true);
  await expect(page.getByRole('tab', {name:'CAMP',exact:true})).toBeVisible();
});
