import { test, expect, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

const root = 'artifacts/phase-5b5b2/screenshots/';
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
const snap = async (p: Page, key: string) => {
  await expectPaintedTray(p);
  await p.screenshot({ path: root + key + '.png', fullPage: true });
};
async function layout(p: Page) {
  await p.evaluate(() => document.fonts.ready);
  await expectPaintedTray(p);
  return p.evaluate(() => {
    const box = (q: string) => {
      const e = [...document.querySelectorAll(q)].find(
        (n) => getComputedStyle(n).visibility !== 'hidden' && n.getBoundingClientRect().width,
      )!;
      const { x, y, width, height } = e.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    };
    const d = document.querySelector('.duel-board.human .scorecard-panel,.main-content .scorecard-panel')!;
    return {
      header: box('.top-hud'),
      score: box('.resolution,.duel-head'),
      card: box('.scorecard-panel'),
      die: box('.die'),
      play: box('.go,.play-action'),
      scroll: d.scrollHeight - d.clientHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      height: document.documentElement.scrollHeight - innerHeight,
      faces: [...document.querySelectorAll('.die .rive-die-visual')]
        .filter((n) => getComputedStyle(n).visibility !== 'hidden')
        .map((n) => JSON.parse(n.getAttribute('data-rive-applied-values')!).targetFace),
      resources: document.querySelector('.top-hud')!.textContent,
    };
  });
}
for (const build of ['standard', 'developed']) {
  test('matched ordinary and competitive equipment and geometry ' + build, async ({ page: p }) => {
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const ordinary = build === 'standard' ? '/score-preview?standard' : '/score-preview?developed';
    const reference = new Map<number, Awaited<ReturnType<typeof layout>>>();
    for (const battle of [false, true]) {
      await p.goto(
        battle
          ? '/battle-preview?character=Hunter&build=' + (build === 'standard' ? 'basic' : 'density')
          : ordinary,
      );
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        const m = await layout(p);
        console.log(
          'geometry',
          build,
          battle ? 'battle' : 'round',
          width,
          JSON.stringify({ ...m, resources: undefined }),
        );
        expect(m.overflow).toBe(0);
        expect(m.height).toBe(0);
        expect(m.play[3]).toBeGreaterThanOrEqual(40);
        expect(m.faces).toHaveLength(build === 'standard' ? 5 : 7);
        if (width === 320 && build === 'developed') expect(m.scroll).toBeGreaterThan(0);
        if (!battle) reference.set(width, m);
        else {
          const prior = reference.get(width)!;
          expect(m.resources).toBe(prior.resources);
          expect(m.faces).toEqual(prior.faces);
          expect(m.header[3]).toBeGreaterThanOrEqual(prior.header[3] - 5);
          // The two docks have different button heights. Compare the anchored bottom edges.
          expect(Math.abs(m.play[1] + m.play[3] - prior.play[1] - prior.play[3])).toBeLessThanOrEqual(12);
          expect(Math.abs(m.die[2] - prior.die[2])).toBeLessThanOrEqual(6);
          await expect(p.locator('.duel-board:visible')).toHaveCount(1);
        }
        await snap(p, build + '-' + width + (battle ? '-battle' : '-round'));
      }
    }
  });
}
test('stationary header, signed perspective, moving rim and read only inspection', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.goto('/battle-preview?character=Hunter&rivalScore=5&select=chance');
  const ui = p.locator('.duel'),
    rim = p.locator('.view-rim'),
    diff = p.locator('.battle-difference');
  await expect(ui).toHaveAttribute('aria-busy', 'false');
  await expect(diff).toHaveText('−5');
  const top = await p.locator('.top-hud').boundingBox();
  await snap(p, 'negative');
  await p.getByLabel('Inspect exact scores').click();
  await expect(p.getByRole('dialog')).toContainText('105 points to threaten Last Stand');
  await p.screenshot({ path: root + 'score.png', animations: 'disabled' });
  await p.keyboard.press('Escape');
  // Observe the real transition in the renderer. Protocol round trips can
  // outlast a 210 ms animation when the complete browser suite is busy.
  await rim.evaluate((el) =>
    el.addEventListener('transitionrun', (e) => {
      if (e instanceof TransitionEvent && e.propertyName === 'transform') {
        const stage = el.closest('.duel')!;
        el.setAttribute('data-inert-count', String(stage.querySelectorAll('.duel-board[inert]').length));
      }
    }),
  );
  await p.getByLabel('View Hunter board').press('Enter');
  await expect(rim).toHaveAttribute('data-inert-count', '2');
  await expect(ui).toHaveAttribute('data-moving', 'false');
  await expect(p.getByLabel('View Hunter board')).toHaveAttribute('aria-pressed', 'true');
  await expect(diff).toHaveText('−5');
  const name = await p.getByLabel('View Hunter board').boundingBox();
  const outline = await rim.boundingBox();
  expect(Math.abs(outline!.x - name!.x)).toBeLessThan(1);
  expect(Math.abs(outline!.width - name!.width)).toBeLessThan(1);
  expect(await p.locator('.top-hud').boundingBox()).toEqual(top);
  await snap(p, 'hunter');
  await p.getByRole('button', { name: 'RETURN TO YOUR BOARD' }).click();
  await expect(ui).toHaveAttribute('aria-busy', 'false');
  await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference', '20');
  await expect(p.locator('.human .go')).toBeEnabled();
});
test('50 switches retain painted physical faces, surfaces, contexts, selection and history', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const gl = new Set();
    const proto = HTMLCanvasElement.prototype;
    proto.getContext = new Proxy(proto.getContext, {
      apply(fn, receiver, args) {
        const result = Reflect.apply(fn, receiver, args);
        if (result && String(args[0]).includes('webgl')) gl.add(result);
        return result;
      },
    });
    Object.defineProperty(window, 'glCount', { get: () => gl.size });
  });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('/battle-preview?character=Hunter&build=density&q=5&flurry=1&select=chance');
  await expect(p.locator('[data-rive-surface-ready=true][data-rive-initialized=true]')).toHaveCount(11);
  await expect(p.locator('.human.duel-board .die')).toHaveCount(7);
  await expect(p.locator('.opponent.duel-board .die')).toHaveCount(4);
  const state = () =>
    p.evaluate(() => ({
      stored: sessionStorage.getItem('roll-call.dev.battle-preview.v1'),
      ids: [...document.querySelectorAll('.die .rive-die-visual')].map((d) => [
        d.getAttribute('data-rive-instance-id'),
        d.getAttribute('data-rive-applied-values'),
      ]),
      contexts: Reflect.get(window, 'glCount'),
    }));
  const session = await p.context().newCDPSession(p);
  const heap = async () => {
    await session.send('HeapProfiler.collectGarbage');
    return (await session.send('Runtime.getHeapUsage')).usedSize;
  };
  await expectPaintedTray(p);
  const before = await state(),
    start = await heap();
  const t = Date.now();
  for (let i = 0; i < 50; i++) {
    const side = i % 2 ? 'human' : 'opponent';
    await p.locator('.duel-names .' + side).click();
    await expect(p.locator('.duel-board.' + side)).toBeVisible();
    await expect(p.locator('.duel-board:visible')).toHaveCount(1);
    await expect(p.locator('.duel')).toHaveAttribute('data-moving', 'false');
    await expect(p.locator('[data-rive-opening-phase]')).toHaveCount(0);
    await expectPaintedTray(p);
  }
  const after = await state();
  console.log('switches', Date.now() - t, before.contexts, after.contexts, start, await heap());
  expect(after).toEqual(before);
  await expect(p.locator('.human .go')).toBeEnabled();
  await p.reload();
  await expect(p.locator('.human .go')).toBeEnabled();
  await expectPaintedTray(p);
});
test('signed extremes and tightly overlapping diamonds retain exact values', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.setViewportSize({ width: 320, height: 568 });
  const n = '1' + '0'.repeat(400);
  for (const [q, sign] of [
    ['lead=25&rivalScore=25', '0'],
    ['lead=25', '+25'],
    ['rivalScore=' + n, '−1 × 10⁴⁰⁰'],
    ['lead=' + n, '+1 × 10⁴⁰⁰'],
  ]) {
    await p.goto('/battle-preview?character=Wanderer&select=chance&zone=1000000&' + q);
    await expect(p.locator('.battle-difference')).toHaveText(sign);
    await expect(p.locator('.pressure-projection em')).toHaveCSS('width', '23px');
    await expect(p.locator('.pressure [role=meter] i')).toBeVisible();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    if (sign === '+25') await snap(p, 'positive');
    if (sign.includes('⁴⁰⁰')) {
      await p.locator('.pressure').click();
      await expect(p.getByRole('dialog')).toContainText(BigInt(n).toLocaleString('en-US'));
    }
  }
});

