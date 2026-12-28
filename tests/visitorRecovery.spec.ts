import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7d3e2/screenshots/';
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
const button = (p: Page, name: RegExp) => p.getByRole('button', { name }).first();
const resume = (p: Page) => button(p, /^Continue Free Play/).click({ timeout: 16000 });
const snap = async (p: Page, key: string, wait = 200) => {
  await p.waitForTimeout(wait);
  await p.screenshot({ path: root + key + '.png' });
};
const start = '/camp-review?reset&pockets&assignment=caravan&leg=2&scene=';
test('Settlement across twelve viewports and enlarged type', async ({ page: p }) => {
  await p.goto(start + 'full&speed=instant');
  await resume(p);
  await p.locator('.camp-settlement').waitFor();
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.evaluate(
      (w) => (document.documentElement.style.fontSize = w === 320 || w === 667 ? '125%' : '100%'),
      width,
    );
    const btn = button(p, /Hand over all Cargo/i);
    await btn.scrollIntoViewIfNeeded();
    await expect(btn).toBeInViewport({ ratio: 0.95 });
    await expect(p.getByTestId('stat-gold')).toBeInViewport();
    expect(
      await p.locator('.main-content').evaluate((el) => el.scrollWidth - el.clientWidth),
      String(width),
    ).toBeLessThanOrEqual(2);
    if ([320, 667, 768, 1280].includes(width)) await snap(p, 'controls-' + width);
  }
  await expect(p.locator('.visitor-film')).toHaveCount(0);
});
test('Watcher and severe spark comparisons', async ({ page: p }) => {
  test.setTimeout(50000);
  for (const [width, height] of [
    [390, 844],
    [667, 375],
    [844, 390],
    [932, 430],
  ]) {
    await p.setViewportSize({ width, height });
    for (const mode of ['original', 'current']) {
      await p.goto(
        '/camp-lab?view=Visitors&visitor=caravan&side=' +
          (width === 390 ? 'Left' : 'Right') +
          '&heat=3&clean=1&pause=1&at=' +
          (width === 390 ? 1340 : 2480) +
          '&' +
          mode,
      );
      await p.locator('.visitor-film').waitFor();
      await snap(p, mode + '-' + width, 380);
    }
  }
});
test('Reload across decisions, transfer, receipt and inventory', async ({ page: p }) => {
  test.setTimeout(90000);
  const reload = async () => {
    await p.waitForTimeout(110);
    await p.reload();
    await resume(p);
  };
  await p.goto(start + 'forged&results&speed=sequenced');
  await resume(p);
  await p.getByTestId('round-summary').waitFor();
  await reload();
  await button(p, /^CONTINUE →/).click();
  const film = p.locator('.visitor-film');
  for (const ms of [100, 900, 2100, 3690, 4210]) {
    await film.waitFor();
    await p.waitForFunction(
      (n) => Number(document.querySelector('.visitor-film')?.getAttribute('data-ms')) >= n,
      ms,
    );
    await reload();
  }
  await film.waitFor();
  const session = await p.context().newCDPSession(p);
  await session.send('Page.setWebLifecycleState', { state: 'frozen' });
  await p.waitForTimeout(280);
  await session.send('Page.setWebLifecycleState', { state: 'active' });
  await p.setViewportSize({ width: 390, height: 844 });
  await film.locator('button').focus();
  await p.keyboard.down('Enter');
  await p.keyboard.down('Enter');
  await p.keyboard.up('Enter');
  await button(p, /Hand over all Cargo/i).click();
  const confirm = button(p, /Confirm handover/i);
  await confirm.waitFor();
  await reload();
  await confirm.waitFor();
  await expect(film).toHaveCount(0);
  await snap(p, 'restored-warning');
  await confirm.click();
  await p.locator('.currency-particle[data-source=quest]').first().waitFor({ state: 'attached' });
  await reload();
  const take = button(p, /^TAKE$/);
  await take.waitFor();
  await expect(p.getByTestId('stat-gold')).toContainText('88');
  await expect(p.locator('[data-quest-payment]')).toHaveCount(0);
  await reload();
  await take.waitFor();
  await snap(p, 'restored-receipt');
  await take.click();
  await p.getByTestId('first-item-flight').waitFor({ state: 'attached' });
  await snap(p, 'first-item', 90);
  const camp = p.getByTestId('shop-progression-action');
  await camp.waitFor();
  await reload();
  await camp.waitFor();
  await expect(p.getByTestId('header-item-inventory')).toHaveAttribute('aria-label', /^1 of/);
  await expect(p.getByTestId('stat-gold')).toContainText('88');
  await expect(film).toHaveCount(0);
  await camp.click();
  await p.getByTestId('trial-arrival').waitFor({ timeout: 14000 });
  await reload();
  await p.getByTestId('trial-arrival').waitFor({ timeout: 14000 });
});
test('touch Skip never settles, spends or claims', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 360, height: 800 } });
  try {
    const p = await ctx.newPage();
    await p.goto(start + 'full&speed=sequenced');
    await resume(p);
    const skip = p.locator('.visitor-film button');
    const box = (await skip.boundingBox())!;
    await skip.tap();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await button(p, /Hand over all Cargo/i).click();
    await button(p, /Confirm handover/i).click();
    await p.locator('.camp-farewell button').tap();
    await button(p, /^TAKE$/).waitFor();
    await expect(p.getByTestId('stat-gold')).toContainText('88');
    await expect(p.getByTestId('header-item-inventory')).toHaveCount(0);
  } finally {
    await ctx.close();
  }
});

