import { expect, test } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';
import { newRun } from '../src/game/engine';
import { installRunState, enterRun } from './uiHelpers';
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
const root = 'artifacts/phase-5b5b2/';
test('ordinary geometry reference', async ({ page }) => {
  await installRunState(page, newRun('compare-battle').state);
  await enterRun(page);
  await page.locator('.scorecard').first().waitFor();
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.round-score-readout')).toBeVisible();
    await page.screenshot({ path: root + 'ordinary-' + width + '.png', fullPage: true });
    console.log(
      width,
      await page.evaluate(() =>
        ['.resolution', '.round-score-readout', '.dice-row', '.scorecard', 'body'].map((s) => {
          const r = document.querySelector(s)?.getBoundingClientRect();
          return r && [r.top, r.height].map(Math.round);
        }),
      ),
    );
  }
});

import type { Page } from '@playwright/test';
import { visiblePipCount } from './helpers/visiblePipCount';
const open = async (p: Page, url = '', motion = false) => {
  await p.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await p.goto('/battle-preview?' + url);
  await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
  await expect.poll(() => p.locator('.duel-board .die').count()).toBeGreaterThan(0);
  await expect
    .poll(() => p.locator('.duel-board [data-rive-surface-ready=true][data-rive-initialized=true]').count())
    .toBe(await p.locator('.duel-board .die').count());
};
async function snap(p: Page, name: string) {
  // Wait for actual Rive paint, including after a board has re-entered the viewport.
  await expect
    .poll(() =>
      p.locator('.duel-board:not(.away) .die canvas').evaluateAll(
        (nodes) =>
          nodes.length > 0 &&
          nodes.every((node) => {
            const c = node as HTMLCanvasElement;
            return (
              c.width > 0 &&
              c.height > 0 &&
              c
                .getContext('2d')!
                .getImageData(0, 0, c.width, c.height)
                .data.some((n, i) => i % 4 === 3 && n > 160)
            );
          }),
      ),
    )
    .toBe(true);
  await expectPaintedTray(p);
  await p.screenshot({ path: root + 'screenshots/' + name + '.png', fullPage: true });
}
const human = '.duel-board.human ';
const rival = '.duel-board.opponent ';
async function play(p: Page, id: string) {
  await p.locator(human + '[data-testid=scorecard-row-' + id + ']').click();
  await p.locator(human + '.go').click();
}
for (const dense of [false, true])
  test('layout comparison ' + (dense ? 'dense' : 'standard'), async ({ page }) => {
    await open(page, dense ? 'character=Police&build=density&q=5&flurry=1' : 'character=Hunter');
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.locator('.human.duel-board .dice-dock').scrollIntoViewIfNeeded();
      for (const l of ['human', 'opponent']) {
        await page.locator('.duel-names .' + l).click();
        await expect(page.locator('.duel-board:not(.away)')).toHaveCount(1);
        await expect(page.locator('.duel-board.' + l)).toBeVisible();
        await expect(page.locator('.duel-board.away')).toBeHidden();
        const measure = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const height = (s: string) => Math.round(document.querySelector(s)!.getBoundingClientRect().height);
          return [
            document.documentElement.scrollWidth,
            document.documentElement.scrollHeight,
            height('.duel-head'),
            height('.human .scorecard'),
            height('.human .die'),
            height('.human .duel-foot'),
            document.querySelectorAll('canvas').length,
          ];
        });
        console.log('measure', dense, width, l, measure.join(','));
        expect(measure[0]).toBe(width);
        await expect(page.locator(human + '.die')).toHaveCount(dense ? 7 : 5);
        await page.locator('.duel-board.' + l + ' .dice-dock').scrollIntoViewIfNeeded();
        await snap(page, (dense ? 'dense-' : '') + width + '-' + l);
      }
    }
  });
