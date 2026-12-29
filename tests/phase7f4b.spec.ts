import { chromium, test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = 'artifacts/phase-7f4d/';
const phone = { width: 390, height: 844 },
  wide = { width: 844, height: 390 };
const path = (id = 'new', level = 0, speed = 'sequenced') =>
  '/camp-review?identity=' +
  id +
  '&level=' +
  level +
  '&reset&pilot&speed=' +
  speed +
  (id === 'new' ? '&seed=coal-8' : '&art=integrated');
const start = async (p: Page) =>
  p.getByRole('button', { name: 'FREE PLAY', exact: true }).click({ timeout: 15000 });
const resume = async (p: Page) =>
  p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 15000 });
async function shot(p: Page, name: string, n = 0) {
  await p.waitForTimeout(n);
  await p.screenshot({ path: root + 'shots/' + name + '.png' });
}
async function init(p: Page) {
  p.setDefaultTimeout(13500);
  await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  p.on('pageerror', (e) => console.log('ERROR', e.message));
}
test('fresh campaign through departure and reload', async ({ page: p }) => {
  test.setTimeout(50000);
  await init(p);
  await p.setViewportSize(phone);
  await p.goto(path());
  await shot(p, 'home', 780);
  await start(p);
  await expect(p.locator('.fire-title')).toBeVisible();
  await shot(p, 'flight', 1250);
  await shot(p, 'title', 870);
  expect(await p.locator('[data-object=book]').evaluate((el) => getComputedStyle(el).filter)).toBe('none');
  await expect(p.locator('.landing-inferno span svg')).toHaveCount(7);
  await expect(p.locator('[data-object=sack][style] path')).toHaveCount(3);
  await p.getByTestId('run-map-track').waitFor();
  await shot(p, 'map', 400);
  expect(
    await p
      .locator('g.terrain')
      .first()
      .evaluate((el) => getComputedStyle(el).filter),
  ).toBe('none');
  await expect(p.locator('g.terrain > path[d]')).toHaveCount(15);
  await expect(p.locator('[data-feature]')).toHaveCount(15);
  await p.getByTestId('play-action').waitFor();
  await shot(p, 'play', 900);
  await p.reload();
  await resume(p);
  await p.getByTestId('play-action').waitFor();
  await expect(p.locator('.prologue')).toHaveCount(0);
});
test('matching geometry', async ({ page: p }) => {
  test.setTimeout(45000);
  for (const variant of ['classic', 'tall']) {
    for (const size of [phone, wide]) {
      await p.setViewportSize(size);
      await p.goto('/pixel-lab?clean=1&capture=1&ms=2380&letters=' + variant);
      await p.locator('.px-title').waitFor();
      await shot(p, variant + size.width, 300);
    }
    await p.setViewportSize({ width: 390, height: 390 });
    for (const scene of ['village', 'peaks', 'white']) {
      await p.goto(
        '/pixel-lab?clean=1&capture=1&scene=map&seed=lantern-8&ms=930&outlines=' +
          (variant === 'classic' ? 'baseline' : 'refined') +
          '&kingdom=draconian&' +
          (scene === 'white'
            ? 'leg=conquest&damage=333333&heat=3&hue=white'
            : 'leg=6&damage=000000&edge=' + (scene === 'peaks' ? 'Foothills' : 'Village')),
      );
      await p.locator('[data-feature]').first().waitFor();
      await shot(p, variant + scene, 300);
    }
  }
});
const checkpoint = (id: string, level = 0) =>
  id === 'smith' || id === 'opening'
    ? '/camp-review?reset&art=integrated&speed=sequenced&stop=' + (id === 'smith' ? 'smith' : 'inferno')
    : ['pilgrim', 'caravan'].includes(id)
      ? '/camp-review?pockets&reset&results&leg=2&assignment=' +
        id +
        '&scene=full&art=integrated&speed=sequenced'
      : id === 'power'
        ? '/camp-review?powerBattle=5-draconian-ally&reset&speed=sequenced&pilot'
        : path(id, level, id === 'peace' ? 'accelerated' : 'sequenced');
