import { test, expect, type Page } from '@playwright/test';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const root = 'artifacts/phase-7d4c2/',
  phone = { width: 390, height: 844 };
const url = (id: string, n = 0, speed = 'sequenced') =>
  '/camp-review?identity=' + id + '&level=' + n + '&pilot&reset&speed=' + speed;
const hues = ['orange', 'red', 'blue', 'green', 'white', 'purple'];
const enter = (p: Page) => p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 9000 });
const click = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true }).first().click({ timeout: 7000 });
const wait = (p: Page, n: number) => p.waitForTimeout(n);
const archive = process.env.ART === '1';
function log(path: string, key: string, item: unknown) {
  const f = root + path + '.json';
  writeFileSync(
    f,
    JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}), [key]: item }, null, 2),
  );
}
async function shot(p: Page, k: string) {
  if (!archive) return;
  await p.screenshot({ path: root + 'screenshots/' + k + '.png' });
  log('shots', k, p.url() + '&reset');
}
async function deal(p: Page, n: number, reject = false) {
  await expect(p.getByTestId('inferno-meter-screen')).toHaveAttribute('data-hue', hues[n]);
  await wait(p, 1750);
  await shot(p, 'meter' + n);
  await p.locator('.inferno-meter-continue button').click({ timeout: 3000 });
  await wait(p, 620);
  await shot(p, 'offer' + n);
  await click(p, reject ? 'NOT YET' : 'TAKE THE DEAL');
  if (reject) {
    await wait(p, 1200);
    await expect(p.locator('.deal-skip')).toHaveCount(0);
    return;
  }
  await expect(p.getByTestId('engulfment-success')).toHaveAttribute('data-hue', hues[(n + 1) % 6]);
  await expect(p.locator('.deal-skip')).toBeVisible({ timeout: 1100 });
  await wait(p, 900);
  await shot(p, 'blend' + n);
  await expect(p.locator('.deal-skip')).toHaveCount(0);
  await wait(p, 600);
  await shot(p, 'success' + n);
}
test('committed transformations and restoration', async ({ page: p }) => {
  test.setTimeout(105000);
  await p.setViewportSize(phone);
  for (let i = 0; i < 6; i++) {
    await p.goto(url('meter', i));
    await enter(p);
    await deal(p, i);
    await p.reload();
    await enter(p);
    await expect(p.getByTestId('engulfment-success')).toHaveAttribute('data-hue', hues[(i + 1) % 6]);
    await expect(p.locator('.deal-skip')).toHaveCount(0);
  }
});
const movies = [
  ['opening', 'new', 0],
  ['trainer', 'receipt', 0],
  ['dealer', 'dealer', 0],
  ['first', 'lastMove', 0],
  ['flames', 'gift', 0],
  ['third', 'third', 0],
  ...hues.map((h, i) => ['deal-' + h, 'meter', i] as const),
  ['reject', 'meter', 1],
  ['camp', 'camp', 1],
  ['route', 'road', 4],
  ['white', 'win', 4],
  ['purple', 'win', 5],
  ['new-run', 'camp', 3],
  ['fast', 'new', 0, 'accelerated'],
  ['instant', 'new', 0, 'instant'],
  ['skip', 'new', 0],
  ['still', 'meter', 3],
  ['wide', 'new', 0],
] as const;
for (const [key, id, n, speed = 'sequenced'] of movies) {
  test('film ' + key, async ({ browser, baseURL }) => {
    test.skip(!archive);
    test.setTimeout(80000);
    const viewport = key === 'wide' ? { width: 844, height: 390 } : phone;
    const c = await browser.newContext({
      baseURL,
      viewport,
      reducedMotion: key === 'still' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size: viewport },
    });
    const p = await c.newPage(),
      video = p.video()!,
      path = url(id, n, speed) + (id === 'new' ? '&seed=clock-22' : '');
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
    p.setDefaultTimeout(8500);
    try {
      await p.goto(path);
      await expect(p.locator('[data-hue]').first()).toHaveAttribute('data-hue', hues[n], { timeout: 13000 });
      await wait(p, 660);
      if (id === 'new' || key === 'new-run') {
        if (key === 'new-run') {
          await click(p, 'NEW FREE PLAY');
          await click(p, 'START FREE PLAY');
        } else await click(p, 'FREE PLAY');
        if (speed !== 'instant') {
          await expect(p.locator('.first-title')).toHaveAttribute('data-hue', 'orange');
          await wait(p, key === 'skip' ? 480 : speed === 'accelerated' ? 1100 : 2110);
          await shot(p, key + '-title');
          if (key === 'skip') await p.locator('.prologue > button').click();
        }
        await expect(p.getByTestId('play-action')).toBeVisible({ timeout: 17000 });
        await wait(p, 1550);
        await shot(p, key + '-round');
      } else {
        await enter(p);
        if (id === 'meter') await deal(p, n, key === 'reject');
        if (id === 'receipt' || id === 'dealer' || id === 'camp') {
          if (id === 'receipt') {
            await shot(p, 'receipt');
            await p.getByText('CONTINUE →', { exact: true }).click();
          }
          await p.locator('.camp-film').waitFor();
          await wait(p, 700);
          await shot(p, key + '-arrival');
          if (id !== 'camp') {
            await p.locator('.camp-film').getByRole('button', { name: 'CONTINUE' }).waitFor();
            await shot(p, key + '-ready');
          } else await wait(p, 1800);
        }
        if (id === 'third' || id === 'lastMove' || id === 'win') {
          if (id !== 'third') {
            const a = p.locator('.cq-action');
            await a.waitFor({ timeout: 45000 });
            await wait(p, 2450);
            await shot(p, key + '-burn');
            await expect(a).toHaveText('CONTINUE', { timeout: 10000 });
            await shot(p, key + '-conquest');
            if (id === 'lastMove') {
              await wait(p, 680);
              await a.click();
            }
          }
          if (id !== 'win') {
            await p.locator('.prologue').waitFor();
            await wait(p, 1000);
            await shot(p, key + '-chapter');
            await wait(p, id === 'third' ? 2900 : 4900);
            await shot(p, key + '-camp');
          }
        }
        if (id === 'gift') {
          await p.getByText('SELECT FLAME', { exact: true }).first().click();
          for (const side of ['1', 'right']) {
            await p.locator('[data-testid^=stoke-flame-][data-testid$="-' + side + '"]').click();
            await wait(p, 700);
          }
          await shot(p, 'invested');
        }
        if (id === 'road') {
          await p.getByTestId('shop-progression-action').click();
          await wait(p, 1700);
          await shot(p, 'depart');
          await wait(p, 3500);
        }
      }
      await wait(p, 1050);
      expect(errors).toEqual([]);
      await c.close();
      await video.saveAs(root + 'recordings/' + key + '.webm');
      log('movies', key, path);
    } finally {
      await c.close();
    }
  });
}
test('six owners across actual campaign surfaces', async ({ page: p }) => {
  test.setTimeout(148000);
  await p.setViewportSize(phone);
  for (let i = 0; i < 6; i++) {
    await p.goto(url('camp', i));
    await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', hues[i], { timeout: 9000 });
    await wait(p, 230);
    await shot(p, 'home' + i);
    await enter(p);
    await expect(p.locator('.night-lab')).toHaveAttribute('data-hue', hues[i]);
    await wait(p, 460);
    await shot(p, 'camp' + i);
    await p.goto(url('road', i));
    await enter(p);
    await p.getByTestId('shop-progression-action').click({ timeout: 4000 });
    await expect(p.getByTestId('run-map-transition')).toHaveAttribute('data-hue', hues[i]);
    await wait(p, 730);
    await shot(p, 'map' + i);
    await p.goto(url('win', i, 'instant'));
    await enter(p);
    await p.locator('.resolution-film[data-phase=ready] footer button').click();
    await expect(p.locator('.cq-lab')).toHaveAttribute('data-hue', hues[i], { timeout: 9700 });
    await expect(p.locator('.cq-action')).toHaveText('CONTINUE');
    await wait(p, 340);
    await shot(p, 'win' + i);
  }
});
test('rewind and terminal ownership', async ({ page: p }) => {
  await p.setViewportSize(phone);
  await p.goto(url('machine', 4, 'instant'));
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'white');
  await enter(p);
  await p.getByTestId('item-inventory-mobile').click({ timeout: 4000 });
  await click(p, 'Use Time Machine');
  await expect(p.getByTestId('stat-temper')).toHaveCount(0);
  await wait(p, 650);
  await p.reload();
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'orange');
  await enter(p);
  await expect(p.locator('.first-title')).toHaveCount(0);
  await p.goto(url('terminal', 5));
  await expect(p.getByRole('button', { name: 'FREE PLAY', exact: true })).toBeEnabled();
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'orange');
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
test('rotating app surfaces', async ({ page: p }) => {
  test.setTimeout(70000);
  async function sweep(label: string, selector: string) {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const out = await p.evaluate((sel) => {
        const els = document.querySelectorAll(sel);
        return [
          els.length,
          ...[...els].flatMap((e) => {
            const r = e.getBoundingClientRect();
            return r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2
              ? [e.className, r.left, r.right, r.top, r.bottom]
              : [];
          }),
        ];
      }, selector);
      expect.soft(out, label + ' ' + width).toEqual([1]);
    }
  }
  await p.goto(url('new'));
  await p.locator('header[data-hue]').waitFor();
  await sweep('home', '.landing-inferno');
  await click(p, 'FREE PLAY');
  await p.locator('.fire-title').waitFor();
  await sweep('opening', '.fire-title h1');
  await p.locator('.prologue > button').press('Enter');
  await p.getByTestId('play-action').waitFor({ timeout: 13000 });
  await sweep('board', '[data-testid=play-action]');
  for (const [id, sel] of [
    ['third', '.chapter-name'],
    ['camp', '.camp-film'],
    ['meter', '.inferno-meter-shell'],
    ['win', '.cq-action'],
  ]) {
    await p.goto(url(id, 4, id === 'win' ? 'instant' : 'sequenced'));
    await enter(p);
    if (id === 'win') await p.locator('.resolution-film[data-phase=ready] footer button').click();
    await p.locator(sel).waitFor({ timeout: 13000 });
    await sweep(id, sel);
    if (id === 'meter') {
      await p.locator('.inferno-meter-continue button').click({ timeout: 2000 });
      await click(p, 'TAKE THE DEAL');
      await p.getByTestId('engulfment-success').waitFor();
      await sweep('reward', '.engulfment-new-multiplier');
    }
  }
});
test('suspended opening and restoration', async ({ page: p }) => {
  const c = await p.context().newCDPSession(p);
  await p.goto(url('new'));
  await click(p, 'FREE PLAY');
  await expect(p.locator('.first-title')).toBeVisible();
  await c.send('Page.setWebLifecycleState', { state: 'frozen' });
  await wait(p, 250);
  await c.send('Page.setWebLifecycleState', { state: 'active' });
  await p.reload();
  await enter(p);
  await expect(p.getByTestId('play-action')).toBeVisible({ timeout: 9000 });
  await expect(p.locator('.first-title')).toHaveCount(0);
});
test('settlement skip and refusal survive return', async ({ page: p }) => {
  for (const reject of [false, true]) {
    await p.goto(url('meter', 2));
    await enter(p);
    await p.locator('.inferno-meter-continue button').click({ timeout: 5000 });
    await click(p, reject ? 'NOT YET' : 'TAKE THE DEAL');
    if (!reject) await p.locator('.deal-skip').dblclick({ timeout: 1700 });
    await wait(p, 550);
    await p.reload();
    await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', reject ? 'blue' : 'green');
    await enter(p);
    await expect(p.locator('.deal-skip')).toHaveCount(0);
    await expect(p.getByTestId('engulfment-success')).toHaveCount(reject ? 0 : 1);
  }
});
test('optimized startup, replacement and return', async ({ page: p }) => {
  test.skip(!archive);
  test.setTimeout(89000);
  await p.setViewportSize(phone);
  await optimized(p);
  const profile = await sampler(p);
  await p.goto('/camp-review?guest=1&identity=camp&level=4&speed=sequenced');
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'orange');
  await expect(p.getByRole('button', { name: 'FREE PLAY', exact: true })).toBeEnabled();
  await profile('production-home', 650);
  for (let i = 0; i < 2; i++) {
    if (i) {
      await click(p, 'NEW FREE PLAY');
      await click(p, 'START FREE PLAY');
    } else await click(p, 'FREE PLAY');
    await expect(p.locator('.first-title')).toHaveCount(1);
    await profile('title' + i, 2850);
    await p.getByTestId('run-map-transition').waitFor({ timeout: 7500 });
    await profile('arrival' + i, 700);
    await p.getByTestId('play-action').waitFor({ timeout: 12000 });
    await profile('dice' + i, 1500);
    await home(p);
    await profile('returned' + i, 700);
    await enter(p);
    await expect(p.locator('.prologue')).toHaveCount(0);
    await p.getByTestId('play-action').waitFor({ timeout: 7000 });
    await home(p);
    await profile('continued' + i, 500);
  }
});
async function home(p: Page) {
  await p.locator('.menu-trigger').click({ timeout: 4500 });
  await click(p, 'Return to main menu');
  await p.locator('header[data-hue]').waitFor({ timeout: 7000 });
}
async function sampler(p: Page) {
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  return async (label: string, ms: number) => {
    const r = await p.evaluate(
      (ms) =>
        new Promise((resolve) => {
          let last = performance.now();
          const start = last,
            frames: number[] = [];
          function tick(t: number) {
            if (t > last) frames.push(t - last);
            last = t;
            if (t - start < ms) return requestAnimationFrame(tick);
            frames.sort((a, b) => a - b);
            resolve({
              p50: frames[Math.floor(frames.length * 0.5)],
              p95: frames[Math.floor(frames.length * 0.95)],
              max: frames.at(-1),
              over50: frames.filter((x) => x > 50).length,
              count: frames.length,
              dom: document.querySelectorAll('*').length,
              svg: document.querySelectorAll('svg *').length,
              canvas: document.querySelectorAll('canvas').length,
              embers: document.querySelectorAll('.id-ash').length,
              animations: document.getAnimations().length,
            });
          }
          requestAnimationFrame(tick);
        }),
      ms,
    );
    await c.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries(
      (await c.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]),
    );
    log('metrics', label, {
      ...(r as object),
      heap: m.JSHeapUsedSize / 1048576,
      listeners: m.JSEventListeners,
      layout: m.LayoutDuration,
      style: m.RecalcStyleDuration,
      script: m.ScriptDuration,
    });
  };
}
test('profile and film returning to a transformed title', async ({ browser, baseURL }) => {
  test.skip(!archive);
  test.setTimeout(65000);
  const c = await browser.newContext({
    baseURL,
    viewport: phone,
    recordVideo: { dir: root + 'raw', size: phone },
  });
  try {
    const p = await c.newPage(),
      v = p.video()!,
      sample = await sampler(p);
    await p.goto(url('camp', 1));
    await enter(p);
    await sample('camp', 880);
    await wait(p, 1000);
    for (let i = 0; i < 3; i++) {
      await home(p);
      await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'red');
      await sample('red' + i, 1000);
      await enter(p);
      await sample('shop' + i, 800);
    }
    await c.close();
    await v.saveAs(root + 'recordings/return.webm');
    log('movies', 'return', url('camp', 1));
  } finally {
    await c.close();
  }
});
test('profile active campaign phases', async ({ page: p }) => {
  test.skip(!archive);
  test.setTimeout(55000);
  await p.setViewportSize(phone);
  const sample = await sampler(p);
  for (const id of ['meter', 'road', 'win', 'lastMove']) {
    await p.goto(url(id, 4, id === 'win' ? 'instant' : id === 'lastMove' ? 'accelerated' : 'sequenced'));
    await enter(p);
    if (id === 'meter') {
      await p.locator('.inferno-meter-continue button').click({ timeout: 5000 });
      await click(p, 'TAKE THE DEAL');
      await sample('change', 1660);
    } else if (id === 'road') {
      await p.getByTestId('shop-progression-action').click({ timeout: 4500 });
      await p.getByTestId('run-map-transition').waitFor({ timeout: 5000 });
      await sample('damaged', 880);
    } else {
      await p.locator('.cq-action').waitFor({ timeout: 28000 });
      await sample(id, 1250);
      if (id === 'lastMove') {
        await expect(p.locator('.cq-action')).toHaveText('CONTINUE');
        await p.locator('.cq-action').click();
        await p.locator('.camp-film').waitFor({ timeout: 5000 });
        await sample('discovery', 1200);
      }
    }
  }
});