test('inspect without mutating selection, playback, physical surfaces or turn', async ({
  browser,
  baseURL,
}) => {
  const p = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true });
  await open(p, 'character=Hunter');
  await p.locator(human + '[data-testid=scorecard-row-chance]').tap();
  await expect(p.locator(human + '.go')).toBeEnabled();
  const get = () =>
    p.evaluate(() => [
      sessionStorage.getItem('roll-call.dev.battle-preview.v1'),
      ...Array.from(document.querySelectorAll('[data-rive-instance-id]'), (n) =>
        n.getAttribute('data-rive-instance-id'),
      ),
    ]);
  const before = await get();
  await p.getByLabel('View Hunter board').tap();
  await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human');
  await expect(p.locator(rival + '.go')).toHaveCount(0);
  await p
    .locator(rival + '.die')
    .first()
    .tap();
  await expect(p.getByRole('dialog')).toBeVisible();
  await p.keyboard.press('Escape');
  await p
    .locator(rival + '.scorecard-row')
    .first()
    .tap();
  await expect(p.getByRole('dialog')).toContainText('MULT');
  await p.keyboard.press('Escape');
  await snap(p, 'inspect');
  await p.getByLabel('View your board').focus();
  await p.keyboard.press('Enter');
  await expect(p.locator(human + '.go')).toBeEnabled();
  expect(await get()).toEqual(before);
  await p.close();
});
test('Flurry crosses four AP and survives reload and spending', async ({ page }) => {
  await open(page, 'build=cycle&q=3&flurry=1');
  const ap = page.locator(human + '.duel-ap');
  await expect(ap.locator('.lit')).toHaveCount(4);
  await snap(page, 'four');
  await play(page, 'chance');
  await expect(ap).toContainText('4/5');
  await expect(page.locator(human + '.duel-caption')).toContainText('Flurry');
  await snap(page, 'flurry');
  await page.reload();
  await expect(ap).toContainText('4/5');
  await play(page, 'chance');
  await expect(ap).toContainText('3/5');
  await snap(page, 'numeric');
});
test('thirteen actions and exact Last Stand pressure', async ({ page }) => {
  await open(page, 'build=stand&q=5&flurry=1&steps=chance');
  await expect(page.locator('.duel-status')).toContainText('11 PTS TO SURVIVE');
  await expect(page.locator(human + '.duel-ap')).toContainText('12/12');
  await snap(page, 'last-stand');
  await play(page, 'chance');
  await expect(page.locator(human + '.duel-ap')).toContainText('12/13');
  await expect(page.locator('.duel-status')).toContainText('2 PTS TO SURVIVE');
  await snap(page, 'adrenaline');
  await play(page, 'chance');
  await expect(page.locator('.duel-status')).toContainText('RECOVERED');
});
test('counterattack, Knockout, automatic victory and huge score inspection', async ({ page }) => {
  await open(page, 'build=counter&steps=chance&flurry=1&pause=1');
  for (const hand of ['ones', 'twos', 'chance']) await play(page, hand);
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'opponent');
  await expect(page.locator('.duel-status')).toContainText('LAST STAND');
  await snap(page, 'counter-settled');
  await open(page, 'build=rescue&steps=chance,ones,twos');
  await expect(page.locator('.duel-status')).toContainText('KNOCKOUT');
  await snap(page, 'knockout');
  await open(page, 'preset=Early+victory');
  await play(page, 'sixes');
  await expect(page.locator('.duel-status')).toContainText('VICTORY');
  await expect(page.locator('.go')).toHaveCount(0);
  await snap(page, 'victory');
  await open(page, 'preset=Extreme+scoring');
  await page.locator('.pressure').click();
  await expect(page.getByRole('dialog')).toContainText('1,' + '000,'.repeat(134) + '000');
});
test('real opening playback, read-only switching, NPC reply and return', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: root + 'recordings', size: { width: 390, height: 844 } },
  });
  const p = await ctx.newPage();
  try {
    await open(p, 'character=Hunter&level=1&zone=10000&intro=rolls', true);
    await p.getByLabel('View Hunter board').click();
    await p
      .locator(rival + '.die')
      .first()
      .click();
    await p.keyboard.press('Escape');
    await p.getByLabel('View your board').click();
    await play(p, 'chance');
    await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'opponent', { timeout: 12000 });
    await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 20000 });
    await expect(p.locator('.duel')).toHaveAttribute('data-view', 'human');
  } finally {
    await ctx.close();
    await p.video()!.saveAs(root + 'recordings/turn.webm');
  }
});
test('both Rive surfaces retain their separate faces and modes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, 'preset=Early+victory');
  for (const [owner, n] of [
    [human, 6],
    [rival, 1],
  ] as const) {
    await page.locator('.duel-names ' + (owner === human ? '.human' : '.opponent')).click();
    await expect.poll(() => visiblePipCount(page.locator(owner + '[data-die-id="0"]'))).toBe(n);
  }
  const pipArtwork = await page
    .locator(rival + '.die canvas')
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  await open(page, 'preset=Early+victory&numbers=1');
  await snap(page, 'numbers');
  await page.locator('.duel-names .opponent').click();
  await expectPaintedTray(page);
  const numberArtwork = await page
    .locator(rival + '.die canvas')
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  expect(numberArtwork).not.toBe(pipArtwork);
  await page.locator('.duel-names .human').click();
  await expect(page.locator(human + '.rive-die-visual')).toHaveAttribute(
    'data-rive-applied-values',
    /showNumbers.*true/,
  );
});

