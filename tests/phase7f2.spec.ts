import { test, expect } from '@playwright/test';

const dir = 'artifacts/phase-7f2/';
for (const id of ['held', 'match', 'accept', 'refuse', 'mixed', 'early', 'cap', 'upgrade', 'overflow']) {
  test('progression ' + id, async ({ browser, baseURL }) => {
    const viewport = { width: id === 'mixed' ? 844 : 430, height: id === 'mixed' ? 390 : 932 };
    const context = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: dir + 'raw', size: viewport },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const by = (s: string) => page.getByTestId(s);
    const capture = async (name = id) => {
      await page.waitForTimeout(500);
      await page.screenshot({ path: dir + name + '.png' });
      expect(await page.locator('body').innerText()).not.toMatch(/\b(?:fusion|fusing|fused|NaN|Infinity)\b/i);
    };
    try {
      await page.addInitScript(() => {
        localStorage.setItem('roll-call:tips-enabled', 'false');
        localStorage.setItem('roll-call.dialogue.auto', 'false');
      });
      const key = ['accept', 'refuse'].includes(id) ? 'bridge' : id;
      await page.goto('/camp-review?reset&impact=econ-' + key + '&speed=standard');
      await page.getByRole('button', { name: /^Continue Free Play/ }).click();
      if (['match', 'mixed'].includes(id)) {
        for (const [i, s] of ['a', 'b'].entries()) {
          await by('collection-slot-roster-' + i)
            .locator('.collection-slot-main')
            .click();
          await by('forge-socket-' + s).click();
        }
        await expect(by('forge-result-preview')).toBeVisible();
        if (id === 'match') await expect(by('forge-result-preview')).toContainText('Jackpot V');
        await capture();
        await by('forge-confirm').click();
        await expect(by('forge-result-preview')).not.toBeVisible();
      } else if (['bridge', 'overflow'].includes(key)) {
        await by('inferno-dice-contribution').waitFor({ state: 'attached' });
        await page.waitForTimeout(2350);
        await capture(id + '-meter');
        await expect(by('inferno-dice-contribution')).toBeVisible();
        await page.locator('.inferno-meter-continue button').click();
        await by('inferno-deal').waitFor();
        await capture(id + '-offer');
        await page.getByRole('button', { name: id === 'refuse' ? 'NOT YET' : 'TAKE THE DEAL' }).click();
        if (id !== 'refuse') {
          const cont = page.getByRole('button', { name: /^continue$/i });
          await cont.waitFor({ timeout: 12000 });
          await capture(id + '-receipt');
          await cont.click();
        }
        await page
          .locator(id === 'refuse' ? '.flame-selection-screen' : '.inferno-reward-screen')
          .waitFor({ timeout: 15000 });
        await capture();
      } else {
        await by('scorecard-row-chance').click();
        await by('play-action').click();
        await page.locator('.resolution-film[data-phase=ready]').waitFor({ timeout: 15000 });
        await capture(id + '-summary');
        await page.locator('.resolution-rows button').filter({ hasText: 'Interest' }).click();
        await capture();
        const body = await page.locator('body').innerText();
        if (id === 'held') expect(body).toMatch(/Next Interest at 80G/i);
        if (id === 'cap') expect(body).not.toContain('Next Interest');
      }
      expect(errors).toEqual([]);
      await page.waitForTimeout(1000);
    } catch (e) {
      console.log(id, errors, (await page.locator('body').innerText()).slice(-480));
      await page.screenshot({ path: dir + id + '-error.png' });
      throw e;
    } finally {
      await context.close();
    }
    await page.video()!.saveAs(dir + id + '.webm');
  });
}

import { journey } from '../src/dev/camp/journey';
import { installRunState, enterRun } from './uiHelpers';
test('seeded first clear restores the same payout after refresh', async ({ page }) => {
  const s = journey('clock-22', 32, 'train', 'receipt').run.state;
  expect(s.lastRoundPayout?.baseGold).toBe(10);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  await installRunState(page, s);
  for (let i = 0; i < 2; i++) {
    await enterRun(page);
    const row = page.locator('.resolution-rows button').filter({ hasText: 'Round reward' });
    await expect(row).toContainText('10G', { timeout: 10000 });
    if (!i) await page.reload();
  }
  await page.screenshot({ path: dir + 'seeded.png' });
});
