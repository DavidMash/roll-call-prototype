import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { historical } from './history.mjs';
const dir = 'artifacts/phase-6f1';
for (const name of ['screens', 'recordings', 'raw']) mkdirSync(dir + '/' + name, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const mobile = [390, 844];
const url = (params) =>
  'http://127.0.0.1:5174/map-lab?' + new URLSearchParams({ clean: 1, round: 6, damage: 0, ...params });
const viewport = ([width, height]) => ({ width, height });
const groups = [];
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => {
  console.error(e);
  errors.push(e);
});
try {
  await historical(page, dir);
  if (process.argv.includes('history')) process.exitCode = 0;
  else await capture();
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
async function capture() {
  const pair = (title, caption, ...shots) => groups.push({ title, caption, shots });
  async function shot(name, label, params = {}, size = mobile) {
    await page.setViewportSize(viewport(size));
    await page.goto(url({ progress: 100, ...params }));
    await page.waitForSelector('.map-study[data-valid=true] .atlas', { timeout: 4500 });
    await page.evaluate(() => document.fonts.ready);
    const data = await page.evaluate(() => {
      const { dataset } = document.querySelector('.map-study');
      const stops = [...document.querySelectorAll('.atlas-stop')].map((n) => n.getBoundingClientRect());
      const box = document.querySelector('.atlas').getBoundingClientRect();
      return {
        ...dataset,
        groups: document.querySelectorAll('.terrain').length,
        segments: document.querySelectorAll('[data-segment]').length,
        clear:
          stops.length === 6 &&
          stops.every(
            (a, i) =>
              a.left >= 0 &&
              a.right <= innerWidth + 1 &&
              a.top >= 0 &&
              a.bottom <= innerHeight + 1 &&
              stops
                .slice(i + 1)
                .every(
                  (b) => b.left >= a.right || a.left >= b.right || a.top >= b.bottom || b.top >= a.bottom,
                ),
          ) &&
          Math.abs(box.width - box.height) < 1 &&
          document.documentElement.scrollWidth <= innerWidth,
      };
    });
    assert(data.clear, name);
    assert.equal(data.segments, (params.round ?? 6) - 1);
    await page.screenshot({ path: dir + '/screens/' + name + '.png' });
    await page.locator('.atlas').screenshot({ path: dir + '/' + name + '.png' });
    return { name, label, size, url: page.url(), ...data };
  }
  const ch = ['clockwork', 'militant', 'corrupted'];
  const abc = async (prefix, opts) => {
    const shots = [];
    for (const density of ['A', 'B', 'C'])
      shots.push(
        await shot(prefix + density, density + '   /   ' + { A: 100, B: 135, C: 165 }[density] + '%', {
          ...opts,
          density,
        }),
      );
    assert.equal(new Set(shots.map((s) => s.route + s.edge + s.bank)).size, 1);
    return shots;
  };
  pair(
    'A1   /   Before procedural travel',
    '35ca721   /   Original twelve-slot component and stylesheet, mounted in isolation. Royal Mint and Militant palette.',
    { name: 'legacy', label: 'Historical renderer   /   900 × 500' },
  );
  pair(
    'A2   /   Recovering the two lights',
    'Same Chapter 2, Round 4. Read left to right from the untouched atlas to the recovered CSS.',
    await shot('off', 'Campaign atlas', { light: 'off', round: 4 }),
    await shot('restored', 'Historical strength', { round: 4 }),
  );
  pair(
    'A3   /   Falloff and intensity',
    'Mint below left, Militant above right. Positions, radius and the base remain fixed.',
    ...(await sequence(['reduced', 'historical', 'increased'], (light, i) =>
      shot(light, ['60%', '100%', '150%'][i], { light, round: 4 }),
    )),
  );
  for (const [i, kingdom] of [
    'draconian',
    'clockwork',
    'hypnotized',
    'corrupted',
    'vassalized',
    'feudal',
    'militant',
  ].entries()) {
    pair(
      'B' + (i + 1) + '   /   ' + kingdom.toUpperCase() + ' KINGDOM',
      '390 × 844   /   All five legs visible. Percentages are target sizes before local clearance limits.',
      ...(await abc(kingdom, { seed: 'trail-' + i, kingdom, chapter: 3 })),
    );
  }
  for (const [i, kingdom] of ch.entries()) {
    const args = { kingdom, chapter: i + 1, round: 4 };
    pair(
      'C' + (i + 1) + '   /   ' + kingdom.toUpperCase() + '   ·   Chapter ' + (i + 1),
      'roll-1ulvv9w-1gxjgop   /   R4 comparison. Seeded geography, no simulated damage.',
      await shot('baseline' + i, 'Campaign', { ...args, light: 'off' }),
      ...(await abc('run' + i, args)),
    );
  }
  pair(
    'C4   /   Nine points on each axis',
    'The two five-unit legs precede a short diagonal. The remaining connections are hidden.',
    await shot('clean', 'Round 4', { round: 4 }),
    await shot('grid', 'Same route with grid', { round: 4, grid: 1 }),
  );
  for (const [i, triples] of [
    [
      ['militant', 'mint', 'Opposed hues'],
      ['clockwork', 'bank', 'Similar golds'],
      ['draconian', 'foundry', 'Warm / cool'],
    ],
    [
      ['feudal', 'vault', 'Cool / warm'],
      ['draconian', 'bank', 'Bright pair'],
      ['militant', 'mine', 'Dark pair'],
    ],
  ].entries()) {
    pair(
      'D' + (i + 1) + '   /   Palette pairings',
      'B   /   Historical intensity. Treasury shown below each Kingdom.',
      ...(await sequence(triples, ([kingdom, treasury, label]) =>
        shot(kingdom + treasury, label + ' · ' + kingdom, { kingdom, treasury, density: 'B', chapter: 3 }),
      )),
    );
  }
  for (const [i, set] of [
    ['Woodland', 'Foothills', 'Riverside'],
    ['Village', 'Farmland', 'Grassland', 'Rocky wilderness'],
  ].entries()) {
    pair(
      'E' + (i + 1) + '   /   Around the shortcut',
      'Militant   /   Compare the direct line from 1 to the Treasury with the road via 2.',
      ...(await sequence(set, (edge) => shot(edge.replace(' ', ''), edge, { edge, density: 'B' }))),
    );
  }
  for (const [i, kingdom] of ['militant', 'corrupted'].entries()) {
    pair(
      'F' + (i + 1) + '   /   Local fire   ·   ' + kingdom,
      'Only the first five sites are complete. Compare the lower corner, Treasury and approaches to the castle.',
      ...(await sequence(['None', 'Low', 'Moderate', 'Severe'], (label, damage) =>
        shot('fire' + i + damage, label, { damage, kingdom, density: 'B', chapter: i + 2 }),
      )),
    );
  }
  for (const [i, size] of [[320, 568], mobile, [430, 932], [768, 1024], [1440, 900], [844, 390]].entries()) {
    pair(
      'G' + (i + 1) + '   /   ' + size.join(' × '),
      'Atlas detail above the full viewport in the archive. Same geography, B at left and C at right.',
      ...(await sequence(['B', 'C'], (density) =>
        shot('size' + i + density, density, { damage: 'mix', density }, size),
      )),
    );
  }
  writeFileSync(dir + '/index.json', JSON.stringify(groups, null, 2));
  await checks();
  await page.close();
  for (const mode of ['route', 'fire', 'reduced']) await record(mode);
}
async function sequence(values, fn) {
  const out = [];
  for (const [i, x] of values.entries()) out.push(await fn(x, i));
  return out;
}
async function checks() {
  await page.setViewportSize(viewport([1440, 900]));
  await page.goto(url({ clean: 0, compare: 1, round: 4 }));
  await page.waitForSelector('.atlas');
  assert.equal(await page.locator('.atlas').count(), 3);
  await page.getByLabel('Show grid').check();
  await page.getByLabel('Reveal future paths').check();
  assert.equal(await page.locator('[data-segment]').count(), 15);
  await page.getByLabel('Compare A').uncheck();
  await page.getByLabel('Reveal future paths').uncheck();
  await page.getByLabel('Show grid').uncheck();
  await page.getByLabel('Density').selectOption('B');
  await page.getByLabel('Travel + arrival').fill('50');
  const state = async () =>
    page.evaluate(() => [
      document.querySelector('main').dataset.route,
      document.querySelector('.traveler').getAnimations()[0]?.currentTime,
      document.querySelectorAll('.terrain').length,
    ]);
  const first = await state();
  assert.equal(first[1], 700);
  await page.reload();
  await page.waitForSelector('.atlas');
  assert.deepEqual(await state(), first);
  await page.screenshot({ path: dir + '/controls.png' });
  const session = await page.context().newCDPSession(page);
  const sample = async () => {
    await session.send('HeapProfiler.collectGarbage');
    console.log(
      'sample',
      await session.send('Memory.getDOMCounters'),
      await session.send('Runtime.getHeapUsage'),
      await page.evaluate(() => [document.querySelectorAll('svg *').length, document.getAnimations().length]),
    );
  };
  await sample();
  for (const light of ['off', 'historical', 'increased', 'historical']) {
    await page.getByLabel('Lighting').selectOption(light);
    await page.getByRole('button', { name: 'Replay travel' }).click();
    console.log(
      light,
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const start = performance.now(),
              dt = [];
            let last = start;
            function tick(t) {
              dt.push(t - last);
              last = t;
              if (t - start < 1450) return requestAnimationFrame(tick);
              dt.sort((a, b) => a - b);
              resolve([dt.length, dt[Math.floor(0.95 * dt.length)], dt.at(-1)]);
            }
            requestAnimationFrame(tick);
          }),
      ),
    );
    await sample();
  }
  await page.setViewportSize(viewport([320, 568]));
  await page.getByLabel('Chapter').fill('1');
  assert.equal(await page.locator('.ember').count(), 0);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
async function record(mode) {
  const reduced = mode === 'reduced';
  const p = await browser.newPage({
    viewport: viewport(mobile),
    recordVideo: { dir: dir + '/raw', size: viewport(mobile) },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const video = p.video();
  try {
    await p.goto(
      url({
        density: mode === 'fire' ? 'C' : 'B',
        round: 1,
        damage: mode === 'route' ? 0 : 'mix',
        edge: 'Woodland',
      }),
    );
    await p.waitForSelector('.atlas');
    if (reduced)
      assert.equal(
        await p.evaluate(() => document.querySelector('.atlas').getAnimations({ subtree: true }).length),
        0,
      );
    for (let i = 1; i <= 6; i++) {
      await p.waitForTimeout(reduced ? 700 : 1650);
      assert.equal(await p.locator('[data-segment]').count(), i - 1);
      if (i < 6)
        await p
          .locator('button')
          .filter({ hasText: 'Next destination' })
          .evaluate((b) => b.click());
    }
    await p.waitForTimeout(900);
  } finally {
    await p.close();
  }
  await video.saveAs(dir + '/recordings/' + mode + '.webm');
  await video.delete();
}
