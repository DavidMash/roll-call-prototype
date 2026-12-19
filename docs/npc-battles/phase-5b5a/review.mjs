// Run from checkout. Compare the same engine and seed with a measurement-only remount variant.
import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
const root = 'artifacts/phase-5b5a';
await mkdir(root + '/recordings', { recursive: true });
const vite = await createServer({
  cacheDir:root+'/perf-cache',
  server: { host: '127.0.0.1', port: 4011, strictPort: true, watch: null, hmr: false },
  plugins: [
    {
      name: 'review-only-remount',
      enforce: 'pre',
      transform(src, id) {
        if (!id.endsWith('/BattlePreview.tsx')) return;
        const anchor = 'const hidden = !dual && view !== id;';
        if (!src.includes(anchor)) throw Error('Check comparison instrumentation');
        return src.replace(anchor, anchor + " if(!locked&&hidden&&query.has('remount'))return null;");
      },
    },
  ],
});
await vite.listen();
const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = 'http://127.0.0.1:4011';
const rows = [];
try {
  for (const width of [390, 1280])
    for (const layout of ['A', 'B', 'C', 'remount']) {
      if (width === 1280 && layout === 'remount') continue;
      const p = await browser.newPage({ baseURL, viewport: { width, height: width === 390 ? 844 : 800 } });
      const cdp = await p.context().newCDPSession(p);
      await p.addInitScript(() => {
        const old = HTMLCanvasElement.prototype.getContext;
        window.gl = new Set();
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          const ctx = old.call(this, type, ...args);
          if (ctx && type.includes('webgl')) window.gl.add(ctx);
          return ctx;
        };
      });
      await p.goto(
        '/battle-preview?character=Hunter&' + (layout === 'remount' ? 'layout=A&remount=1' : 'layout=' + layout),
      );
      await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
      await cdp.send('HeapProfiler.collectGarbage');
      const before = await cdp.send('Runtime.getHeapUsage');
      const measurements = await p.evaluate(async () => {
        const unique = new Set(Array.from(document.querySelectorAll('[data-rive-instance-id]'), d=>d.dataset.riveInstanceId)),
          intervals = [],
          switchMs = [];
        let t0 = 0,
          run = true;
        const raf = (t) => {
          if (t0) intervals.push(t - t0);
          t0 = t;
          if (run) requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
        const tick = () => new Promise((r) => requestAnimationFrame(r));
        for (let i = 0; i < 16; i++) {
          const side = i % 2 ? 'human' : 'opponent';
          const start = performance.now();
          document.querySelector('.duel-names .' + side).click();
          await tick();
          await tick();
          const board = document.querySelector('.duel-board.' + side);
          while (
            board.querySelectorAll('[data-rive-surface-ready=true][data-rive-initialized=true]').length !==
            board.querySelectorAll('.die').length
          ) {
            if (performance.now() - start > 4000) throw Error('Rive not ready');
            await tick();
          }
          switchMs.push(performance.now() - start);
          document
            .querySelectorAll('[data-rive-instance-id]')
            .forEach((d) => unique.add(d.dataset.riveInstanceId));
          // Include transition frames, not just the commit.
          while (performance.now() - start < 220) await tick();
        }
        run = false;
        const quantile = (values, f) =>
          values
            .slice()
            .sort((a, b) => a - b)
            [Math.floor(values.length * f)].toFixed(1);
        return {
          instances: document.querySelectorAll('.duel-board canvas').length,
          unique: unique.size,
          webGL: window.gl.size,
          median: quantile(intervals, 0.5),
          p95: quantile(intervals, 0.95),
          switch95: quantile(switchMs, 0.95),
          intervals,
          switchMs,
        };
      });
      await cdp.send('HeapProfiler.collectGarbage');
      const after = await cdp.send('Runtime.getHeapUsage');
      const row = {
        width,
        layout,
        before: +(before.usedSize / 1048576).toFixed(1),
        after: +(after.usedSize / 1048576).toFixed(1),
        ...measurements,
      };
      rows.push(row);
      console.log({ ...row, intervals: undefined, switchMs: undefined });
      await p.close();
    }
  await writeFile(root + '/timing.json', JSON.stringify(rows));
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: root + '/recordings', size: { width: 390, height: 844 } },
  });
  const p = await ctx.newPage();
  const ready = async () =>
    await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  const start = async (url) => {
    await p.goto('/battle-preview?' + url);
    await ready();
  };
  const play = async (h) => {
    await p.locator('.human.duel-board [data-testid=scorecard-row-' + h + ']').click();
    await p.locator('.human .go').click();
    await ready();
  };
  try {
    await start('layout=C&build=counter&steps=chance&flurry=1&pause=1');
    for (const hand of ['ones', 'twos', 'chance']) await play(hand);
    await expect(p.locator('.duel-status')).toContainText('THEIR LAST STAND');
    await p.waitForTimeout(1500); // reading time in recording only
    await start('layout=B&build=rescue&steps=chance');
    await play('ones');
    await play('twos');
    await expect(p.locator('.duel-status')).toContainText('KNOCKOUT');
    await p.waitForTimeout(1400);
    await start('character=Enforcer&seed=lab0&first=opponent&lead=90&steps=tank0,tank2,tank3&pause=1');
    await p.waitForTimeout(1500);
    await p.getByText('Resume opponent').click();
    await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 20000 });
    await p.waitForTimeout(1600);
  } finally {
    await ctx.close();
    await p.video().saveAs(root + '/recordings/pressure.webm');
  }
} finally {
  await browser.close();
  await vite.close();
}