async function optimized(p: Page) {
  await p.route('**/*', (r) => {
    const path = decodeURIComponent(new URL(r.request().url()).pathname);
    if (path.startsWith('/api/')) return r.fulfill({ json: { configured: false, user: null } });
    if (path.includes('..')) return r.abort();
    return r.fulfill({
      path: path.startsWith('/assets/') || path.endsWith('.svg') ? 'dist' + path : 'dist/index.html',
    });
  });
  await p.addInitScript(() => {
    localStorage.setItem('roll-call:tips-enabled', 'false');
  });
}
test('cold and warm Camp in built client', async ({ page: p }) => {
  test.skip(!archive);
  test.setTimeout(48000);
  await p.setViewportSize(phone);
  await p.goto('/@vite/client');
  await p.evaluate(async () => {
    const root = '/src/';
    const { checkpoint } = await import(root + 'dev/identity/campaign.ts');
    const { IndexedDbRunRepository, RUN_DATABASE_NAME } = await import(root + 'game/runRepository.ts');
    const repo = new IndexedDbRunRepository(RUN_DATABASE_NAME + '-guest');
    const { run, chunks } = checkpoint('camp', 3);
    await repo.commit('normal', run.session, chunks);
  });
  await optimized(p);
  const sample = await sampler(p);
  for (let i = 0; i < 3; i++) {
    await p.goto('/?guest=1&speed=sequenced');
    await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'green');
    await enter(p);
    await expect(p.locator('.night-lab')).toHaveAttribute('data-hue', 'green', { timeout: 1800 });
    await sample('builtCamp' + i, 820);
  }
});
test('readable short screens at high density', async ({ browser, baseURL }) => {
  const c = await browser.newContext({
    baseURL,
    viewport: { width: 667, height: 375 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  try {
    const p = await c.newPage();
    for (const id of ['third', 'meter', 'camp']) {
      await p.goto(url(id, 4));
      await p.addStyleTag({ content: 'html {font-size: 18px!important}' });
      await enter(p);
      await p
        .locator(id === 'third' ? '.chapter-name' : id === 'meter' ? '.inferno-meter-track' : '.night-lab')
        .waitFor({ timeout: 5000 });
      await wait(p, 680);
      await shot(p, 'wide-' + id);
      if (id === 'meter') {
        await p.locator('.inferno-meter-continue button').click({ timeout: 2200 });
        await expect(p.getByTestId('inferno-deal')).toBeVisible();
        await click(p, 'TAKE THE DEAL');
        await shot(p, 'wide-success');
      }
    }
  } finally {
    await c.close();
  }
});
test('uninterrupted opening through first training', async ({ browser, baseURL }) => {
  test.skip(!archive);
  test.setTimeout(95000);
  const ctx = await browser.newContext({
    baseURL,
    viewport: phone,
    recordVideo: { size: phone, dir: root + 'raw' },
  });
  try {
    const p = await ctx.newPage(),
      v = p.video()!,
      path = url('new') + '&seed=clock-22';
    await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
    await p.goto(path);
    await click(p, 'FREE PLAY');
    await p.getByTestId('run-map-transition').waitFor({ timeout: 7000 });
    await wait(p, 670);
    await shot(p, 'first-road');
    const receipt = p.getByText('CONTINUE →', { exact: true });
    for (let i = 0; i < 12; i++) {
      const playable = p.locator('.scorecard-row:enabled[data-state=playable]');
      await receipt.or(playable.first()).first().waitFor({ timeout: 16000 });
      if (await receipt.count()) break;
      const rows = await playable.evaluateAll((els) =>
        els.map((el) => Number(el.querySelector('[data-testid^="scorecard-score-"]')?.textContent)),
      );
      await playable.nth(rows.indexOf(Math.max(...rows))).click({ timeout: 2000 });
      await p.getByTestId('play-action').click({ timeout: 1800 });
      await wait(p, 450);
    }
    await receipt.click({ timeout: 6000 });
    const ack = p.locator('.camp-film').getByRole('button', { name: 'CONTINUE' });
    await ack.waitFor({ timeout: 8500 });
    await wait(p, 750);
    await ack.click();
    await p.getByTestId('train-ones').click({ timeout: 6500 });
    await wait(p, 950);
    await shot(p, 'trained');
    await ctx.close();
    await v.saveAs(root + 'recordings/onboarding.webm');
    log('movies', 'onboarding', path);
  } finally {
    await ctx.close();
  }
});
test('subsequent services and dynamic departure checkpoints', async ({ page: p }) => {
  test.setTimeout(58000);
  await p.setViewportSize(phone);
  await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  for (const key of ['dealer', 'smith', 'onroad', 'merchant', 'reward']) {
    const route =
      key === 'dealer'
        ? url('dealer', 0, 'instant')
        : key === 'smith'
          ? '/camp-review?reset&road&stop=smith&speed=instant'
          : '/camp-review?reset&pockets&speed=instant&until=' + key;
    await p.goto(route);
    await enter(p);
    if (key === 'dealer' || key === 'smith') {
      const ack = p.locator('.camp-film button');
      await expect(ack).toHaveText('CONTINUE');
      await wait(p, 420);
      await ack.click();
      if (key === 'dealer') {
        await p.locator('[data-testid^=buy-die-]:enabled').first().click({ timeout: 4200 });
        await expect(p.getByRole('button', { name: 'Purchased' })).toBeVisible();
      } else await expect(p.getByTestId('shop-stage-forge')).toBeVisible();
    } else if (key === 'onroad')
      await expect(p.getByRole('button', { name: 'Quest', exact: true }).first()).toBeVisible();
    else {
      const inventory = p.getByTestId('header-item-inventory');
      const take =
        key === 'merchant'
          ? p.locator('.merch-buy:enabled').first()
          : p.getByRole('button', { name: 'TAKE', exact: true }).first();
      await expect(take).toBeVisible();
      await expect(inventory).toHaveCount(0);
      await take.click();
      await expect(inventory).toHaveAttribute('aria-label', /^1 of/);
    }
    await wait(p, 350);
    await shot(p, 'route-' + key);
  }
});
test('Deal cancellation leaves one settled result across playback modes', async ({ page: p }) => {
  await p.setViewportSize(phone);
  for (const speed of ['instant', 'accelerated', 'sequenced']) {
    await p.goto(url('meter', 5, speed));
    await enter(p);
    await p.locator('.inferno-meter-continue button').click({ timeout: 4600 });
    await click(p, 'TAKE THE DEAL');
    const success = p.getByTestId('engulfment-success');
    await expect(success).toHaveAttribute('data-hue', 'orange');
    if (speed === 'instant') await expect(p.locator('.deal-skip')).toHaveCount(0);
    else await expect(p.locator('.deal-skip')).toBeVisible();
    await wait(p, 230);
    await p.reload();
    await enter(p);
    await expect(success).toHaveAttribute('data-hue', 'orange');
    await expect(p.locator('.deal-skip')).toHaveCount(0);
  }
});
test('Daily and Scenario snapshots never supply the independent Free Play hue', async ({ page: p }) => {
  await p.goto('/tests/fixtures/identity-slots.html');
  await p.waitForURL('**/camp-review?identity=parallel&level=2', { timeout: 10000 });
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'blue');
  const levels = await p.evaluate(async () => {
    const root = '/src/';
    const { IndexedDbRunRepository } = await import(root + 'game/runRepository.ts');
    const repo = new IndexedDbRunRepository('identity-review-parallel-2');
    return Promise.all(
      ['normal', 'daily', 'scenario'].map(
        async (slot) => (await repo.load(slot)).session.state.engulfmentLevel,
      ),
    );
  });
  expect(levels).toEqual([2, 4, 5]);
  await p.reload();
  await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue', 'blue');
});