test('fresh Chromium rendering controls', async ({ playwright, baseURL }) => {
  test.setTimeout(75000);
  // Differential measurements only. None of these altered surfaces are used for art review.
  for (const [name, css] of Object.entries({
    noFilters: '.visitor-film *{filter:none!important;text-shadow:none!important;box-shadow:none!important}',
    noPortrait: '.visitor-stage{display:none!important}',
    noClearing: '.visitor-film .clearing{display:none!important}',
    noCanvas: '.visitor-film canvas{display:none!important}',
    noArtwork: '.visitor-film svg,.visitor-stage{display:none!important}',
    software: '',
  })) {
    const browser = await playwright.chromium.launch({ args: name === 'software' ? ['--disable-gpu'] : [] });
    try {
      const p = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } });
      await p.addInitScript((css) => {
        const observer = new MutationObserver(() => {
          if (!document.head) return;
          observer.disconnect();
          const style = document.createElement('style');
          style.textContent = css;
          document.head.append(style);
        });
        observer.observe(document, { childList: true, subtree: true });
        let last = 0;
        const samples: number[] = [];
        Object.assign(window, { samples });
        function check(now: number) {
          if (document.querySelector('.visitor-film')) {
            if (last) samples.push(now - last);
            last = now;
          }
          if (samples.length < 65) requestAnimationFrame(check);
        }
        requestAnimationFrame(check);
      }, css);
      await p.goto('/camp-lab?view=Visitors&clean=1&visitor=caravan');
      await p.waitForFunction(() => (window as any).samples.length >= 65, undefined, { timeout: 6000 });
      console.log('CONTROL', name, await p.evaluate(() => Math.max(...(window as any).samples)));
    } finally {
      await browser.close();
    }
  }
});

for (const route of ['police', 'merchant', 'enforcer', 'removal', 'retry', 'historical'])
  test('final road ' + route, async ({ page: p }) => {
    const spot =
      route === 'retry'
        ? start.replace('caravan', 'pilgrim') + 'retry'
        : route === 'removal'
          ? start.replace('caravan', 'hexer') + 'full'
          : route === 'enforcer'
            ? start.replace('caravan', 'cartel') + 'full'
            : route === 'historical'
              ? start.replace('pockets&', '') + 'full'
              : start + route;
    await p.goto(spot + '&speed=instant');
    await resume(p);
    const camp = p.getByTestId('shop-progression-action');
    if (route === 'retry') {
      await camp.waitFor();
      await expect(p.locator('.camp-settlement,.quest-receipt')).toHaveCount(0);
      return;
    }
    if (route === 'historical') {
      await button(p, /Hand over all Cargo/i).waitFor();
      await expect(p.locator('.camp-settlement')).toHaveCount(0);
      return;
    }
    if (route === 'enforcer') {
      await button(p, /Refuse delivery/i).click();
      await button(p, /Confirm refusal/i).click();
    } else {
      if (route === 'removal') await button(p, /Settle Quest/i).click();
      else {
        await button(p, /Hand over all Cargo/i).click();
        await button(p, /Confirm handover/i).click();
      }
      await button(p, /^TAKE$/).click();
    }
    await camp.waitFor();
    if (route === 'removal') {
      await p.getByTestId('shop-stage-shop').click();
      const remove = button(p, /^REMOVE for/i);
      await remove.click();
      await p.getByTestId('confirm-die-disposal').click();
      await expect(remove).toHaveCount(0);
      await p.reload();
      await resume(p);
      await camp.waitFor();
      await expect(p.locator('.quest-receipt,.camp-settlement')).toHaveCount(0);
      return;
    }
    await camp.click();
    const target =
      route === 'police'
        ? button(p, /^Run$/)
        : route === 'merchant'
          ? p.locator('.merch-buy').first()
          : p.locator('.duel-head').first();
    await target.waitFor({ timeout: 12000 });
    await expect(p.getByTestId('trial-arrival')).toHaveCount(0);
    await snap(p, 'road-' + route);
  });
