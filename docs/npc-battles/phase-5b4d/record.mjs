import { chromium, expect } from '@playwright/test';
const dir = 'artifacts/phase-5b4d/recordings';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  baseURL: process.argv[2] || 'http://127.0.0.1:4003',
  viewport: { width: 1000, height: 900 },
  recordVideo: { dir, size: { width: 1000, height: 900 } },
});
const page = await context.newPage();
try {
  const play = async (hand) => {
    await page.getByRole('button', { name: 'Play ' + hand, exact: true }).click();
    await expect(page.locator('.battle-score')).toHaveAttribute('aria-busy', 'false');
  };
  await page.goto('/battle-lab?rewards=1&q=2');
  await page.locator('.upgrade-cards').scrollIntoViewIfNeeded();
  // Dwell only for a readable recording of the preview.
  await page.waitForTimeout(2300);
  await page.goto('/battle-lab?build=stand&q=5&flurry=1');
  await play('Chance');
  await expect(page.getByText('12 / 12 AP', { exact: true })).toBeVisible();
  await play('Chance');
  await expect(page.locator('.upgrade-live')).toContainText('triggered');
  await play('Chance');
  await expect(page.getByText('11 / 12 AP', { exact: true })).toBeVisible();
  await page.goto('/battle-lab?build=counter&flurry=1');
  for (const h of ['Chance', 'Ones', 'Twos', 'Chance']) await play(h);
  await expect(page.getByText(/Opponent · LAST STAND/)).toBeVisible();
  await page.waitForTimeout(1200);
} finally {
  await context.close();
  await page.video().saveAs(dir + '/upgrades.webm');
  await browser.close();
}
