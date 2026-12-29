import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7d3b1/',
  media = !!process.env.CAMP_MEDIA;
const map = '/map-lab?road=1&clean=1&',
  camp = '/camp-lab?clean=1&';
const geo = 'seed=coal-3&kingdom=militant&chapter=5&edge=Woodland&';
const phone = { width: 390, height: 844 };
const shot = async (p: Page, n: string) => {
  if (media) await p.screenshot({ path: root + 'screenshots/' + n + '.png' });
};
const load = async (p: Page, s: string) => {
  await p.goto(s);
  await p
    .locator(s.startsWith(camp) ? '[data-layer=hearth]' : '[data-travel]')
    .first()
    .waitFor({ timeout: 8000 });
};
test.use({ viewport: phone });
test('six legs, controlled fire, permanent ashes, intact future markers', async ({ page: p }) => {
  await load(p, map + geo + 'all=1&bands=012330');
  for (let i = 1; i <= 6; i++) {
    const leg = p.locator('[data-travel][data-round="' + i + '"]');
    await leg.waitFor();
    await expect(leg.locator('[data-current]')).toHaveCount(1);
    await expect(leg.locator('[data-site]')).toHaveCount(i);
    await expect(leg.locator('[data-segment]')).toHaveCount(i);
    await expect(leg.locator('[data-location="3"] [data-site]')).toHaveCount(i > 3 ? 1 : 0);
    await expect(leg.locator('[data-origin] [data-blaze]')).toHaveCount(0, { timeout: 1300 });
  }
});
test('environment survives remount, resizing, interruption, skip and Instant', async ({ page: p }) => {
  const same = map + geo + 'round=6&bands=333333&';
  const state = () =>
    p
      .locator('[data-feature],[data-site],[data-castle]')
      .evaluateAll((xs) =>
        xs.map((e) => [
          e.getAttribute('data-scar'),
          e.getAttribute('data-site'),
          e.getAttribute('data-castle'),
        ]),
      );
  await load(p, same + 'progress=50&event=merchant');
  const initial = await state();
  await p.reload();
  await p.locator('[data-sign]').waitFor();
  expect(await state()).toEqual(initial);
  await p.setViewportSize({ width: 844, height: 390 });
  expect(await state()).toEqual(initial);
  await load(p, same + 'event=merchant');
  await p.getByRole('button', { name: /^skip$/i }).click();
  await p
    .getByRole('button', { name: /continue to camp/i })
    .first()
    .click({ timeout: 9500 });
  await p.locator('[data-travel]').waitFor();
  expect(await state()).toEqual(initial);
  await load(p, same + 'speed=instant');
  expect(await state()).toEqual(initial);
  await load(p, same + 'reduced=1');
  expect(await state()).toEqual(initial);
  expect(await p.locator('.atlas').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});
test('all breakpoints and repeated fire cleanup', async ({ page: p }) => {
  test.setTimeout(75000);
  await load(p, map + geo + 'round=6&bands=333333&progress=50&event=police');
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
    for (const selector of ['[data-current]', '[data-castle]', '[data-sign]', '.atlas'])
      await expect(p.locator(selector)).toBeInViewport();
    const r = (await p.locator('.atlas').boundingBox())!;
    expect(Math.abs(r.height - r.width)).toBeLessThan(2);
    await shot(p, 'size-' + width);
  }
  await p.setViewportSize(phone);
  await load(p, '/map-lab?road=1&' + geo + 'round=6&bands=333333&speed=accelerated');
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  for (let i = 1; i <= 12; i++) {
    await p.getByText('Replay', { exact: true }).click();
    await expect(p.locator('[data-travel]')).toHaveAttribute('data-travel', '1');
    if (i % 4 === 0) {
      await c.send('HeapProfiler.collectGarbage');
      console.log(
        'repeat',
        i,
        await c.send('Memory.getDOMCounters'),
        (await c.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value,
        await p.locator('.atlas svg *').count(),
      );
    }
  }
});
test('matched artwork', async ({ page: p }) => {
  test.skip(!media);
  test.setTimeout(160000);
  const still = async (n: string, s: string) => {
    await load(p, s);
    await shot(p, n);
  };
  for (let i = 0; i < 4; i++) await still('camp-' + i, camp + 'heat=' + i + '&pause=1');
  for (const t of [0, 14, 44]) await still('ash-' + t, map + geo + 'round=4&progress=' + t);
  for (const [name, bands] of Object.entries({ peace: '000000', rise: '122330', infernal: '333333' }))
    for (let i = 1; i <= 6; i++)
      await still(name + i, map + geo + 'bands=' + bands + '&round=' + i + '&progress=68');
  const end = map + geo + 'round=6&progress=100&';
  for (const [key, v] of Object.entries({
    low: '111110',
    medium: '222220',
    early: '300000',
    late: '000030',
    rest: '000000',
    light: '000001',
    trial: '000003',
    partial: '122221',
    burning: '333330',
    hell: '333333',
  }))
    await still(
      key,
      end + 'bands=' + v + (['low', 'medium', 'early', 'late'].includes(key) ? '' : '&final=1&flag=1'),
    );
  for (const m of ['A', 'B', 'C']) await still('model-' + m, end + 'bands=333330&model=' + m);
  for (const ch of [2, 3, 4, 5, 16])
    for (const m of ['Historical', 'A', 'B', 'C'])
      await still(
        'r5-' + ch + '-' + m,
        map + 'preset=Historical+R5&chapter=' + ch + '&round=6&progress=100&model=' + m,
      );
  const edges = [
    'Farmland',
    'Woodland',
    'Village',
    'Rocky wilderness',
    'Foothills',
    'Grassland',
    'Riverside',
  ];
  for (const [i, k] of 'feudal clockwork hypnotized corrupted draconian militant vassalized'
    .split(' ')
    .entries())
    for (const v of ['000000', '333333'])
      await still(
        k + v[0],
        map +
          'chapter=5&round=6&progress=100&bands=' +
          v +
          '&kingdom=' +
          k +
          '&edge=' +
          encodeURIComponent(edges[i]),
      );
  for (const e of ['quest', 'merchant', 'police'])
    await still(e, map + geo + 'round=6&progress=50&event=' + e + '&bands=333330');
  await still('still', map + geo + 'round=6&reduced=1&speed=instant&bands=333333');
});

const clips: Record<string, string> = {
  departure: 'round=1',
  low: 'round=2&bands=100000',
  hearth: 'camp',
  smith: 'smith',
  peaceful: 'all=1',
  growing: 'all=1&bands=122330',
  infernal: 'all=1&bands=333333',
  models: 'models=1&all=1&bands=333330',
  wildfire: 'all=1&bands=300000',
  merchant: 'round=5&bands=332200&event=merchant',
  police: 'round=6&bands=333333&event=police',
  trial: 'round=6&bands=000003&final=1&all=1',
  ivory: 'round=6&final=1&flag=1&all=1',
  triumph: 'round=6&bands=333333&final=1&flag=1&all=1',
  landscape: 'round=6&event=quest&bands=333333',
  reduced: 'all=1&reduced=1&bands=333333',
  guest: 'guest',
  campaign: 'chapter',
  later: 'ordinary',
};
for (const [key, query] of Object.entries(clips))
  test('record ' + key, async ({ browser, baseURL }) => {
    test.skip(!media);
    test.setTimeout(30000);
    const size =
      key === 'landscape'
        ? { width: 844, height: 390 }
        : key === 'models'
          ? { width: 1440, height: 640 }
          : phone;
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: root + 'raw', size },
    });
    try {
      const p = await ctx.newPage();
      p.setDefaultTimeout(10500);
      const errors: string[] = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.addInitScript(() => {
        const frames: number[] = [];
        let last = 0,
          peak = 0,
          nodes = 0;
        const tick = (now: number) => {
          const el = document.querySelector('.atlas,[data-layer=hearth]');
          if (el) {
            if (last) frames.push(now - last);
            if (frames.length % 10 === 0) {
              peak = Math.max(peak, el.querySelectorAll('.cinder,.wisp').length);
              nodes = Math.max(nodes, el.querySelectorAll('*').length);
            }
            last = now;
          } else last = 0;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        Object.assign(window, {
          sample: () => {
            const a = frames.sort((x, y) => x - y);
            return JSON.stringify({
              peak,
              nodes,
              n: a.length,
              ms: [a[Math.floor(a.length / 2)], a[Math.floor(a.length * 0.95)], a.at(-1)],
            });
          },
        });
      });
      if (key === 'guest' || key === 'campaign' || key === 'later') {
        const guest = key === 'guest';
        await p.goto(guest ? '/?guest=1&seed=clock-22' : '/camp-review?road&reset&stop=' + query);
        await p
          .getByRole('button', { name: guest ? 'FREE PLAY' : /^Continue Free Play/ })
          .first()
          .click();
        if (!guest) await p.getByTestId('shop-progression-action').click();
        await p.locator('[data-current]').waitFor();
        await p.waitForTimeout(530);
        await shot(p, key);
        await p.waitForTimeout(2530);
      } else if (key === 'hearth' || key === 'smith') {
        await load(p, camp + 'heat=3' + (key === 'smith' ? '&view=Cinema&film=Smith' : ''));
        await p.waitForTimeout(4620);
      } else {
        await load(p, map + geo + query);

        if (query.includes('event=')) {
          await p.locator('[data-sign]').waitFor();
          await p
            .getByRole('button', {
              name: key === 'merchant' ? /continue to camp/i : key === 'police' ? /^run$/i : /decline/i,
            })
            .first()
            .click();
          await p.locator('[data-travel]').waitFor();
        }
        if (query.includes('all=1'))
          await p.locator('[data-travel="1"][data-round="6"]').first().waitFor({ timeout: 14000 });
        if (query.includes('flag=1')) await p.locator('[data-pennant]').waitFor();
        await p.waitForTimeout(query.includes('all=1') && !query.includes('final=1') ? 1150 : 2760);
      }
      expect(errors).toEqual([]);
      console.log(key, await p.evaluate(() => (window as any).sample()));
      const video = p.video()!;
      await ctx.close();
      mkdirSync(root + 'recordings', { recursive: true });
      await video.saveAs(root + 'recordings/' + key + '.webm');
      await video.delete();
    } finally {
      await ctx.close();
    }
  });
