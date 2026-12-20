import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const baseURL = process.env.REVIEW_URL || 'http://127.0.0.1:4008';
const root = (process.env.OUTPUT || 'artifacts/phase-5b5b3b') + '/';
for (const folder of ['recordings', 'screenshots', 'simulations'])
  await mkdir(root + folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const sizes = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
];
async function capture(build, ordinary, width, height, film) {
  const viewport = { width, height };
  const id = (ordinary ? 'round' : 'battle') + '-' + build + '-' + width;
  const c = await browser.newContext({
    baseURL,
    viewport,
    recordVideo: film ? { dir: root + 'recordings', size: viewport } : undefined,
  });
  const p = await c.newPage();
  p.setDefaultTimeout(50000);
  p.on('pageerror', (e) => console.error(id, e.message));
  try {
    await p.goto(
      ordinary
        ? '/score-preview?match=' + build
        : '/battle-preview?character=Hunter&humanAP=3&build=' + build,
    );
    const inBoard = ordinary ? '' : '.human ';
    const row = p.locator(inBoard + '[data-testid=scorecard-row-chance]');
    await row.waitFor();
    await p.waitForFunction(() => document.querySelectorAll('[data-rive-surface-ready=true]').length >= 5);
    await p.evaluate(() => {
      window.beats = [];
      let last = '';
      function trace() {
        const f = document.querySelector('.score-contribution-flight');
        const point = f?.getBoundingClientRect();
        const state = [
          f?.dataset.metric,
          document.querySelector('.score-formula')?.innerText,
          !!document.querySelector('.score-flight'),
          !!document.querySelector('.charge-zap path[d]'),
          document.querySelector('.currency-particle')?.dataset.currency,
          document.querySelector('.battle-difference')?.textContent,
        ];
        if (String(state) !== last) {
          window.beats.push([Math.round(performance.now()), ...state, point?.x, point?.y]);
          last = String(state);
        }
        requestAnimationFrame(trace);
      }
      trace();
    });
    if (build === 'charge') {
      await p
        .locator(ordinary ? '[data-testid=burn-it-down-action]' : '.duel-flames button')
        .first()
        .click();
      await p.locator('.charge-zap').waitFor({ state: 'attached' });
      await p.screenshot({ path: root + 'screenshots/' + id + '-gain.png' });
      await p
        .getByRole('button', { name: /arm charge/i })
        .first()
        .click();
    }
    await row.click();
    await p.locator(ordinary ? '[data-testid=play-action]' : '.human .go').click();
    await p.locator('.score-contribution-flight').waitFor();
    await p.screenshot({ path: root + 'screenshots/' + id + '.png' });
    await p.waitForFunction(() => window.beats.some((x) => x[3]));
    await p.waitForSelector('.score-flight', { state: 'detached' });
    await p.waitForTimeout(750);
    const beats = await p.evaluate(() => window.beats);
    await writeFile(root + 'simulations/' + id + '.json', JSON.stringify(beats));
    const formula = beats.find((x) => x[2]?.includes('FINAL SCORE'))?.[2];
    assert.ok(formula);
    console.log(
      id,
      formula.replaceAll('\n', ' '),
      [...new Set(beats.map((x) => x[1]))],
      beats.some((x) => x[4]),
      beats.some((x) => x[5]),
    );
    return formula;
  } finally {
    await c.close();
    if (film) await p.video().saveAs(root + 'recordings/' + id + '.webm');
  }
}
try {
  for (const [build, width, height] of [
    ['basic', 390, 844],
    ['tally', 1280, 800],
    ['charge', 390, 844],
    ['flames', 1280, 800],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.includes(build)) continue;
    const round = await capture(build, true, width, height, true);
    assert.equal(await capture(build, false, width, height, true), round);
  }
  if (!process.env.ONLY) for (const [w, h] of sizes) await capture('density', false, w, h, false);
} finally {
  await browser.close();
}
