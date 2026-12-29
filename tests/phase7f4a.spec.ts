import { mkdirSync, writeFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7f4a/';
async function show(p: Page, q: string, w = 390, h = 844) {
  await p.setViewportSize({ width: w, height: h });
  await p.goto('/pixel-lab?clean=1&capture=1&' + q);
  await p.locator('.px-field').first().waitFor({ timeout: 9500 });
  await p.waitForTimeout(330);
}
async function snap(p: Page, name: string) {
  await p.screenshot({ path: root + 'shots/' + name + '.png' });
}
const grids = ['original', 'fine', 'medium', 'coarse'];
test('portraits and light', async ({ page: p }) => {
  test.setTimeout(160000);
  for (const grid of grids) {
    for (const scene of ['camp', 'opening', 'sheet']) {
      const big = scene === 'sheet';
      await show(
        p,
        'scene=' + scene + '&grid=' + grid + '&eyes=match&ms=2300',
        big ? 1500 : 390,
        big ? 1500 : 844,
      );
      if (big)
        expect(await p.locator('.px-sheet').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThan(
          2,
        );
      await snap(p, scene + '-' + grid);
    }
  }
  for (const [key, q] of Object.entries({
    bare: 'camp&state=0',
    trainer: 'camp&state=1',
    steps: 'camp&light=stepped',
    glow: 'camp',
    arrival: 'visitor&visitor=caravan&ms=2700',
    talk: 'settlement&ms=4250',
    wake: 'discovery&discovery=Dealer&ms=1760',
    line: 'dialogue&pose=pleased',
    intro: 'intro&actor=cartel',
    A: 'opening&opening=A&grid=original&ms=2100',
    origin: 'opening&ms=3580',
    B: 'opening&opening=B&ms=1330',
    C: 'opening&ms=1330',
    reduced: 'opening&motion=reduced&ms=1330',
    departure: 'opening&ms=4210',
    early: 'opening&ms=570',
  })) {
    await show(p, 'scene=' + q + (q.includes('ms=') ? '' : '&ms=1100'));
    await snap(p, key);
  }
  for (const [i, hue] of ['orange', 'red', 'blue', 'green', 'white', 'purple'].entries()) {
    await show(p, 'scene=camp&hue=' + hue + '&heat=3&moon=' + (i + 1) + '&ms=1110');
    await snap(p, hue);
    if (i < 3) {
      await show(p, 'scene=camp&heat=' + i + '&ms=1110');
      await snap(p, 'heat' + i);
    }
  }
  for (const actor of ['caravan', 'pilgrim', 'Dealer', 'draconian', 'pilgrim&pose=pleased']) {
    for (const large of [false, true]) {
      await show(
        p,
        'scene=eyes&actor=' + actor + '&compare=grids&eyes=match&ms=1150' + (large ? '&large=1' : ''),
        large ? 2400 : 1560,
        large ? 500 : 260,
      );
      await snap(p, actor.replace('&pose=', '-') + (large ? '-large' : '-row'));
    }
  }
});
test('matched geography', async ({ page: p }) => {
  test.setTimeout(140000);
  const ids = ['draconian', 'clockwork', 'hypnotized', 'corrupted', 'vassalized', 'feudal', 'militant'];
  async function map(name: string, q: string) {
    await show(p, 'scene=map&seed=lantern-8&ms=950&' + q, 390, 390);
    await expect(p.locator('[data-location]')).toHaveCount(7);
    await snap(p, name);
  }
  for (const [i, id] of ids.entries()) {
    const q =
      'kingdom=' +
      id +
      '&edge=' +
      ['Woodland', 'Farmland', 'Grassland', 'Foothills', 'Rocky wilderness', 'Riverside', 'Village'][i];
    await map(id, q + '&leg=1&damage=000000');
    await map(
      id + '-end',
      q +
        '&leg=conquest&damage=333333&heat=3&hue=' +
        ['orange', 'red', 'blue', 'green', 'white', 'purple', 'orange'][i],
    );
  }
  const same = 'kingdom=draconian&edge=Village&';
  for (const density of ['A', 'B', 'C'])
    for (const damage of ['000000', '111110', '122330', '333333']) {
      await map(
        density + damage,
        same +
          'density=' +
          density +
          '&damage=' +
          damage +
          '&leg=' +
          (damage === '333333' ? 'conquest' : '6'),
      );
    }
  for (const grid of grids) await map('map-' + grid, same + 'grid=' + grid);
  for (const marker of ['quest', 'merchant', 'police']) await map(marker, same + 'leg=4&marker=' + marker);
});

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
test('size, rotation, skip and device pixels', async ({ page: p, browser, baseURL }) => {
  test.setTimeout(80000);
  await show(p, 'ms=2400&hue=purple&heat=3');
  await expect(p.locator('.px-field')).toHaveAttribute('data-hue', 'orange');
  await expect(p.locator('.landing-inferno span')).toHaveCount(7);
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(140);
    const b = (await p.locator('.px-title h1').boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThan(0);
    expect(b.y + b.height).toBeLessThan(height * 0.56);
    await snap(p, 'width' + width);
  }
  await p.goto('/pixel-lab?ms=1270');
  await p.locator('.px-skip').press('Enter');
  await expect(p.locator('[data-round="1"]')).toBeVisible();
  await p.getByText('Restart', { exact: true }).click();
  await p.getByText('Pause', { exact: true }).click();
  await expect(p.locator('.px-title')).toBeVisible();
  await p.getByText('Resume', { exact: true }).click();
  await p.getByLabel('speed', { exact: true }).selectOption('instant');
  await expect(p.locator('[data-travel="1"]')).toBeVisible();
  for (const dpr of [1.25, 2, 3]) {
    const c = await browser.newContext({ baseURL, deviceScaleFactor: dpr });
    try {
      const tab = await c.newPage();
      await show(tab, 'scene=camp&ms=1200');
      expect(
        await tab
          .locator('feImage')
          .evaluateAll((els) => els.every((el) => el.hasAttribute('href')) && els.length > 3),
      ).toBe(true);
      await snap(tab, 'dpr' + dpr);
    } finally {
      await c.close();
    }
  }
});
test('isolated competitive and engulfment portraits', async ({ page: p }) => {
  test.setTimeout(70000);
  await p.setViewportSize({ width: 390, height: 844 });
  for (const [name, q] of Object.entries({
    board: 'powerBattle=5-draconian-ally&pilot',
    deal: 'identity=meter&level=3',
  })) {
    await p.goto('/camp-review?reset&pixelArt=fine&speed=sequenced&' + q);
    await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 16000 });
    if (name === 'board') {
      const face = p.locator('.turn-band .character-art:visible').first();
      await face.waitFor({ timeout: 25000 });
      expect(await face.evaluate((el) => getComputedStyle(el).filter)).toContain('grid');
      expect(
        await p
          .locator('canvas')
          .evaluateAll((els) => els.every((el) => !getComputedStyle(el).filter.includes('grid'))),
      ).toBe(true);
    } else {
      await p.locator('.inferno-meter-continue button').click({ timeout: 10500 });
      await p.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click({ timeout: 6000 });
      await p.locator('.engulf-film[data-settled=true]').waitFor({ timeout: 9000 });
    }
    await p.waitForTimeout(320);
    await snap(p, name);
  }
});

