import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7f3a/';
const sizes = [
  [320, 568],
  [360, 800],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [667, 375],
  [844, 390],
  [932, 430],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
];
const shot = (name: string) => root + 'shots/' + name + '.png';
test('inspector reset and interruption', async ({ page }) => {
  await page.goto('/power-lab?play&first=opponent&fast');
  const power = page.getByText('POWER', { exact: true }).first();
  await expect(power).toBeVisible({ timeout: 20000 });
  await page.getByText('Skip', { exact: true }).first().click({ force: true });
  await expect(power).toHaveCount(0);
  await page.getByText('LAB', { exact: true }).click();
  await expect(page.locator('dialog[open]')).toContainText('POWER ×250');
  await page.screenshot({ path: shot('analysis') });
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect(page.locator('[data-step]')).toHaveAttribute('data-step', '0');
  await page.goto('/power-lab?play&instant&auto&chapter=16&kingdom=hypnotized&seed=ember-16-2&reduced');
  await expect(page.locator('[data-outcome]')).toHaveAttribute('data-outcome', 'defeat', { timeout: 15000 });
  await expect(power).toHaveCount(0);
});
test('twelve physical boards', async ({ page }) => {
  test.setTimeout(120000);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(
      '/power-lab?play&clean&instant&chapter=100&seed=ember-100-0&kingdom=hypnotized' +
        (width % 2 ? '&ally=Wanderer' : ''),
    );
    const die = page.locator('.duel-board:not(.away) canvas:visible').first();
    await expect(die).toBeVisible();
    await page.waitForTimeout(550);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    const r = await die.boundingBox();
    expect(r!.y + r!.height).toBeLessThanOrEqual(height + 1);
    await page.screenshot({ path: shot('board-' + width) });
  }
});
const clips: [string, number, string, number][] = [
  ['late', 36, '&fast', 2],
  ['conditional', 3, '&pair=1', 2],
  ['current', 10, '&model=Current', 2],
  ['intro', 0, '', 2],
  ['first', 3, '', 2],
  ['developing', 10, '', 2],
  ['mature', 29, '&fast', 6],
  ['exceptional', 13, '&fast', 1],
  ['burst', 36, '', 2],
  ['human-recovery-hexer', 55, '&fast', 3],
  ['npc-recovery', 14, '&fast', 2],
  ['assistance', 12, '', 2],
  ['police', 60, '', 1],
  ['enforcer', 61, '&fast', 1],
  ['corrupted-landscape', 37, '&fast', 2],
  ['extreme', 50, '&fast', 2],
];
for (const [name, id, flags, turn] of clips)
  test('film ' + name, async ({ browser, baseURL }) => {
    test.skip(!process.env.POWER_FILM);
    test.setTimeout(95000);
    const row = JSON.parse(readFileSync(root + Math.floor(id / 12) + '.json', 'utf8'))[(id % 12) * 4 + 2];
    const viewport = name.includes('landscape') ? { width: 844, height: 390 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: root + 'raw', size: viewport },
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const url = new URLSearchParams(row.o);
    if (name === 'late' || name === 'current') url.set('model', 'Current');
    const video = page.video()!;
    mkdirSync(root + 'clips', { recursive: true });
    try {
      await page.goto('/power-lab?play&clean&auto&' + url + flags);
      if (row.o.role !== 'Guardian')
        await page.locator('.battle-greeting button:enabled').click({ timeout: 8000 });
      await page.locator('[data-power-turn="' + turn + '"]').waitFor({ state: 'attached', timeout: 60000 });
      const needle = ['intro', 'current', 'late', 'exceptional'].includes(name)
        ? name === 'exceptional'
          ? '.score-box-pips'
          : '.duel-board.opponent:not(.away) .score-box-pips'
        : name === 'conditional'
          ? '.score-formula.has-xmult.has-inferno .score-box-inferno'
          : '.score-box-inferno';
      const box = page
        .locator(needle)
        .filter({ hasText: needle.includes('inferno') ? 'POWER' : '' })
        .first();
      await box.waitFor({ timeout: 30000 });
      await page.screenshot({ path: shot(name) });
      if (name === 'intro' || name === 'current')
        await expect(page.getByText('POWER', { exact: true })).toHaveCount(0);
      if (name === 'npc-recovery')
        await page.locator('[data-power-turn="4"]').waitFor({ state: 'attached', timeout: 15000 });
      if (name === 'human-recovery-hexer') {
        await page.locator('[data-power-turn="4"]').waitFor({ state: 'attached', timeout: 20000 });
        await page.locator('[data-power-turn="5"]').waitFor({state:'attached',timeout:20000});
        await page.screenshot({ path: shot('survived') });
      }
      if (name === 'exceptional' || name === 'burst')
        await page.locator('[data-outcome]').waitFor({ state: 'attached', timeout: 60000 });
      await page.waitForTimeout(name === 'exceptional' ? 3800 : 2200);
      expect(errors).toEqual([]);
    } finally {
      await ctx.close();
    }
    await video.saveAs(root + 'clips/' + name + '.webm');
    await video.delete();
  });
