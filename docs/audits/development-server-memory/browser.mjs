import { chromium } from 'playwright';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
const [mode, log] = process.argv.slice(2);
assert(!existsSync(log + '.pid'));
assert(process.cwd() !== process.env.INIT_CWD && /roll-e4-[^/\\]+$/.test(process.cwd()));
const server = fork(new URL('./server.mjs', import.meta.url), [mode, log], { execArgv: ['--expose-gc'] });
const origin = 'http://127.0.0.1:4194';
const stats = { nav: 0, updates: 0, reloads: 0, frames: 0, checks: 0 };
async function mark(stage) {
  await delay(400);
  const reply = once(server, 'message');
  server.send('sample');
  const [{ pre, post }] = await reply;
  appendFileSync(log + '.jsonl', JSON.stringify({ stage, ...stats, pre, post }) + '\n');
  assert.equal(post.generated, 0);
  if (stage === 'idle') assert.equal(post.entries > 0, mode !== 'C');
  if (mode === 'A') assert.equal(post.starts, 1, 'Unexpected Vite restart. Use the shorter G probe.');
  if (stage === 'rest') {
    assert.equal(post.ws, 0);
    assert.equal(post.pending, 0);
    if (mode === 'A') assert(stats.frames > 0 && stats.reloads > 0);
    if (mode === 'C') assert.equal(post.changes, 0);
  }
  if (stage === 'target1' && mode === 'D') assert.equal(post.starts, 2);
  console.log(
    stage,
    stats.nav,
    stats.updates,
    stats.frames,
    post.ids,
    post.ws,
    Math.round(post.mem.heapUsed / 2 ** 20),
  );
}
const routes = [
  ['/?seed=review&speed=instant', 'text=FREE PLAY'],
  ['/kingdom-lab?kingdom=clockwork&scene=preparation&immediate', '[data-testid=shop-encounter-badge]'],
  ['/battle-preview?character=Police&speed=Instant', '.duel-names'],
  ['/team-lab?match=Dense&instant', '.duel-names'],
  ['/inferno-lab?powers=0&instant', '.inferno-reward-card'],
  ['/quest-lab', 'select, [role=combobox], input'],
  ['/map-lab?kingdom=feudal&seed=trail-5&round=1', 'svg'],
];
let browser;
try {
  const [cfg] = await once(server, 'message');
  console.log(cfg);
  assert.equal(cfg.watch, mode !== 'C');
  assert.equal(cfg.hmr, !['B', 'C'].includes(mode));
  await mark('listen');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  page.on('websocket', (ws) =>
    ws.on('framereceived', (e) => {
      const type = JSON.parse(String(e.payload)).type;
      if (type === 'update') stats.frames++;
      if (type === 'full-reload') stats.reloads++;
    }),
  );
  async function visit(i) {
    const [url, selector] = routes[i];
    await page.goto(origin + url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator(selector).first().waitFor({ timeout: 20000 });
    await delay(140);
    stats.nav++;
  }
  async function ordinary() {
    await page.goto(origin + '/?seed=review&speed=instant');
    const resume = page.getByRole('button', { name: /^Continue Free Play, Chapter / });
    const start = page.getByRole('button', { name: 'FREE PLAY', exact: true });
    await resume.or(start).first().waitFor();
    if (await resume.isVisible()) await resume.click();
    else {
      await start.click();
      await page.getByTestId('chapter-splash').click();
      await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
    }
    await page.locator('.die:visible').first().waitFor();
    await delay(140);
    stats.nav++;
  }
  async function cycle() {
    for (let i = 0; i < routes.length; i++) {
      if (i === 0 && stats.nav) {
        await page.goto(origin + routes[0][0]);
        await page.getByRole('heading', { name: 'Roll Call Inferno', exact: true }).waitFor();
        stats.nav++;
      } else await visit(i);
    }
    await ordinary();
  }
  const targeted = ['D', 'G', 'U'].includes(mode);
  const session = async () => {
    const r = await fetch(origin + '/api/account/session');
    assert.equal((await r.json()).configured, mode === 'D');
  };
  await session();
  if (mode === 'D') await visit(1);
  else await cycle();
  await mark('warm');
  await delay(6000);
  await mark('idle');
  for (let j = 1; j <= (targeted ? 0 : 4); j++) {
    await cycle();
    await cycle();
    await mark('nav' + j * 16);
  }
  for (const dir of [
    'artifacts',
    'test-results',
    'playwright-report',
    'coverage',
    '.roll-call',
    '.wrangler',
    'dist',
    'dist-server',
    'dist-worker',
  ]) {
    mkdirSync(dir, { recursive: true });
    for (const ext of ['png', 'webm', 'json', 'html']) writeFileSync(dir + '/e4-generated.' + ext, 'probe');
  }
  await delay(900);
  await mark('outputs');
  const files = [
    'components/CurrencyAmount.tsx',
    'components/RichDescription.tsx',
    'game/hands.ts',
    'styles.css',
  ];
  const original = files.map((f) => readFileSync('src/' + f, 'utf8'));
  const counts = [0, 0, 0, 0];
  async function edit(i) {
    const tag = 'e4v' + (++counts[i] % 2);
    writeFileSync(
      'src/' + files[i],
      original[i] + (i === 3 ? '\n:root{--e4:' + tag + '}\n' : '\nglobalThis.__e4' + i + '="' + tag + '";\n'),
    );
    await delay(160);
    const url = origin + '/src/' + files[i];
    let updated = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      const text = await (await fetch(url)).text();
      updated = text.includes(tag);
      if (updated || mode === 'C') break;
      await delay(80);
    }
    assert.equal(updated, mode !== 'C', files[i]);
    stats.checks++;
    if (!['B', 'C'].includes(mode)) {
      await page.waitForFunction(
        ([i, tag]) =>
          (i === 3
            ? getComputedStyle(document.documentElement).getPropertyValue('--e4').trim()
            : globalThis['__e4' + i]) === tag,
        [i, tag],
      );
    }
    stats.updates++;
  }
  if (targeted) {
    for (let i = 1; i <= (mode === 'D' ? 1 : 8); i++) {
      await edit(mode === 'U' ? 1 : 2);
      await delay(550);
      await session();
      if ([1, 2, 4, 6, 8].includes(i)) await mark('target' + i);
    }
  } else if (mode === 'C') {
    for (let i = 0; i < 4; i++) await edit(i);
    await mark('stale');
  } else {
    for (let i = 1; i <= 100; i++) {
      await edit((i - 1) % 4);
      if ([10, 25, 50, 75, 100].includes(i)) await mark('edit' + i);
    }
  }
  for (let j = 0; j < (targeted ? 0 : 2); j++) {
    await visit(2 + j);
    await ordinary();
    if (mode !== 'C') for (let i = 0; i < 4; i++) await edit(i);
    await page.reload();
    await page.getByRole('heading', { name: 'Roll Call Inferno', exact: true }).waitFor();
    stats.nav++;
    await ordinary();
    await mark('mixed' + j);
  }
  await page.close();
  await browser.close();
  browser = null;
  await delay(7000);
  await mark('rest');
} finally {
  await browser?.close();
  if (server.connected) server.send('close');
}
