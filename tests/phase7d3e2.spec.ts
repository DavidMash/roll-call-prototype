import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7d3e2/';
const shot = async (p: Page, key: string, delay = 300) => {
  await p.waitForTimeout(delay);
  await p.screenshot({ path: root + 'screenshots/' + key + '.png' });
};
const resume = async (p: Page) =>
  p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 20000 });
const args = (id: string, scene = 'full') =>
  '/camp-review?pockets&reset&results&leg=2&assignment=' + id + '&scene=' + scene;
const cases = [
  'caravan',
  'cartel',
  'hunter',
  'collector',
  'pilgrim',
  'hexer',
  'caravan-partial',
  'hexer-fail',
  'cartel-refuse',
  'cartel-fail',
  'hunter-partial',
  'pilgrim-fail',
  'caravan-forged',
  'caravan-ordinary',
  'caravan-packed',
  'seeded',
];
for (const key of cases)
  test(key, async ({ browser, baseURL }) => {
    test.setTimeout(45000);
    const [id, scene = 'full'] = key.split('-'),
      win = ['full', 'forged', 'packed'].includes(scene);
    const size =
      key === 'hunter-partial'
        ? { width: 320, height: 568 }
        : key === 'hexer-fail'
          ? { width: 844, height: 390 }
          : { width: 390, height: 844 };
    const speed =
      key === 'caravan-partial' ? 'accelerated' : key === 'cartel-refuse' ? 'instant' : 'sequenced';
    const movie =
      scene === 'full' || ['caravan-partial', 'cartel-refuse', 'hunter-partial', 'hexer-fail'].includes(key);
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: key === 'hunter-partial' ? 'reduce' : 'no-preference',
      ...(movie && process.env.VISIT_MEDIA ? { recordVideo: { dir: root + 'raw', size } } : {}),
    });
    const p = await ctx.newPage(),
      errors: string[] = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(6900);
    const btn = (name: RegExp) => p.getByRole('button', { name }).first();
    try {
      await p.addInitScript(() => {
        const seen = new Set<Element>();
        const observer = new MutationObserver(() => {
          document.querySelectorAll('.camp-film').forEach((node) => seen.add(node));
        });
        observer.observe(document, { childList: true, subtree: true });
        Object.assign(window, { visitCount: () => seen.size });
      });
      await p.goto(
        (key === 'seeded'
          ? '/camp-review?reset&pockets&until=settlement'
          : args(id, scene === 'refuse' ? 'full' : scene)) +
          '&speed=' +
          speed,
      );
      await resume(p);
      await p.getByTestId('round-summary').waitFor();
      await shot(p, key + '-results');
      await btn(/^CONTINUE →/).click();
      if (scene === 'ordinary') {
        await p.locator('.camp-film:not(.visitor-film)').waitFor();
        await p.getByTestId('shop-progression-action').waitFor();
        return;
      }
      if (speed !== 'instant') {
        await p.locator('.visitor-film').waitFor();
        await shot(p, key + '-approach', speed === 'sequenced' ? 2650 : 980);
      }
      const dialog = p.locator('.camp-settlement');
      await dialog.waitFor();
      await expect(p.getByTestId('stat-gold')).toBeVisible();
      await shot(p, key + '-decision');

      if (id === 'collector') {
        await p.locator('.collection-slot[data-qualifies=true] .collection-slot-main').first().click();
        await btn(/Hand Over Selected/i).click();
        await p.getByText(/entire Forged Die/i).waitFor();
      }
      if (id === 'caravan' || key === 'seeded') await btn(/Hand over all Cargo/i).click();
      if (id === 'cartel') {
        if (scene === 'full') await btn(/Select all/i).click();
        await btn(scene === 'refuse' ? /Refuse delivery/i : /Review delivery|Report loss/i).click();
      }
      if(key!=='cartel-fail'){
      const confirm = btn(/Settle Quest|Confirm handover|Confirm delivery|Confirm refusal|Finish delivery/i);
      await confirm.waitFor();
      await shot(p, key + '-review');
      await confirm.click();
      }
      if (speed !== 'instant' && id !== 'pilgrim' && scene !== 'fail' && key !== 'hunter-partial') {
        await p.locator('[data-quest-payment]').waitFor();
        await shot(p, key + '-payment', speed === 'sequenced' ? 235 : 65);
      }
      if (win) {
        await btn(/^TAKE$/).waitFor();
        await shot(p, key + '-receipt', 650);
        await btn(/^TAKE$/).click();
        if (scene === 'packed') {
          await btn(/SELECT TO SELL/i).waitFor();
          await shot(p, 'replacement');
          await p.reload();
          await resume(p);
          await btn(/^cancel$/i).click();
          await btn(/^TAKE$/).click();
          await btn(/SELECT TO SELL/i).click();
          await btn(/Gold & Take/i).click();
        }
      }
      await p.getByTestId('shop-progression-action').waitFor();
      await expect(btn(/^Quest$/)).toHaveCount(0);
      await shot(p, key + '-camp', 1250);
      if (scene !== 'packed')
        expect(await p.evaluate(() => (window as any).visitCount())).toBe(speed === 'instant' ? 0 : 1);
      if (key === 'pilgrim') {
        await p.getByTestId('shop-progression-action').click();
        await btn(/^Begin Battle/i).waitFor({ timeout: 23000 });
        await shot(p, 'guardian', 850);
      }
      expect(errors).toEqual([]);
    } catch (e) {
      console.log((await p.locator('body').innerText()).slice(-500));
      await shot(p, key + '-error');
      throw e;
    } finally {
      await ctx.close();
      await p.video()?.saveAs(root + 'recordings/' + key + '.webm');
    }
  });

