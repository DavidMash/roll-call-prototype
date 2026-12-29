import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7f3b/';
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
async function enter(p: import('@playwright/test').Page, key: string, speed = 'accelerated', auto = true) {
  await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  await p.goto('/camp-review?powerBattle=' + key + '&reset&speed=' + speed + (auto ? '&pilot' : ''));
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 16000 });
  await p.locator('.duel-field').waitFor({ timeout: 10000 });
}
test('twelve campaign boards', async ({ page: p }) => {
  test.setTimeout(110000);
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    if (width === 320 || width === 667)
      await enter(p, width === 320 ? '100-clockwork' : '5-draconian-ally', 'instant', false);
    await p.waitForTimeout(450);
    const die = p.locator('.duel-board:not(.away) canvas:visible').first();
    await expect(die).toBeVisible();
    const r = (await die.boundingBox())!;
    expect(r.y + r.height).toBeLessThanOrEqual(height + 1);
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await p.screenshot({ path: shot('board-' + width) });
  }
});
const clips: [string, string, number?, string?][] = [
  ['first', 'earned', 5],
  ['intro', '1-clockwork', 0, 'sequenced'],
  ['recovery', '7-militant', 4],
  ['ally', '5-draconian-ally'],
  ['mature', '16-corrupted'],
  ['burst', '50-vassalized'],
  ['extreme', '100-clockwork'],
  ['police', 'police'],
  ['enforcer', 'enforcer'],
  ['hexer', 'hexer'],
  ['landscape', '10-hypnotized'],
  ['conquest', '5-clockwork-win'],
  ['retry', '50-vassalized'],
  ['conditional', 'lab'],
];
for (const [name, key, turn, speed] of clips)
  test('film ' + name, async ({ browser, baseURL }) => {
    test.skip(!process.env.POWER_FILM);
    test.setTimeout(98000);
    const viewport = name === 'landscape' ? { width: 844, height: 390 } : { width: 390, height: 844 };
    mkdirSync(root + 'clips', { recursive: true });
    const ctx = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: root + 'temp', size: viewport },
    });
    const p = await ctx.newPage(),
      video = p.video()!,
      errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    try {
      if (key === 'lab')
        await p.goto(
          '/power-lab?play&clean&auto&chapter=2&kingdom=hypnotized&build=developing&seed=ember-2-0&model=Final&pair=1',
        );
      else await enter(p, key, speed);
      const box = p
        .locator(
          name === 'intro'
            ? '.duel-board.opponent:not(.away) .score-box-pips'
            : name === 'conquest'
              ? '.score-box-pips'
              : name === 'conditional'
                ? '.score-formula.has-xmult.has-inferno .score-box-inferno'
                : name === 'ally'
                  ? '.duel-board.ally:not(.away) .score-box-inferno'
                  : '.score-box-inferno',
        )
        .filter({ hasText: ['intro', 'conquest'].includes(name) ? '' : 'POWER' })
        .first();
      await box.waitFor({ timeout: 30000 });
      if(name!=='conditional') await p.waitForTimeout(95);
      await p.screenshot({ path: shot(name) });
      if (name === 'intro') await expect(p.getByText('POWER', { exact: true })).toHaveCount(0);
      if (turn) await p.locator('[data-review-turn="' + turn + '"]').waitFor({ timeout: 48000 });
      if (name === 'conquest') {
        await p.locator('.resolution-film[data-phase=ready] footer button').click({ timeout: 35000 });
        await p.locator('.cq-scene').waitFor({ timeout: 15000 });
      }
      if (name === 'retry') {
        await p.locator('.outcome-continue').waitFor({ timeout: 44000 });
        await p.waitForTimeout(900);
        await p.screenshot({ path: shot('defeat') });
        await p.locator('.outcome-continue').click();
        await p.getByRole('button', { name: /RETRY ROUND/i }).click({ timeout: 15000 });
        const start = p.getByRole('button', { name: /Begin Battle/i });
        await start.or(p.locator('.duel-field')).first().waitFor({ timeout: 13000 });
        if (await start.isVisible()) await start.click();
        await expect(p.locator('.duel-field')).toBeVisible({ timeout: 15000 });
        await expect(p.locator('body')).toContainText(/Benedict/i);
      }
      await p.waitForTimeout(2300);
      if (turn || ['conquest', 'retry'].includes(name)) await p.screenshot({ path: shot(name + '-after') });
      expect(errors).toEqual([]);
    } catch (e) {
      console.log((await p.locator('body').innerText()).slice(-550), errors);
      throw e;
    } finally {
      await ctx.close();
    }
    await video.saveAs(root + 'clips/' + name + '.webm');
    await video.delete();
  });
test('exact values, repeated Skip and interrupted campaign playback', async ({ page: p }) => {
  test.setTimeout(65000);
  await enter(p, '100-clockwork', 'instant', false);
  await p.getByLabel('Inspect exact scores').click();
  await expect(p.getByText(/POWER ×[0-9]{40}/)).toBeVisible();
  await p.screenshot({ path: shot('inspect') });
  await enter(p, '2-clockwork', 'sequenced');
  const power = p.getByText('POWER', { exact: true }).first();
  await power.waitFor({ timeout: 23000 });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  await p.waitForTimeout(320);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(
      (b) => b.innerText.trim().toLowerCase() === 'skip',
    );
    if (!b) throw Error('Skip unavailable');
    b.click();
    b.click();
  });
  await expect(power).toHaveCount(0);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.reload();
  await p.getByRole('button', { name: /^Continue Free Play/ }).click();
  await expect(p.locator('.duel-field')).toBeVisible();
  await expect(p.locator('.duel-field')).not.toHaveAttribute('data-review-turn', '1');
});
