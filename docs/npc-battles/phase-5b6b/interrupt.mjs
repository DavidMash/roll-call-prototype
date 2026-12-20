// Optional Chromium review using isolated browser profiles and the real integration route.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const path = 'artifacts/phase-5b6b/screenshots';
await mkdir(path, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
let expected;
try {
  for (const stage of [
    'dialogue',
    'reveal',
    'opponent',
    'hold',
    'slide',
    'human',
    'banner',
    'preview',
    'payment',
    'score',
  ]) {
    const p = await browser.newPage({
      baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4008',
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(20000);
    const play = ['payment', 'score'].includes(stage);
    const select = play || stage === 'preview';
    await p.goto('/battle-integration?case=forged&speed=Standard' + (select ? '' : '&intro=1'), {
      waitUntil: 'commit',
    });
    await p.getByText('Enter battle').click();
    if (select) {
      await p.locator('.human [data-testid=scorecard-row-chance]').click();
      if (play) {
        await p.locator('.human .go').click();
        await p.waitForSelector(stage === 'payment' ? '.ap-flight' : '.duel[data-frame]', {
          state: 'attached',
        });
      }
    } else {
      if (stage !== 'dialogue') await p.locator('.battle-greeting button').click();
      await p.waitForSelector('[data-stage=' + stage + ']', { state: 'attached' });
    }
    await p.reload({ waitUntil: 'commit' });
    await p.waitForSelector('.duel[data-stage=live][aria-busy=false][data-sequence="' + Number(play) + '"]');
    assert.equal(
      await p
        .locator('.ap-flight,.battle-greeting,.turn-band,[data-rive-opening-phase],.duel[data-frame]')
        .count(),
      0,
    );
    await p.waitForFunction(() => {
      const tray = [...document.querySelectorAll('.human .die canvas')];
      return (
        tray.length === 7 &&
        tray.every(
          (c) =>
            c.width &&
            c.height &&
            c.closest('[data-rive-surface-ready=true]') &&
            c
              .getContext('2d')
              .getImageData(0, 0, c.width, c.height)
              .data.some((x, i) => i % 4 === 3 && x > 160),
        )
      );
    });
    const faces = await p
      .locator('.human .rive-die-visual')
      .evaluateAll((ns) => ns.map((n) => JSON.parse(n.dataset.riveAppliedValues).targetFace));
    assert.equal(faces.length, 7);
    if (!play) {
      expected ??= faces;
      assert.deepEqual(faces, expected);
    }
    await p.screenshot({ path: path + '/' + stage + '.png' });
    console.log(stage, faces.join(','), Number(play));
    await p.context().close();
  }
} finally {
  await browser.close();
}
