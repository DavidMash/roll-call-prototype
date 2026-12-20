import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { measure } from './metrics.mjs';
const root = 'artifacts/phase-5b5c';
for (const folder of ['screenshots', 'recordings', 'simulations'])
  await mkdir(root + '/' + folder, { recursive: true });
const port = Number(process.env.REVIEW_PORT || 4009);
const server = await createServer({
  cacheDir: 'node_modules/.vite-polish-review-' + port,
  server: { port, host: '127.0.0.1', watch: null, hmr: false, strictPort: true },
});
await server.listen();
const baseURL = 'http://127.0.0.1:' + port;
const browser = await chromium.launch({ channel: 'chrome' });
const cases = [
  ['early', 320, 568, 'tour=early&character=Wanderer&level=1&zone=10'],
  ['defeat', 360, 800, 'finish=loss&character=Police'],
  ['escape', 375, 667, 'finish=escape&character=Hunter'],
  ['hunter', 390, 844, 'character=Hunter&zone=1'],
  ['rogue', 412, 915, 'tour=rogue&character=Hunter&level=4&zone=50'],
  [
    'thirteen',
    430,
    932,
    'build=cycle&first=opponent&steps=chance&q=5&flurry=1&rivalScore=101&zone=101&pause=1',
  ],
  ['reduced', 768, 1024, 'finish=knockout&character=Enforcer'],
  ['chain', 1024, 768, 'finish=chain&character=Enforcer'],
  ['formation', 1280, 800, 'character=Enforcer&first=opponent&seed=lab86&zone=25'],
  ['victory', 1366, 768, 'finish=win&character=Wanderer'],
  ['police', 1440, 900, 'tour=intermediate&character=Police&level=1&zone=10'],
  ['late', 1920, 1080, 'tour=late&character=Enforcer&zone=25'],
];
async function film([name, width, height, q]) {
  const viewport = { width, height };
  const c = await browser.newContext({
    baseURL,
    viewport,
    reducedMotion: name === 'reduced' ? 'reduce' : 'no-preference',
    recordVideo: { dir: root + '/recordings', size: viewport },
  });
  const p = await c.newPage();
  await p.addInitScript(measure);
  p.setDefaultTimeout(60000);
  const snap = (label) => p.screenshot({ path: root + '/screenshots/' + name + '-' + label + '.png' });
  try {
    await p.goto('/battle-preview?clean&line=on&' + q + (name === 'thirteen' ? '' : '&intro=1'));
    await p.waitForSelector('.duel');
    if (name !== 'thirteen') {
      await p.locator('.battle-greeting button').waitFor();
      await p.waitForTimeout(1400);
      await p.keyboard.press('Enter');
    }
    const start = Date.now();
    for (let i = 0; i < 40; i++) {
      await p.waitForSelector(
        '.duel[data-turn=human][aria-busy=false] .human .scorecard-row.playable:enabled,.battle-finish',
      );
      if (await p.locator('.battle-finish').count()) break;
      if (!i) await snap('ready');
      if (name === 'escape') {
        await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
        await p.getByRole('button', { name: /^Escape Rope/ }).click();
        break;
      }
      const hand =
        name === 'chain'
          ? ['chance', 'sixes', 'fives', 'fours'][i]
          : ['late', 'thirteen'].includes(name) && !i
            ? 'chance'
            : null;
      await (
        hand
          ? p.locator('.human').getByTestId('scorecard-row-' + hand)
          : p.locator('.human .scorecard-row.playable:enabled').last()
      ).click();
      await p.waitForTimeout(380);
      await p.locator('.human .go').click();
      if (name === 'thirteen' && i === 12) {
        await p.waitForSelector('.duel[data-sequence="14"][aria-busy=false]');
        break;
      }
    }
    if (name !== 'thirteen') await p.waitForSelector('.battle-finish[data-stage=results]');
    await p.waitForTimeout(850);
    await snap('end');
    const metrics = {
      ms: Date.now() - start,
      sequence: await p.locator('.duel').getAttribute('data-sequence'),
      ...(await p.evaluate(() => window.sample())),
    };
    await writeFile(root + '/simulations/' + name + '-review.json', JSON.stringify(metrics, null, 2));
    console.log(name, metrics.ms, metrics.sequence, metrics.p95, metrics.maxTask);
  } catch (e) {
    console.error(name, e.message.slice(0, 420));
    await snap('failure');
    process.exitCode = 1;
  } finally {
    await c.close();
    await rename(await p.video().path(), root + '/recordings/' + name + '.webm');
  }
}
try {
  process.env.OUTPUT = root;
  process.env.REVIEW_URL = baseURL;
  if (process.env.MATCHED) {
    process.env.FILM = '1';
    await import('../phase-5b5b3b/review.mjs');
    await import('../phase-5b5b3b/measure.mjs');
    await import('../phase-5b5b3b/matched.mjs');
  } else
    for (const row of cases)
      if (!process.env.ONLY || process.env.ONLY.split(',').includes(row[0])) await film(row);
} finally {
  await browser.close();
  await server.close();
}
