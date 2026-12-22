import { test, expect } from '@playwright/test';
test.use({ video: process.env.RECORD_LESSONS ? 'on' : 'off', hasTouch: true, reducedMotion: 'reduce' });
for (const [scenario, width] of [
  ['lessonPressure', 390],
  ['lessonRope', 390],
  ['lessonGraduate', 1280],
] as const) {
  test('teach and restore ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const shot = (name: string) =>
      page.screenshot({ path: test.info().outputPath(scenario + '-' + name + '.png') });
    await page.goto('/quest-lab?technical&lesson=' + scenario);
    await button('Enter next Chapter').click();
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
    if (scenario === 'lessonPressure') {
      await button('Enter allied Trial').click();
      await page
        .getByRole('button', { name: /^Reroll / })
        .first()
        .click();
      await page
        .getByRole('button', { name: /^Reroll / })
        .first()
        .click();
      await expect(page.getByRole('heading', { name: /Trial defeat/ })).toBeVisible();
      await page.reload();
      await button('Continue from Trial').click();
      await expect(page.getByText(/Assistance · unavailable/)).toBeVisible();
      await page.reload();
      await expect(page.getByText(/Pair · 4 \/ 4 · defeat/)).toBeVisible();
      if (!(await button('Retry solo').isVisible())) await button('Play to settlement').click();
      await button('Retry solo').click();
      await page.reload();
      await expect(page.locator('article')).toHaveCount(2);
    } else {
      if (scenario === 'lessonRope') {
        await button('Enter allied Trial').click();
        await button('Use Escape Rope').click();
        await expect(page.getByRole('heading', { name: /Trial escape/ })).toBeVisible();
        await page.reload();
        await button('Continue from Trial').click();
        if (!(await button('Enter allied Trial').isVisible())) await button('Play to settlement').click();
      }
      await button('Enter allied Trial').click();
      await expect(page.locator('article')).toHaveCount(3);
      await expect(button('Use Escape Rope')).toHaveCount(0);
      await page
        .getByRole('button', { name: /^Play / })
        .first()
        .click();
      await expect(page.getByRole('heading', { name: /Trial victory/ })).toBeVisible();
      await button('Continue from Trial').click();
      await button('Play to settlement').click();
      await button('Settle Quest').click();
      await expect(page.getByText('QUEST REWARDS', { exact: true })).toBeVisible();
    }
  });
}
