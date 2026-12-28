import { expect, test } from '@playwright/test';

test('a suspended travel clock and rapid Skip cannot consume a Police decision', async ({ page }) => {
  await page.goto('/map-lab?road=1&clean=1&event=police&hold=600');
  await page.locator('[data-travel]').waitFor();
  const session = await page.context().newCDPSession(page);
  await session.send('Page.setWebLifecycleState', { state: 'frozen' });
  await page.waitForTimeout(500);
  await session.send('Page.setWebLifecycleState', { state: 'active' });
  await expect(page.locator('[data-sign=police]')).toBeVisible();
  await page.getByRole('button', {name: 'Skip', exact:true}).click();
  const intro = page.getByRole('button', {name:'Skip dialogue'});
  await intro.evaluate((el) => {
    (el as HTMLElement).click();
    (el as HTMLElement).click();
  });
  await expect(intro).toBeVisible();
  await page.waitForTimeout(430);
  await intro.click();
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog', {name:'Police interception'})).toHaveCount(1);
  await page.getByRole('button', {name:'Run',exact:true}).click();
  const traveled = page.locator('[data-travel]');
  await expect(traveled).toBeVisible();
  expect(Number(await traveled.getAttribute('data-travel'))).toBeGreaterThanOrEqual(0.5);
  await expect(page.locator('[data-active=true]')).toHaveCount(1);
  await expect(page.locator('[data-sign]')).toHaveCount(0);
});

test('replaying during the pause cancels the old stop and preserves the same position',async({page})=>{
  await page.goto('/map-lab?road=1&progress=50&event=quest');
  await page.getByText('Resume',{exact:true}).click();
  await page.getByText('Replay',{exact:true}).click();
  await page.waitForTimeout(800);
  await expect(page.locator('[data-sign=quest]')).toBeVisible();
  await expect(page.locator('.road-stop')).toHaveCount(0);
  await page.goto('/map-lab?clean=1&round=6&chapter=2&kingdom=militant&progress=100');
  await expect(page.locator('[data-slot-count="6"]')).toHaveCount(1);
  await expect(page.locator('[data-origin]')).toHaveCount(0);
});
