import { expectPaintedTray } from '../../../tests/helpers/paintedTray';
import { test, expect, type Page } from '@playwright/test';
import { newRun, dispatch } from '../../../src/game/engine';
import { createCollectibleDie } from '../../../src/game/dice';
import { placeFlameInstance, recalculateMaxCharge } from '../../../src/game/flames';
import { rosterDice, syncActiveDiceProjection } from '../../../src/game/inventory';
import { createDieEffect, resetDieRoundState } from '../../../src/game/specialDice';
import { guardCamp, taughtCamp } from '../../../src/dev/guardianFixture';
import { installRunState, enterRun, openGameMenu, goToShopStage } from '../../../tests/uiHelpers';
import { recordedBefore } from '../../../tests/playtestReplay';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';
import { grantItem } from '../../../src/game/items';
import { Resolver } from '../../../src/game/effects';
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith('tips'))
    await page.addInitScript(
      (keys) => localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
      TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
    );
});
async function load(p, s) {
  await installRunState(p, s);
  await enterRun(p);
}
async function shot(p: Page, id: string, ms = 480) {
  await p.waitForTimeout(ms);
  console.log(
    id,
    await p.evaluate(() => [
      innerWidth,
      innerHeight,
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
      document.querySelectorAll('canvas').length,
      Array.from(document.querySelectorAll('button'))
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 3)
        .map((e) => e.innerText.slice(0, 14))
        .slice(0, 4),
    ]),
  );
  await p.screenshot({ path: test.info().outputPath(id + '.png'), fullPage: true });
}
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1280, 720],
  [1920, 1080],
  [844, 390],
];
function dense() {
  const s = newRun('seven-forged-direct-actions').state;
  for (let i = 5; i < 7; i++) {
    s.diceInventory.instances[i] = createCollectibleDie(i, 'basic');
    s.diceInventory.roster.push(i);
  }
  s.diceInventory.nextDieId = 7;
  for (const d of rosterDice(s))
    d.effects = [createDieEffect(d.id, 'chameleon', 2), createDieEffect(d.id, 'furnace', 2)];
  syncActiveDiceProjection(s);
  s.dieRoundState = resetDieRoundState(rosterDice(s));
  s.gold = 123456789;
  s.temper = 12345678;
  s.target = 10n ** 55n;
  s.score = 10n ** 47n;
  for (const [i, f] of ['momentum', 'thirdRail', 'doubleDown', 'fatCat', 'jumpStart'].entries())
    placeFlameInstance(s, f, 85, i);
  recalculateMaxCharge(s);
  s.chargeXMult = 2;
  return s;
}
test('rosters', async ({ page: p }) => {
  await load(p, newRun('review').state);
  await shot(p, 'five', 950);
  await p
    .getByRole('button', { name: /^Die 1,/ })
    .first()
    .click();
  await shot(p, 'reroll');
  await openGameMenu(p);
  await shot(p, 'menu');
  await btn(p, 'How to Play').click();
  await shot(p, 'help');
});
test('developed', async ({ page: p }) => {
  await load(p, dense());
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await shot(p, 'roster' + width, 720);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .getByRole('button', { name: /View Momentum/i })
    .first()
    .click();
  await shot(p, 'developedFlame');
});
test('team', async ({ page: p }) => {
  await p.goto('/team-lab?match=Dense&instant');
  await p.locator('.duel-names .human').waitFor();
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await shot(p, 'team' + width, 750);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const k of ['opponent', 'ally', 'human']) {
    await p.locator('.duel-names .' + k).click();
    await shot(p, k, 700);
  }
});
test('guardian', async ({ page: p }) => {
  await load(p, recordedBefore(106));
  await p.locator('.duel-names').waitFor();
  await shot(p, 'guardianBoard', 1100);
  await p.locator('.human button[aria-label^="Die 1,"]').click();
  await shot(p, 'battleSelect');
  await openGameMenu(p);
  await shot(p, 'battleMenu');
  await p.keyboard.press('Escape');
  await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await shot(p, 'items');
});
test('teaching', async ({ page: p }) => {
  await load(p, taughtCamp());
  await btn(p, 'NEXT ROUND').click();
  await p.getByTestId('trial-arrival').waitFor();
  await shot(p, 'teaching');
  for (const [width, height] of [
    [320, 568],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height });
    await shot(p, 'teaching' + width);
  }
});
test('lesson', async ({ page: p }) => {
  const s = newRun('student-6', undefined, { rulesRevision: 19 }).state;
  s.round = 6;
  new Resolver(s).openShop();
  unlockFixtureShop(s);
  await load(p, dispatch(s, { type: 'NEXT_CHAPTER' }).state);
  await p.getByTestId('encounter-details').waitFor();
  await shot(p, 'wanderer');
});
test('street', async ({ page: p }) => {
  await p.goto('/contraband?scene=police');
  await btn(p, 'Surrender').waitFor({ timeout: 9000 });
  await shot(p, 'police');
  await btn(p, 'Surrender').click();
  await shot(p, 'warning');
  await p.goto('/contraband?scene=delivery');
  await btn(p, 'Refuse delivery').click();
  await btn(p, 'Confirm refusal').click();
  await p.getByText('comes to collect.').waitFor();
  await shot(p, 'enforcer', 170);
});
for (const [i, label] of ['Cursed delivery', 'failed after sale'].entries())
  test('freight' + i, async ({ page: p }) => {
    await p.goto('/quest-lab');
    await p.getByRole('combobox', { name: 'Fixture' }).click();
    await p.getByRole('option', { name: 'Caravan · ' + label, exact: true }).click();
    if (i) await btn(p, 'Play to settlement').click();
    await btn(p, 'Hand over all Cargo').click();
    await shot(p, i ? 'partial' : 'exception');
    if (i) {
      await btn(p, 'Confirm handover').click();
      await shot(p, 'failure');
    }
  });
