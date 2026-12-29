import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-7d3e3b/';
const before = !!process.env.FAVOR_BEFORE;
test('Camp width and missing goods', async ({ page: p }) => {
  p.setDefaultTimeout(10000);
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto('/camp-review?pockets&reset&results&leg=2&assignment=cartel&scene=fail&speed=instant');
  const btn = (name: RegExp) => p.getByRole('button', { name }).first();
  await btn(/^Continue Free Play/).click();
  await btn(/^CONTINUE →/).click();
  await p.locator('.camp-settlement').waitFor();
  const shot = async (n: string) => {
    await p.waitForTimeout(450);
    await p.screenshot({ path: root + 'screenshots/' + (before ? 'before-' : 'after-') + n + '.png' });
  };
  await shot('loss');
  if (!before) await expect(btn(/Select all|Refuse delivery|Confirm delivery/)).toHaveCount(0);
  await btn(/Report loss/).click();
  if (before) await btn(/Confirm delivery/).click();
  await p.getByTestId('shop-progression-action').waitFor();
  await shot('camp');
  if (before) return;
  for (const [width, height] of [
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
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate((w) => (document.documentElement.style.fontSize = w === 360 ? '120%' : ''), width);
    await p.waitForTimeout(135);
    const tabs = p.locator('.shop-stage-tabs [role=tab]');
    await expect(tabs).toHaveCount(4);
    expect(
      await tabs.evaluateAll((nodes) =>
        nodes.every(
          (n) => n.scrollWidth <= n.clientWidth + 1 && n.getBoundingClientRect().right <= innerWidth,
        ),
      ),
      String(width),
    ).toBe(true);
    const badge = p.getByTestId('shop-encounter-badge');
    await expect(badge).toBeVisible();
    if ([360, 667, 1280].includes(width)) await shot(String(width));
  }
  await p.getByTestId('shop-encounter-badge').click();
  await expect(p.getByRole('dialog').getByRole('heading', { name: 'The Royal Decree' })).toBeVisible();
});

test('review changes speaker, trust and outcome without a save', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('/favor-review');
  for (const [id, mood, scene] of [
    ['caravan', 'friendly', 'repeat'],
    ['caravan', 'unfriendly', 'repeat'],
    ['hunter', 'neutral', 'exceptional'],
    ['hexer', 'unfriendly', 'pending'],
  ]) {
    await p.getByLabel('Presenter').selectOption(id);
    await p.getByLabel('Relationship').selectOption(mood);
    await p.getByLabel('Context').selectOption(scene);
    await expect(p.locator('.encounter-line')).toBeVisible();
    await p.waitForTimeout(475);
    await p.screenshot({ path: root + 'screenshots/' + id + '-' + mood + '.png', fullPage: true });
  }
});
for (const key of [
  'cartel-sold',
  'cartel-seized',
  'cartel-surrendered',
  'cartel-partial',
  'cartel-fail',
  'cartel-refuse',
  'cartel-full',
  'hunter-full',
  'hunter-fail',
  'caravan-full',
  'caravan-partial',
  'collector-full',
  'pilgrim-full',
  'pilgrim-fail',
  'hexer-full',
  'hexer-fail',
  'hexer-repeat',
]) {
  test('visit ' + key, async ({ browser, baseURL }) => {
    const [id, scene] = key.split('-'),
      size = { width: 390, height: 844 };
    const film = ['cartel-fail', 'cartel-refuse', 'pilgrim-full'].includes(key);
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      ...(film && process.env.VISIT_MEDIA ? { recordVideo: { dir: root + 'raw', size } } : {}),
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    const btn = (name: RegExp) => p.getByRole('button', { name }).first();
    const shot = async (n: string) => {
      await p.waitForTimeout(550);
      await p.screenshot({ path: root + 'screenshots/' + n + '.png' });
    };
    try {
      await p.goto(
        '/camp-review?pockets&reset&results&leg=2&assignment=' +
          id +
          '&scene=' +
          (scene === 'refuse' ? 'full' : scene === 'repeat' ? 'fail' : scene) +
          '&mood=' +
          (scene === 'repeat' ? 'unfriendly' : key === 'cartel-fail' ? 'wary' : 'neutral') +
          '&speed=' +
          (film ? 'sequenced' : 'instant'),
      );
      await btn(/^Continue Free Play/).click();
      await btn(/^CONTINUE →/).click();
      await p.locator('.camp-settlement').waitFor();
      if (id === 'collector')
        await p.locator('.collection-slot[data-qualifies=true] .collection-slot-main').first().click();
      if (scene === 'refuse') await btn(/Refuse delivery/i).click();
      await expect(p.locator('.camp-settlement .encounter-line')).toBeVisible();
      await shot(key);
      if (key === 'cartel-partial') {
        await btn(/Review delivery/i).click();
        const line = await p.locator('.encounter-line').innerText();
        await p.reload();
        await btn(/^Continue Free Play/).click();
        await expect(p.locator('.encounter-line')).toHaveText(line);
        await btn(/Confirm delivery/i).click();
        await p.getByTestId('shop-progression-action').waitFor();
      }
      if (film) {
        await btn(/Report loss|Confirm refusal|Settle Quest/i).click();
        if (id === 'cartel') {
          await p.getByText("We'll send someone to collect.", { exact: true }).waitFor();
          await shot(key + '-debt');
          await p.getByTestId('shop-progression-action').waitFor();
          await p.waitForTimeout(1400);
          await p.getByTestId('shop-progression-action').click();
          await expect(p.getByText('THE ENFORCER', { exact: true }).first()).toBeVisible({ timeout: 12000 });
          await p.waitForTimeout(4800);
          await shot(key + '-road');
        } else {
          await btn(/^TAKE$/).waitFor();
          await shot('promise');
        }
      }
    } finally {
      await ctx.close();
      await p.video()?.saveAs(root + 'recordings/' + key + '.webm');
    }
  });
}
for (const stop of ['trainer', 'dealer', 'before', 'full', 'wealth']) {
  test('services ' + stop, async ({ page: p }) => {
    p.setDefaultTimeout(9000);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.goto(
      '/camp-review?pockets&reset&speed=instant&' +
        (stop === 'wealth' ? 'assignment=caravan&leg=3&scene=wealth' : 'stop=' + stop),
    );
    await p.getByRole('button', { name: /^Continue Free Play/ }).click();
    const go = p.getByRole('button', { name: /^Continue$/i }).first();
    await p.waitForTimeout(500);
    if (await go.isVisible()) await go.click();
    await p.getByTestId('shop-progression-action').waitFor();
    await p.waitForTimeout(450);
    await p.screenshot({ path: root + 'screenshots/service-' + stop + '.png' });
    await expect(p.locator('.shop-stage-tabs [role=tab]')).toHaveCount(
      ({ trainer: 0, dealer: 2, before: 3, full: 4, wealth: 4 } as Record<string, number>)[stop],
    );
  });
}

