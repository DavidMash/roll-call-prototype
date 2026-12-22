import { test, expect } from '@playwright/test';
test.use({ hasTouch: true });
test('cross-character receipt is atomic and survives reload', async ({ page }) => {
  await page.goto('/npc-progression?scenario=Duplicate');
  const cartel = page.getByTestId('npc-Cartel'),
    police = page.getByTestId('npc-Police'),
    debt = page.getByTestId('npc-Enforcer');
  await page.getByRole('button', { name: 'Replay receipt' }).press('Enter');
  await expect(page.getByText('Duplicate rejected')).toBeVisible();
  await expect(cartel).toContainText('Favor 1 · Appreciative');
  await expect(police).toContainText('Favor 0 · Neutral');
  await expect(debt).toContainText('Growth 1.25');
  await page.getByText('Surrender Contraband', { exact: true }).click();
  await page.reload();
  await expect(cartel).toContainText('Favor -2 · Hostile');
  await expect(police).toContainText('Favor 1 · Appreciative');
  await expect(debt).toContainText('Cartel disposition -2');
  await expect(debt).toContainText('eligibility · confrontation');
  await page.getByText('Restore Chapter start').click();
  await expect(cartel).toContainText('Unmet');
  await expect(debt).toContainText('Growth 1.00');
  await page.getByText('Undetected delivery', { exact: true }).click();
  await expect(cartel).toContainText('Favor 1 · Appreciative');
});
test('mobile opening restoration branches without retaining betrayal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/npc-progression?scenario=Checkpoint');
  const card = page.getByTestId('npc-Wanderer');
  await expect(card).toContainText('betrayed 1');
  await page.getByText('Restore Chapter start').tap();
  await expect(card).toContainText('Pinned · Hostile (-2)');
  await expect(card).toContainText('Favor 1 · Appreciative');
  await page.getByText('Reject Wanderer', { exact: true }).tap();
  await expect(card).toContainText('declined 1');
  await expect(card).not.toContainText('betrayed');
  await expect(card).toContainText('Favor 0 · Neutral');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