test('powers', async ({ page: p }) => {
  await p.goto('/inferno-lab?powers=0&instant');
  await p.locator('.inferno-reward-card').first().waitFor();
  await shot(p, 'powers');
});
for (const kind of ['win', 'knockout', 'loss'])
  test('result ' + kind, async ({ page: p }) => {
    await p.goto('/battle-preview?clean&finish=' + kind + '&character=Enforcer&speed=Instant');
    await p
      .locator('.duel[data-turn=human][aria-busy=false] .human [data-testid=scorecard-row-chance]')
      .click();
    await p.locator('.human .go').click();
    await p.locator('.battle-finish[data-stage=results]').waitFor();
    await shot(p, kind);
    if (kind === 'win') {
      await p.locator('.battle-finish summary').last().click();
      await shot(p, 'details');
    }
  });
import { unlockFixtureShop, kingdomFixture } from '../../../src/dev/kingdoms/fixtures';
test('camp', async ({ page: p }) => {
  const s = guardCamp('clockwork');
  s.forgeUnlocked = true;
  s.temper = 150;
  s.gold = 120;
  for (const [i, f] of ['bonus', 'bootleg', 'fragileCargo', 'golden'].entries()) {
    const d = createCollectibleDie(5 + i, f, 2);
    s.diceInventory.instances[d.id] = d;
    s.diceInventory.storage[i] = d.id;
  }
  s.diceInventory.nextDieId = 9;
  rosterDice(s)[4].effects = [createDieEffect(4, 'hollow')];
  await load(p, s);
  await goToShopStage(p, 'shop');
  await shot(p, 'camp');
  const names = p.locator('.storage-grid .die-type-label > span');
  expect(
    await names.evaluateAll(
      (els) => els.length === 4 && els.every((e) => e.scrollWidth <= e.clientWidth + 1),
    ),
  ).toBe(true);
  await p.getByTestId('storage-strip').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await shot(p, 'storage');
  await p.getByTestId('shop-encounter-badge').click();
  await shot(p, 'trialInfo');
  await p.keyboard.press('Escape');
  for (const key of ['roster-0', 'roster-4', 'storage-1', 'storage-2']) {
    await p
      .getByTestId('collection-slot-' + key)
      .getByText('INFO')
      .click();
    await shot(p, key);
    await p.keyboard.press('Escape');
  }
  await goToShopStage(p, 'train');
  await shot(p, 'training');
  await goToShopStage(p, 'forge');
  await shot(p, 'forge');
  for (const [i, k] of ['a', 'b'].entries()) {
    await p
      .getByTestId('collection-slot-roster-' + i)
      .locator('.collection-slot-main')
      .click();
    await p.getByTestId('forge-socket-' + k).click();
  }
  await shot(p, 'fusion');
  await p.getByTestId('forge-socket-b').getByRole('button', { name: 'REMOVE' }).click();
  await p.getByTestId('collection-slot-storage-3').locator('.collection-slot-main').click();
  await p.getByTestId('forge-socket-b').click();
  await shot(p, 'combine');
});
test('awards', async ({ page: p }) => {
  for (const type of ['ordinary', 'mint']) {
    const s =
      type === 'mint'
        ? kingdomFixture('clockwork', 'treasury-payout', false, 'mint', 'fresh', true).state
        : newRun('review').state;
    if (type === 'ordinary') s.target = 10n;
    s.dice.forEach((d, i) => (d.value = i < 2 ? 6 : 1));
    await load(p, s);
    await p.getByTestId('scorecard-row-sixes').click();
    await p.getByTestId('play-action').click();
    await p.getByTestId('round-summary').waitFor();
    await shot(p, type + 'Result');
  }
});
test('itemTarget', async ({ page: p }) => {
  const s = newRun('review').state;
  grantItem(s, 'littleInferno');
  await load(p, s);
  await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await btn(p, 'Use Little Inferno').click();
  await p.getByTestId('item-target-hand-ones').click();
  await shot(p, 'itemTarget');
});
test('tips start', async ({ page: p }) => {
  await p.goto('/?seed=review&speed=instant');
  await btn(p, 'FREE PLAY').click();
  await p.getByTestId('chapter-splash').click();
  await p.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const tip = p.getByTestId('tip-card');
  await tip.waitFor();
  await shot(p, 'welcome', 2100);
  await tip.getByRole('button', { name: 'GOT IT' }).click();
  await shot(p, 'goal');
});
test('battleHelp', async ({ page: p }) => {
  await p.goto('/battle-preview?tour=early&character=Police&select=chance');
  await openGameMenu(p);
  await btn(p, 'Battle tips').press('Enter');
  await shot(p, 'battleTips');
});
test.describe('narrow', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' });
  test('terms', async ({ page: p }) => {
    await p.setViewportSize({ width: 320, height: 568 });
    await load(p, newRun('review').state);
    await openGameMenu(p);
    await btn(p, 'How to Play').click();
    await p.getByRole('tab', { name: 'Dice', exact: true }).click();
    const link = p.getByTestId('help-die-bonus').getByRole('button', { name: /Explain PIPS/i });
    await link.focus();
    await shot(p, 'focus');
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await link.tap();
    await shot(p, 'glossary');
    await p.keyboard.press('Escape');
    await expect(link).toBeFocused();
    await link.press('Enter');
    await btn(p, 'Close definition').click();
    await expect(link).toBeFocused();
    await p.getByRole('tab', { name: 'Hands', exact: true }).click();
    await shot(p, 'hands');
    await p.evaluate(() => (document.documentElement.style.fontSize = '125%'));
    await shot(p, 'larger');
  });
});
test('reach', async ({ page: p }) => {
  await p.setViewportSize({ width: 844, height: 390 });
  for (const team of [false, true]) {
    if (team) await p.goto('/team-lab?match=Dense&instant');
    else await load(p, dense());
    const play = p.locator(team ? '.duel-board.human .go' : '[data-testid=play-action]').first();
    await play.waitFor({ state: 'attached' });
    await p.waitForTimeout(800);
    console.log(
      'layout',
      await play.evaluate((el) => {
        let rows = [];
        for (let e = el; e; e = e.parentElement)
          rows.push([
            String(e.className).slice(0, 35),
            e.clientHeight,
            e.scrollHeight,
            getComputedStyle(e).overflowY,
          ]);
        return JSON.stringify(rows);
      }),
    );
    if (!team) {
      await shot(p, 'landTop');
      await expect(p.locator('.scorecard-panel')).toBeInViewport();
      await p.mouse.move(420, 43);
      await p.mouse.wheel(0, 600);
      await p.waitForTimeout(350);
      await expect(play).toBeInViewport({ ratio: 0.99 });
    } else await play.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await shot(p, 'scroll' + Number(team));
    console.log('after scroll', await play.boundingBox());
  }
});
test('companions', async ({ page: p }) => {
  await p.goto('/team-lab?match=Learned&instant');
  await p.locator('.human [data-testid=scorecard-row-sixes]').click();
  await p.locator('.human .go').click();
  await p.locator('.battle-finish[data-stage=results]').waitFor({ timeout: 11000 });
  await shot(p, 'teamResult');
  await p.getByText('Battle Details').click();
  await shot(p, 'teamDetails');
});
test('zoom', async ({ page: p }) => {
  await load(p, taughtCamp());
  await btn(p, 'NEXT ROUND').click();
  await p.getByTestId('trial-arrival').waitFor();
  const c = await p.context().newCDPSession(p);
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.5 });
  await shot(p, 'pinch');
  await c.detach();
});
test.use({ video: process.env.FILM ? 'on' : 'off' });
test.describe('movie', () => {
  test('Horatio', async ({ page: p }) => {
    await installRunState(p, recordedBefore(106), 'sequenced');
    await enterRun(p);
    await p.locator('.human [data-testid=scorecard-row-chance]').click();
    await p.locator('.human .play-action').click();
    await p.locator('.exhaustion-band').waitFor({ timeout: 25000 });
    await shot(p, 'horatio', 230);
    await p.locator('.outcome-continue').waitFor({ timeout: 12000 });
    await shot(p, 'result');
    await btn(p, 'Continue')
      .first()
      .click({ timeout: 1200 })
      .catch(() => p.locator('.outcome-continue').click());
    await p.getByTestId('round-summary').waitFor();
    await shot(p, 'settled');
  });
});