test('ready-to-fire Enforcer, four AP Hunter and Police group', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(
    page,
    'character=Enforcer&first=opponent&seed=lab0&lead=90&steps=tank0,tank2,tank3&pause=1&clean',
  );
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'opponent');
  await expect
    .poll(() =>
      page
        .locator(rival + '.rive-die-visual')
        .evaluateAll(
          (list) =>
            list.filter((n) => JSON.parse(n.getAttribute('data-rive-applied-values') || '{}').tankDeployed)
              .length,
        ),
    )
    .toBe(3);
  await snap(page, 'enforcer');
  await page.getByLabel('Open menu').click();
  await page.getByText('Resume opponent').click();
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'human');
  await open(page, 'character=Hunter&zone=1&steps=chance&pause=1&clean');
  await expect(page.locator(rival + '.duel-ap .lit')).toHaveCount(4);
  await expect(page.locator(rival + '.duel-ap [data-source=adrenaline].lit')).toHaveCount(2);
  await expect(page.locator(rival + '.duel-ap [data-source=recurring].lit')).toHaveCount(2);
  await snap(page, 'hunter-adrenaline');
  await open(page, 'character=Police&view=opponent');
  await expect(page.locator('.duel-board .character-art')).toHaveCount(0);
  await expect(page.getByLabel('View Police board')).toHaveAttribute('aria-pressed','true');
  await snap(page, 'police');
});

test('switching boards, orientation and zoom retains the chosen Hand and stable targets', async ({
  page,
}) => {
  await open(page, 'character=Hunter&humanAP=3');
  await page.locator(human + '[data-testid=scorecard-row-chance]').click();
  const original = await page.locator(human + '.go').innerText();
  for (const index of [1, 2, 0]) {
    await page.getByLabel('View Hunter board').click();
    await page.setViewportSize(index === 2 ? { width: 844, height: 390 } : { width: 390, height: 844 });
    await page.getByLabel('View your board').click();
    await expect(page.locator(human + '.go')).toBeEnabled();
    expect(await page.locator(human + '.go').innerText()).toBe(original);
  }
  await page.reload();
  await expect(page.locator(human + '.go')).toBeEnabled();
  await page.evaluate(() => (document.documentElement.style.zoom = '125%'));
  expect(await page.evaluate(() => document.body.scrollWidth <= document.body.clientWidth)).toBe(true);
});

test('densely equipped player can inspect actions and AP without spending resources', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'build=density&character=Police&q=5&flurry=1');
  await page.locator('.header-item-inventory button:visible').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Life Insurance');
  await expect(dialog).toContainText('Hot Iron');
  await expect(dialog).toContainText('Cherry Bomb');
  await expect(dialog).toContainText('Minigun');
  await page.keyboard.press('Escape');
  await page.locator(human + '.duel-ap').click();
  await expect(dialog).toContainText('Adrenaline');
  await page.keyboard.press('Escape');
  await expect(page.locator(human + '.duel-ap')).toContainText('6/6');
  await page
    .locator(human + '.die-face-details')
    .nth(1)
    .click();
  await expect(dialog).toContainText('Copied this Round');
});

