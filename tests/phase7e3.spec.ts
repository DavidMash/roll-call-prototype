import { test, expect, type Page } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { grantItem } from '../src/game/items';
import { placeFlameInstance, recalculateMaxCharge } from '../src/game/flames';
import { installRunState, enterRun } from './uiHelpers';
const root = 'artifacts/phase-7e3/';
const screens = [
  [320, 568],
  [360, 800],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [667, 375],
  [844, 390],
  [932, 430],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
];
const snap = (p: Page, id: string) => p.screenshot({ path: root + id + '.png' });
const offer = 'pockets&leg=2&scene=offer&assignment=';
async function start(p: Page, query: string, speed = 'instant', tips = false) {
  await p.addInitScript((t) => {
    localStorage.setItem('roll-call:tips-enabled', String(t));
    localStorage.setItem('roll-call.dialogue.auto', 'false');
  }, tips);
  p.on('pageerror', (e) => console.log('error', e.message));
  await p.goto('/camp-review?reset&' + query + '&speed=' + speed);
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 10000 });
}
for (const key of ['dungeon', 'legacy', 'items', 'battle', 'camp', 'quest', 'boss', 'tips', 'intro']) {
  test('review ' + key, async ({ browser, baseURL }) => {
    test.setTimeout(50000);
    const size =
      key === 'quest'
        ? { width: 667, height: 375 }
        : key === 'camp'
          ? { width: 1280, height: 800 }
          : { width: key === 'tips' ? 320 : 390, height: key === 'tips' ? 568 : 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      hasTouch: true,
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(5500);
    const issues: string[] = [];
    p.on('pageerror', (e) => issues.push(e.message));
    const by = (s: string) => p.getByTestId(s);
    const btn = (name: string) => p.getByRole('button', { name, exact: true });
    const record = async (k = key) => {
      await p.waitForTimeout(360);
      await snap(p, k);
    };
    try {
      if (key === 'quest') {
        await start(p, offer + 'caravan');
        await p.locator('.encounter-intro button').press('Enter');
        await expect(btn('Accept Quest')).toBeInViewport({ ratio: 1 });
        await record();
        await btn('Accept Quest').tap();
        await expect(btn('Accept Quest')).toHaveCount(0);
      } else if (key === 'intro') {
        await start(p, 'impact=dungeon-camp');
        await record();
        await p
          .getByText(/NEXT ROUND|LEAVE CAMP/)
          .first()
          .click();
        await p.waitForTimeout(1400);
        await record('arrival');
        await p.getByText('CONTINUE →', { exact: true }).click();
        await expect(by('encounter-details')).toContainText('leftmost Die');
        await record('rule');
        await btn('Begin Battle').click();
        await expect(p.locator('.king-pendulum')).toContainText('1/5 unlocked');
        await record('opening');
      } else if (key === 'dungeon' || key === 'legacy') {
        await start(
          p,
          'victory=' + (key === 'legacy' ? 'dungeon-old' : 'dungeon&pilot'),
          key === 'legacy' ? 'instant' : 'accelerated',
        );
        if (key === 'legacy') {
          await expect(p.locator('.dungeon-choice button')).toHaveCount(5);
          await record();
        } else {
          for (let i = 1; i <= 5; i++) {
            await expect(p.locator('.king-pendulum')).toContainText(i + '/5 unlocked', { timeout: 12000 });
            await expect(p.locator('.dungeon-choice')).toHaveCount(0);
            await snap(p, key + i);
          }
        }
      } else if (key === 'items' || key === 'battle') {
        await start(p, key === 'items' ? 'impact=items' : 'victory=dungeon-special');
        const inventory = by('item-inventory-mobile');
        await inventory.tap();
        if (key === 'items') {
          await btn('Use Little Inferno').click();
          await by('item-target-hand-ones').click();
          await record('target');
          await btn('BACK TO ITEMS').click();
          await expect(btn('Use Little Inferno')).toBeEnabled();
          await expect(p.locator(':focus')).toContainText('Little Inferno');
        }
        await record();
        await btn('Use Emergency Pack').click();
        await expect(p.getByRole('dialog')).toHaveCount(0);
        await expect(p.locator('body')).toContainText('8 LEFT');
        await record(key + '-used');
        await inventory.click();
        await expect(btn('Use Emergency Pack')).toHaveCount(0);
        if (key === 'items') {
          await btn('Use Little Inferno').click();
          await by('item-target-hand-ones').click();
          await btn('Confirm Little Inferno target').click();
          await expect(p.getByRole('dialog')).toHaveCount(0);
        }
      } else if (key === 'camp') {
        await start(p, 'impact=mature');
        const repeat = async (id: string) => {
          const b = by(id);
          await b.waitFor();
          const ys = [];
          for (let i = 0; i < 3; i++) {
            ys.push((await b.boundingBox())!.y);
            await b.click();
            await p.waitForTimeout(155);
          }
          console.log(id, ys);
          expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(2);
        };
        await repeat('train-ones');
        await record();
        await by('shop-stage-flames').click();
        await expect(p.locator('[data-testid^=stoke-flame-]')).toHaveCount(2);
        for (const id of await p
          .locator('[data-testid^=stoke-flame-]')
          .evaluateAll((a) => a.map((e) => e.getAttribute('data-testid')!)))
          await repeat(id);
        await p.getByLabel('Gold to invest').fill('7');
        await btn('Stoke Flame · 7G').click();
        await btn('Max').click();
        await record('flames');
        await by('shop-stage-shop').click();
        await p.locator('.camp-risk summary').click();
        await expect(p.locator('.camp-risk')).toContainText(
          'Chance of being stopped by Police when traveling.',
        );
        await expect(p.locator('.camp-risk')).toContainText('Total 50%');
        await record('risk');
        await p.locator('.collection-slot.roster').first().getByText('INFO').click();
        await p.locator('[role=dialog] summary').first().click();
        await expect(p.getByRole('dialog')).toContainText('Triples all PIPS');
        await expect(p.getByRole('dialog')).toContainText('left to right');
        await record('kingpin');
        await p.keyboard.press('Escape');
        await by('shop-stage-forge').click();
        await record('forge');
      } else {
        await start(p, 'impact=' + (key === 'tips' ? 'partial' : 'boss'), 'accelerated', key === 'tips');
        await by('scorecard-row-chance').click();
        await by('play-action').click();
        await p.locator('.resolution-film[data-phase=ready]').waitFor({ timeout: 11000 });
        if (key === 'tips') {
          await p.locator('.resolution-rows button').filter({ hasText: 'Interest' }).click();
          await expect(by('tip-highlight')).toBeVisible();
          await record();
          const rect = await by('tip-highlight').boundingBox(),
            heading = await p.locator('.resolution-totals').boundingBox();
          expect(rect!.y).toBeGreaterThan(heading!.y + heading!.height);
          const capped = p.locator('.resolution-rows [data-max] small');
          await expect(capped).toHaveCount(3);
          expect(
            await capped.evaluateAll((nodes) =>
              nodes.map(
                (node) => getComputedStyle(node).color === getComputedStyle(node.parentElement!).color,
              ),
            ),
          ).toEqual([false, true, true]);
        } else {
          const row = p.locator('.resolution-rows button').filter({ hasText: 'Boss reward' });
          await expect(row).toHaveCount(1);
          await expect(row.locator('b')).toHaveCount(2);
          await row.click();
          await record();
        }
        await p.locator('.resolution-film footer button').click();
      }
      await p.waitForTimeout(700);
      expect(issues).toEqual([]);
    } finally {
      await ctx.close();
      await p.video()!.saveAs(root + key + '.webm');
    }
  });
}

test('offers stay reachable across rotation and all six presenters', async ({ page: p }) => {
  test.setTimeout(60000);
  for (const id of ['caravan', 'cartel', 'hunter', 'collector', 'pilgrim', 'hexer']) {
    await start(p, offer + id);
    await p.locator('.encounter-intro button').press('Enter');
    const action = p.locator('[data-quest-offer] footer button').last();
    await action.waitFor({ timeout: 3500 });
    for (const [width, height] of screens) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(65);
      const rect = await action.boundingBox();
      expect(rect!.width).toBeGreaterThan(42);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
      if (width > height && height <= 430) {
        await expect(action).toBeInViewport({ ratio: 1, timeout: 1000 });
        if (width === 667) await snap(p, 'offer-' + id);
      }
    }
  }
});
test('developed Camp and Dungeon across sizes', async ({ page: p }) => {
  test.setTimeout(30000);
  for (const q of ['impact=mature', 'victory=dungeon']) {
    await start(p, q);
    const target = q.startsWith('impact')
      ? p.getByTestId('shop-progression-action')
      : p.locator('.human .go');
    await target.waitFor();
    await p.addStyleTag({ content: 'html {font-size:112.5%!important}' });
    for (const [width, height] of screens) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(100);
      await expect(target).toBeInViewport({ ratio: 0.95, timeout: 1200 });
      if (width === 320 || width === 667) await snap(p, q.split('=')[1] + width);
    }
  }
});

