import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const dir = 'artifacts/phase-6f2';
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
  await capture();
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
        scarred: [...document.querySelectorAll('[data-scar]')].map((n) => n.dataset.feature),
        backing: getComputedStyle(document.querySelector('.atlas')).backgroundImage,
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
  const ids = ['draconian', 'clockwork', 'hypnotized', 'corrupted', 'vassalized', 'feudal', 'militant'];
  const banks = ['foundry', 'bank', 'vault', 'tax', 'archive', 'mine', 'mint'];
  const full = (name, label) => ({ name, label });
  const final = [];
  for (const [i, kingdom] of ids.entries()) {
    const scene = { kingdom, chapter: 3, seed: 'trail-' + i, treasury: banks[i] };
    const previous = await shot(kingdom + 'Old', 'Previous · unlit', {
      ...scene,
      density: 'A',
      light: 'off',
    });
    const next = await shot(kingdom, 'Adopted · 120%', scene);
    assert.equal(previous.route, next.route);
    assert.equal(previous.edge, next.edge);
    pair(
      'A' + (i + 1) + '   /   ' + kingdom.toUpperCase() + ' KINGDOM',
      'Campaign atlas comparison   /   390 × 844, identical route and full travel. No damage.',
      previous,
      next,
    );
    final.push(next);
  }
  for (const i of [0, 1, 2, 3, 4, 5, 6]) {
    const kingdom = ids[i];
    const scene = { kingdom, chapter: 3, seed: 'trail-' + i, treasury: banks[i] };
    const old = await shot(kingdom + 'B', '6F.1 B · 100%', { ...scene, density: 'B' });
    const matched = await shot(kingdom + 'Match', '6F.2 · 100%', { ...scene, light: 'historical' });
    pair(
      'B' + (i + 1) + '   /   ' + kingdom.toUpperCase() + '   ·   grouping',
      'Same 100% light in the first two views. Right panel adds the final 20% intensity.',
      old,
      matched,
      final[i],
    );
  }
  for (const [j, i] of [0, 6].entries()) {
    const opts = { kingdom: ids[i], chapter: 3, seed: 'trail-' + i, treasury: banks[i] };
    pair(
      'C' + (j + 1) + '   /   ' + ids[i] + '   ·   atmosphere',
      'Fixed composition. Look at the edge of the Treasury and castle icons.',
      ...(await sequence(['historical', 'approved', 'increased'], (light, k) =>
        shot('light' + i + light, ['100%', '120%', '150%'][k], { ...opts, light }),
      )),
    );
  }
  for (const [j, indices] of [
    [0, 1, 2],
    [3, 4],
    [5, 6],
  ].entries())
    pair(
      'D' + (j + 1) + '   /   Palette families',
      'All seven Kingdom and Treasury primaries appear across these plates.',
      ...indices.map((i) => ({ ...final[i], label: ids[i].toUpperCase() })),
    );
  pair(
    'E1   /   Identical homes',
    'Hypnotized   /   One roofline and repeated doorways across three approaches.',
    ...(await sequence([1, 2, 3], (n) =>
      shot('row' + n, 'District ' + n, {
        seed: 'row-' + n,
        kingdom: 'hypnotized',
        edge: 'Village',
        round: 4,
      }),
    )),
  );
  pair(
    'F1   /   Why take the long way?',
    'Playtest Chapter 2   /   The route stays fixed. Compare the obstruction between Round 1 and the Treasury.',
    ...(await sequence(['Woodland', 'Foothills', 'Riverside'], (edge) =>
      shot(edge, edge, { edge, round: 4 }),
    )),
  );
  for (const [i, kingdom] of ['militant', 'feudal', 'corrupted'].entries()) {
    const settings = { kingdom, chapter: i + 2, edge: i === 1 ? 'Farmland' : 'Woodland' };
    const shots = await sequence(['Intact', 'Low', 'Moderate', 'Severe'], (label, damage) =>
      shot('burn' + i + damage, label, { ...settings, damage }),
    );
    pair(
      'G' + (i + 1) + '   /   ' + kingdom + '   ·   completed sites',
      'Illustrative bands only. The same five sites are complete. The castle stays untouched.',
      ...shots,
    );
  }
  for (const [i, kingdom] of ['feudal', 'militant', 'clockwork', 'hypnotized'].entries()) {
    const seed = await page.evaluate(async (kingdom) => {
      const { geography } = await import('/src/game/worldMap.ts');
      const { landscape, scars } = await import('/src/components/mapLandscape.ts');
      const edge = kingdom === 'feudal' ? 'Farmland' : 'Woodland';
      for (let i = 0; i < 100; i++) {
        const s = 'land-' + i,
          m = landscape(geography(s, 3, kingdom, edge), kingdom).map;
        const visible = scars(m, [2, 2, 2, 2, 2, 0], 5, 3);
        const match = { feudal: 'mill', militant: 'wall', clockwork: 'gear', hypnotized: 'houses' }[kingdom];
        if (visible.filter(Boolean).length >= 2 && visible.some((v, j) => v && m.scenery[j].kind === match))
          return s;
      }
      return 'land-3';
    }, kingdom);
    const opts = { kingdom, seed, edge: i === 0 ? 'Farmland' : 'Woodland', chapter: 3 };
    const shots = await sequence([0, 2, 3], (damage) =>
      shot(
        'detail' + i + damage,
        ['Intact', '', 'Moderate', 'Severe'][damage],
        { ...opts, damage },
        [800, 800],
      ),
    );
    pair(
      'H' + (i + 1) + '   /   ' + kingdom + '   ·   landmark detail',
      '800 px atlas renders. Zoom in on rooflines, outlines and fire at the foot of a landmark.',
      ...shots,
    );
  }
  for (const [i, kingdom] of ['Clockwork', 'Militant', 'Corrupted'].entries()) {
    pair(
      'I' + (i + 1) + '   /   Chapter ' + (i + 1) + '   ·   ' + kingdom,
      'Actual recorded Camp replay   /   Round 4. ' +
        (i === 2 ? 'Three low fires from committed play.' : 'No qualifying fire.'),
      full('prior' + i, 'Previous campaign'),
      full('campaign' + i, 'Adopted campaign'),
    );
  }
  for (const [i, action] of [27, 85].entries())
    pair(
      'J' + (i + 1) + '   /   ' + (i ? 'Castle' : 'Treasury') + ' arrival',
      'Standard playback from the original Camp. The ZIP includes the transition recording.',
      full('campaign' + (i + 8), 'Travel'),
      full('arrival' + action, 'Decision'),
    );
  pair(
    'K1   /   Phone portraits',
    'Corrupted Kingdom   /   Same low damage, roster and wallet at all three widths.',
    full('campaign3', '320 × 568'),
    full('campaign2', '390 × 844'),
    full('campaign4', '430 × 932'),
  );
  pair('K2   /   Tablet', 'Corrupted Kingdom   /   Full campaign.', full('campaign5', '768 × 1024'));
  pair('K3   /   Desktop', 'Corrupted Kingdom   /   Full campaign.', full('campaign6', '1440 × 900'));
  pair(
    'K4   /   Short landscape',
    '844 × 390   /   The first pass clipped the bottom edge. The final layout puts the controls alongside the map.',
    full('clipped', 'Initial layout'),
    full('campaign7', 'Corrected layout'),
  );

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
  await page.getByLabel('Damage').selectOption('3');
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
  for (const light of ['historical', 'approved', 'increased', 'approved']) {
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
        chapter: mode === 'route' ? 1 : 2,
        kingdom: mode === 'route' ? 'clockwork' : 'militant',
        round: 1,
        damage: mode === 'route' ? 3 : 'mix',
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
