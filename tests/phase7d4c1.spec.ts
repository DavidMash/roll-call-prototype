import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const dir = 'artifacts/phase-7d4c1/';
const colors = ['orange', 'red', 'blue', 'green', 'white', 'purple'];
const base = 'http://127.0.0.1:5174/identity-lab?';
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
const size = ([width, height]: number[]) => ({ width, height });
async function visit(page: Page, params: string) {
  await page.goto(base + params);
  await page.locator('.id-frame').first().waitFor({ timeout: 9000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(105);
}
test('identity journey', async ({ page, browser }) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await visit(page, 'view=home&slot=daily+free&engulfments=65&clean=1'.replace('+', '%2B'));
  await expect(page.locator('.id-frame')).toHaveAttribute('data-hue', 'purple');
  const snapshot = await page.context().storageState({ indexedDB: true });
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await expect(page.locator('.id-frame')).toHaveAttribute('data-hue', 'orange');
  await page.getByText('Skip').click();
  await expect(page.locator('[data-travel]')).toHaveAttribute('data-travel', '1');
  await expect(page.locator('[data-eye],.inferno-eyes,.id-skip')).toHaveCount(0);
  await visit(page, 'view=opening&speed=Instant');
  await expect(page.locator('[data-travel]')).toHaveAttribute('data-travel', '1');
  await page.getByLabel('speed', { exact: true }).selectOption('Standard');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page
    .locator('footer button')
    .filter({ hasText: /^1925$/ })
    .click();
  await expect(page.locator('.id-mark')).toBeVisible();
  await page.getByText('Resume', { exact: true }).click();
  const session = await page.context().newCDPSession(page);
  await session.send('Page.setWebLifecycleState', { state: 'frozen' });
  await page.waitForTimeout(350);
  await session.send('Page.setWebLifecycleState', { state: 'active' });
  await expect(page.locator('.id-skip')).toBeVisible();
  await page.setViewportSize(size(sizes[6]));
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Restart', exact: true }).click();
    await page.locator('.id-skip').click();
  }
  expect(await page.context().storageState({ indexedDB: true })).toEqual(snapshot);
  for (const view of ['home', 'opening', 'camp', 'conquest']) {
    await visit(
      page,
      'clean=1&pause=1&view=' + view + '&intensity=3&color=white&ms=' + (view === 'opening' ? 2100 : 5350),
    );
    for (const dimensions of sizes) {
      await page.setViewportSize(size(dimensions));
      await page.waitForTimeout(65);
      const subject = page.locator(
        { home: '.landing-inferno', opening: '.id-mark h1', camp: '.clearing', conquest: '.cq-facts' }[view]!,
      );
      await expect(subject).toBeInViewport({ ratio: 0.96, timeout: 1800 });
      if (view === 'camp') await expect(page.locator('[data-eye]')).toHaveCount(4);
      if (view === 'home')
        for (const card of await page.locator('.landing-mode-card').all()) {
          await card.scrollIntoViewIfNeeded();
          await expect(card).toBeInViewport({ ratio: 0.9 });
        }
      if (view === 'opening') await expect(page.locator('.id-skip')).toBeInViewport();
    }
  }
  await visit(page, 'view=map&compare=six&pause=1');
  const shapes = await page
    .locator('.atlas')
    .evaluateAll((nodes) =>
      nodes.map((n) =>
        Array.from(n.querySelectorAll('[data-scar],[data-site]'), (e) =>
          e.outerHTML.length ? (e.getAttribute('data-scar') ?? e.getAttribute('data-site')) : null,
        ).join(),
      ),
    );
  expect(shapes).toHaveLength(6);
  expect(shapes[0].length).toBeGreaterThan(2);
  expect(new Set(shapes).size).toBe(1);
  const phone = await browser.newPage({
    viewport: size(sizes[0]),
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  await visit(phone, 'view=home');
  await phone.evaluate(() => (document.documentElement.style.fontSize = '125%'));
  await expect(phone.locator('.id-grid')).toHaveAttribute('data-still', 'true');
  await expect(phone.locator('h1')).toBeInViewport({ ratio: 1 });
  await phone.close();
  expect(errors).toEqual([]);
});
test.describe('review material', () => {
  test.skip(!process.env.IDENTITY_REVIEW, 'Opt-in local capture');
  test.beforeEach(() => {
    for (const name of ['raw', 'screenshots', 'recordings']) mkdirSync(dir + name, { recursive: true });
  });
  test('plates', async ({ page }) => {
    test.setTimeout(240000);
    const shots: Record<string, string> = {};
    async function shot(id: string, query: string, ms = 3450, viewport = sizes[3]) {
      await page.setViewportSize(size(viewport));
      await visit(page, 'clean=1&pause=1&ms=' + ms + '&view=' + query);
      shots[id] = page.url();
      await page.screenshot({ path: dir + 'screenshots/' + id + '.png' });
    }
    for (const [i, color] of colors.entries()) {
      const c = '&color=' + color;
      for (const logo of ['A', 'B', 'C'])
        for (const view of ['home', 'title', 'logo']) await shot(view + logo + i, view + '&logo=' + logo + c);
      for (const [name, query] of Object.entries({
        camp: 'camp',
        severe: 'camp&intensity=3',
        peace: 'travel&bands=000000',
        burn: 'map',
        castle: 'castle&bands=000003',
        win: 'conquest',
        inferno: 'inferno',
      }))
        await shot(name + i, query + c, name === 'peace' ? 0 : name === 'win' ? 5350 : 3500);
      for (const model of ['A', 'B', 'C'])
        await shot('shift' + model + i, 'camp&animation=transform&model=' + model + c, 935);
    }
    for (const i of [1, 2])
      for (const h of ['orange', 'blue']) await shot(h + i, 'camp&color=' + h + '&intensity=' + i, 3500);
    for (const t of [0, 620, 1100, 1640, 2090, 3200, 4050, 4650, 5200]) await shot('open' + t, 'opening', t);
    for (const [key, v] of Object.entries({
      reference: 'original',
      untinted: 'camp&compare=original',
      purple: 'conquest&kingdom=vassalized&color=purple',
      blue: 'conquest&kingdom=draconian&color=blue',
      green: 'hexer&color=green',
      red: 'conquest&kingdom=militant&color=red',
      reduced: 'camp&animation=transform&color=white&motion=reduced',
      white: 'castle&color=white',
      landing: 'home&compare=logos',
    }))
      await shot(key, v, key === 'reduced' ? 920 : 5350);
    for (const n of [0, 6, 9, 11])
      for (const v of ['home', 'opening', 'conquest', 'camp'])
        await shot(v + 'Size' + n, v + '&color=blue', v === 'opening' ? 2140 : 5350, sizes[n]);
    writeFileSync(dir + 'shots.json', JSON.stringify(shots, null, 2));
  });
  test('movies', async ({ browser }) => {
    test.setTimeout(300000);
    const records: Record<string, { query: string; length: number }> = {};
    async function record(id: string, query: string, length: number, dimensions = sizes[3]) {
      const viewport = size(dimensions);
      const context = await browser.newContext({
        viewport,
        recordVideo: { dir: dir + 'raw', size: viewport },
      });
      const page = await context.newPage();
      await visit(page, 'clean=1&pause=1&view=' + query);
      await page.waitForTimeout(320);
      await page.keyboard.press('r');
      if (id === 'skip') {
        await page.waitForTimeout(1380);
        await page.locator('.id-skip').click();
        length -= 1380;
      }
      await page.waitForTimeout(length);
      records[id] = { query: page.url().replace('pause=1', 'pause=0'), length };
      await context.close();
      await page.video()!.saveAs(dir + 'recordings/' + id + '.webm');
      writeFileSync(dir + 'movies.json', JSON.stringify(records, null, 2));
    }
    for (const [i, k] of ['Quick', 'Standard', 'Atmospheric'].entries())
      await record(k, 'opening&timing=' + k + '&logo=' + ['A', 'B', 'C'][i], [5500, 6500, 7800][i]);
    await record('ambient', 'home', 8100);
    for (const view of ['home', 'camp', 'map', 'conquest'])
      await record(view + '-cycle', view + '&animation=cycle', 12900);
    for (const [i, h] of colors.entries())
      await record(h + '-to-' + colors[(i + 1) % 6], 'camp&animation=transform&color=' + h, 3300);
    for (const model of ['A', 'B'])
      await record('method-' + model, 'camp&animation=transform&color=red&model=' + model, 3200);
    await record('reduced', 'opening&motion=reduced', 5850);
    await record('accelerated', 'opening&speed=Accelerated', 3300);
    await record('instant', 'opening&speed=Instant', 1800);
    await record('skip', 'opening', 3300);
    await record('landscape', 'opening', 6150, sizes[6]);
    await record('desktop', 'opening', 6150, sizes[10]);
  });
  test('metrics', async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize(size(sizes[3]));
    const c = await page.context().newCDPSession(page);
    await c.send('Performance.enable');
    const rows: unknown[] = [];
    async function sample(label: string, period = 900) {
      const r = await page.evaluate(async (period) => {
        const deltas: number[] = [];
        let last = performance.now();
        const start = last;
        do {
          const t = await new Promise<number>((r) => requestAnimationFrame(r));
          if (t > last) deltas.push(t - last);
          last = t;
        } while (last - start < period);
        deltas.sort((a, b) => a - b);
        return {
          frames: deltas.length,
          p50: deltas[Math.floor(0.5 * deltas.length)],
          p95: deltas[Math.floor(0.95 * deltas.length)],
          max: deltas.at(-1),
          dom: document.querySelectorAll('*').length,
          svg: document.querySelectorAll('svg *').length,
          animations: document.getAnimations().length,
          particles: document.querySelectorAll('.wisp,.cinder,.id-ash,.road-spark').length,
        };
      }, period);
      await c.send('HeapProfiler.collectGarbage');
      const m = Object.fromEntries(
        (await c.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]),
      );
      rows.push({ label, ...r, heap: m.JSHeapUsedSize / 1048576, listeners: m.JSEventListeners });
      writeFileSync(dir + 'metrics.json', JSON.stringify(rows, null, 2));
    }
    for (const v of [
      'original',
      'home&logo=A',
      'home',
      'home&logo=C',
      'opening',
      'camp',
      'camp&intensity=3',
      'travel&bands=000000',
      'map',
      'conquest',
      'camp&animation=transform',
      'camp&animation=cycle',
      'home&compare=six',
    ]) {
      const start = Date.now();
      await visit(page, 'view=' + v);
      await sample(v + ' cold ' + (Date.now() - start), 350);
      await sample(
        v,
        v === 'home'
          ? 10000
          : v.includes('cycle')
            ? 12500
            : v === 'opening' || v === 'conquest'
              ? 5100
              : 1100,
      );
    }
    await visit(page, 'view=opening');
    await sample('before');
    for (let i = 0; i < 18; i++) {
      await page.getByRole('button', { name: 'Restart', exact: true }).click();
      await page.locator('.id-skip').click();
    }
    await page.getByRole('button', { name: 'Restart', exact: true }).click();
    await sample('after');
  });
});