const scenes = [
  'new',
  'wide',
  'reduced',
  'instant',
  'receipt',
  'dealer',
  'smith',
  'opening',
  'peace',
  'camp',
  'caravan',
  'pilgrim',
  'power',
  'road',
  'win',
  'meter',
  'severe',
];
for (const id of scenes)
  test('capture ' + id, async ({ browser, baseURL }) => {
    test.setTimeout(72000);
    mkdirSync(root + 'takes', { recursive: true });
    const viewport = id === 'wide' ? wide : phone;
    const c = await browser.newContext({
      baseURL,
      viewport,
      reducedMotion: id === 'reduced' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size: viewport },
    });
    const p = await c.newPage(),
      v = p.video()!;
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    try {
      await init(p);
      if (['new', 'wide', 'reduced', 'instant'].includes(id)) {
        await p.goto(path('new', 0, id === 'instant' ? 'instant' : 'sequenced'));
        await p.locator('.landing-screen').waitFor();
        await p.waitForTimeout(950);
        await start(p);
        if (id !== 'instant') {
          await p.locator('.fire-title').waitFor();
          await shot(p, id + '-moving', 1230);
          const logo = p.locator('.fire-title .landing-inferno span');
          await expect(logo).toHaveCount(7);
          expect(
            await logo.first().evaluate((el) => getComputedStyle(el).getPropertyValue('--id-letter')),
          ).toBeTruthy();
          await shot(p, id + '-hold', 1010);
          if (id !== 'reduced') {
            await p.getByTestId('run-map-track').waitFor();
            await shot(p, id + '-depart', 160);
          }
        }
        await p.getByTestId('play-action').waitFor();
        await shot(p, id + '-round', 1400);
      } else {
        await p.goto(checkpoint(id, id === 'win' ? 4 : id === 'meter' ? 3 : 2));
        await resume(p);
        if (['receipt', 'caravan', 'pilgrim'].includes(id)) {
          await p.getByTestId('round-summary').waitFor();
          await shot(p, id + '-results', 500);
          await p.getByText('CONTINUE →', { exact: true }).click();
        }
        if (['receipt', 'dealer', 'smith', 'opening', 'camp', 'severe'].includes(id)) {
          await p.locator('.camp-film').waitFor();
          if (id === 'receipt' || id === 'dealer')
            await expect(p.locator('.camp-film [data-rise]').first()).toBeAttached();
          await shot(p, id + '-camp', id === 'camp' || id === 'severe' ? 560 : 1660);
          if (id !== 'camp' && id !== 'severe') {
            await p.locator('.camp-film').getByRole('button', { name: 'CONTINUE' }).waitFor();
            await shot(p, id + '-ready', 480);
          } else await p.getByTestId('shop-progression-action').waitFor();
        } else if (['caravan', 'pilgrim'].includes(id)) {
          await p.locator('.visitor-film').waitFor();
          await shot(p, id + '-approach', 2710);
          await p.locator('.camp-settlement').waitFor();
          await shot(p, id + '-settlement', 560);
        } else if (id === 'power') {
          await p.locator('.turn-band .character-art:visible').first().waitFor();
          await shot(p, 'turn', 235);
          const box = p.locator('.score-box-inferno').filter({ hasText: 'POWER' }).first();
          await box.waitFor({ timeout: 32000 });
          expect(await box.evaluate((el) => getComputedStyle(el).filter)).not.toContain('grid');
          await shot(p, 'power');
        } else if (id === 'road') {
          await p.getByTestId('shop-progression-action').click();
          await p.getByTestId('run-map-track').waitFor();
          await shot(p, 'road', 650);
        } else if (id === 'win' || id === 'peace') {
          await p.locator('.resolution-film[data-phase=ready] footer button').click({ timeout: 56000 });
          const a = p.locator('.cq-action');
          await a.waitFor({ timeout: 45000 });
          await shot(p, id + '-fire', 2450);
          await expect(a).toHaveText('CONTINUE', { timeout: 11000 });
          await expect(p.locator('[data-pennant]').first()).toBeVisible();
          await shot(p, id + '-flag', 600);
        } else if (id === 'meter') {
          await p.locator('.inferno-meter-continue button').click();
          await p.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click();
          await p.locator('.engulf-film[data-settled=true]').waitFor();
          await shot(p, 'engulf', 460);
          await p.reload();
          await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'white');
          await shot(p, 'return', 1000);
        }
      }
      await p.waitForTimeout(1100);
      expect(errors).toEqual([]);
    } finally {
      await c.close();
    }
    await v.saveAs(root + 'takes/' + id + '.webm');
    await v.delete();
  });