test('opening', async ({ page: p }) => {
  const s = newRun('student-6', undefined, { rulesRevision: 19 }).state;
  s.round = 6;
  new Resolver(s).openShop();
  unlockFixtureShop(s);
  await installRunState(p, s, 'sequenced');
  await enterRun(p);
  await p.getByRole('button', { name: /NEXT CHAPTER/ }).click();
  await p.getByTestId('chapter-splash').click();
  await p.locator('.encounter-intro q').waitFor();
  await shot(p, 'mystery', 500);
  await p.locator('.encounter-intro strong').waitFor();
  await shot(p, 'eyes', 280);
  await p.getByTestId('encounter-details').waitFor();
  await shot(p, 'decision', 1100);
  await btn(p, 'Accept Quest').click();
  await p.waitForTimeout(1000);
});
test('arrival', async ({ page: p }) => {
  await installRunState(p, guardCamp('clockwork', 0, 'Wanderer'), 'sequenced');
  await enterRun(p);
  await btn(p, 'NEXT ROUND').click();
  await btn(p, 'Continue').click({ timeout: 9000 });
  await p.getByTestId('trial-arrival').waitFor({ timeout: 15000 });
  await shot(p, 'withAlly', 1000);
  await btn(p, 'Begin Battle').click();
  await p.locator('.duel-names').waitFor({ timeout: 13000 });
  await p.waitForTimeout(9700);
  await shot(p, 'firstTurn');
});
test('physical', async ({ page: p }) => {
  await p.goto('/team-lab?match=Dense&instant');
  await p.locator('.duel-names .opponent').click();
  await p.locator('.duel-board.opponent [data-testid=scorecard-row-pair]').click();
  await shot(p, 'hand');
});
test('tips geometry', async ({ page: p }) => {
  await p.goto('/?seed=review&speed=instant');
  await btn(p, 'FREE PLAY').click();
  await p.getByTestId('chapter-splash').click();
  await p.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const tip = p.getByTestId('tip-card');
  await tip.waitFor();
  for (const step of ['start', 'dismiss', 'change']) {
    if (step === 'dismiss') await tip.getByRole('button', { name: 'GOT IT' }).click();
    if (step === 'change') await p.setViewportSize({ width: 391, height: 844 });
    await shot(p, step, 1000);
    await expectPaintedTray(p);
  }
});
test('bonfireDone', async ({ page: p }) => {
  await p.goto('/inferno-lab?scene=first');
  await btn(p, 'SELECT FLAME').first().click({ timeout: 12000 });
  await p.getByRole('slider').press('End');
  await btn(p, 'Stoke Flame · 100G').click();
  await expect(p.getByTestId('chapter-inferno')).toContainText('Bonfire · +10 Temper');
  await shot(p, 'bonfireEnd');
});
test('block', async ({ page: p }) => {
  const s = newRun('review').state;
  grantItem(s, 'discountCard');
  await load(p, s);
  await p.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await shot(p, 'disabled');
});
test('ordinaryTwin', async ({ page: p }) => {
  const s = guardCamp('clockwork');
  await load(p, s);
  await btn(p, 'NEXT ROUND').click();
  await btn(p, 'Begin Battle').click();
  await p.locator('.duel-names').waitFor();
  await shot(p, 'twin', 950);
});

