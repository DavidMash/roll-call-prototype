import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = 'artifacts/phase-7f4c/';
const methods = ['A', 'B', 'C', 'D', 'Hybrid'];
const url = (method: string, params: string) =>
  '/pixel-lab?clean=1&capture=1&method=' + method + '&' + params;
const subjects: Record<string, string> = {
  title: 'scene=opening',
  dealer: 'scene=eyes&actor=Dealer',
  village: 'scene=map&edge=Village&leg=6&damage=000000&seed=lantern-8&kingdom=draconian',
  camp: 'scene=camp',
  reference: 'scene=reference&glow=off',
  white: 'scene=map&leg=conquest&damage=333333&hue=white&heat=3',
  pine: 'scene=map&leg=2&damage=000000&kingdom=clockwork&edge=Woodland',
  peaks: 'scene=map&leg=5&damage=000000&edge=Foothills&seed=lantern-8&kingdom=draconian',
  infernal: 'scene=map&heat=3&leg=6&damage=333333',
  severe: 'scene=camp&heat=3&hue=purple',
  home: 'scene=home',
  wanderer: 'scene=eyes&actor=pilgrim',
  delight: 'scene=eyes&actor=pilgrim&pose=pleased',
  king: 'scene=eyes&actor=draconian',
  caravan: 'scene=eyes&actor=caravan',
  enforcer: 'scene=eyes&actor=enforcer',
  hexer: 'scene=eyes&actor=hexer',
  inferno: 'scene=eyes&actor=Inferno',
  visit: 'scene=visitor&visitor=caravan',
  discovery: 'scene=discovery&discovery=Dealer',
  gear: 'scene=camp&state=0&lighting=off',
};
const phone = { width: 390, height: 844 };
async function ready(p: Page) {
  await p.locator('.px-field').waitFor({ timeout: 9000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(195);
}
for (const method of methods)
  test('proof ' + method, async ({ page: p }) => {
    test.setTimeout(55000);
    const errors: string[] = [];
    p.on('pageerror', (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    await p.setViewportSize(phone);
    for (const [name, q] of Object.entries(subjects)) {
      await p.goto(url(method, q + '&ms=' + (name === 'discovery' ? 1670 : 2380)));
      await ready(p);
      if (name === 'title' && ['D', 'Hybrid'].includes(method))
        await expect(p.locator('.landing-inferno svg')).toHaveCount(7);
      if (name === 'village' && method === 'C')
        expect(await p.locator('[data-feature] .terrain[style*="path("]').count()).toBeGreaterThan(7);
      if (name === 'village') expect(await p.locator('[data-feature]').count()).toBeGreaterThan(8);
      await p.screenshot({ path: root + 'shots/' + name + '-' + method + '.png' });
    }
    expect(errors).toEqual([]);
  });
test('material occupancy', async ({ browser, baseURL }) => {
  test.setTimeout(150000);
  mkdirSync(root + 'pixels', { recursive: true });
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    const c = await browser.newContext({
      baseURL,
      deviceScaleFactor: dpr,
      viewport: { width: 400, height: 240 },
    });
    try {
      const p = await c.newPage();
      p.on('pageerror', (e) => console.log(e.message));
      for (const method of ['A', 'B', 'C', 'Hybrid']) {
        await p.goto(url(method, 'scene=reference&grid=medium&eyes=match&backdrop=transparent&ms=0'));
        await ready(p);
        for (const bg of ['transparent', 'black', 'white', 'magenta']) {
          await p.locator('.px-field').evaluate((el, b) => el.setAttribute('data-backdrop', b), bg);
          await p.screenshot({
            path: root + 'pixels/' + [method, dpr, bg].join('-') + '.png',
            omitBackground: true,
          });
        }
        if (method === 'Hybrid') {
          await p.setViewportSize({ width: 375, height: 667 });
          await p.locator('.px-field').evaluate((el) => el.setAttribute('data-backdrop', 'black'));
          await p.screenshot({ path: root + 'pixels/rotate-' + dpr + '.png' });
          await p.setViewportSize({ width: 400, height: 240 });
        }
      }
    } finally {
      await c.close();
    }
  }
});
test('physical layers', async ({ page: p }) => {
  test.setTimeout(60000);
  await p.setViewportSize(phone);
  for (const method of methods)
    for (const target of ['dealer', 'title']) {
      await p.goto(
        url(
          method,
          subjects[target] +
            '&ms=2380&glow=off&backdrop=transparent' +
            (target === 'title' ? '&isolate=title' : ''),
        ),
      );
      await ready(p);
      await p.screenshot({ omitBackground: true, path: root + 'pixels/' + target + '-' + method + '.png' });
      if (method === 'A') {
        await p.addStyleTag({ content: '.px-field * {filter:none!important;text-shadow:none!important}' });
        await p.screenshot({ omitBackground: true, path: root + 'pixels/' + target + '-vector.png' });
      }
    }
});
test('film', async ({ browser, baseURL }) => {
  test.setTimeout(95000);
  for (const [name, q, duration] of [
    ['opening', 'scene=opening', 5700],
    ['eyes', 'scene=eyes&actor=pilgrim', 8800],
    ['dealer', 'scene=discovery&discovery=Dealer', 4000],
    ['visitor', 'scene=visitor&visitor=caravan', 5200],
    ['route', 'scene=map&leg=all&damage=333333', 9500],
    ['wide', 'scene=opening', 5500],
    ['ordinary', 'scene=camp&heat=3&hue=blue', 5700],
  ] as const) {
    const viewport = name === 'wide' ? { width: 844, height: 390 } : phone;
    const c = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: root + 'raw', size: viewport },
    });
    const p = await c.newPage(),
      v = p.video()!;
    try {
      await p.goto(url('Hybrid', q));
      await ready(p);
      await p.waitForTimeout(duration);
    } finally {
      await c.close();
    }
    await v.saveAs(root + 'takes/' + name + '.webm');
    await v.delete();
  }
});
test('frame windows', async ({ page: p }) => {
  test.setTimeout(160000);
  await p.setViewportSize({ width: 700, height: 844 });
  const session = await p.context().newCDPSession(p);
  const rows: unknown[] = [];
  for (const method of ['A', 'C', 'Hybrid']) {
    await p.goto('/pixel-lab?phone=1&heat=3&leg=all&damage=333333&method=' + method);
    for (const [scene, ms] of [
      ['opening', 3500],
      ['map', 2650],
      ['camp', 1550],
      ['eyes', 1600],
      ['discovery', 2400],
      ['visitor', 2950],
      ['map', 1200],
      ['opening', 2350],
      ['camp', 1150],
    ] as const) {
      const start = Date.now();
      if (scene === 'map' && ms === 1200) await p.getByLabel('leg', { exact: true }).selectOption('conquest');
      await p.getByLabel('scene', { exact: true }).selectOption(scene);
      await p.locator('.px-field').waitFor();
      const ready = Date.now() - start;
      const sample = await p.evaluate(async (duration) => {
        const frames: number[] = [];
        let last = performance.now();
        const begin = last;
        while (last - begin < duration) {
          const n = await new Promise<number>((r) => requestAnimationFrame(r));
          if (n > last) frames.push(+(n - last).toFixed(2));
          last = n;
        }
        const panel = document.querySelector<HTMLElement>('.px-field')!;
        const sorted = frames.slice(5).sort((a, b) => a - b);
        return {
          frames: frames.length,
          median: sorted[Math.floor(sorted.length / 2)],
          p95: sorted[Math.floor(sorted.length * 0.95)],
          max: Math.max(...frames),
          stalls: frames.filter((x) => x > 50).length,
          dom: document.querySelectorAll('*').length,
          canvas: document.querySelectorAll('canvas').length,
          cache: panel.dataset.cache,
          atlas: panel.dataset.atlas,
        };
      }, ms);
      const heapBefore = (await session.send('Runtime.getHeapUsage')).usedSize;
      await session.send('HeapProfiler.collectGarbage');
      rows.push({
        method,
        scene,
        ms,
        ready,
        ...sample,
        ...(await session.send('Memory.getDOMCounters')),
        heapBefore,
        heap: (await session.send('Runtime.getHeapUsage')).usedSize,
      });
      writeFileSync(root + 'frames.json', JSON.stringify(rows, null, 2));
    }
  }
});
test('responsive inspector', async ({ browser, baseURL }) => {
  test.setTimeout(70000);
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    const c = await browser.newContext({ baseURL, deviceScaleFactor: dpr, viewport: phone });
    try {
      const p = await c.newPage();
      await p.goto(url('Hybrid', 'ms=2400'));
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [667, 375],
        [844, 390],
        [768, 1024],
        [1280, 800],
      ]) {
        await p.setViewportSize({ width, height });
        await ready(p);
        const box = (await p.locator('.landing-title-main').boundingBox())!;
        expect(box.x).toBeGreaterThan(0);
        expect(box.y).toBeGreaterThan(0);
        await expect(p.locator('.landing-inferno svg')).toHaveCount(7);
        if (width === 390 || width === 667)
          await p.screenshot({ path: root + 'pixels/layout-' + width + '-' + dpr + '.png' });
      }
    } finally {
      await c.close();
    }
  }
});
test('alignment, magnification and campaign portraits', async ({ page: p }) => {
  test.setTimeout(78000);
  await p.setViewportSize(phone);
  for (const method of ['A', 'Hybrid']) {
    await p.goto(
      '/camp-review?reset&pixelArt=fine&speed=sequenced&powerBattle=5-draconian-ally&pilot&method=' + method,
    );
    await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 15000 });
    await p.locator('.turn-band .character-art:visible').first().waitFor({ timeout: 25000 });
    expect(
      await p
        .locator('canvas')
        .evaluateAll((els) => els.every((el) => !getComputedStyle(el).filter.includes('grid'))),
    ).toBe(true);
    await p.waitForTimeout(320);
    await p.screenshot({ path: root + 'pixels/battle-' + method + '.png' });
  }
  await p.goto('/pixel-lab?method=Hybrid&ms=2380&phone=1');
  await p.getByRole('button', { name: 'Inspect lossless PNG' }).click();
  await p.locator('dialog input').setInputFiles(root + 'shots/title-Hybrid.png');
  await expect(p.locator('dialog output')).toContainText('title-Hybrid');
  await p.getByRole('button', { name: '8×' }).click();
  await p.locator('dialog canvas').hover({ position: { x: 35, y: 20 } });
  await expect(p.locator('dialog output')).toContainText('alpha');
  await p.keyboard.press('Escape');
  for (const align of ['fractional', 'integer']) {
    await p.goto(url('C', 'scene=eyes&actor=Dealer&align=' + align + '&ms=2380&glow=off'));
    await ready(p);
    await p.screenshot({ path: root + 'pixels/align-' + align + '.png' });
    await p.locator('.px-solo').evaluate((el) => {
      el.style.transform = 'translate(.5px,.25px) scale(1.125)';
    });
    await p.screenshot({ path: root + 'pixels/transform-' + align + '.png' });
  }
});
test('browser magnification and simultaneous previews', async ({ page: p }) => {
  await p.setViewportSize({ width: 1040, height: 720 });
  await p.goto('/pixel-lab?phone=1&compare=methods&scene=map&leg=6&ms=1220&edge=Village');
  await expect(p.locator('.px-field')).toHaveCount(5);
  const ids = await p.locator('filter[id]').evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(new Set(ids).size).toBe(ids.length);
  const all = await p
    .locator('.px-field')
    .evaluateAll((nodes) =>
      nodes.map((el) => [...el.querySelectorAll('[data-feature]')].map((n) => n.getAttribute('transform'))),
    );
  for (const view of all) expect(view).toEqual(all[0]);
  await p.goto(url('Hybrid', 'scene=eyes&actor=Dealer&ms=2380&glow=off'));
  await p.setViewportSize(phone);
  const s = await p.context().newCDPSession(p);
  await s.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.25 });
  await ready(p);
  await p.screenshot({ path: root + 'pixels/zoom.png' });
  await s.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
});
test('offline package', async ({ page: p }) => {
  const { pathToFileURL } = await import('node:url');
  await p.goto(pathToFileURL(root + 'gallery.html').href);
  await expect(p.locator('figure img').first()).toBeVisible();
  await p.locator('#subject').selectOption('dealer');
  await p.locator('#zoom').selectOption('8');
  await p.locator('#lines').check();
  await expect(p.locator('figure.grid')).toHaveCount(2);
  await expect
    .poll(async () =>
      p
        .locator('figure img')
        .evaluateAll((els) => els.every((el) => (el as HTMLImageElement).naturalWidth === 390)),
    )
    .toBe(true);
  await expect
    .poll(() => p.locator('video').evaluate((v) => (v as HTMLVideoElement).readyState))
    .toBeGreaterThan(0);
});
test('recheck reference plate across all methods', async ({ page: p }) => {
  await p.setViewportSize(phone);
  for (const method of methods) {
    await p.goto(url(method, subjects.reference + '&ms=2380'));
    await ready(p);
    await p.screenshot({ path: root + 'shots/reference-' + method + '.png' });
  }
});
