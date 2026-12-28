import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7d3c1/',
  media = !!process.env.CAMP_MEDIA;
const size = { width: 390, height: 844 };
test.use({ viewport: size });
async function shot(p: Page, key: string) {
  if (media) await p.screenshot({ path: root + 'screenshots/' + key + '.png' });
}
const url = '/map-lab?road=1&clean=1&chapter=5&seed=coal-3&kingdom=militant&edge=Woodland&';
test('artwork', async ({ page: p }) => {
  test.setTimeout(60000);
  for (const [name, query] of Object.entries({
    logs: 'round=6&bands=000000',
    growing: 'round=4&bands=333333',
    scar: 'round=6&bands=300000',
    severe: 'round=6&bands=333333',
    peace: 'round=6&bands=000000&final=1&flag=1',
    flag: 'round=6&bands=333333&final=1&flag=1',
  }))
    for (const v of [0, 1]) {
      await p.goto(url + query + '&progress=100&baseline=' + v);
      await p.locator('[data-travel="1"]').waitFor();
      if (query.includes('flag')) await expect(p.locator('[data-pennant]')).toBeVisible();
      await shot(p, name + v);
    }
  for (const key of ['quest', 'merchant', 'police']) {
    await p.goto(url + 'round=6&bands=333333&progress=50&event=' + key);
    await expect(p.locator('[data-sign]')).toBeInViewport();
    await shot(p, 'sign-' + key);
  }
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
    for (const sel of ['[data-sign]', '[data-current]', '[data-castle]'])
      await expect(p.locator(sel)).toBeInViewport();
    const box = (await p.locator('.atlas').boundingBox())!;
    expect(Math.abs(box.width - box.height)).toBeLessThan(2);
    if ([667, 768, 1280].includes(width)) await shot(p, 'size' + width);
  }
});
const cases = [
  ['quest', 'quest'],
  ['castle', 'castle'],
  ['police', 'police'],
  ['collision', 'collision'],
  ['debt', 'debt'],
  ['accelerated', 'floor'],
  ['instant', 'early'],
  ['reduced', 'quest'],
  ['surrender', 'police'],
  ['failed', 'failed'],
];
for (const [key, fixture] of cases)
  test('campaign ' + key, async ({ browser, baseURL }) => {
    test.setTimeout(35000);
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: key === 'reduced' ? 'reduce' : 'no-preference',
      ...(media && { recordVideo: { dir: root + 'raw', size } }),
    });
    const p = await ctx.newPage(),
      errors: string[] = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('ERROR', e.message);
    });
    p.setDefaultTimeout(10500);
    try {
      await p.addInitScript((k) => {
        localStorage.setItem('roll-call:game-speed', k === 'instant' || k === 'accelerated' ? k : 'standard');
      }, key);
      await p.goto('/camp-review?reset&routes&journey=' + fixture);
      const resume = () =>
        p
          .getByRole('button', { name: /^Continue Free Play/ })
          .first()
          .click();
      await resume();
      await p.getByTestId('shop-progression-action').click();
      const sign =
        fixture === 'quest'
          ? 'quest'
          : ['floor', 'early', 'castle'].includes(fixture)
            ? 'merchant'
            : 'police';
      if (key !== 'instant') {
        await p.locator('[data-sign=' + sign + ']').waitFor();
        await expect(p.locator('[data-travel]')).toHaveAttribute('data-travel', '0.5');
        await shot(p, key + '-stop');
      }
      if (key === 'instant') await p.locator('.merch-buy').first().waitFor();
      const debt = key === 'collision' || key === 'debt';
      await p.evaluate(() => {
        const invalid = new Set<string>();
        const audit = () => {
          if (document.querySelector('[data-testid="shop-progression-action"]')) invalid.add('Camp');
          if (document.body.textContent?.includes('Entering the Final Trial')) invalid.add('Trial loading');
        };
        const observer = new MutationObserver(audit);
        observer.observe(document.body, { childList: true, subtree: true });
        Object.assign(window, {
          roadErrors: () => {
            observer.disconnect();
            return [...invalid];
          },
        });
      });
      if (debt) {
        const intro = p.getByRole('dialog', { name: 'Introduction' });
        await expect(intro.locator('q')).toHaveText('We had an agreement.');
        await expect(intro.locator('strong')).toHaveCount(0);
        await expect(p.locator('.duel-head')).toHaveCount(0);
        await shot(p, key + '-line');
        await expect(intro.locator('strong')).toHaveText('THE ENFORCER');
        await expect(intro.locator('.intro-art')).toBeVisible();
        await p.waitForTimeout(480);
        await shot(p, key + '-identity');
      }
      if (sign === 'quest') {
        const accept = p.getByRole('button', { name: /accept quest/i });
        await accept.waitFor();
        await shot(p, key + '-choice');
        if (key === 'reduced') {
          await p.reload();
          await resume();
          await p.getByRole('button', { name: /^decline$/i }).click();
        } else await accept.click();
      } else if (sign === 'merchant') {
        const leave = p.getByRole('button', { name: /resume journey/i });
        await leave.waitFor();
        await shot(p, key + '-choice');
        if (key === 'castle') {
          await p.locator('.merch-buy').first().click();
          await expect(p.getByText('SOLD', { exact: true })).toBeVisible();
          await shot(p, 'purchase');
        }
        await leave.click();
      } else if (!debt) {
        const run = p.getByRole('button', { name: 'Run', exact: true });
        await run.waitFor();
        await shot(p, key + '-choice');
        if (key === 'surrender') {
          await p.getByRole('button', { name: 'Surrender', exact: true }).click();
          await p.getByRole('button', { name: 'Confirm surrender' }).click();
        } else await run.click();
      }
      if (key === 'failed' || debt) {
        await p
          .getByText(key === 'failed' ? 'THE POLICE' : 'THE ENFORCER', { exact: true })
          .last()
          .waitFor();
        await expect(p.locator('.duel-head')).toBeVisible();
        await p
          .getByRole('button', { name: /^play\b/i })
          .first()
          .waitFor();
        await p.waitForTimeout(1300);
        await shot(p, key + '-fight');
      } else {
        if (key !== 'instant') {
          await p.locator('[data-travel]').waitFor();
          const t = Number(await p.locator('[data-travel]').getAttribute('data-travel'));
          expect(t).toBeGreaterThanOrEqual(0.5);
          await p.waitForTimeout(145);
          await shot(p, key + '-resume');
        }
        if (['castle', 'police', 'surrender'].includes(key)) await p.getByTestId('trial-arrival').waitFor();
        else await p.locator('.dice-dock .die-selection-target').first().waitFor();
        await shot(p, key + '-end');
      }
      await p.waitForTimeout(700);
      if (key !== 'reduced')
        expect(
          await p.evaluate(() => (window as unknown as { roadErrors: () => string[] }).roadErrors()),
        ).toEqual([]);
      expect(errors).toEqual([]);
      const video = p.video();
      await ctx.close();
      if (video) {
        mkdirSync(root + 'recordings', { recursive: true });
        await video.saveAs(root + 'recordings/' + key + '.webm');
        await video.delete();
      }
    } finally {
      await ctx.close();
    }
  });