test('refusal in campaign', async ({ page }) => {
  await installRunState(page, recordedBefore(264), 'sequenced');
  await enterRun(page);
  await btn(page, 'Keep Cargo').click();
  await shot(page, 'keep');
  await btn(page, 'Keep Cargo').click();
  await shot(page, 'refused', 530);
  await page.locator('.encounter-intro strong').waitFor();
  await shot(page, 'reaction', 340);
});
test.describe('Arrival input', () => {
  test.use({ hasTouch: true });
  test('rapid skip and inline touch', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await installRunState(page, recordedBefore(21), 'sequenced');
    await enterRun(page);
    await goToShopStage(page, 'flames');
    await btn(page, 'NEXT ROUND').click();
    await page.getByTestId('run-map-transition').waitFor();
    await btn(page, 'Continue').dblclick();
    const panel = page.getByTestId('treasury-arrival');
    await expect(panel).toBeVisible();
    const term = panel.getByRole('button', { name: /Explain / }).first();
    await term.tap();
    await expect(btn(page, 'Close definition')).toBeVisible();
    await btn(page, 'Close definition').tap();
    await expect(btn(page, 'Begin Round')).toBeVisible();
    await expect(page.getByTestId('boss-panel')).toHaveCount(0);
  });
});
test.describe('Flame offer', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' });
  test('card glossary', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/inferno-lab?scene=first&instant');
    const term = page.locator('.flame-offer-description .glossary-term').first();
    await term.tap({ timeout: 12000 });
    await expect(btn(page, 'Close definition')).toBeVisible();
    await shot(page, 'inCard');
    await btn(page, 'Close definition').tap();
    await expect(page.locator('.flame-offer.selected')).toHaveCount(0);
    await expect(btn(page, 'SELECT FLAME').first()).toBeVisible();
  });
});

test('Archive arrival', async ({ page }) => {
  await installRunState(page, recordedBefore(21), 'sequenced');
  await enterRun(page);
  await goToShopStage(page, 'flames');
  await btn(page, 'NEXT ROUND').click();
  await page.getByTestId('run-map-transition').waitFor();
  await page.waitForTimeout(1700);
  await btn(page, 'Continue').click();
  await expect(page.getByTestId('treasury-arrival')).toContainText('On completion');
  await page.waitForTimeout(2700);
  await btn(page, 'Begin Round').click();
  await expect(page.getByTestId('boss-panel')).toBeVisible();
  await page.waitForTimeout(1800);
});