test('record movement', async ({ browser, baseURL }) => {
  test.setTimeout(210000);
  mkdirSync(root + 'takes', { recursive: true });
  const takes: [string, string, number, number?, number?][] = [
    ['classic', 'opening=A&grid=original', 5450],
    ['fade', 'opening=B', 5450],
    ['rise', 'opening=C', 5450],
    ['wide', 'opening=C', 5500, 667, 375],
    ['still', 'motion=reduced', 5450],
    ['fast', 'speed=accelerated', 3000],
    ['embers', 'scene=camp&heat=3', 6600],
    ['trail', 'scene=map&leg=all&kingdom=draconian&edge=Village&seed=lantern-8&damage=123330', 9400],
    ['ivory', 'scene=map&leg=conquest&hue=white&heat=3&damage=333333', 3900],
    ['dealer', 'scene=discovery&discovery=Dealer', 4150],
    ['visit', 'scene=visitor', 5050],
    ['eyes', 'scene=eyes&compare=grids&eyes=match&actor=caravan&pose=speaking', 6200, 1280, 320],
  ];
  for (const [name, q, duration, width = 390, height = 844] of takes) {
    const viewport = { width, height };
    const c = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: root + 'temp', size: viewport },
    });
    const page = await c.newPage(),
      clip = page.video()!;
    try {
      await page.goto('/pixel-lab?clean=1&capture=1&' + q);
      await page.locator('.px-field').first().waitFor();
      await page.waitForTimeout(duration);
      if (!q.includes('scene=')) await expect(page.locator('[data-round="1"]')).toBeVisible();
    } finally {
      await c.close();
    }
    await clip.saveAs(root + 'takes/' + name + '.webm');
    await clip.delete();
  }
});

