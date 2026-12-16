import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { characters, roster } from '../src/components/characters/portraits';

const gallery = '/character-gallery';
const capture = (page: Page, info: TestInfo, name: string) =>
  page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true });

test('Caravan assembly, the Collector’s loupe and the Enforcer approach in motion', async ({ browser, baseURL }, info) => {
  const viewport = { width: 960, height: 640 };
  const context = await browser.newContext({ baseURL, viewport, recordVideo: { dir: info.outputDir, size: viewport } });
  const page = await context.newPage();
  try {
    await page.goto(gallery + '#caravan');
    await expect(page.locator('.eye-arrival')).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'Idle', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(1500); // Hold the settled poses in the review recording.
    await page.getByRole('button', { name: 'Pleased', exact: true }).click();
    await page.waitForTimeout(450);
    await capture(page, info, 'caravan-pleased');
    await page.getByLabel('Switch preview').selectOption('collector');
    await page.getByRole('button', { name: 'Next line' }).click();
    await page.waitForTimeout(1500);
    await capture(page, info, 'collector-speaking');
    await page.getByLabel('Switch preview').selectOption('enforcer');
    const eyes = page.locator('.eye-arrival');
    await expect(eyes).toHaveCSS('animation-name', 'eye-approach');
    await page.waitForTimeout(1250);
    const distant = await eyes.boundingBox();
    await capture(page, info, 'enforcer-approach');
    await expect(page.getByRole('button', { name: 'Idle', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect((await eyes.boundingBox())!.width).toBeGreaterThan(distant!.width * 1.5);
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Exit', exact: true }).click();
    await expect(eyes).toHaveCSS('opacity', '0');
  } finally {
    await context.close();
  }
  await page.video()!.saveAs(info.outputPath('encounters.webm'));
});

test('a reviewer can open every portrait, compare their scales, and direct each performance', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(gallery);
  await expect(page.getByRole('heading', { name: 'Encounter gallery' })).toBeVisible();
  await expect(page.locator('.portrait-card')).toHaveCount(11);
  await capture(page, info, 'gallery');
  await page.getByRole('link', { name: 'Compare at same scale' }).click();
  const sizes = await page.locator('.portrait-card .character-art').evaluateAll(els => els.map(e => e.clientWidth));
  expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  await expect(page.locator('.reference-frame .hexer-eyes image')).toHaveCount(1);
  await capture(page, info, 'comparison');
  await page.getByRole('link', { name: /The Caravan/ }).click();
  for (const id of roster) {
    await page.getByLabel('Switch preview').selectOption(id);
    await expect(page.getByRole('heading', { name: characters[id][0], exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Idle', exact: true }).click();
    await page.mouse.move(0, 0);
    await expect(page.locator('.encounter-line')).toHaveCSS('opacity', '1');
    await capture(page, info, id);
    await page.getByRole('button', { name: 'Next line' }).click();
    await expect(page.locator('.encounter-line')).toHaveText(characters[id][3][1]);
    await expect(page.getByRole('button', { name: 'Speaking' })).toHaveAttribute('aria-pressed', 'true');
    if (id !== 'hexer') {
      for (const pose of ['Pleased', 'Displeased']) {
        await page.getByRole('button', { name: pose, exact: true }).click();
        await expect(page.locator('.character-art')).toHaveAttribute('data-pose', pose.toLowerCase());
      }
    }
    await page.getByRole('button', { name: 'Exit', exact: true }).click();
    await expect(page.locator('.eye-arrival').first()).toHaveCSS('opacity', '0');
    await page.getByRole('button', { name: 'Replay entrance' }).click();
    await expect(page.locator('.character-art')).toHaveAttribute('data-pose', 'entrance');
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Encounter gallery' })).toBeFocused();
});

for (const [width, height] of [[320, 640], [390, 844], [430, 932], [768, 1024], [1280, 800]]) {
  test('gallery, portraits and Caravan delivery fit at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(gallery);
    await expect(page.locator('.portrait-card')).toHaveCount(11);
    const fits = async () => expect(await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await fits();
    const lastPortrait = page.locator('a[href="#hexer"]');
    await page.mouse.wheel(0, 2400);
    await expect(lastPortrait).toBeInViewport();
    await page.locator('a[href="#caravan"].portrait-card').focus();
    await page.keyboard.press('Enter');
    for (const id of roster) {
      await page.getByLabel('Switch preview').selectOption(id);
      const art = page.locator('.character-art');
      await expect(art).toHaveAttribute('data-character', id);
      await fits();
      const bounds = await art.boundingBox();
      const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(heading!.y + 1);
      for (const pair of await art.locator('.eye-arrival').all()) {
        await expect(pair).toHaveCSS('animation-name', 'none');
        const box = await pair.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
      }
    }
    await page.getByLabel('Switch preview').selectOption('shipment');
    await expect(page.locator('.cargo-token[data-status="ready"]')).toHaveCount(3);
    await expect.poll(() => page.locator('.cargo-token canvas').evaluateAll(els => els.filter(el => {
      const canvas = el as HTMLCanvasElement;
      const ctx = canvas.getContext('2d');
      return ctx && ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((value, i) => i % 4 === 3 && value > 0);
    }).length)).toBe(3);
    await expect(page.getByText('2 × Live')).toBeVisible();
    await expect(page.getByText('1 × Heavy')).toBeVisible();
    await expect(page.getByText('1 × Fragile')).toBeVisible();
    await fits();
    await expect(page.getByText('Expected payment', { exact: true })).toBeVisible();
    await expect(page.getByText('80 Gold', { exact: true })).toBeVisible();
    await expect(page.getByText('Choose 1 of 3 Items')).toBeVisible();
    await capture(page, info, 'shipment-' + width);
    for (const [action, response] of [['Accept', 'Accepted'], ['Decline', 'Declined']]) {
      await page.getByRole('button', { name: action, exact: true }).click();
      await expect(page.getByRole('status')).toHaveText(response + ' in preview');
      await page.getByRole('button', { name: 'Reset offer' }).click();
    }
    await page.getByLabel('Switch preview').selectOption('shipment-high-risk');
    await expect(page.locator('.shipment-risk')).toContainText('Busting will fail this Quest.');
    await expect(page.getByText('Choose 2 of 3 Items')).toBeVisible();
    await expect(page.locator('.cargo-token[data-status="ready"]')).toHaveCount(3);
    await fits();
    if (width === 390 || width === 1280) await capture(page, info, 'high-risk-' + width);
    for (const [kind, base, upgraded] of [
      ['Live', 'first 3 Hands played each Round', 'first 6 Hands played each Round'],
      ['Heavy', 'Spend 1 Manual Reroll on this Die', 'Spend 2 Manual Rerolls on this Die'],
      ['Fragile', '5% chance to break when played in a Left Hand', '10% chance to break when played in a Left Hand'],
    ]) {
      const opener = page.getByRole('button', { name: 'Inspect ' + kind + ' Cargo Die' });
      await opener.click();
      const dialog = page.getByRole('dialog', { name: kind + ' Cargo Die', exact: true });
      await expect(dialog).toContainText(base);
      await dialog.getByLabel('Preview level').selectOption('2');
      await expect(dialog).toContainText(upgraded);
      await expect(dialog.locator('.cargo-token')).toHaveAttribute('data-status', 'ready');
      if (kind === 'Fragile') {
        await expect(dialog).toContainText('Safe to play in Right Hands.');
        await expect(dialog).toContainText('its 2 Fragile Cargo levels into 2 Basic levels');
        await expect(dialog).toContainText('Breaking fails an active Caravan delivery Quest.');
        for (const [label, definition] of [['Left Hand', 'Left Hand'], ['Right Hands', 'Right Section Hand']]) {
          await dialog.getByRole('button', { name: 'Explain ' + label, exact: true }).click();
          await expect(page.getByRole('dialog', { name: definition + ' definition', exact: true })).toBeVisible();
          await page.keyboard.press('Escape');
        }
        await dialog.getByRole('button', { name: 'Explain Basic', exact: true }).click();
        await expect(page.getByRole('dialog', { name: /Basic.*definition/i })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeVisible();
        if (width === 390) await capture(page, info, 'cargo-details');
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
      await expect(page).toHaveURL(/#shipment-high-risk$/);
    }
  });
}
