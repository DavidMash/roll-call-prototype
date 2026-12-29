import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = 'artifacts/phase-7d2a/';
const mixed = 'left=pines&right=houses';
const woodland = 'chapter=3&round=2&kingdom=clockwork&seed=ember-5&edge=Woodland';
const realms = ['draconian', 'clockwork', 'hypnotized', 'corrupted', 'vassalized', 'feudal', 'militant'];
const dimensions = [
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
async function open(page: Page, q: string) {
  await page.goto('/camp-lab?' + q);
  await page.locator('.night-stage>svg').first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.querySelectorAll('image')).map((el) => {
        const im = new Image();
        im.src = el.href.baseVal;
        return im.decode();
      }),
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
test('motion preference, responsive bounds, pause and orientation changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'clean=1&' + mixed);
  const pixels = () => page.locator('canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const frozen = await pixels();
  for (const [width, height] of dimensions) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const svg = document.querySelector<SVGSVGElement>('.clearing')!,
            box = svg.viewBox.baseVal;
          return (
            Math.abs(box.width / box.height - innerWidth / innerHeight) < 0.001 &&
            Array.from(document.querySelectorAll('[data-object],[data-eye],[data-layer="night"] path')).every(
              (e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
                );
              },
            )
          );
        }),
      )
      .toBe(true);
    expect(await pixels()).toBe(frozen);
  }
  await page.keyboard.press('Escape');
  await page.getByLabel('Reduced motion').uncheck();
  await expect.poll(async () => (await pixels()) !== frozen).toBe(true);
  await page.getByText('Pause', { exact: true }).click();
  const paused = await pixels();
  await page.waitForTimeout(180);
  expect(await pixels()).toBe(paused);
  await page.getByText('Resume', { exact: true }).click();
  await expect.poll(async () => (await pixels()) !== paused).toBe(true);
});
test('bounded animation, remounts, geography and watcher changes', async ({ page }) => {
  page.setDefaultTimeout(4500);
  await open(page, '');
  const cdp = await page.context().newCDPSession(page);
  async function measure() {
    await cdp.send('HeapProfiler.collectGarbage');
    return {
      ...(await cdp.send('Memory.getDOMCounters')),
      heap: (await cdp.send('Runtime.getHeapUsage')).usedSize,
    };
  }
  const metrics = [];
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < 7; i++) {
      await page.getByLabel('Kingdom').selectOption(realms[i]);
      await page.getByLabel('Seed').fill('watch-' + pass + '-' + i);
      await page.getByLabel('Discovery').selectOption(String(i % 5));
      await expect(page.locator('[data-eye]')).toHaveCount(i % 5);
      await page.getByLabel('View', { exact: true }).selectOption('Compare');
      await expect(page.locator('canvas')).toHaveCount(3);
      await page.getByLabel('View', { exact: true }).selectOption('Eyes');
      await expect(page.locator('canvas')).toHaveCount(0);
      await page.getByLabel('View', { exact: true }).selectOption('Scene');
      await expect(page.locator('canvas')).toHaveCount(1);
    }
    metrics.push(await measure());
  }
  expect(metrics[2].jsEventListeners).toBeLessThanOrEqual(metrics[0].jsEventListeners + 5);
  expect(metrics[2].nodes).toBeLessThan(metrics[0].nodes + 50);
  await page.getByLabel('Discovery').selectOption('4');
  await page.getByText('Fullscreen', { exact: true }).click();
  const timing = await page.evaluate(async () => {
    const samples: number[] = [];
    const seen = new Set<string>();
    let prev = performance.now();
    const start = prev;
    while (performance.now() - start < 8100) {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      samples.push(now - prev);
      prev = now;
      for (const e of document.querySelectorAll('[data-eye][transform]'))
        seen.add(e.getAttribute('aria-label')!);
    }
    samples.sort((a, b) => a - b);
    return {
      median: samples[Math.floor(samples.length / 2)],
      p95: samples[Math.floor(samples.length * 0.95)],
      max: samples.at(-1),
      blinks: [...seen],
    };
  });
  console.log(JSON.stringify({ metrics, timing }));
  expect(timing.blinks.sort()).toEqual(['Dealer', 'Inferno', 'Smith', 'Trainer']);
});
test('review plates', async ({ page }) => {
  test.skip(!process.env.CAMP_MEDIA);
  test.setTimeout(180000);
  const manifest: Record<string, string> = {};
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function shot(name: string, query: string, width = 960, height = 720) {
    await page.setViewportSize({ width, height });
    await open(page, 'clean=1&pause=1&' + query);
    manifest[name] = page.url();
    await page.screenshot({ path: out + 'screenshots/' + name + '.png' });
  }
  for (const v of ['A', 'B', 'C']) {
    await shot('phone' + v, mixed + '&variant=' + v, 390, 844);
    await shot('wide' + v, mixed + '&variant=' + v, 1440, 900);
  }
  await shot('objects', mixed + '&state=0', 1920, 1440);
  await shot('eyes', 'view=Eyes', 1320, 968);
  await shot('alt', mixed + '&alt=1');
  for (let i = 1; i <= 6; i++) await shot('moon' + i, mixed + '&moon=' + i, 600, 820);
  for (let i = 0; i <= 4; i++) await shot('state' + i, mixed + '&state=' + i, 600, 820);
  for (const [i, k] of realms.entries()) {
    await shot(k, 'view=Map&kingdom=' + k + '&chapter=3&round=6', 1600, 820);
    await shot(
      'edge' + i,
      'view=Map&kingdom=' +
        k +
        '&chapter=3&round=1&edge=' +
        ['Woodland', 'Farmland', 'Grassland', 'Foothills', 'Rocky+wilderness', 'Riverside', 'Village'][i],
      1600,
      820,
    );
  }
  for (let i = 0; i <= 3; i++) await shot('damage' + i, woodland + '&damage=' + i, 800, 760);
  for (const [name, p] of Object.entries({
    dim: 'glow=55&brightness=60',
    bright: 'glow=145&brightness=135',
    thin: 'particles=60&smoke=0&sparks=0',
    full: 'particles=180&smoke=190&sparks=180',
    base: 'glow=100',
  }))
    await shot(name, mixed + '&' + p, 800, 760);
  for (const [w, h] of dimensions) await shot('size' + w, mixed, w, h);
  writeFileSync(out + 'views.json', JSON.stringify(manifest, null, 2));
  expect(errors).toEqual([]);
});
test('uninterrupted clips', async ({ browser, baseURL }) => {
  test.skip(!process.env.CAMP_MEDIA);
  test.setTimeout(100000);
  mkdirSync(out + 'recordings', { recursive: true });
  for (const [name, params, ms] of [
    ['embers', mixed + '&state=0', 6500],
    ['watchers', mixed + '&smoke=135', 9200],
    ['landscapes', 'chapter=3&round=1&edge=Rocky+wilderness', 3500],
    ['still', mixed + '&reduced=1', 3500],
  ] as const) {
    const size = { width: 1080, height: 780 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: out + 'raw', size },
    });
    try {
      const page = await ctx.newPage();
      await open(page, 'clean=1&' + params);
      await page.waitForTimeout(ms);
      if (name === 'landscapes')
        for (const edge of ['Riverside', 'Village']) {
          await page.keyboard.press('ArrowRight');
          await expect(page).toHaveURL(new RegExp('edge=' + edge));
          await page.waitForTimeout(ms);
        }
      await page.close();
      await page.video()!.saveAs(out + 'recordings/' + name + '.webm');
      await page.video()!.delete();
    } finally {
      await ctx.close();
    }
  }
});
