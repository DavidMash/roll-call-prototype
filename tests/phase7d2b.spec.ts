import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { shot, type Film } from '../src/dev/camp/discovery';
const out = 'artifacts/phase-7d2b/';
const cast = ['Trainer', 'Dealer', 'Inferno', 'Smith'] as const;
const url = (name: Film, q = '') =>
  '/camp-lab?view=Cinema&left=pines&right=houses&clean=1&film=' +
  name +
  '&' +
  q +
  (q.includes('speed=') ? '' : '&speed=sequenced');
async function open(page: Page, name: Film, q = '') {
  await page.goto(url(name, q));
  await page.locator('.camp-film').waitFor({ timeout: 8000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.querySelectorAll('image'), (el) => {
        const im = new Image();
        im.src = el.href.baseVal;
        return im.decode();
      }),
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
test('introduction bounds', async ({ page }) => {
  await open(page, 'Inferno', 'pause=1&at=3650');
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
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(90);
    for (const size of [16, 20]) {
      await page.evaluate((px) => (document.documentElement.style.fontSize = px + 'px'), size);
      const bounds = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const eyes = box('[data-rise]'),
          title = box('h1'),
          service = box('[data-service]'),
          button = box('.camp-film button');
        return [
          eyes.top > 0,
          eyes.bottom < title.top,
          title.bottom <= service.top,
          service.bottom < button.top,
          button.bottom <= innerHeight,
          button.height >= 44,
          button.left > 0,
        ];
      });
      expect(bounds, width + ' ' + size).toEqual(Array(7).fill(true));
    }
  }
});
test('plates', async ({ page }) => {
  test.skip(!process.env.CAMP_MEDIA);
  test.setTimeout(150000);
  mkdirSync(out + 'screenshots', { recursive: true });
  const manifest: Record<string, string> = {};
  async function plate(label: string, film: Film, at: number, q = '', width = 390, height = 844) {
    await page.setViewportSize({ width, height });
    await open(page, film, 'pause=1&at=' + at + '&' + q);
    manifest[label] = page.url();
    await page.screenshot({ path: out + 'screenshots/' + label + '.png' });
  }
  for (const n of cast)
    for (const t of [0.42, 0.52, 0.6, 0.73, 1])
      await plate(n + Math.round(t * 100), n, Math.round(shot(n, 0).duration * t));
  for (let j = 0; j <= 4; j++) await plate('camp' + j, 'Visit', 750, 'prior=' + j);
  for (const n of [100, 115, 120])
    await plate('light' + n, 'Visit', 750, 'ambient=' + n + (n === 100 ? '&pine=0' : ''));
  for (const n of [0, 1]) await plate('look' + n, 'Smith', 1050, 'react=' + n, 540, 1170);
  await plate('quiet', 'Inferno', 1900, 'reduced=1');
  await plate('quiet2', 'Dealer', 1450, 'reduced=1');
  await plate('wide', 'Smith', 1550, '', 844, 390);
  await plate('desk', 'Dealer', 3050, '', 1280, 800);
  writeFileSync(out + 'urls.json', JSON.stringify(manifest, null, 2));
});
test('real time trajectories, reaction, return and cadence', async ({ page }) => {
  test.setTimeout(85000);
  await page.addInitScript(() => {
    const w = window as typeof window & { measures: unknown };
    let start = 0,
      last = 0,
      clipped = false,
      reacted = false;
    const frames: number[] = [];
    function sample(now: number) {
      const stage = document.querySelector('.camp-film');
      if (stage?.getAttribute('data-paused') === 'false') {
        if (!start) start = now;
        if (last) frames.push(now - last);
        last = now;
        for (const el of stage.querySelectorAll('[data-object], [data-rise]')) {
          const b = el.getBoundingClientRect();
          if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth) clipped = true;
        }
        const p = stage.querySelector('[data-eye] ellipse') as SVGGraphicsElement | null;
        if (p && Math.abs(p.transform.baseVal.getItem(0).matrix.e) > 2) reacted = true;
        if (stage.hasAttribute('data-ready')) {
          frames.sort((a, b) => a - b);
          w.measures = {
            duration: Math.round(now - start),
            clipped,
            reacted,
            median: frames[Math.floor(frames.length * 0.5)],
            p95: frames[Math.floor(frames.length * 0.95)],
            max: frames.at(-1),
            particles: stage.querySelectorAll('[data-burst] rect').length,
            svg: stage.querySelectorAll('svg *').length,
          };
          return;
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of cast) {
      await open(page, name, 'pause=1' + (width === 390 ? '' : '&speed=accelerated'));
      await page.keyboard.press('p');
      await page.waitForFunction(() => Boolean((window as any).measures), null, { timeout: 6000 });
      const m = await page.evaluate(() => (window as any).measures);
      console.log(name, width, JSON.stringify(m));
      expect(m.clipped).toBe(false);
      expect(m.reacted).toBe(name !== 'Trainer');
      expect(Math.abs(m.duration - shot(name, 0).duration * (width === 390 ? 1 : 0.42))).toBeLessThan(300);
      await expect(page.locator('[data-camp]')).toHaveCSS('opacity', '0');
      await expect(page.locator('[data-rise]')).toHaveCSS('opacity', '1');
      await expect(page.locator('h1')).toHaveText('THE ' + name.toUpperCase());
      const resting = await page.locator('[data-object]').evaluateAll((nodes) =>
        nodes
          .slice(0, 3)
          .map((n) => (n as SVGGraphicsElement).transform.baseVal.consolidate()?.matrix ?? new DOMMatrix())
          .map((m) => [m.e, m.f]),
      );
      expect(resting).toEqual([
        [0, 0],
        [-66, 5],
        [66, 7],
      ]);
    }
  }
});
test('suspension, rotation, skip without acknowledgment and instant visits', async ({ page }) => {
  await open(page, 'Inferno');
  const button = page.locator('.camp-film button');
  await expect(button).toBeFocused();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const before = await page.locator('[data-rise]').getAttribute('transform');
  await page.waitForTimeout(480);
  expect(await page.locator('[data-rise]').getAttribute('transform')).toEqual(before);
  await page.setViewportSize({ width: 667, height: 375 });
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(150);
  const pos = await button.boundingBox();
  await button.dblclick();
  await expect(button).toHaveText('CONTINUE');
  expect(await button.boundingBox()).toEqual(pos);
  await page.waitForTimeout(470);
  await button.dispatchEvent('keydown', { key: 'Enter', repeat: true });
  await expect(button).toHaveText('CONTINUE');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Preview complete · First Flame/)).toBeVisible();
  await page.goto(url('Visit', 'speed=instant'));
  await expect(page.getByText(/Preview complete · Camp menu/)).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await open(page, 'Trainer', 'speed=instant');
  await expect(button).toHaveText('CONTINUE');
  await open(page, 'Smith', 'reduced=1&pause=1&at=1450');
  await expect(page.locator('[data-burst]')).toHaveCount(0);
  await expect(page.locator('[data-object=hammer]')).toHaveAttribute(
    'transform',
    'translate(66 7) rotate(-22)',
  );
});
test('repeated restart, scrub, pause, skip and teardown', async ({ page }) => {
  await page.goto(url('Dealer').replace('clean=1', 'clean=0'));
  const cdp = await page.context().newCDPSession(page);
  for (let j = 1; j <= 15; j++) {
    await page.getByRole('button', { name: 'Restart' }).click();
    await page.locator('.camp-film button').click();
    await expect(page.locator('.camp-film button')).toHaveText('CONTINUE');
    if (j % 5 === 0) {
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      console.log(
        'cycles',
        j,
        Math.round(usedSize / 10485.76) / 100,
        await cdp.send('Memory.getDOMCounters'),
      );
    }
  }
  await page.getByRole('button', { name: 'Burst' }).click();
  await expect(page.locator('[data-halo]')).toHaveCSS('opacity', '0.64');
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.camp-film button')).toHaveText('CONTINUE');
  await page.getByLabel('View', { exact: true }).selectOption('Eyes');
  await expect(page.locator('[data-rise],canvas,[data-burst]')).toHaveCount(0);
});
const clips: [string, Film, string?, number?, number?][] = [
  ['01-trainer', 'Trainer'],
  ['02-dealer', 'Dealer'],
  ['03-inferno', 'Inferno'],
  ['04-smith', 'Smith'],
  ['05-sequence', 'Sequence'],
  ['06-visit', 'Visit', 'prior=4'],
  ['07-accelerated', 'Dealer', 'speed=accelerated'],
  ['08-reduced', 'Inferno', 'reduced=1'],
  ['09-skip', 'Smith'],
  ['10-landscape', 'Smith', '', 844, 390],
  ['11-desktop', 'Inferno', '', 1280, 800],
];
for (const [file, name, q = '', width = 540, height = 1170] of clips)
  test('film ' + file, async ({ browser, baseURL }) => {
    test.skip(!process.env.CAMP_MEDIA);
    test.setTimeout(50000);
    mkdirSync(out + 'recordings', { recursive: true });
    const size = { width, height };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: out + 'raw', size },
    });
    try {
      const page = await ctx.newPage();
      await open(page, name, q + '&pause=1');
      await page.keyboard.press('p');
      if (file === '09-skip') {
        await page.waitForTimeout(630);
        await page.locator('.camp-film button').click();
      }
      if (name === 'Sequence' || name === 'Visit') {
        for (let j = 0; j <= (name === 'Sequence' ? 4 : 0); j++) {
          await expect(page.locator('[data-take=Visit] [data-eye]')).toHaveCount(name === 'Sequence' ? j : 4);
          if (name === 'Visit' || j === 4) break;
          const stage = page.locator('[data-take=' + cast[j] + '][data-ready]');
          await stage.waitFor({ timeout: 6800 });
          await page.waitForTimeout(2550);
          await stage.locator('button').click();
        }
        await expect(page.getByText(/Preview complete/)).toBeVisible();
      } else {
        await page.locator('[data-ready]').waitFor({ timeout: 6200 });
        await page.waitForTimeout(3000);
        if (file === '09-skip') {
          await page.locator('.camp-film button').click();
          await expect(page.getByText(/Preview complete · Forging/)).toBeVisible();
          await page.waitForTimeout(440);
        }
      }
      await page.close();
      await page.video()!.saveAs(out + 'recordings/' + file + '.webm');
      await page.video()!.delete();
    } finally {
      await ctx.close();
    }
  });