test('camp pixel parity and repeated scene replacement', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize(size(sizes[3]));
  await visit(page, 'view=camp&compare=original&pause=1&ms=1350');
  const select = async (key: string, value: string) =>
    page.getByLabel(key, { exact: true }).selectOption(value);
  const pixels = () =>
    page.locator('canvas').evaluateAll((nodes) => nodes.map((n) => (n as HTMLCanvasElement).toDataURL()));
  const [a, b] = await pixels();
  expect(a.length).toBeGreaterThan(3000);
  expect(a === b).toBe(true);
  await select('color', 'blue');
  const [reference, changed] = await pixels();
  expect(reference === changed).toBe(false);
  await select('compare', 'single');
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const report = [];
  for (let cycle = 0; cycle < 3; cycle++) {
    for (const color of colors) await select('color', color);
    for (const v of ['home', 'opening', 'map', 'camp']) await select('view', v);
    await expect(page.locator('canvas')).toHaveCount(1);
    const intervals = await page.evaluate(async () => {
      let t = performance.now();
      const result: number[] = [];
      for (let i = 0; i < 25; i++) {
        const next = await new Promise<number>((r) => requestAnimationFrame(r));
        result.push(next - t);
        t = next;
      }
      return result;
    });
    await session.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries(
      (await session.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]),
    );
    report.push({
      heap: m.JSHeapUsedSize / 1048576,
      listeners: m.JSEventListeners,
      max: Math.max(...intervals),
    });
  }
  console.log('Remount sample', report);
  expect(report[2].listeners).toBeLessThanOrEqual(report[0].listeners + 2);
});
test('additional plates', async ({ page }) => {
  test.skip(!process.env.IDENTITY_REVIEW, 'Opt-in local capture');
  const urls: Record<string, string> = {};
  await page.setViewportSize(size(sizes[3]));
  for (const [i, bands] of ['000000', '000003', '121102', '333230', '333333'].entries()) {
    const name = 'progress' + i;
    await visit(
      page,
      'clean=1&view=conquest&color=blue&pause=1&ms=5350&bands=' + bands + '&castle=' + bands[5],
    );
    urls[name] = page.url();
    await page.screenshot({ path: dir + 'screenshots/' + name + '.png' });
  }
  writeFileSync(dir + 'extra.json', JSON.stringify(urls, null, 2));
});
