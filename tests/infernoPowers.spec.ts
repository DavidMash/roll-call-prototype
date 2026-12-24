import { test, expect } from '@playwright/test';
for (const [tier, width, height, label, ap] of [
  [0, 390, 844, 'I', 2],
  [4, 1280, 800, 'V', 12],
] as const) {
  test('Inferno Quicken ' + label + ' into allied play', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/inferno-lab?powers=' + tier + '&instant');
    const card = page.locator('.inferno-reward-card').filter({ hasText: 'Quicken ' + label });
    await expect(card).toContainText('Battle AP each turn ' + (tier + 1) + ' → ' + (tier + 2));
    await expect(card).toContainText(tier ? '×0.03125' : '×0.5');
    await expect(page.getByText('Flurry', { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector('main')!.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: 'artifacts/phase-5b7d/screenshots/offer-' + width + '.png' });
    if (!tier) {
      await page.locator('.inferno-reward-card').last().scrollIntoViewIfNeeded();
      await page.screenshot({ path: 'artifacts/phase-5b7d/screenshots/flurry-390.png' });
    }
    await card.getByRole('button', { name: 'CLAIM', exact: true }).click();
    if (tier) {
      await page.reload();
      await expect(card.getByRole('button')).toBeDisabled();
      await page.locator('.inferno-reward-card').filter({ hasText: 'Flurry' }).getByRole('button').click();
    }
    await expect(page.getByText('Reward claimed')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: tier ? 'Last Stand' : 'Allied battle' }).click();
    const counter = page.locator('.duel-board.human .duel-ap');
    await expect(counter).toHaveAccessibleName(new RegExp(ap + ' of ' + ap + ' AP'), { timeout: 15000 });
    await expect(page.locator('.duel-board')).toHaveCount(3);
    await page.reload();
    await expect(counter).toHaveAccessibleName(new RegExp(ap + ' of ' + ap + ' AP'));
    if (tier) {
      await page.locator('.human [data-testid=scorecard-row-chance]').click();
      await page.locator('.human .go').click();
      await expect(counter).toHaveAccessibleName(/12 of 13 AP/);
    }
  });
}