test('buy twice at developed Camp and inspect both combinations', async ({ page: p }) => {
  await start(p, 'impact=mature');
  await p.getByTestId('shop-stage-shop').click();
  const occupied = p.locator('.storage-grid .collection-slot.occupied');
  const n = await occupied.count();
  for (let i = 1; i <= 2; i++) {
    await p.locator('[data-testid^="buy-die-"]:enabled').first().click({ timeout: 3500 });
    await expect(occupied).toHaveCount(n + i);
  }
  await p.getByTestId('shop-stage-forge').click();
  for (const index of [0, 2]) {
    for (const [offset, socket] of ['a', 'b'].entries()) {
      await p
        .getByTestId('collection-slot-roster-' + (index + offset))
        .locator('.collection-slot-main')
        .click();
      await p.getByTestId('forge-socket-' + socket).click();
    }
    await expect(p.getByTestId('forge-result-preview')).toBeVisible();
    if (index === 0) {
      await p.getByTestId('shop-stage-shop').click();
      await p.getByTestId('shop-stage-forge').click();
    } else await expect(p.getByTestId('forge-result-preview')).toContainText('Basic II');
  }
});
for (const id of ['collector', 'caravan']) {
  test('short landscape handover ' + id, async ({ page: p }) => {
    await p.setViewportSize({ width: 667, height: 375 });
    await start(p, 'assignment=' + id + '&leg=2&scene=partial');
    if (id === 'collector') {
      await p.locator('.collection-slot[data-qualifies=true] .collection-slot-main').first().click();
      await p.getByRole('button', { name: /Hand Over Selected/i }).click();
      await expect(p.getByText(/entire Forged Die/i)).toBeVisible();
    } else await p.getByRole('button', { name: /Hand over all Cargo/i }).click();
    const settle = p.getByRole('button', { name: /Settle Quest|Confirm handover/i }).first();
    await settle.scrollIntoViewIfNeeded();
    await expect(settle).toBeInViewport({ ratio: 1 });
    await settle.click();
    await expect(settle).toHaveCount(0);
  });
}

