import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const root = 'artifacts/phase-5b5c/',
  before = !!process.env.BEFORE;
for (const dir of ['screenshots', 'recordings', 'simulations']) await mkdir(root + dir, { recursive: true });
import { measure } from './metrics.mjs';
import { createServer } from 'vite';
const server = await createServer({
  cacheDir: 'node_modules/.vite-polish',
  server: { host: '127.0.0.1', port: 4010, hmr: false, watch: null, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({
  baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4010',
  viewport: { width: 320, height: 568 },
});
p.on('pageerror', (e) => console.error(e.message));
await p.addInitScript(measure);
const client = await p.context().newCDPSession(p);
const data = {};
async function sample(id) {
  await client.send('HeapProfiler.collectGarbage');
  data[id] = {
    ...(await p.evaluate(() => window.sample())),
    ...(await client.send('Memory.getDOMCounters')),
    heapMB: Math.round((await client.send('Runtime.getHeapUsage')).usedSize / 1048576),
  };
  console.log(id, data[id]);
}
async function ready() {
  await p.waitForFunction(() => {
    const nodes = [...document.querySelectorAll('.duel-board:not(.away) .die canvas')];
    return (
      nodes.length &&
      nodes.every(
        (c) =>
          c.width &&
          c.height &&
          c
            .getContext('2d')
            .getImageData(0, 0, c.width, c.height)
            .data.some((v, i) => i % 4 === 3 && v > 160),
      )
    );
  });
}
try {
  const label = before ? 'before' : 'after';
  await p.goto('/battle-preview?build=density&character=Enforcer&q=5&flurry=1&zone=10000&select=chance');
  await ready();
  await p.screenshot({ path: root + 'screenshots/' + label + '.png' });
  await sample('start');
  for (let i = 1; i <= (before ? 10 : 100); i++) {
    const side = i % 2 ? 'opponent' : 'human';
    await p.locator('.duel-names .' + side).click();
    await p.waitForSelector('.duel[data-moving=false][data-view=' + side + ']');
    await ready();
    if (i === 1) await p.screenshot({ path: root + 'screenshots/inspect-' + label + '.png' });
    if ([10, 50, 100].includes(i)) await sample('switch' + i);
  }
  await p.locator('.human .go').click();
  await p.waitForSelector('.duel[data-sequence="1"][aria-busy=false]');
  await ready();
  await sample('hand');
  if (!before)
    for (let i = 0; i < 6; i++) {
      await p.getByRole('button', { name: 'Open menu' }).click();
      await Promise.all([
        p.waitForEvent('domcontentloaded'),
        p.getByText('Restart battle', { exact: true }).click(),
      ]);
      await ready();
      await sample('restart' + i);
    }
  await writeFile(root + 'simulations/' + label + '.json', JSON.stringify(data, null, 2));
} finally {
  await browser.close();
  await server.close();
}