test('swipe the feedback strip, protect the human inventory and restore the chosen dice', async ({
  browser,
  baseURL,
}) => {
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    await p.goto('/battle-preview?build=density&character=Hunter&select=chance&flurry=1&q=5');
    const ui = p.locator('.duel');
    await expect(ui).toHaveAttribute('aria-busy', 'false');
    const before = await p.locator('.pressure-projection').getAttribute('data-difference');
    const stored = await p.evaluate(() => sessionStorage.getItem('roll-call.dev.battle-preview.v1'));
    // Exercise taps before synthesizing a fling. Chromium can suppress a
    // subsequent compatibility click while cancelling an inertial gesture.
    await p.getByLabel('View Hunter board').tap();
    await expect(p.locator('.opponent.duel-board')).toBeVisible();
    await p.getByTestId('item-inventory-mobile').tap();
    await expect(p.getByRole('dialog')).toContainText('Cherry Bomb');
    await expect(p.locator('.duel-options:visible button')).toHaveCount(0);
    await p.keyboard.press('Escape');
    await expect(p.getByRole('dialog')).toHaveCount(0);
    await p.getByLabel('View your board').tap();
    await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference', before!);
    const touch = await p.context().newCDPSession(p);
    const swipe = async (from: number, to: number) => {
      const y = (await p.locator('.duel-caption:visible').boundingBox())!.y + 5;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to, y }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(320, 70);
    await expect(ui).toHaveAttribute('data-view', 'opponent');
    await expect(p.locator('.view-rim')).toHaveCSS('transition-duration', '0s');
    await expectPaintedTray(p);
    await swipe(70, 320);
    await touch.detach();
    await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference', before!);
    expect(await p.evaluate(() => sessionStorage.getItem('roll-call.dev.battle-preview.v1'))).toEqual(stored);
  } finally {
    await p.close();
  }
});
