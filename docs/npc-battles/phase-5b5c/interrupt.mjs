import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({
  baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4008',
  viewport: { width: 390, height: 844 },
});
const open = async (q) => {
  await p.goto('/battle-preview?' + q);
  await p.waitForSelector('.duel');
};
const saved = () => p.evaluate(() => JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot);
const idle = '.duel[data-moving=false][aria-busy=false]';
p.setDefaultTimeout(20000);
try {
  await p.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (...args) {
      if (args[0]?.observation) sessionStorage.setItem('planning', args[0].request);
      return send.apply(this, args);
    };
  });
  await open('character=Hunter&level=1&first=opponent&zone=100&speed=Accelerated');
  await p.waitForFunction(() => sessionStorage.planning);
  const pending = await saved();
  assert.equal(pending.commands.length, 0);
  await p.reload();
  await p.waitForSelector('.duel[data-turn=human][aria-busy=false]');
  const actual = await saved();
  assert.equal(actual.commands.length, 2);
  await open('character=Hunter&level=1&first=opponent&zone=100&speed=Instant');
  await p.waitForSelector('.duel[data-turn=human][aria-busy=false]');
  assert.deepEqual((await saved()).commands, actual.commands);
  assert.equal(actual.commands[0].participantId, 'opponent');
  console.log('Planning reload', actual.commands.length);
  await open('tour=intermediate&select=chance&review&humanAP=3');
  await p.locator('.human .go').click();
  await p.waitForSelector('.duel[data-frame]');
  await p.getByLabel('Presentation speed').selectOption('Accelerated');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForSelector(idle);
  assert.equal((await saved()).commands.length, 1);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  console.log('Live speed and motion change');
  await open('tour=early&character=Hunter&select=chance');
  const before = await saved();
  for (let i = 0; i < 4; i++) {
    await p.locator('.human button[aria-label^="Die 1,"]').click({ button: 'right' });
    await p.keyboard.press('Escape');
    await p.locator('.duel-names .opponent').click();
    await p.locator('.duel-names .human').evaluate((el) => el.click());
    await p.setViewportSize(i % 2 ? { width: 390, height: 844 } : { width: 844, height: 390 });
    await p.waitForSelector(idle + '[data-view=opponent]');
    await p.locator('.return-board').click();
    await p.waitForSelector(idle + '[data-view=human]');
  }
  assert.deepEqual(await saved(), before);
  console.log('Details, rapid reversal, resize');
  await p.locator('.human .go').click();
  await p.waitForSelector('.duel[data-frame]');
  await p.reload();
  await p.waitForSelector('.duel');
  assert.equal((await saved()).commands.length, 1);
  await open('build=stand&q=5&flurry=1&steps=chance');
  await p
    .locator('.duel-status')
    .getByText(/LAST STAND/)
    .waitFor();
  const stand = await saved();
  await p.reload();
  await p.waitForSelector(idle);
  assert.deepEqual(await saved(), stand);
  console.log('Last Stand reload');
  await p.setViewportSize({ width: 320, height: 568 });
  let i = 0;
  for (const name of ['Wanderer', 'Police', 'Hunter', 'Enforcer']) {
    for (const expression of ['neutral', 'engaged', 'confident', 'stressed', 'relieved']) {
      await open('banner=opponent&immediate&freeze&character=' + name + '&expression=' + expression);
      const banner = p.locator('.turn-band[data-mood=' + expression + ']');
      await banner.waitFor();
      assert.equal(
        await banner.locator('[data-lead]').count(),
        name === 'Police' ? 3 : name === 'Wanderer' ? 2 : 1,
      );
      await banner.screenshot({
        path: 'artifacts/phase-5b5c/screenshots/mood-' + i++ + '.png',
        animations: 'disabled',
      });
    }
  }
  console.log('20 small-screen expression states');
} finally {
  await b.close();
}