test('recurring AP leaves outlines and spending Flurry removes only its diamond', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'build=cycle&q=2&flurry=1');
  const ap = page.locator(human + '.duel-ap');
  const green = ap.locator('[data-source=recurring]');
  const yellow = ap.locator('[data-source=bonus]');
  await expect(green).toHaveCount(3);
  await play(page, 'chance');
  await expect(ap.locator('.spent')).toHaveCount(1);
  await expect(yellow).toBeVisible();
  await expect(ap).toHaveAccessibleName(/3 of 4 AP.*Recurring 2 of 3.*Temporary bonus 1 of 1/);
  await snap(page, 'ap-bonus');
  await page.reload();
  await expect(yellow).toBeVisible();
  const prior = await green.first().boundingBox();
  await play(page, 'chance');
  await expect(yellow).toBeHidden();
  await expect(green.first()).toHaveClass(/lit/);
  expect((await green.first().boundingBox())?.x).toBe(prior?.x);
  await expect(ap.locator('.spent')).toHaveCount(1);
  await snap(page, 'ap-outlines');
});
test('Adrenaline vanishes before recurring AP and bonus is spent first even above four', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const ap = page.locator(human + '.duel-ap');
  await open(page, 'build=stand&q=1&steps=chance');
  const red = ap.locator('[data-source=adrenaline].lit');
  await expect(red).toHaveCount(2);
  await snap(page, 'ap-red');
  await play(page, 'chance');
  await expect(red).toHaveCount(1);
  await expect(ap.locator('.gone')).toBeHidden();
  await expect(ap.locator('.spent')).toHaveCount(0);
  await snap(page, 'ap-red-spent');
  await open(page, 'build=stand&q=1&flurry=1&steps=chance,chance');
  await expect(ap).toHaveAccessibleName(
    /4 of 5 AP.*Recurring 2 of 2.*Adrenaline 1 of 2.*Temporary bonus 1 of 1/,
  );
  await expect(ap.locator('[data-source=bonus]')).toBeVisible();
  await ap.click();
  await expect(page.getByRole('dialog')).toContainText('Temporary bonus');
  await page.screenshot({ path: root + 'screenshots/ap-breakdown.png' });
  await page.keyboard.press('Escape');
  await play(page, 'chance');
  await expect(ap).toContainText('3/5');
  await expect(red).toHaveCount(1);
  await play(page, 'chance');
  await expect(ap).toContainText('2/5');
  await expect(ap.locator('[data-source=recurring]')).toBeVisible();
});

test('turn refill and temporary AP animate on grant without replaying on restoration', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (e) => {
      if (e.target instanceof HTMLElement && e.target.dataset.source)
        document.body.dataset[e.target.dataset.source] = e.animationName;
    });
  });
  await open(page, 'build=cycle&q=2&flurry=1', true);
  await play(page, 'chance');
  await expect(page.locator('body')).toHaveAttribute('data-bonus', 'ap-grant');
  await page.reload();
  await expect(page.locator(human + '.duel-ap [data-source=bonus]')).toBeVisible();
  await expect(page.locator(human + '.duel-ap .ap-gain')).toHaveCount(0);
  await open(page, 'character=Hunter&zone=1&pause=1', true);
  await play(page, 'chance');
  // Wait for the scored endpoint, including the transfer, before timing the banner.
  await page.waitForFunction(() => {
    const burst = document.querySelector('.zone-sparks[data-side="opponent"] b');
    return burst && burst.getBoundingClientRect().width > 0 && burst.getAnimations().length > 0;
  });
  await expect(page.locator('.turn-band')).toHaveCount(0);
  // Red AP now arrives from the actual Last Stand banner after the complete Hand.
  await expect(page.locator('.turn-band[data-side="opponent"]')).toContainText('LAST STAND');
  await expect(page.locator('body')).toHaveAttribute('data-adrenaline', 'ap-grant');
  await expect(page.locator('body')).toHaveAttribute('data-recurring', 'ap-refill');
});