test('responsive opening, cancellation and fallback', async ({ browser, baseURL }) => {
  test.setTimeout(110000);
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
  for (const [i, [width, height]] of sizes.entries()) {
    const c = await browser.newContext({
      baseURL,
      viewport: { width, height },
      deviceScaleFactor: [1, 1.25, 1.5, 2, 3][i % 5],
    });
    try {
      const p = await c.newPage();
      await init(p);
      await p.goto(path());
      await start(p);
      const title = p.locator('.fire-title .px-title h1');
      await title.waitFor();
      const b = (await title.boundingBox())!;
      expect(b.x).toBeGreaterThan(0);
      expect(b.y).toBeGreaterThan(0);
      expect(b.y + b.height).toBeLessThan(height * 0.57);
      await expect(p.locator('.fire-title [data-eye]')).toHaveCount(0);
      if (i === 0) {
        await p.setViewportSize(wide);
        await p.waitForTimeout(230);
        await expect(title).toBeVisible();
      }
      await p.locator('.prologue > button').dblclick();
      await expect(p.getByTestId('run-map-track')).toBeVisible();
      await expect(p.locator('.fire-title')).toHaveCount(0);
    } finally {
      await c.close();
    }
  }
  const c = await browser.newContext({ baseURL, viewport: phone });
  try {
    const p = await c.newPage();
    await p.addInitScript(() =>
      Object.defineProperty(window, 'SVGFEDisplacementMapElement', { value: undefined }),
    );
    await p.goto(path());
    await start(p);
    await expect(p.locator('.first-title .id-mark')).toBeVisible();
    await expect(p.locator('body[data-campaign-art]')).toHaveCount(0);
  } finally {
    await c.close();
  }
});
test('campaign frame samples', async ({ baseURL }) => {
  test.setTimeout(320000);
  const rows: unknown[] = [];
  for (const original of [true, false]) {
    const browser = await chromium.launch();
    try {
      const p = await browser.newPage({ baseURL, viewport: phone });
      await init(p);
      const session = await p.context().newCDPSession(p);
      for (const [id, selector, duration] of [
        ['cold', '.first-title', 3350],
        ['warm', '.first-title', 3300],
        ['road', '[data-travel]', 1800],
        ['severe', '.camp-film', 1300],
        ['receipt', '.camp-film', 3050],
        ['camp', '.camp-film', 1250],
        ['caravan', '.visitor-film', 4300],
        ['power', '.duel-field', 3200],
        ['win', '.cq-scene', 4500],
        ['meter', '.engulf-film', 3300],
        ['camp', '.camp-film', 1250],
      ] as const) {
        const q =
          id === 'cold' || id === 'warm'
            ? path()
            : id === 'win'
              ? path('win', 4, 'accelerated')
              : checkpoint(id, 4);
        const begin = Date.now();
        await p.goto(original ? q + '&renderer=baseline' : q);
        await expect(p.locator('body')).toHaveAttribute('data-campaign-art', original ? 'on' : 'hybrid');
        const initial = (await session.send('Runtime.getHeapUsage')).usedSize;
        if (id === 'cold' || id === 'warm') await start(p);
        else await resume(p);
        if (id === 'caravan' || id === 'receipt') await p.getByText('CONTINUE →', { exact: true }).click();
        if (id === 'road') await p.getByTestId('shop-progression-action').click();
        if (id === 'meter') {
          await p.locator('.inferno-meter-continue button').click();
          await p.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click();
        }
        if (id === 'win')
          await p.locator('.resolution-film[data-phase=ready] footer button').click({ timeout: 40000 });
        await p.locator(selector).first().waitFor({ timeout: 40000 });
        const ready = Date.now() - begin;
        const surfaces = await p.evaluate(() =>
          ['svg', 'filter', 'canvas', 'g.terrain'].map((tag) => document.querySelectorAll(tag).length),
        );
        const sample = await p.evaluate(async (ms) => {
          const elements = document.querySelectorAll('*').length;
          const area = [...document.querySelectorAll('canvas')].map((x) => x.width * x.height);
          const data: number[] = [];
          const start = performance.now();
          let last = start;
          while (last - start < ms) {
            const t = await new Promise<number>((r) => requestAnimationFrame(r));
            if (t >= last) data.push(+(t - last).toFixed(2));
            last = t;
          }
          const sorted = data.slice(5).sort((a, b) => a - b);
          return {
            elements,
            area,
            count: data.length,
            startup: Math.max(...data.slice(0, 5)),
            median: sorted[Math.floor(sorted.length * 0.5)],
            p95: sorted[Math.floor(sorted.length * 0.95)],
            max: Math.max(...data),
            over50: data.filter((t) => t > 50).length,
          };
        }, duration);
        await session.send('HeapProfiler.collectGarbage');
        rows.push({
          id,
          original,
          initial,
          ready,
          surfaces,
          ...sample,
          ...(await session.send('Memory.getDOMCounters')),
          heap: +((await session.send('Runtime.getHeapUsage')).usedSize / 1048576).toFixed(2),
        });
        if (id === 'win') {
          await expect(p.locator('.cq-action')).toHaveText('CONTINUE', { timeout: 11000 });
          await p.setViewportSize({ width: 320, height: 568 });
          const flag = p.locator('[data-pennant] .pennant').first();
          await expect(flag).toBeInViewport();
          await shot(p, original ? 'prior-white' : 'small-white', 420);
          await p.setViewportSize(phone);
        }
        writeFileSync(root + 'frames.json', JSON.stringify(rows, null, 2));
      }
      const s = session;
      const observations = [];
      await p.goto(path('camp', 3) + (original ? '&renderer=baseline' : ''));
      for (let i = 0; i < 5; i++) {
        await resume(p);
        await p.getByTestId('shop-progression-action').waitFor();
        await expect(p.locator('.clearing')).toHaveCount(0);
        await p.locator('.menu-trigger').click();
        await p.getByRole('button', { name: 'Return to main menu', exact: true }).click();
        await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'green');
        await p.waitForTimeout(620);
        await s.send('HeapProfiler.collectGarbage');
        observations.push({
          ...(await s.send('Memory.getDOMCounters')),
          elements: await p.locator('*').count(),
          canvas: await p.locator('canvas').count(),
          heap: +((await s.send('Runtime.getHeapUsage')).usedSize / 1048576).toFixed(2),
        });
      }
      writeFileSync(
        root + (original ? 'baseline.json' : 'cleanup.json'),
        JSON.stringify(observations, null, 2),
      );
      await p.getByRole('button', { name: 'NEW FREE PLAY', exact: true }).click();
      await p.getByRole('button', { name: 'START FREE PLAY', exact: true }).click();
      await expect(p.locator('.fire-title')).toHaveAttribute('data-hue', 'orange');
    } finally {
      await browser.close();
    }
  }
});
test('Wanderer introduction and quest interruption', async ({ page: p }) => {
  await init(p);
  await p.setViewportSize(phone);
  await p.goto('/camp-review?reset&assignment=pilgrim&leg=3&scene=depart&speed=sequenced&art=integrated');
  await resume(p);
  await p.getByTestId('shop-progression-action').click();
  const sign = p.locator('[data-sign=quest]');
  await sign.waitFor();
  expect(await sign.textContent()).toContain('??');
  await shot(p, 'interrupt', 85);
  await p.locator('.character-art[data-character=pilgrim]:visible').first().waitFor();
  await shot(p, 'curious', 830);
});
test('ordinary guest accelerated opening and simulated suspension', async ({ page: p }) => {
  await init(p);
  await p.setViewportSize(phone);
  await p.goto('/?guest=1&seed=coal-8&speed=accelerated');
  await start(p);
  await expect(p.locator('.fire-title')).toBeVisible();
  const s = await p.context().newCDPSession(p);
  await s.send('Page.setWebLifecycleState', { state: 'frozen' });
  await p.waitForTimeout(240);
  await s.send('Page.setWebLifecycleState', { state: 'active' });
  await p.getByTestId('play-action').waitFor();
  await expect(p.locator('.fire-title')).toHaveCount(0);
});
test('matched previous renderer and proof plates', async ({ browser, baseURL }) => {
  test.setTimeout(70000);
  const p = await browser.newPage({ baseURL, viewport: phone });
  await init(p);
  await p.goto(path() + '&renderer=baseline');
  await p.locator('.landing-screen').waitFor();
  await shot(p, 'prior-home', 850);
  await start(p);
  await p.locator('.fire-title').waitFor();
  await shot(p, 'prior-title', 2350);
  await p.getByTestId('run-map-track').waitFor();
  await shot(p, 'prior-map', 400);
  await p.goto(path('dealer') + '&renderer=baseline');
  await resume(p);
  await p.locator('.camp-film').getByRole('button', { name: 'CONTINUE' }).waitFor();
  await shot(p, 'prior-dealer', 480);
  await p.goto('/pixel-lab?clean=1&capture=1&method=Hybrid&scene=camp&state=0&lighting=off&ms=2380');
  await p.locator('.px-field').waitFor();
  await shot(p, 'prior-gear', 400);
  await p.close();
});
test('material strips', async ({ browser, baseURL }) => {
  for (const factor of [1, 1.25, 1.5, 2, 3]) {
    const page = await browser.newPage({ baseURL, viewport: phone, deviceScaleFactor: factor });
    await page.goto('/pixel-lab?proof');
    await page.locator('#proof [data-dealer]').waitFor();
    await expect(page.locator('#proof .landing-inferno svg')).toHaveCount(7);
    for (const bg of ['transparent', '#ff00ad', '#040b14']) {
      await page.locator('#proof').evaluate((el, c) => (el.style.background = c), bg);
      await page.screenshot({
        path: root + 'plates/' + factor + '-' + bg.replace('#', '') + '.png',
        omitBackground: true,
      });
    }
    await page.close();
  }
});
test('six controlled departures with campaign sprites', async ({ browser, baseURL }) => {
  test.setTimeout(40000);
  const proof = '/docs/playtesting/phase-7f4d/travel.html';
  const p = await browser.newPage({ baseURL, viewport: phone });
  await init(p);
  await p.goto(proof + '?equipment');
  await p.locator('[data-object=hammer]').waitFor();
  await expect(p.locator('[data-object=hammer] path')).toHaveCount(5);
  await shot(p, 'native-gear', 480);
  await p.close();
  const ctx = await browser.newContext({ baseURL, viewport: phone, recordVideo: { dir: root + 'raw', size: phone } });
  const map = await ctx.newPage();
  await init(map);
  const video = map.video()!;
  try {
    await map.goto(proof);
    const field = map.locator('.px-map');
    await field.waitFor();
    const affected = [];
    for (let leg = 1; leg <= 6; leg++) {
      await expect(map.locator('.atlas')).toHaveAttribute('data-slot-count', '7');
      await expect(map.locator('g.terrain').first()).toBeVisible();
      await map.waitForTimeout(leg===1?600:1370);
      affected.push(Number(await field.getAttribute('data-fire')));
      await shot(map, 'leg-' + leg);
    }
    await map.waitForTimeout(1350);
    console.log('Affected landmarks', affected);
    expect(affected[5]).toBeGreaterThan(affected[0]);
    expect(new Set(affected).size).toBeGreaterThan(2);
  } finally {
    await ctx.close();
  }
  await video.saveAs(root + 'takes/travel.webm');
  await video.delete();
});
