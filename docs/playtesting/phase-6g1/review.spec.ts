import { test, expect } from '@playwright/test';
import { enterRun, readRunState } from '../../../tests/uiHelpers';
import { seenKeysForTopic, TIP_CATALOG } from '../../../src/tips/catalog';

test('development enrollment, matched shelf and rotation', async ({ page }) => {
  await page.goto('/?seed=dispatch-147&speed=instant');
  await enterRun(page);
  await expect.poll(async () => (await readRunState(page))?.rulesRevision).toBe(23);
  await page.reload();
  await enterRun(page);
  await expect.poll(async () => (await readRunState(page))?.rulesRevision).toBe(23);
  await page.goto('/merchant-lab?balance');
  await expect(page.getByRole('button', { name: /^Buy .* for (10|20|35|50) Gold$/ })).toHaveCount(3);
  await page.locator('.merch-buy').first().click();
  await expect(page.locator('.merch-card[data-sold=true]')).toHaveCount(1);
  await page.goto('/quest-lab?rotation');
  await expect(page.locator('tbody tr')).toHaveCount(8);
  const draws = await page.locator('tbody tr td:last-child').allTextContents();
  for (let i = 1; i < draws.length; i++) if (draws[i] !== 'hexer') expect(draws[i]).not.toBe(draws[i - 1]);
});

test.describe('scoring', () => {
  test('sustained preview and action in the alternative review', async ({ page }, info) => {
    await page.addInitScript(
      (keys) => localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
      TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
    );
    await page.goto('/guardian?kingdom=clockwork&sustained&model=B');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Begin Battle', exact: true }).click({ timeout: 12000 });
    await page.locator('.human [data-testid=scorecard-row-chance]').click({ timeout: 18000 });
    await page.locator('.human .play-action').click({ timeout: 12000 });
    await expect(page.locator('.turn-band[data-side=opponent]')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: info.outputPath('response.png') });
  });
});