test('developed Camp with large balances and populated inventory', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto('/camp-review?pockets&reset&demo=ally&speed=instant');
  await p.getByRole('button', { name: /^Continue Free Play/ }).click();
  await expect(p.locator('.shop-stage-tabs [role=tab]')).toHaveCount(4);
  await p.waitForTimeout(550);
  await p.screenshot({ path: root + 'screenshots/developed.png' });
});
test('skip a visitor and resume a pending refusal without replaying the threat', async ({ page: p }) => {
  p.setDefaultTimeout(9000);
  const btn = (name: RegExp) => p.getByRole('button', { name }).first();
  await p.goto(
    '/camp-review?pockets&reset&results&leg=2&assignment=cartel&scene=full&mood=friendly&speed=sequenced',
  );
  await btn(/^Continue Free Play/).click();
  await btn(/^CONTINUE →/).click();
  await p.locator('.visitor-film').waitFor();
  await btn(/^skip$/i).click();
  await p.locator('.camp-settlement').waitFor();
  await p.waitForTimeout(650);
  await btn(/Refuse delivery/i).click();
  await expect(p.locator('.encounter-line')).toHaveText('We trusted you with that.');
  await p.waitForTimeout(500);
  await p.reload();
  await btn(/^Continue Free Play/).click();
  await expect(p.locator('.encounter-line')).toHaveText('We trusted you with that.');
  await btn(/Confirm refusal/i).click();
  await p.getByTestId('shop-progression-action').waitFor();
  await expect(p.getByText("We'll send someone to collect.")).toHaveCount(0);
});
