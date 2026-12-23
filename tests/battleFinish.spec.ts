import { expect, test, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';
const open = (p: Page, q: string) => p.goto('/battle-preview?clean&finish=' + q);
async function play(p: Page, h = 'chance') {
  await p
    .locator('.duel[data-turn=human][aria-busy=false] .human [data-testid=scorecard-row-' + h + ']')
    .click();
  await p.locator('.human .go').click();
}
// Particle origins have no intrinsic box. Sample the moving child on each animation frame.
async function animated(p: Page, selector: string) {
  await p.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return (
      el && el.getBoundingClientRect().width > 0 && el.getAnimations().some((a) => a.playState === 'running')
    );
  }, selector);
}
const result = (p: Page) => p.locator('.battle-finish[data-stage=results]');
const journal = (p: Page) =>
  p.evaluate(() => JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot);
test('forced zero loop explains defeat and restores a single Life loss', async ({ page }) => {
  await open(page, 'stalemate&speed=Instant');
  await play(page);
  for (const restored of [false, true]) {
    if (restored) await page.reload();
    const card = result(page);
    await expect(card.locator('.finish-kicker')).toHaveText('STALEMATE');
    await expect(card.locator('h1')).toHaveText('DEFEAT');
    await expect(card).toContainText('only remaining Hand always scores zero');
    await expect(card).toContainText('1 Heart lost');
    await expect(card).toContainText('2 remaining');
  }
});
test('one score comparison after transfer, expression, safe keyboard skip and restoration', async ({
  page: p,
}) => {
  await open(p, 'win&character=Police&line=on');
  await expectPaintedTray(p);
  await play(p);
  await animated(p, '.score-flight i');
  await expect(p.locator('dialog.battle-finish')).toHaveCount(0);
  await expect(p.locator('.finish-eyes [data-lead]')).toHaveCount(3, { timeout: 11000 });
  await expect(p.locator('.reaction-stage')).toContainText("We'll remember this.");
  const saved = await journal(p);
  await p.keyboard.press('Escape');
  await expect(result(p)).toContainText('Won by 1 point');
  await expect(result(p)).toHaveAttribute('data-ko', 'false');
  await p.reload();
  await expect(result(p)).toHaveAttribute('data-static', 'true');
  expect(await journal(p)).toEqual(saved);
});
test('narrow recovery keeps the second action and releases urgency', async ({ page: p }) => {
  await open(p, 'recover&character=Hunter');
  await p.waitForSelector('.pressure[data-urgent=true]');
  await play(p);
  await p.waitForFunction(() => !!document.querySelector('.recovery-note')?.getBoundingClientRect().width);
  await expect(p.locator('.pressure')).toHaveAttribute('data-urgent', 'false');
  await expect(p.locator('.human .duel-ap .lit')).toHaveCount(1);
  await play(p, 'sixes');
  await expect(result(p)).toContainText('DEFEAT', { timeout: 25000 });
});
test('three alternating counters have distinct impacts and one banner per turn', async ({ page: p }) => {
  await open(p, 'chain&character=Enforcer&speed=Accelerated');
  await p.evaluate(() => {
    const seen: string[] = [];
    new MutationObserver((changes) => {
      for (const c of changes)
        for (const n of c.addedNodes) {
          if (!(n instanceof Element)) continue;
          if (n.matches('.turn-shade') || n.matches('.turn-band')) {
            if (n.textContent?.includes('COUNTERATTACK')) seen.push('counter');
          }
          if (n.matches('.zone-sparks')) seen.push(n.getAttribute('data-side')!);
        }
      document.body.dataset.beats = seen.join('/');
    }).observe(document, { childList: true, subtree: true });
  });
  for (const hand of ['chance', 'sixes', 'fives']) await play(p, hand);
  await p.waitForSelector('.duel[data-turn=human][aria-busy=false][data-sequence="7"]');
  await expect(p.locator('body')).toHaveAttribute(
    'data-beats',
    'opponent/human/counter/opponent/counter/human/counter',
  );
  await play(p, 'fours');
  await expect(result(p)).toContainText('Tied scores favor you.', { timeout: 10000 });
});
test('Knockout fracture follows failed recovery and reload during reaction is static', async ({
  page: p,
}) => {
  await open(p, 'knockout&character=Enforcer&line=on');
  await play(p);
  await animated(p, '.zone-sparks[data-fracture=false][data-side=opponent] b');
  await expect(p.locator('.battle-finish')).toHaveCount(0);
  await p.waitForSelector('.turn-band[data-mood=stressed]');
  await animated(p, '.zone-sparks[data-fracture=true] b');
  await p.waitForSelector('.finish-eyes [data-character=enforcer]');
  const saved = await journal(p);
  await p.reload();
  await expect(result(p)).toContainText('KNOCKOUT');
  await expect(result(p)).toContainText('VICTORY');
  await expect(p.locator('.zone-sparks,.turn-band,.finish-eyes')).toHaveCount(0);
  expect(await journal(p)).toEqual(saved);
});
test('Escape pays once and leads only to simulated Camp', async ({ page: p }) => {
  await open(p, 'escape&character=Hunter');
  await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await p.getByRole('button', { name: /^Escape Rope/ }).click();
  await expect(result(p)).toContainText('ESCAPED');
  await expect(result(p)).not.toContainText(/VICTORY|DEFEAT|Life|Heart|KNOCKOUT/);
  const saved = await journal(p);
  expect(saved.commands).toHaveLength(1);
  await p.reload();
  await p.getByRole('button', { name: 'CONTINUE TO CAMP' }).click();
  await expect(p.locator('.outcome-card')).toContainText('Camp preview');
  expect(await journal(p)).toEqual(saved);
});
test('exact scores, protected and terminal consequences fit touch and reduced motion', async ({
  browser,
}) => {
  const c = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce' });
  const p = await c.newPage();
  try {
    for (const [width, height] of [
      [320, 568],
      [360, 800],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1024, 768],
      [1280, 800],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      const [kind, copy] =
        width === 360
          ? ['protected', 'Heart protected']
          : width === 390
            ? ['terminal', 'GAME OVER']
            : width === 430
              ? ['loss', '1 Heart lost']
              : ['huge', 'Won by 1 point'];
      await open(p, kind + '&character=Hunter&width=' + width);
      await play(p);
      await expect(result(p)).toContainText(copy);
      await p.locator('.battle-finish summary').last().tap();
      if (kind === 'huge')
        await expect(p.locator('.detail-scores strong').first()).toHaveText(/^1(,000){134},005$/);
      expect(await result(p).evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
      await p.locator('.outcome-continue').scrollIntoViewIfNeeded();
      await expect(p.locator('.outcome-continue')).toBeInViewport();
    }
  } finally {
    await c.close();
  }
});
