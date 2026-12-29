import { test, expect } from '@playwright/test';
import { cards } from '../src/dev/hexLab/catalog';
const root = 'artifacts/phase-7d3e3a/';
const url = 'http://127.0.0.1:5174/hex-lab?sheet&';
test('inspect card gallery and responsive boards', async ({ page: p }) => {
  p.on('pageerror', (e) => {
    throw e;
  });
  await p.setViewportSize({ width: 412, height: 840 });
  for (const card of Object.keys(cards)) {
    await p.goto(url + 'skip&model=Card&card=' + card);
    await expect(p.locator('aside')).toContainText(cards[card].note);
    await p.screenshot({ path: root + 'screenshots/' + card + '.png' });
  }
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 375],
    [844, 390],
    [768, 1024],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(url + 'skip&model=D&curse=greedy');
    await p.locator('#enemy1').click();
    await expect(p.locator('aside')).toContainText('Brittle');
    expect(await p.locator('.hx').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await p.goto(url + 'speed=Instant&auto&model=Recovery');
  await expect(p.locator('.hx p')).toContainText(' / comparison', { timeout: 5000 });
});
test('funding and terminal refund', async ({ page: p }) => {
  await p.setViewportSize({ width: 412, height: 840 });
  await p.goto(url + 'skip&model=Greedy&auto&fund=G3&build=forged&speed=Accelerated');
  await p.locator('.currency-particle').first().waitFor({ timeout: 12000 });
  await p.screenshot({ path: root + 'screenshots/debit.png' });
  await expect(p.locator('.hx p')).toContainText('VICTORY', { timeout: 20000 });
  await expect(p.getByTestId('stat-gold')).toHaveText('20 GOLD');
  await expect(p.locator('.hx p')).toContainText('Returned 12');
  await p.screenshot({ path: root + 'screenshots/victory.png' });
});

test('record uninterrupted Standard examples', async ({ browser }) => {
  test.skip(!process.env.HEX, 'Local review capture');
  test.setTimeout(160000);
  const viewport = { width: 430, height: 900 };
  for (const [name, params] of [
    ['hybrid', 'model=E&seed=ash5-1&gold=1'],
    ['refund', 'skip&model=Greedy&fund=G3&build=forged'],
    ['nine', 'skip&model=Card&card=crown'],
    ['glass', 'skip&model=Card&card=glass'],
  ]) {
    const c = await browser.newContext({ viewport, recordVideo: { dir: root + 'raw', size: viewport } });
    const page = await c.newPage();
    try {
      await page.goto(url + 'auto&' + params);
      if (name === 'hybrid') {
        await page.locator('[data-beat=identity]').waitFor();
        await page.waitForTimeout(400);
        await page.screenshot({ path: root + 'screenshots/reveal.png' });
      }
      await expect(page.locator('.hx p')).toContainText(/VICTORY|DEFEAT/, { timeout: 55000 });
      await page.waitForTimeout(2100);
    } finally {
      await c.close();
    }
    await page.video()!.saveAs(root + 'recordings/' + name + '.webm');
  }
});
test('reduced motion settles without particles and manual play is distinct', async ({ page: p }) => {
  await p.goto(url + 'skip&still&model=Greedy&fund=G4&gold=1&speed=Accelerated');
  await p.locator('summary').first().click();
  await p.locator('details button').first().click();
  await expect(p.locator('header')).toContainText('TURN 2');
  await p.getByText('Auto play').click();
  await expect(p.locator('.hx p')).toContainText('Taken 1', { timeout: 18000 });
  await expect(p.locator('.currency-particle')).toHaveCount(0);
});