test('frame intervals and restart bounds', async ({ page: p }) => {
  test.setTimeout(50000);
  const stats = async () =>
    p.evaluate(async () => {
      const samples: number[] = [],
        long: number[] = [];
      const observer = new PerformanceObserver((list) =>
        long.push(...list.getEntries().map((x) => x.duration)),
      );
      observer.observe({ entryTypes: ['longtask'] });
      let prev = 0;
      await new Promise<void>((resolve) => {
        function frame(t: number) {
          if (prev) samples.push(t - prev);
          prev = t;
          if (samples.length < 155) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });
      observer.disconnect();
      samples.sort((a, b) => a - b);
      return { median: samples[77], p95: samples[147], max: samples.at(-1), long };
    });
  await p.goto(url + 'round=6&bands=333333&event=police&progress=50');
  await p.locator('[data-sign]').waitFor();
  console.log('paused', await stats());
  await p.goto(url.replace('clean=1', 'clean=0') + 'round=6&bands=333333&speed=accelerated');
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  const replay = p.getByText('Replay', { exact: true });
  await replay.waitFor();
  for (let i = 1; i <= 9; i++) {
    await replay.click();
    if (i === 1) console.log('animated', await stats());
    await expect(p.locator('[data-travel]')).toHaveAttribute('data-travel', '1');
    if (i % 3 === 0) {
      await c.send('HeapProfiler.collectGarbage');
      console.log(
        'cycle',
        i,
        await c.send('Memory.getDOMCounters'),
        (await c.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value,
        await p.locator('.atlas svg *').count(),
        await p.locator('.cinder,.wisp').count(),
      );
    }
  }
  await p.goto('/camp-review?reset&routes&journey=quest');
  await p
    .getByRole('button', { name: /^Continue Free Play/ })
    .first()
    .click();
  await p.getByTestId('shop-progression-action').click();
  await p.locator('[data-travel]').waitFor();
  console.log('encounter', await stats());
  await expect(p.getByRole('button', { name: /accept quest/i })).toBeVisible({ timeout: 8000 });
});

test('keyboard departure reaches the Trial without a Merchant', async ({ page }) => {
  await page.goto('/camp-review?reset&routes&journey=absent');
  await page
    .getByRole('button', { name: /^Continue Free Play/ })
    .first()
    .click();
  const depart = page.getByTestId('shop-progression-action');
  await depart.focus();
  await expect(depart).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('trial-arrival')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.merch-buy')).toHaveCount(0);
});

test('a roadside Merchant resumes halfway into Treasury preparation',async({page})=>{
  await page.goto('/map-lab?road=1');
  await page.evaluate(async()=>{
    const load = (path:string)=>import(path);
    const {journey}=await load('/src/dev/camp/journey.ts');
    const {IndexedDbRunRepository}=await load('/src/game/runRepository.ts');
    const {merchantRoll}=await load('/src/game/roadside.ts');
    for(const seed of ['castle-87','road-2','road-16','road-8','road-14','road-1','clock-22','road-0']){
      if(!merchantRoll(seed,3,3,100))continue;
      const {run,chunks}=journey(seed,27,'right','leg-15');
      if(run.state.phase!=='shop'||run.state.round!==14||run.state.bust||run.state.merchant)continue;
      run.state.gold=100;
      await new IndexedDbRunRepository('camp-review-27-road-floor').commit('normal',run.session,chunks);
      return;
    }
    throw Error('No suitable Treasury departure');
  });
  await page.goto('/camp-review?routes&journey=floor');
  await page.getByRole('button',{name:/^Continue Free Play/}).first().click();
  await page.getByTestId('shop-progression-action').click();
  await page.locator('[data-sign=merchant]').waitFor();
  await page.getByRole('button',{name:/resume journey/i}).click();
  await page.locator('[data-travel]').waitFor();
  expect(Number(await page.locator('[data-travel]').getAttribute('data-travel'))).toBeGreaterThanOrEqual(.5);
  await expect(page.getByTestId('treasury-arrival')).toBeVisible();
});
