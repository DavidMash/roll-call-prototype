import { test, expect, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const root = 'artifacts/phase-7d4b/';
const url = (key: string, speed = 'sequenced') =>
  '/camp-review?victory=' + key + '&reset&pilot&speed=' + speed;
async function enter(p: Page) {
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 12000 });
  // A live Guardian clear now pays before conquest. Restored conquests enter directly.
  if (new URL(p.url()).searchParams.get('victory') === 'old') return;
  const earnings = p.locator('.resolution-film[data-phase=ready] footer button');
  await earnings.or(p.locator('.cq-stage')).first().waitFor({ timeout: 30000 });
  if (await earnings.isVisible()) await earnings.click();
}
test('seeded victory', async ({ page: p }) => {
  p.on('pageerror', (e) => console.log(e.message));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(url('first', 'instant'));
  await enter(p);
  await p.waitForTimeout(2500);
  console.log((await p.locator('body').innerText()).slice(-550));
  await expect(p.locator('.cq-action')).toHaveText('CONTINUE', { timeout: 9000 });
  await p.locator('.cq-action').click();
  await p.waitForTimeout(1300);
  await expect(p.locator('body')).toContainText('Select your first Flame');
});
test('cases', async ({ page: p }) => {
  test.setTimeout(150000);
  const issues: string[] = [];
  p.on('pageerror', (e) => issues.push(e.message));
  for (const key of [
    'peace',
    'infernal',
    'ally',
    'retry',
    'police',
    'hexer',
    'enforcer',
    'extreme',
    'engulf',
    'free',
    'failed',
    'ignition',
    'middle',
    'severe',
    'badges5',
  ]) {
    await p.goto(url(key, 'instant'));
    try {
      await enter(p);
      await p.locator('.cq-action').waitFor({ timeout: 6500 });
      console.log(key, await p.locator('.cq-copy').innerText());
      if (['infernal', 'ignition', 'peace'].includes(key))
        await expect(p.locator('[data-castle]').first()).toHaveAttribute(
          'data-castle',
          key === 'peace' ? '0' : '3',
        );
      if (['infernal', 'extreme', 'retry', 'peace'].includes(key))
        await p.screenshot({ path: root + 'raw/' + key + '.png' });
      if (key === 'engulf') {
        await p.locator('.cq-action').click();
        await p.waitForTimeout(750);
        await expect(p.locator('body')).toContainText('earned a Deal');
      }
    } catch {
      issues.push(key + ' ' + (await p.locator('body').innerText()).slice(-155));
    }
  }
  writeFileSync(root + 'raw/issues.json', JSON.stringify(issues));
  expect(issues).toEqual([]);
});
test('rotation, exact inspection, badge overflow and explicit confirmation', async ({ page: p }) => {
  await p.goto(url('extreme', 'instant'));
  await enter(p);
  await p.locator('.cq-C[data-ready=true]').waitFor();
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
    await p.evaluate(() => {
      document.documentElement.style.fontSize = '125%';
    });
    await p.waitForTimeout(120);
    const overflow = await p.evaluate(() => {
      const bottom = document.querySelector('.cq-action')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.cq-copy button,.cq-copy h1,.cq-copy h2,.cq-action'))
        .filter((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.left < 0 ||
            b.top < 0 ||
            b.right > innerWidth + 1 ||
            b.bottom > innerHeight + 1 ||
            (!el.matches('.cq-action') && b.bottom > bottom.top) ||
            el.scrollWidth > el.clientWidth + 2
          );
        })
        .map((el) => el.outerHTML.slice(0, 65));
    });
    expect.soft(overflow, width + 'x' + height).toEqual([]);
    if ([320, 667, 768, 1920].includes(width))
      await p.screenshot({ path: root + 'screenshots/size-' + width + '.png' });
  }
  await p.getByLabel('View all obtained badges').click();
  await expect(p.locator('dialog p')).toHaveCount(16);
  await p.keyboard.press('Escape');
  await p.locator('.cq-number').first().click();
  await expect(p.locator('dialog')).toContainText('123');
  await p.keyboard.press('Escape');
  await expect(p.locator('.cq-action')).toHaveText('CONTINUE');
});
test('skip, visibility and reload at each beat', async ({ page: p }) => {
  test.setTimeout(120000);
  for (const ms of [100, 2350, 4930, 0]) {
    await p.goto(url('badges5'));
    await enter(p);
    const a = p.locator('.cq-action');
    await a.waitFor({ timeout: 22000 });
    if (!ms) {
      await a.dblclick();
      await expect(a).toHaveText('CONTINUE');
      await p.waitForTimeout(500);
      await a.focus();
      await p.keyboard.press('Enter');
      await expect(a).toHaveCount(0);
      await p.reload();
      await p.getByRole('button', { name: /^Continue Free Play/ }).click();
      await expect(p.locator('.camp-film,.chapter-name').first()).toBeVisible();
      await p.waitForTimeout(800);
      await expect(a).toHaveCount(0);
      break;
    }
    await p.waitForFunction(
      (n) => Number(document.querySelector('.cq-stage')?.getAttribute('data-ms')) >= n,
      ms,
    );
    if (ms === 100) {
      await p.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await p.waitForTimeout(80);
      const t = await p.locator('.cq-stage').getAttribute('data-ms');
      await p.waitForTimeout(300);
      expect(await p.locator('.cq-stage').getAttribute('data-ms')).toBe(t);
    }
    await p.reload();
    await enter(p);
    await expect(a).toHaveText('CONTINUE');
    await expect(p.locator('.cq-awards button')).toHaveCount(5);
  }
});
for (const name of [
  'first',
  'inferno',
  'peace',
  'infernal',
  'ignition',
  'ally',
  'retry',
  'badges5',
  'inspect',
  'accelerated',
  'instant',
  'reduced',
  'skip',
  'reload',
  'landscape',
  'desktop',
  'old',
]) {
  test('record ' + name, async ({ browser, baseURL }) => {
    test.skip(!process.env.CONQUEST_MEDIA);
    test.setTimeout(65000);
    const [width, height] = name === 'landscape' ? [667, 375] : name === 'desktop' ? [1280, 800] : [390, 844];
    const size = { width, height };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: name === 'reduced' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage();
    const shot = (id: string) => p.screenshot({ path: root + 'screenshots/' + id + '.png' });
    const key = ['accelerated', 'instant', 'reduced', 'skip', 'reload', 'landscape', 'desktop'].includes(name)
      ? 'badges3'
      : name === 'inspect'
        ? 'badges16'
        : name;
    try {
      await p.goto(url(key, ['accelerated', 'instant'].includes(name) ? name : 'sequenced'));
      await enter(p);
      if (name === 'old') {
        await p.locator('.outcome-continue').waitFor({ timeout: 21000 });
        await p.waitForTimeout(1700);
        await expect(p.locator('.cq-scene')).toHaveCount(0);
        await shot(name);
        console.log((await p.locator('body').innerText()).slice(-135));
        return;
      }
      const a = p.locator('.cq-action');
      // The controlled fixture starts before the full battle, including recovery and NPC turns.
      await a.waitFor({ timeout: 50000 });
      if (name === 'skip') await a.dblclick();
      if (name === 'reload') {
        await p.waitForTimeout(2300);
        await p.reload();
        await enter(p);
      }
      if (name === 'first' || name === 'ignition') {
        for (const ms of [450, 2350, 3660]) {
          await p.waitForFunction(
            (n) => Number(document.querySelector('.cq-stage')?.getAttribute('data-ms')) >= n,
            ms,
          );
          await shot(name + '-' + ms);
        }
      }
      await expect(p.locator('.cq-C[data-ready=true][data-flag=B]')).toBeVisible({ timeout: 11000 });
      await expect(p.locator('.cq-scene')).toHaveAttribute('data-still', String(name === 'reduced'));
      await expect(p.locator('.cq-number').last()).toHaveText(
        name === 'retry' ? '29G' : ['ally', 'peace', 'infernal', 'ignition'].includes(name) ? '38G' : '71G',
      );
      await p.waitForTimeout(650);
      await shot(name);
      if (name === 'inspect') {
        await p.locator('.achievement-badge').first().click();
        await p.waitForTimeout(1150);
        await shot('detail');
        await p.keyboard.press('Escape');
        await p.getByLabel('View all obtained badges').click();
        await p.waitForTimeout(1400);
        await shot('all');
        await p.keyboard.press('Escape');
      }
      await p.waitForTimeout(750);
      await a.click();
      await expect(a).toHaveCount(0);
      await p.waitForTimeout(name === 'inferno' ? 9500 : 900);
      if (name === 'inferno') {
        console.log((await p.locator('body').innerText()).slice(-205));
        await expect(p.locator('body')).toContainText('Select your first Flame');
        await shot('next');
      }
    } finally {
      await ctx.close();
      await p.video()!.saveAs(root + 'recordings/' + name + '.webm');
    }
  });
}
test('profile cold and warm campaign', async ({ page: p }) => {
  test.setTimeout(170000);
  await p.setViewportSize({ width: 390, height: 844 });
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  const result = [];
  async function sample() {
    await c.send('HeapProfiler.collectGarbage');
    return {
      ...Object.fromEntries(
        (await c.send('Performance.getMetrics')).metrics
          .filter((x) => ['JSHeapUsedSize', 'Nodes', 'JSEventListeners'].includes(x.name))
          .map((x) => [x.name, x.value]),
      ),
      ...(await p.evaluate(() => ({
        dom: document.querySelectorAll('*').length,
        svg: document.querySelectorAll('svg *').length,
        animations: document.getAnimations().length,
        conquest: document.querySelectorAll('.cq-scene').length,
      }))),
    };
  }
  for (const id of ['infernal', 'infernal', 'badges5']) {
    await p.goto(url(id));
    await enter(p);
    await p.evaluate(() => {
      const frames: number[][] = [];
      Object.assign(window, { frames7: frames });
      let last = performance.now();
      function tick(now: number) {
        const el = document.querySelector('.cq-stage');
        if (el) frames.push([+el.getAttribute('data-ms')!, now - last]);
        last = now;
        if (!frames.length || el) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await p.locator('.cq-scene[data-ready=true]').waitFor({ timeout: 50000 });
    const start = await sample();
    if (id === 'badges5')
      for (let i = 0; i < 6; i++) {
        await p.locator('.achievement-badge').first().click();
        await p.keyboard.press('Escape');
      }
    await p.waitForTimeout(result.length ? 1500 : 10000);
    const idle = await sample();
    const frames = await p.evaluate(() => (window as unknown as { frames7: number[][] }).frames7);
    const t = Date.now();
    await p.locator('.cq-action').click();
    await expect(p.locator('.cq-scene')).toHaveCount(0);
    const exit = Date.now() - t;
    await p.waitForTimeout(600);
    result.push({ id, start, idle, frames, exit, end: await sample() });
    writeFileSync(root + 'raw/performance.json', JSON.stringify(result));
  }
});
test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } });
  test('two taps on Skip never continue, a deliberate third does', async ({ page: p }) => {
    await p.goto(url('first', 'accelerated'));
    await enter(p);
    const a = p.locator('.cq-action');
    await expect(a).toHaveText('SKIP', { timeout: 16000 });
    await a.tap();
    await a.tap();
    await expect(a).toHaveText('CONTINUE');
    await p.waitForTimeout(550);
    await a.tap();
    await expect(a).toHaveCount(0);
    await expect(p.getByText('Select your first Flame.', { exact: false }).first()).toBeVisible({
      timeout: 13000,
    });
  });
});
