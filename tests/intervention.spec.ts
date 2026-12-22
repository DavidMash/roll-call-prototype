import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
test('weighted Hunter joins and the selection survives reload', async ({ page }) => {
  await page.goto('/team-lab?intervention=both&instant');
  const ally = page.locator('.duel-names .ally');
  await expect(ally).toContainText(/hunter/i);
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 15000 });
  await page.reload();
  await expect(ally).toContainText(/hunter/i);
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'human');
});
test('voluntary Wanderer returns after Escape Rope', async ({ page }) => {
  await page.goto('/team-lab?intervention=rope&instant');
  const ally = page.locator('.duel-names .ally');
  await expect(ally).toContainText(/wanderer/i);
  await page.locator('.header-item-inventory button:visible').first().click();
  await page.getByRole('button', { name: 'Escape Rope', exact: true }).click();
  await expect(page.locator('.consequences')).toContainText('rejoin');
  await page.locator('.outcome-continue').click();
  await expect(ally).toContainText(/wanderer/i);
  await expect(page.locator('.header-item-inventory')).not.toContainText('Escape Rope');
});
