import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7d3a/',
  media = !!process.env.CAMP_MEDIA;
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
const base = '/map-lab?road=1&clean=1&chapter=5&';
const shot = async (p: Page, name: string) => {
  if (media) await p.screenshot({ path: root + 'screenshots/' + name + '.png' });
};
const go = async (p: Page, s: string) => {
  await p.goto(base + s);
  await p.locator('.road-review').waitFor({ timeout: 10000 });
};
const act = (p: Page, name: RegExp) => p.getByRole('button', { name }).first().click({ timeout: 9000 });
const arrived = (p: Page, n = 1) =>
  expect(p.locator('[data-location="' + n + '"][data-active=true]')).toHaveCount(1, { timeout: 12000 });
test('travel skip, refusal, acceptance, Instant and mandatory battle', async ({ page: p }) => {
  await go(p, 'event=quest');
  await act(p, /^skip$/i);
  await p.waitForTimeout(420);
  await act(p, /skip dialogue/i);
  await p.waitForTimeout(500);
  await act(p, /decline/i);
  await arrived(p);
  for (const [event, button] of [
    ['quest', /accept quest/i],
    ['merchant', /continue to camp/i],
    ['police', /^run$/i],
    ['failed', /^run$/i],
  ] as const) {
    await go(p, 'event=' + event + '&speed=instant');
    await act(p, button);
    if (event === 'failed') {
      await expect(p.getByText('THE POLICE', { exact: true }).first()).toBeVisible();
      await expect(p.locator('[data-travel]')).toHaveCount(0);
    } else await arrived(p);
  }
});
test('responsive stops, six segments and clean comparison', async ({ page: p }) => {
  await go(p, 'event=merchant&round=3&progress=50');
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    const box = (await p.locator('.atlas').boundingBox())!;
    expect(box.width).toBeGreaterThan(260);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await expect(p.locator('[data-sign]')).toHaveText('$!');
    await expect(p.locator('[data-segment]')).toHaveCount(3);
    await expect(p.locator('[data-location]')).toHaveCount(7);
    await shot(p, 'size-' + width);
  }
  await p.setViewportSize({ width: 320, height: 568 });
  await p.addStyleTag({ content: '.road-stage{font-size:22px!important}' });
  await expect(p.locator('.road-stage button')).toBeInViewport();
  await go(p, 'event=none&all=1&speed=accelerated');
  await arrived(p, 6);
  await expect(p.locator('[data-origin]')).toHaveCount(1);
  await expect(p.locator('[data-segment]')).toHaveCount(6);
});
test('repeat and clean up', async ({ page: p }) => {
  await p.goto('/map-lab?road=1&event=police&speed=accelerated');
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  for (let i = 0; i < 12; i++) {
    await p.getByText('Replay', { exact: true }).click();
    await act(p, /^skip$/i);
    await p.waitForTimeout(410);
    await act(p, /skip dialogue/i);
    await p.waitForTimeout(430);
    await act(p, /^run$/i);
    await arrived(p);
    if ([1, 6, 11].includes(i)) {
      await c.send('HeapProfiler.collectGarbage');
      console.log(
        i,
        await c.send('Memory.getDOMCounters'),
        (await c.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize'),
        await p.locator('svg *').count(),
      );
    }
  }
  await p.getByText('Replay', { exact: true }).click();
  await p.getByText('Pause', { exact: true }).click();
  await p.getByRole('slider').fill('50');
  await expect(p.locator('[data-sign]')).toHaveText('!!');
  await p.getByText('Resume', { exact: true }).click();
  await expect(p.locator('.road-stop')).toBeVisible();
});
test('review frames', async ({ page: p }) => {
  test.skip(!media);
  await p.setViewportSize({ width: 1610, height: 860 });
  const kingdoms = ['draconian', 'clockwork', 'hypnotized', 'corrupted', 'vassalized', 'feudal', 'militant'];
  const edges = [
    'Woodland',
    'Farmland',
    'Grassland',
    'Foothills',
    'Rocky wilderness',
    'Riverside',
    'Village',
  ];
  for (const [i, k] of kingdoms.entries()) {
    await go(p, 'compare=1&round=6&progress=100&kingdom=' + k + '&edge=' + edges[i] + '&seed=lantern-' + i);
    await shot(p, k);
  }
  await p.setViewportSize({ width: 430, height: 932 });
  for (const [key, params] of Object.entries({
    origin: 'chapter=1&progress=0',
    opening: 'chapter=1&progress=72',
    arrival: 'chapter=1&progress=100',
    short: 'seed=lantern-0&chapter=3&kingdom=draconian&round=3&event=merchant&progress=50',
    long: 'seed=lantern-8&chapter=11&kingdom=draconian&round=4&event=merchant&progress=50',
    grid: 'grid=1&round=6&progress=100',
    moderate: 'damage=2&round=6&progress=100',
    severe: 'damage=3&round=6&progress=100',
    reduced: 'reduced=1&event=police&progress=50',
  })) {
    await p.goto(base.replace('chapter=5&', '') + params);
    await p.locator('[data-origin]').waitFor();
    await shot(p, key);
  }
});
test('record journeys', async ({ browser, baseURL }) => {
  test.skip(!media);
  test.setTimeout(170000);
  mkdirSync(root + 'recordings', { recursive: true });
  const choice = { quest: /accept quest/i, merchant: /continue to camp/i, police: /^run$/i };
  for (const [name, params, stops] of [
    ['departure', 'chapter=1', []],
    ['chapter', 'all=1', []],
    ['quest', 'event=quest', ['quest']],
    ['merchant', 'round=3&event=merchant', ['merchant']],
    ['police', 'round=4&event=police', ['police']],
    ['mixed', 'event=mixed&all=1', ['quest', 'merchant', 'police']],
    ['accelerated', 'speed=accelerated&all=1', []],
    ['reduced', 'reduced=1&event=police', ['police']],
    ['landscape', 'all=1&damage=2', []],
  ] as const) {
    const size = name === 'landscape' ? { width: 844, height: 390 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage();
    await p.addInitScript(() => {
      const frames: number[] = [];
      Object.assign(window, { framesMs: frames });
      let prev = 0;
      function tick(t: number) {
        if (document.querySelector('[data-travel]')) {
          if (prev) frames.push(t - prev);
          prev = t;
        } else prev = 0;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    if (name === 'departure') await p.goto('/map-lab?road=1&clean=1&chapter=1');
    else await go(p, params);
    for (const s of stops) {
      await p.locator('[data-sign=' + s + ']').waitFor({ timeout: 9000 });
      if (name === s) {
        await p.waitForTimeout(160);
        await shot(p, s + '-sign');
      }
      await p.getByRole('button', { name: choice[s] }).first().waitFor({ timeout: 10000 });
      await p.waitForTimeout(1200);
      if (name === s) await shot(p, s + '-stop');
      await act(p, choice[s]);
      await p.locator('[data-travel]').waitFor({ timeout: 3000 });
      if (name === s) {
        await p.waitForTimeout(205);
        await shot(p, s + '-return');
      }
    }
    await arrived(p, params.includes('all=1') ? 6 : name === 'merchant' ? 3 : name === 'police' ? 4 : 1);
    await p.waitForTimeout(630);
    console.log(
      name,
      await p.evaluate(() => {
        const a = ((window as any).framesMs as number[]).sort((x, y) => x - y);
        return [a.length, a[Math.floor(a.length / 2)], a[Math.floor(a.length * 0.95)], a.at(-1)];
      }),
    );
    const v = p.video()!;
    await ctx.close();
    await v.saveAs(root + 'recordings/' + name + '.webm');
    await v.delete();
  }
});
