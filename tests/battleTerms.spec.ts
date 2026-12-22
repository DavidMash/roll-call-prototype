import { test, expect, type Page } from '@playwright/test';

test.use({ video: process.env.RECORD_OPENINGS ? { mode: 'on', size: { width: 1280, height: 844 } } : 'off' });

async function enter(page: Page, name: string, options = '') {
  await page.goto('/battle-integration?case=' + name + '&seek&intro=1' + options);
  await page.getByRole('button', { name: /Chapter 1\./ }).click();
  const step = page.getByTestId('route-step');
  await expect(step).toHaveText('Enter battle');
  await step.click();
  await expect(page.locator('.battle-greeting')).toBeVisible();
}

for (const [name, owner, width] of [
  ['attack', 'human', 390],
  ['failedRun', 'opponent', 1280],
] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: width === 390 });
    test('initiative after both rolls', async ({ page }) => {
      await enter(page, name);
      if (width === 390) await page.locator('.battle-greeting button').tap();
      else await page.keyboard.press('Enter');
      const root = page.locator('.duel');
      for (const side of ['opponent', 'human']) {
        await page
          .locator('.' + side + ' [data-rive-opening-phase=flying]')
          .first()
          .waitFor({ timeout: 8000 });
        await expect(root).toHaveAttribute('data-sequence', '0');
      }
      await expect(page.locator('.turn-band')).toHaveAttribute('data-side', owner);
      await expect(root).toHaveAttribute('data-view', owner);
      await expect(root).toHaveAttribute('data-sequence', '0');
      await expect(root).toHaveAttribute('data-stage', 'live');
      if (owner === 'opponent') await expect(root).toHaveAttribute('data-sequence', '1');
      else await expect(root).toHaveAttribute('data-turn', 'human');
    });
  });
}
for (const stage of ['dialogue', 'opponent', 'human', 'banner', 'live']) {
  test('restore Police opening during ' + stage, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await enter(page, 'failedRun', '&pause');
    if (stage !== 'dialogue') await page.keyboard.press('Enter');
    await page.locator('.duel[data-stage=' + stage + ']').waitFor({ timeout: 15000 });
    await page.reload();
    const root = page.locator('.duel');
    await expect(root).toHaveAttribute('data-stage', 'live');
    await expect(root).toHaveAttribute('data-turn', 'opponent');
    await expect(root).toHaveAttribute('data-sequence', '0');
    await expect(page.locator('.battle-greeting,.turn-band,[data-rive-opening-phase]')).toHaveCount(0);
    await page.getByLabel('Battle save diagnostics').click();
    await expect(page.getByTestId('encounter-terms')).toContainText('opponent first (failedEscape)');
  });
}
