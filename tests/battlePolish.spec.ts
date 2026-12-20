import { test, expect, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

const saved = (p: Page) =>
  p.evaluate(() => JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot);
const sizes = [
  [320, 568],
  [360, 800],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
const path = 'artifacts/phase-5b5c/screenshots/';
test('dense board keeps all five Flames, both trays and projected Hand accessible across rotations', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('/battle-preview?tour=late&character=Enforcer&select=chance');
  const scores = p.locator('.human .scorecard-panel');
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await expectPaintedTray(p);
    await expect(p.locator('.human .die')).toHaveCount(7);
    await expect(p.locator('.human .go')).toBeInViewport({ ratio: 0.99 });
    await expect(p.locator('.flame-badge-wrap').last()).toBeInViewport({ ratio: 0.98 });
    await expect(p.locator('.duel-summary')).toContainText('Chance');
    if (width === 320) {
      await expect(scores).toHaveAttribute('data-more', '');
      await scores.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await expect(scores).not.toHaveAttribute('data-more', '');
      await scores.evaluate((el) => (el.scrollTop = 0));
    }
    const rect = await p.locator('.pressure').boundingBox();
    await p.screenshot({ path: path + 'late-' + width + '.png' });
    await p.locator('.duel-names .opponent').press('Enter');
    await expect(p.locator('.return-board')).toBeVisible();
    await expectPaintedTray(p);
    await expect(p.locator('.duel-summary')).toContainText('read only');
    await expect(p.locator('.pressure-projection')).toHaveCount(0);
    expect(await p.locator('.pressure').boundingBox()).toEqual(rect);
    await p.locator('.return-board').press('Enter');
    await expect(p.locator('.duel-names .human')).toBeFocused();
    await expect(p.locator('.pressure-projection')).toBeVisible();
  }
});
test('inspection preserves keyboard focus and contextual tips leave the battle intact', async ({
  page: p,
}) => {
  await p.goto('/battle-preview?tour=early&character=Police&select=chance');
  await expectPaintedTray(p);
  const initial = await saved(p);
  const other = p.locator('.duel-names .opponent');
  await other.press('Enter');
  await expect(p.locator('.duel[data-moving=false][data-view=opponent]')).toBeVisible();
  await expect(other).toBeFocused();
  await p.locator('.return-board').press('Enter');
  await expect(p.locator('.duel[data-moving=false][data-view=human]')).toBeVisible();
  await p.getByRole('button', { name: 'Open menu' }).press('Enter');
  await p.getByRole('button', { name: 'Battle tips' }).press('Enter');
  await expect(p.getByRole('dialog', { name: 'Battle tips' })).toContainText('Plan your turn');
  await p.keyboard.press('Escape');
  await expect(p.getByRole('dialog')).toHaveCount(0);
  expect(await saved(p)).toEqual(initial);
});
test('background, resize and restore during AP and scoring preserve one committed play', async ({
  page: p,
}) => {
  for (const selector of ['.ap-flight', '.duel[data-frame]']) {
    await p.goto('/battle-preview?tour=rogue&select=chance&case=' + encodeURIComponent(selector));
    await p.locator('.human .go').click();
    await p.waitForSelector(selector, { state: 'attached' });
    await expect(p.locator('.duel')).toHaveAttribute('data-sequence', '1');
    const committed = await saved(p);
    await p.evaluate(() => {
      for (const hidden of [true, false]) {
        Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
        document.dispatchEvent(new Event('visibilitychange'));
      }
    });
    await p.setViewportSize({ width: 375, height: 667 });
    await p.reload();
    await expect(p.locator('.duel[data-sequence="1"][aria-busy=false]')).toBeVisible();
    await expectPaintedTray(p);
    expect(await saved(p)).toEqual(committed);
    await expect(p.locator('.ap-flight,[data-rive-opening-phase],.duel[data-frame]')).toHaveCount(0);
  }
});
test('touch Last Stand guidance and thirteen actions with a single Flurry', async ({ browser }) => {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    await p.goto(
      '/battle-preview?build=cycle&first=opponent&steps=chance&q=5&flurry=1&rivalScore=101&zone=101&speed=Instant&pause=1',
    );
    await p.getByRole('button', { name: 'Open menu' }).tap();
    await p.getByRole('button', { name: 'Battle tips' }).tap();
    await expect(p.getByRole('dialog', { name: 'Battle tips' })).toContainText('Recover before');
    await p.getByRole('button', { name: 'Got it' }).tap();
    for (let i = 0; i < 13; i++) {
      await expect(p.locator('.human .ap-number')).toHaveText(i === 0 ? '12/12' : 13 - i + '/13');
      await p.locator('.human [data-testid=scorecard-row-chance]').tap();
      await p.locator('.human .go').tap();
    }
    await expect(p.locator('.duel')).toHaveAttribute('data-sequence', '14');
  } finally {
    await p.close();
  }
});