test('compare the original Caravan layout on the same offer', async ({ page: p }) => {
  await p.setViewportSize({ width: 667, height: 375 });
  await start(p, offer + 'caravan');
  await p.locator('.encounter-intro button').press('Enter');
  const section = p.locator('[data-quest-offer]');
  await section.waitFor();
  // Remove only this phase's opt-in layout hook for a matched CSS reference.
  await section.evaluate((el) => el.removeAttribute('data-quest-offer'));
  await p.waitForTimeout(300);
  const action = p.getByRole('button', { name: 'Accept Quest' });
  await expect(action).not.toBeInViewport({ ratio: 1 });
  await snap(p, 'reference-quest');
});

test('selection survives Charge and a cancelled Item preview', async ({ browser, baseURL }) => {
  const size = { width: 390, height: 844 };
  const ctx = await browser.newContext({ baseURL, viewport: size, recordVideo: { dir: root + 'raw', size } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(6500);
  try {
    const state = newRun('charge', undefined, { rulesRevision: 31 }).state;
    placeFlameInstance(state, 'momentum', 100);
    recalculateMaxCharge(state);
    state.chargeXMult = 2;
    grantItem(state, 'littleInferno');
    await installRunState(page, state);
    await enterRun(page);
    const selected = page.getByTestId('scorecard-row-chance');
    await selected.click();
    for (const name of ['Arm Charge', 'Disarm']) {
      await page.getByRole('button', { name: new RegExp('^' + name, 'i') }).click();
      await expect(selected).toHaveAttribute('data-state', 'selected');
      await page.waitForTimeout(620);
      await snap(page, name === 'Disarm' ? 'disarmed' : 'armed');
    }
    await page.getByTestId('item-inventory-mobile').click();
    await page.getByRole('button', { name: 'Use Little Inferno' }).click();
    await page.getByTestId('item-target-hand-ones').click();
    await page.getByRole('button', { name: 'BACK TO ITEMS' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(selected).toHaveAttribute('data-state', 'selected');
    await page.waitForTimeout(700);
  } finally {
    await ctx.close();
    await page.video()!.saveAs(root + 'charge.webm');
  }
});
