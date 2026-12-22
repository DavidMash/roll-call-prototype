import { test, expect } from '@playwright/test';
test.use({ video: process.env.ALLIED_TEACH ? 'on' : 'off', hasTouch: true, reducedMotion: 'reduce' });
for (const [scenario, width] of [
  ['lessonPressure', 390],
  ['lessonRope', 390],
  ['lessonGraduate', 1280],
] as const) {
  test('cinematic teaching ' + scenario, async ({ page }) => {
    page.setDefaultTimeout(5500);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const shot = (name: string) =>
      page.screenshot({ path: test.info().outputPath(scenario + '-' + name + '.png') });
    await page.goto('/quest-lab?instant&lesson=' + scenario);
    await page.getByRole('button', { name: /Chapter 1\./ }).click();
    await button('Enter next Chapter').click();
    await page.getByRole('button', { name: /Chapter (2|70)\./ }).click();
    await button('Skip dialogue').click();
    await expect(page.getByText(/Losing together costs two Hearts/)).toBeVisible();
    await shot('offer');
    await button('Accept Quest').tap();
    await button('Continue').click();
    await button('Play to settlement').click();
    await expect(page.getByRole('heading', { name: 'PAIR LEARNED' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('dialog', { name: 'Lesson complete' })).toBeVisible();
    if (scenario === 'lessonGraduate')
      await expect(page.getByText('THE WANDERER HAS LEARNED EVERY HAND')).toBeVisible();
    await shot('learned');
    for (let i = 0; i < (scenario === 'lessonGraduate' ? 3 : 2); i++)
      await button('Next line').press('Enter');
    await button('Continue').click();
    await button('Play to settlement').click();

    await button('Enter allied Trial').click();
    const stage = page.locator('.duel');
    const proceed = page.locator('.outcome-continue');
    if (scenario === 'lessonPressure') {
      for (let i = 0; i < 2; i++) {
        await expect(stage).toHaveAttribute('data-turn', 'human');
        await page.locator('.human .die').first().click();
        await page.locator('.human .reroll-action').click();
      }
      await expect(page.locator('.finish-lives')).toContainText('2 HEARTS');
      await proceed.click();
      await expect(page.getByText(/Assistance .*unavailable/)).toBeVisible();
      if (!(await button('Retry solo').isVisible())) await button('Play to settlement').click();
      await button('Retry solo').click();
      await expect(page.locator('.duel-board')).toHaveCount(2);
      return;
    }
    if (scenario === 'lessonRope') {
      await page.locator('.header-item-inventory button:visible').first().click();
      await button('Escape Rope').click();
      await expect(page.locator('.consequences')).toContainText('rejoin');
      await proceed.click();
      if (!(await button('Enter allied Trial').isVisible())) await button('Play to settlement').click();
      await button('Enter allied Trial').click();
    }
    await expect(page.locator('.duel-board')).toHaveCount(3);
    await page.locator('.human [data-testid=scorecard-row-chance]').click({ timeout: 4000 });
    await page.locator('.human .go').click({ timeout: 4000 });
    await expect(page.locator('.battle-finish')).toHaveAttribute('data-result', 'victory');
    await proceed.click();
    await button('Play to settlement').click();
    await button('Settle Quest').click();
    await expect(page.getByText('QUEST REWARDS', { exact: true })).toBeVisible();
  });
}
