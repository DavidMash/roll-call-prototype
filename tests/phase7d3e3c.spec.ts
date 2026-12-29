import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-7d3e3c/';
for (const [id, build, speed] of [
  ['instant', 'strong', 'instant'],
  ['victory', 'strong', 'sequenced'],
  ['loss', '', 'sequenced'],
  ['landscape', 'medium', 'accelerated'],
  ['reduced', '', 'accelerated'],
]) {
  test('retaliation ' + id, async ({ browser, baseURL }) => {
    test.setTimeout(260000);
    const size = id === 'landscape' ? { width: 667, height: 375 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: id === 'reduced' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(16000);
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const shot = async (key: string) =>
      p.screenshot({ path: root + 'screenshots/' + id + '-' + key + '.png' });
    try {
      await p.goto(
        '/camp-review?revenge=greedy&case=seed52&results&reset&pilot&build=' + build + '&speed=' + speed,
      );
      const btn = (name: RegExp) => p.getByRole('button', { name }).first();
      await btn(/^Continue Free Play/).click();
      await btn(/^CONTINUE →/).click();
      await btn(/Settle Quest/i).waitFor();
      await shot('settle');
      await btn(/Settle Quest/i).click();
      if (speed !== 'instant') {
        await p.waitForTimeout(360);
        await shot('farewell');
      }
      await p.getByTestId('shop-progression-action').click();
      if (speed !== 'instant' && id !== 'reduced') {
        await p.locator('.encounter-intro[data-beat=identity]').waitFor();
        await p.waitForTimeout(speed === 'accelerated' ? 380 : 770);
        await shot('intro');
      }
      await p.locator('.duel-field').waitFor();
      await shot('battle');
      if (id === 'victory' || id === 'loss') {
        await p.locator('[data-testid=currency-transfer-layer] > *').first().waitFor({ timeout: 80000 });
        await p.waitForTimeout(125);
        await shot('wallet');
        if (id === 'victory') {
          await p.locator('[data-source=restitution]').first().waitFor({ timeout: 85000 });
          await p.waitForTimeout(100);
          await shot('refund');
        }
      }
      await p.locator('.outcome-continue').waitFor({ timeout: 175000 });
      await p.waitForTimeout(700);
      await shot('resolution');
      await expect(p.locator('.battle-finish')).toContainText('THE HEXER');
      if (id === 'victory' || id === 'instant')
        await expect(p.locator('.battle-finish')).toContainText('2 Gold stolen · 2 returned');
      if (id === 'loss')
        await expect(p.locator('.battle-finish')).toContainText('2 Gold stolen · 0 returned');
      console.log(id, (await p.locator('.battle-finish').innerText()).slice(0, 170));
      await p.locator('.outcome-continue').click();
      await btn(/^Begin Battle/i).waitFor();
      await shot('guardian');
      expect(errors).toEqual([]);
    } catch (e) {
      console.log(errors, (await p.locator('body').innerText()).slice(-480));
      await shot('error');
      throw e;
    } finally {
      await ctx.close();
      await p.video()!.saveAs(root + 'recordings/' + id + '.webm');
    }
  });
}

const viewports = [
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
test('responsive inspection and interrupted playback', async ({ page: p }) => {
  test.setTimeout(110000);
  p.setDefaultTimeout(12000);
  const button = (name: RegExp) => p.getByRole('button', { name }).first();
  await p.goto('/camp-review?reset&revenge=greedy&case=seed68&speed=instant');
  await button(/^Continue Free Play/).click();
  await button(/Settle Quest/i).click();
  await p.getByTestId('shop-progression-action').click();
  await button(/View Hexer board/).click();
  const die = p.locator('.duel-board.opponent:not(.away) [data-die-id="3"] .die-face-details');
  await die.waitFor();
  for (const [width, height] of viewports) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(210);
    for (const control of [die, button(/View your board/), p.getByTestId('stat-gold').first()]) {
      await expect(control).toBeInViewport();
      const rect = (await control.boundingBox())!;
      expect(rect.x).toBeGreaterThanOrEqual(-1);
      expect(rect.y + rect.height).toBeLessThanOrEqual(height + 1);
    }
    if ([320, 667, 1280].includes(width))
      await p.screenshot({ path: root + 'screenshots/roster-' + width + '.png' });
  }
  await die.click();
  await expect(p.getByText(/takes up to 5 Gold/)).toBeVisible();
  await p.waitForTimeout(350);
  await p.screenshot({ path: root + 'screenshots/inspection.png' });
  await p.reload();
  await button(/^Continue Free Play/).click();
  await expect(button(/View Hexer board/)).toBeVisible();
  await expect(p.locator('.encounter-intro')).toHaveCount(0);
});
test('Guardian owns the retry', async ({ browser, baseURL }) => {
  test.setTimeout(100000);
  const size = { width: 390, height: 844 };
  const ctx = await browser.newContext({ baseURL, viewport: size, recordVideo: { dir: root + 'raw', size } });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  const btn = (name: RegExp) => p.getByRole('button', { name }).first();
  try {
    await p.goto('/camp-review?reset&revenge=greedy&case=seed52&speed=instant&pilot');
    await btn(/^Continue Free Play/).click();
    await btn(/Settle Quest/i).click();
    await p.getByTestId('shop-progression-action').click();
    const end = p.locator('.outcome-continue');
    await end.waitFor();
    await expect(p.locator('.battle-finish')).toContainText('2 Gold stolen · 0 returned');
    await p.waitForTimeout(800);
    await end.click();
    await btn(/Begin Battle/i).click();
    await end.waitFor({ timeout: 38000 });
    await p.waitForTimeout(850);
    await end.click();
    await btn(/RETRY ROUND/i).waitFor();
    await p.screenshot({ path: root + 'screenshots/retry.png' });
    await btn(/RETRY ROUND/i).click();
    await p.waitForTimeout(1300);
    await expect(btn(/View Hexer board/)).toHaveCount(0);
  } catch (e) {
    console.log((await p.locator('body').innerText()).slice(-500));
    throw e;
  } finally {
    await ctx.close();
    await p.video()!.saveAs(root + 'recordings/retry.webm');
  }
});

test('reload at both committed wallet transitions', async ({ page: p }) => {
  test.setTimeout(115000);
  p.setDefaultTimeout(18000);
  await p.setViewportSize({ width: 375, height: 667 });
  const btn = (name: RegExp) => p.getByRole('button', { name }).first();
  const go = () => btn(/^Continue Free Play/).click();
  await p.goto('/camp-review?revenge=greedy&case=seed52&reset&pilot&build=strong&speed=accelerated');
  await go();
  await btn(/Settle Quest/i).click();
  await p.getByTestId('shop-progression-action').click();
  await p.locator('.encounter-intro button').click();
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !!document.querySelector('[data-source=theft]'), undefined, {
    timeout: 45000,
  });
  await p.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForTimeout(380);
  await p.reload();
  await go();
  await expect(p.getByTestId('stat-gold').first()).toContainText('78');
  await expect(p.locator('.encounter-intro')).toHaveCount(0);
  await p.waitForFunction(() => !!document.querySelector('[data-source=restitution]'), undefined, {
    timeout: 45000,
  });
  await p.waitForTimeout(180);
  await p.reload();
  await go();
  await expect(p.locator('body')).toContainText(/HEXER.*VICTORY/i);
  await btn(/^Continue$/i).click();
  await btn(/Begin Battle/i).waitFor();
  await expect(p.locator('body')).not.toContainText('2 Gold stolen');
});

test('Hunter punctuation survives the rendered dialogue surface', async ({ page }) => {
  await page.goto('/favor-review?id=hunter&scene=repeat&take=2');
  await expect(page.locator('.encounter-line')).toContainText('Wind’s in our favor.');
  await page.screenshot({ path: root + 'screenshots/hunter-utf8.png' });
});