test('frame cost and scene disposal', async ({ page: p }) => {
  test.setTimeout(150000);
  await p.setViewportSize({ width: 390, height: 844 });
  const session = await p.context().newCDPSession(p);
  const stats: unknown[] = [];
  for (const q of [
    'opening',
    'camp&heat=3',
    'eyes&actor=caravan&pose=speaking',
    'map&leg=conquest&damage=333333',
    'map&leg=all',
  ]) {
    for (const grid of ['original', 'medium']) {
      await p.goto(
        '/pixel-lab?clean=1&capture=1&scene=' +
          q +
          '&grid=' +
          grid +
          '&eyes=' +
          (grid === 'original' ? 'match' : 'fine'),
        { waitUntil: 'domcontentloaded' },
      );
      await p.locator('.px-field').waitFor();
      stats.push(
        await p.evaluate(
          async ({ q, grid }) => {
            const frames: number[] = [];
            let prev = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
            const first = Math.round(prev);
            for (let i = 0; i < 100; i++) {
              const stamp = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
              frames.push(+(stamp - prev).toFixed(2));
              prev = stamp;
            }
            const f = frames.slice(10).sort((a, b) => a - b);
            return {
              q,
              grid,
              first,
              startMax: Math.max(...frames.slice(0, 10)),
              median: f[45],
              p95: f[85],
              max: f[89],
              long: f.filter((x) => x > 50).length,
              elements: document.querySelectorAll('*').length,
              canvases: [...document.querySelectorAll('canvas')].map((x) => [x.width, x.height]),
            };
          },
          { q, grid },
        ),
      );
    }
  }
  await p.goto('/pixel-lab?scene=camp');
  const cycles = [];
  for (let i = 0; i < 5; i++) {
    for (const s of ['eyes', 'visitor', 'map', 'opening', 'camp']) {
      await p.getByLabel('scene', { exact: true }).selectOption(s);
      await p.waitForTimeout(120);
    }
    await p.waitForTimeout(400);
    await session.send('HeapProfiler.collectGarbage');
    cycles.push({
      ...(await session.send('Memory.getDOMCounters')),
      heapMiB: +((await session.send('Runtime.getHeapUsage')).usedSize / 1048576).toFixed(2),
      mounted: await p.locator('*').count(),
    });
  }
  expect(cycles[4].mounted).toBe(cycles[0].mounted);
  writeFileSync(root + 'performance.json', JSON.stringify({ stats, cycles }, null, 2));
});
test('production assets ignore the experimental path and portrait switch', async ({ page }) => {
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/pixel-lab' || path === '/camp-review') return route.fulfill({ path: 'dist/index.html' });
    if (/^\/assets\/[a-zA-Z0-9_.-]+$/.test(path)) return route.fulfill({ path: 'dist' + path });
    return route.fulfill({ status: 404 });
  });
  for (const path of ['/pixel-lab?guest=1', '/camp-review?guest=1&pixelArt=medium']) {
    await page.goto(path);
    await expect(page.getByText(/Free Play/i).first()).toBeVisible();
    await expect(page.locator('.px-lab,#proof')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-campaign-art', 'hybrid');
  }
});