for (const kind of ['inspector', 'campaign', 'optimized'])
  test('frame study ' + kind, async ({ playwright, baseURL }) => {
    test.setTimeout(70000);
    const browser = await playwright.chromium.launch();
    try {
      const p = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } });
      if (kind === 'optimized')
        await p.route('**/*', (r) => {
          const path = new URL(r.request().url()).pathname;
          if (path === '/camp-review' || path.startsWith('/assets/'))
            return r.fulfill({ path: root + 'profile' + (path === '/camp-review' ? '/index.html' : path) });
          return r.continue();
        });
      await p.addInitScript(() => {
        const frames: number[] = [],
          tasks: number[][] = [];
        let last = 0,
          origin = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]);
        }).observe({ type: 'longtask' });
        function frame(now: number) {
          const film = document.querySelector('.visitor-film');
          if (film) {
            if (!origin) origin = now;
            if (last) frames.push(now - last);
            last = now;
          }
          if (!origin || (film && film.getAttribute('data-ready') !== 'true')) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
        Object.assign(window, {
          report() {
            const f = frames.slice().sort((a, b) => a - b),
              max = f.at(-1)!;
            return {
              start: Math.round(origin),
              count: f.length,
              median: f[Math.floor(f.length * 0.5)],
              p95: f[Math.floor(f.length * 0.95)],
              max,
              index: frames.indexOf(max),
              tasks: tasks.filter((t) => t[0] + t[1] >= origin - 20),
              resources: performance.getEntriesByType('resource').filter((e) => e.startTime >= origin).length,
            };
          },
        });
      });
      for (const id of ['caravan', 'cartel']) {
        if (kind === 'inspector') await p.goto('/camp-lab?view=Visitors&clean=1&visitor=' + id);
        else {
          await p.goto(args(id) + '&speed=sequenced');
          await resume(p);
          await p.getByRole('button', { name: /^CONTINUE →/ }).click();
        }
        await p.locator('.visitor-film').waitFor();
        await p
          .locator(kind === 'inspector' ? '.visitor-film[data-ready=true]' : '.camp-settlement')
          .waitFor();
        console.log('FRAME', kind, id, JSON.stringify(await p.evaluate(() => (window as any).report())));
      }
    } finally {
      await browser.close();
    }
  });
