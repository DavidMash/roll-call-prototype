import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = 'artifacts/phase-7d4a/';
test.beforeEach(() => mkdirSync(root, { recursive: true }));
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
const viewport = ([width, height]: number[]) => ({ width, height });
const url = (params: string) => '/conquest-lab?clean&' + params;
async function load(page: Page, params: string, size = sizes[3]) {
  await page.setViewportSize(viewport(size));
  await page.goto(url(params));
  await page.locator('.cq-scene').waitFor({ timeout: 7000 });
  await page.evaluate(() => document.fonts.ready.then(() => {}));
}
test('responsive map, accessible details and explicit touch acknowledgment', async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    deviceScaleFactor: 2,
    baseURL: 'http://127.0.0.1:5174',
  });
  const p = await context.newPage();
  for (const layout of ['A', 'B', 'C']) {
    await load(p, 'preset=long&count=5&layout=' + layout + '&at=5350&score=9200000000000000000000000000001');
    for (const size of sizes) {
      await p.setViewportSize(viewport(size));
      const box = await p.evaluate(() => {
        const e = (s: string) => document.querySelector(s)!;
        const rect = (s: string) => e(s).getBoundingClientRect();
        return [
          rect('.cq-action').bottom <= innerHeight,
          rect('.cq-action').height >= 44,
          rect('.cq-copy').bottom <= rect('.cq-action').top + 1,
          rect('.pennant').top >= 0,
          rect('.pennant').right <= innerWidth,
          e('.cq-copy').scrollWidth <= e('.cq-copy').clientWidth + 1,
          e('.cq-copy').scrollHeight <= e('.cq-copy').clientHeight + 1,
        ];
      });
      expect(box, layout + ' ' + size).not.toContain(false);
    }
  }
  await p.setViewportSize(viewport(sizes[0]));
  await p.evaluate(() => (document.documentElement.style.fontSize = '22px'));
  await p.locator('.cq-number').first().tap();
  await expect(p.locator('dialog')).toBeVisible();
  await p.keyboard.press('Escape');
  await p.locator('.cq-action').tap();
  await expect(p.getByText(/Review complete/)).toBeVisible();
  await context.close();
});
test('interrupt, rotate, resume, skip, reject repeat and release', async ({ page: p }) => {
  await p.goto('/conquest-lab?preset=infernal&speed=sequenced');
  const stage = p.locator('.cq-stage');
  const ms = async () => Number(await stage.getAttribute('data-ms'));
  await p.getByText('Pause', { exact: true }).click();
  const t = await ms();
  await p.setViewportSize(viewport(sizes[6]));
  await p.waitForTimeout(180);
  expect(await ms()).toBe(t);
  await p.getByText('Resume', { exact: true }).click();
  await expect.poll(ms).toBeGreaterThan(t);
  const hide = (v: boolean) =>
    p.evaluate((v) => {
      Object.defineProperty(document, 'hidden', { value: v, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
  await hide(true);
  await p.waitForTimeout(100);
  const h = await ms();
  await p.waitForTimeout(350);
  expect(await ms()).toBe(h);
  await hide(false);
  await expect.poll(ms).toBeGreaterThan(h);
  await p.getByText('Restart', { exact: true }).click();
  const a = p.locator('.cq-action');
  await a.dblclick();
  await expect(a).toHaveText('CONTINUE');
  await p.waitForTimeout(520);
  await a.dispatchEvent('keydown', { key: 'Enter', repeat: true });
  await expect(a).toHaveText('CONTINUE');
  await a.press('Enter');
  await expect(stage.locator('svg')).toHaveCount(0);
  expect(await stage.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
});
test('instant, stationary, sequential and overflow', async ({ page: p }) => {
  await load(p, 'preset=many&speed=instant');
  await p.getByRole('button', { name: 'View all obtained badges' }).click();
  await expect(p.locator('dialog p')).toHaveCount(16);
  await load(p, 'preset=first&sequence&still=1&at=5350');
  await expect(p.locator('.cq-badges')).toHaveCount(0);
  expect(await p.locator('.cq-plane').evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
  await p.locator('.cq-action').click();
  await expect(p).toHaveURL(/preset=light/);
  await expect(p.locator('[data-segment]')).toHaveCount(6);
});
test('idle and repeated mount profile', async ({ page: p }) => {
  test.setTimeout(90000);
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  async function snapshot() {
    await c.send('HeapProfiler.collectGarbage');
    const metrics = (await c.send('Performance.getMetrics')).metrics;
    return {
      ...(await c.send('Memory.getDOMCounters')),
      heap: metrics.find((x) => x.name === 'JSHeapUsedSize')?.value,
      ...(await p.evaluate(() => ({
        dom: document.querySelectorAll('*').length,
        svg: document.querySelectorAll('svg *').length,
        timelines: document.getAnimations().length,
        sparks: document.querySelectorAll('.spark,.fire-spark,.cinder').length,
        filters: document.querySelectorAll('filter').length,
      }))),
    };
  }
  const start = Date.now();
  await p.goto('/conquest-lab?preset=infernal&speed=sequenced');
  await p.locator('.cq-plane svg').first().waitFor();
  const cold = Date.now() - start;
  const frames = await p.evaluate(
    () =>
      new Promise<number[][]>((resolve) => {
        let prev = performance.now();
        const out: number[][] = [];
        const start = prev;
        function tick(now: number) {
          out.push([
            Number(document.querySelector<HTMLElement>('.cq-stage')!.dataset.ms),
            Math.round(now - prev),
          ]);
          prev = now;
          if (now - start < 15500) requestAnimationFrame(tick);
          else resolve(out);
        }
        requestAnimationFrame(tick);
      }),
  );
  const stats = [await snapshot()];
  for (let i = 0; i < 12; i++) {
    await p.locator('[name=kingdom]').selectOption(i % 2 ? 'clockwork' : 'feudal');
    await p.getByText('Apply & replay').click();
    await p.waitForTimeout(470);
    await p.locator('.cq-action').click();
    if (i % 4 === 3) stats.push(await snapshot());
  }
  await p.waitForTimeout(500);
  await p.locator('.cq-action').click();
  await expect(p.locator('.cq-scene')).toHaveCount(0);
  stats.push(await snapshot());
  writeFileSync(root + 'performance.json', JSON.stringify({ cold, frames, stats }));
});
const media = process.env.CONQUEST_MEDIA === '1';
test('record presentations', async ({ browser, baseURL }) => {
  test.skip(!media, 'opt-in local review');
  test.setTimeout(220000);
  const movies: Record<string, string> = {};
  for (const [name, q, i] of [
    ['first', 'preset=first', 3],
    ['middle', 'preset=middle', 3],
    ['infernal', 'preset=infernal', 3],
    ['guardian', 'preset=ignition', 3],
    ['badges', 'preset=badges', 3],
    ['quick', 'pace=Quick', 3],
    ['standard', 'pace=Standard', 3],
    ['atmospheric', 'pace=Atmospheric', 3],
    ['accelerated', 'speed=accelerated', 3],
    ['instant', 'speed=instant', 3],
    ['reduced', 'still=1', 3],
    ['skip', 'preset=middle', 3],
    ['landscape', 'layout=C&preset=infernal', 6],
    ['desktop', 'preset=r5c16&layout=C', 10],
  ] as const) {
    const size = viewport(sizes[i]);
    const context = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: root + 'raw', size },
    });
    const page = await context.newPage();
    movies[name] = baseURL + url(q);
    await load(page, q, sizes[i]);
    if (name === 'skip') {
      await page.waitForTimeout(1950);
      await page.locator('.cq-action').click();
    }
    await expect(page.locator('.cq-action')).toHaveText('CONTINUE', { timeout: 12000 });
    await page.waitForTimeout(2300);
    if (name === 'skip') {
      await page.locator('.cq-action').click();
      await page.waitForTimeout(550);
    }
    await context.close();
    await page.video()!.saveAs(root + 'recordings/' + name + '.webm');
    writeFileSync(root + 'movies.json', JSON.stringify(movies, null, 2));
  }
});
test('art catalog', async ({ page: p }) => {
  test.skip(!media, 'opt-in local review');
  test.setTimeout(260000);
  const urls: Record<string, string> = {};
  const take = async (name: string, q: string, i = 3, at = 5350) => {
    await load(p, q + '&at=' + at, sizes[i]);
    await expect(p.locator('.cq-stage')).toHaveAttribute('data-ms', String(at));
    await p.screenshot({ path: root + 'screenshots/' + name + '.png' });
    urls[name] = p.url();
  };
  for (const variant of ['A', 'B', 'C']) {
    await take(variant, 'layout=' + variant);
    for (const preset of ['peace', 'infernal'])
      await take('flag-' + preset + variant, 'preset=' + preset + '&flag=' + variant, 3, 2630);
  }
  for (const preset of [
    'first',
    'light',
    'middle',
    'severe',
    'infernal',
    'ignition',
    'intact',
    'rocks',
    'village',
    'woods',
  ]) {
    for (const shade of ['uniform', 'local'])
      for (const dim of [45, 60, 75])
        await take(preset + '-' + shade + dim, 'preset=' + preset + '&shade=' + shade + '&dim=' + dim);
  }
  for (const preset of ['debut', 'extreme', 'long', 'eruption', 'r5c5', 'r5c16'])
    await take(preset, 'preset=' + preset, 0);
  for (const n of [0, 1, 2, 3, 5, 16]) await take('awards' + n, 'count=' + n);
  for (const id of ['clockwork', 'militant', 'hypnotized', 'feudal', 'draconian', 'vassalized', 'corrupted'])
    await take(id, 'kingdom=' + id);
  for (const at of [440, 1550, 1990, 2530, 3100, 4240, 4600, 4920, 5350])
    await take('t' + at, 'preset=ignition', 3, at);
  for (const at of [2350, 3100, 5350]) await take('still' + at, 'preset=ignition&still=1', 3, at);
  for (const i of [0, 6, 9, 11])
    for (const v of ['B', 'C']) await take('screen' + i + v, 'layout=' + v + '&preset=long', i);
  writeFileSync(root + 'shots.json', JSON.stringify(urls, null, 2));
});
test('warm map and measured pacing', async ({ page: p }) => {
  const info = [];
  for (const pace of ['Quick', 'Standard', 'Atmospheric']) {
    const start = Date.now();
    await load(p, 'preset=infernal&layout=C&speed=sequenced&pace=' + pace);
    const warm = Date.now() - start;
    const sample = await p.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const node = document.querySelector<HTMLElement>('.cq-stage')!;
          let start = 0,
            initial = 0,
            last = 0,
            peak = 0;
          const tick = (t: number) => {
            const ms = Number(node.dataset.ms);
            if (!start) {
              start = t;
              initial = ms;
              last = t;
            }
            peak = Math.max(peak, t - last);
            last = t;
            if (ms >= 5350) resolve([Math.round(t - start), initial, Math.round(peak)]);
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    info.push({ pace, warm, sample });
  }
  writeFileSync(root + 'timing.json', JSON.stringify(info));
});
test('isolate frame stalls and persistent writes', async ({ page: p }) => {
  await p.addInitScript(() => {
    const out: unknown[] = [];
    Object.assign(window, { conquestLongFrames: out });
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const f = entry.toJSON();
          out.push([
            Math.round(f.startTime),
            Math.round(f.duration),
            Math.round(f.renderStart - f.startTime),
            f.scripts?.map((s: { duration: number; sourceURL: string }) => [
              Math.round(s.duration),
              s.sourceURL.split('/').pop(),
            ]),
          ]);
        }
      }).observe({ type: 'long-animation-frame' });
    }
  });
  const runs = [];
  for (const mode of ['', 'clean&', '']) {
    await p.goto('/conquest-lab?' + mode + 'preset=infernal&speed=sequenced');
    await p.locator('.cq-plane').waitFor();
    await p.evaluate(() => localStorage.setItem('control', 'preserve'));
    if (runs.length === 2) await p.getByText('Restart', { exact: true }).click();
    await expect(p.locator('.cq-action')).toHaveText('CONTINUE', { timeout: 10000 });
    runs.push(
      await p.evaluate(() => ({
        frames: Reflect.get(window, 'conquestLongFrames'),
        keys: Object.keys(localStorage),
      })),
    );
    expect(await p.evaluate(() => localStorage.getItem('control'))).toBe('preserve');
  }
  writeFileSync(root + 'stalls.json', JSON.stringify(runs));
});
