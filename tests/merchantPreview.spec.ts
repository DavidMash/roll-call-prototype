import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, video: 'on' });
for (const [index, width] of [320, 390, 430, 768, 1280].entries()) {
  test('browse, buy and refresh at ' + width, async ({ page }, info) => {
    const concept = ['cheerful', 'opportunist', 'showman', 'cheerful', 'showman'][index];
    const api: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url());
    });
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ reducedMotion: index === 0 ? 'reduce' : 'no-preference' });
    await page.addInitScript(() => localStorage.setItem('rollcall-preview-check', 'preserve'));
    await page.goto('/merchant-preview?concept=' + concept);
    const storageBefore = await page.evaluate(() => JSON.stringify(localStorage));
    const balance = page.getByTestId('merchant-gold');
    await expect(balance).toHaveText('85G');
    await expect(page.getByRole('article')).toHaveCount(3);
    await page.getByRole('button', { name: 'Next line' }).tap();
    await expect(
      page.getByText('“A traveler such as yourself should never venture forth unprepared.”'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Next line' }).tap();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath('visit-' + concept + '-' + width + '.png'), fullPage: true });
    await page.getByRole('button', { name: 'Inspect Battery Pack' }).tap();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Use during a Round');
    await dialog.getByRole('button', { name: 'Explain Charge', exact: true }).click();
    await expect(page.getByText('Charge', { exact: true }).last()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', {name:'Charge definition'})).toBeHidden();
    await expect(dialog).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Buy Battery Pack for 30 Gold' }).tap();
    await expect(balance).toHaveText('55G');
    await expect(page.getByRole('button', { name: 'Battery Pack sold' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Buy Time Machine for 60 Gold' })).toBeDisabled();
    if (width === 390) await page.screenshot({ path: info.outputPath('sold.png') });
    await page.getByRole('button', { name: /Refresh · 5/ }).tap();
    await expect(balance).toHaveText('50G');
    await expect(page.getByRole('button', { name: /Refresh · 10/ })).toBeEnabled();
    await expect(page.getByRole('article').first()).toContainText('Fairy in a Bottle');
    await page.getByRole('button', { name: /Inventory · 1/ }).tap();
    await expect(dialog).toContainText('Battery Pack');
    await dialog.getByRole('button', { name: /Sell/ }).tap();
    await dialog.getByRole('button', { name: /Sell for/ }).tap();
    await page.keyboard.press('Escape');
    await expect(balance).toHaveText('60G');
    await page.getByRole('button', { name: /CONTINUE TO CAMP/ }).tap();
    await expect(page.getByRole('heading', { name: 'Visit complete' })).toBeVisible();
    await page.getByRole('button', { name: 'Restart preview' }).tap();
    await expect(balance).toHaveText('85G');
    expect(api).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storageBefore);
    expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toEqual([]);
  });
}
test('atomic sale credit, cancel, and protected active slots', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/merchant-preview?fixture=full&concept=opportunist');
  const buy = page.getByRole('button', { name: 'Buy Playbook for 45 Gold' });
  await buy.click();
  const modal = page.getByRole('dialog');
  await expect(modal.getByRole('button', { name: 'Sell & Buy' })).toBeDisabled();
  await modal.getByRole('button', { name: /Whistle/ }).click();
  await expect(modal).toContainText('Net cost · 35G');
  await page.screenshot({ path: info.outputPath('sell-buy.png') });
  await modal.getByRole('button', { name: 'Cancel' }).click();
  await expect(buy).toBeEnabled();
  await expect(page.getByTestId('merchant-gold')).toHaveText('35G');
  await buy.click();
  await modal.getByRole('button', { name: /Whistle/ }).click();
  await modal.getByRole('button', { name: 'Sell & Buy' }).click();
  await expect(page.getByTestId('merchant-gold')).toHaveText('0G');
  await page.goto('/merchant-preview?fixture=active');
  await expect(page.getByText(/Every slot holds an active Item/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Buy / }).first()).toBeDisabled();
  await page.getByRole('button', { name: /CONTINUE TO CAMP/ }).click();
  await expect(page.getByText(/Just browsing/)).toBeVisible();
});
test('review portraits and specialty, refresh, and insufficient funds', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.goto('/character-gallery');
  await page.getByRole('link', { name: /Compare Merchant portraits/ }).click();
  await expect(page.locator('.study-grid .character-art')).toHaveCount(7);
  await page.screenshot({ path: info.outputPath('comparison.png') });
  for (const concept of ['cheerful', 'opportunist', 'showman']) {
    await page.goto('/merchant-preview?fixture=legendary&concept=' + concept);
    await page.locator('summary').click();
    for (const pose of [
      'entrance',
      'idle',
      'speaking',
      'pleased',
      'displeased',
      'purchase',
      'refresh',
      'departure',
      'high-value',
      'exit',
    ]) {
      await page.locator('.merchant-tools').getByRole('button', { name: pose, exact: true }).click();
      await expect(page.locator('.merchant-art')).toHaveAttribute('data-reaction', pose);
    }
    await page.locator('.merchant-tools').getByRole('button', { name: 'idle', exact: true }).click();
    await page.locator('summary').click();
    await expect(page.getByRole('article', { name: 'Time Machine' })).toContainText('Merchant’s Special');
    await page.screenshot({ path: info.outputPath('portrait-' + concept + '.png'), fullPage: true });
    if (concept === 'showman') await page.screenshot({ path: info.outputPath('specialty.png'), fullPage: true });
    await page.getByRole('button', { name: 'Refresh · Free' }).click();
    await expect(page.getByTestId('merchant-gold')).toHaveText('85G');
    await expect(page.getByText('Merchant’s Special')).toHaveCount(0);
  }
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/merchant-preview?fixture=poor');
  await expect(page.getByRole('button', { name: /Refresh ·/ })).toBeDisabled();
  await expect(page.getByText(/Insufficient Gold for the remaining/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('insufficient.png') });
});

test('entrance, idle, purchase reactions and a stock refresh in motion', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/merchant-preview?concept=showman&fixture=generous');
  const eyes = page.locator('.merchant-art');
  const balance = page.getByTestId('merchant-gold');
  await expect(eyes).toHaveAttribute('data-reaction', 'idle');
  await page.getByRole('button', { name: 'Next line' }).click();
  await expect(eyes).toHaveAttribute('data-reaction', 'idle');
  await page.getByRole('button', { name: 'Buy Time Machine for 60 Gold' }).click();
  await expect(eyes).toHaveAttribute('data-reaction', 'high-value');
  await expect(balance).toHaveText('120G');
  await expect(eyes).toHaveAttribute('data-reaction', 'pleased');
  await page.getByRole('button', { name: 'Buy Battery Pack for 30 Gold' }).click();
  await expect(eyes).toHaveAttribute('data-reaction', 'purchase');
  await expect(eyes).toHaveAttribute('data-reaction', 'pleased');
  await page.getByRole('button', { name: /Refresh · 5/ }).click();
  await expect(eyes).toHaveAttribute('data-reaction', 'refresh');
  await expect(balance).toHaveText('85G');
  await expect(eyes).toHaveAttribute('data-reaction', 'idle');
  await page.getByRole('button', { name: /CONTINUE TO CAMP/ }).click();
  await expect(page.getByText('“Until we meet again!”')).toBeVisible();
});
