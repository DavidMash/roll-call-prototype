import { expect, test, type Locator, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import journal from './fixtures/new-player-run.json' with { type: 'json' };
import { dispatch, newRun } from '../src/game/engine';
import { encodePortableJson } from '../src/game/portableJson';
import { HAND_IDS } from '../src/game/hands';
import { placeFlameInstance, recalculateMaxCharge } from '../src/game/flames';
import { syncActiveDiceProjection, rosterDice } from '../src/game/inventory';
import { dieSellBreakdown } from '../src/game/forge';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import { grantItem } from '../src/game/items';
import { DICE_RENDERER_STORAGE_KEY, TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { TIPS_PROGRESS_STORAGE_KEY } from '../src/tips/persistence';
import type { Action, GameState } from '../src/game/types';
import { enterRun, installRunState, openGameMenu, readRunState } from './uiHelpers';
import { expectPaintedTray } from './helpers/paintedTray';

function replay() {
  let result = newRun(journal.seed, undefined, { rulesRevision: 1 });
  const states = [result.state];
  const events = [...result.ledgerChunk.events];
  for (const action of journal.actions as Action[]) {
    result = dispatch(result.state, action);
    expect(result.error).toBeUndefined();
    states.push(result.state);
    events.push(...result.ledgerChunk.events);
  }
  return { states, events };
}

async function capture(page: Page, name: string) {
  const dir = process.env.ROLL_CALL_NPE_SCREENSHOTS ?? test.info().outputDir;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, name + '.png'), animations: 'disabled' });
}

// Convert the bottom painted pixel into CSS coordinates on the composed page.
async function paintedClearance(surface: Locator, followingSelector: string) {
  return surface.evaluate((element, selector) => {
    const canvas = element.querySelector('canvas')!;
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let index = pixels.length - 1;
    while (index >= 3 && pixels[index] <= 32) index -= 4;
    const bottom = Math.floor((index >> 2) / canvas.width);
    if (bottom < canvas.height / 2) return -1;
    const rect = canvas.getBoundingClientRect();
    return element.querySelector(selector)!.getBoundingClientRect().top - rect.top - rect.height * (bottom + 1) / canvas.height;
  }, followingSelector);
}

async function resume(page: Page, state: GameState, speed: 'sequenced' | 'instant' = 'instant') {
  await installRunState(page, state, speed);
  await enterRun(page);
}

test('the 109 archived actions reproduce the reviewed ledger and economic checkpoints', () => {
  const { states, events } = replay();
  expect(states).toHaveLength(110);
  expect(events).toHaveLength(269);
  expect(createHash('sha256').update(JSON.stringify(encodePortableJson(events))).digest('hex'))
    .toBe('d8f31edbe7d6a3358d9fe4b907078f4990fdcfc7e6c5ab5c3cac94544033493a');
  expect(states[10]).toMatchObject({ gold: 6, temper: 0, score: 105n });
  expect(states[22]).toMatchObject({ gold: 8, temper: 2, score: 222n });
  expect(states[56]).toMatchObject({ score: 275n, roundSummary: { totalGoldEarned: 9, temper: { total: 0 } } });
  expect(states[94].bust).toMatchObject({ livesBefore: 3, livesAfter: 2 });
  expect(states[109]).toMatchObject({ round: 7, gold: 17, temper: 5, lives: 2 });
});

test('Instant entry paints all five physical targets without a resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?seed=review&speed=instant');
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await page.getByTestId('chapter-splash').click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const tip = page.getByTestId('tip-card');
  await expect(tip).toContainText('WELCOME');
  await expect(page.locator('.die:visible')).toHaveCount(5);
  await expectPaintedTray(page);
  await tip.getByRole('button', { name: 'GOT IT' }).click();
  await expectPaintedTray(page);
});

for (const speed of ['normal', 'fast', 'instant']) test(`first decision in a fresh guest profile at ${speed} speed`, async ({ page }) => {
  await page.goto('/?seed=' + journal.seed + '&speed=' + speed);
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const card = page.getByTestId('tip-card');
  await expect(card).toContainText('WELCOME');
  await card.getByRole('button', { name: 'GOT IT' }).click();
  const goal = card.getByRole('button', { name: 'Explain Round Goal' });
  await goal.focus();
  await page.keyboard.press('Enter');
  const definition = page.getByRole('dialog', { name: 'Round Goal definition' });
  await expect(definition).toBeVisible();
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(definition).toBeHidden();
  await expect(goal).toBeFocused();
  await card.getByRole('button', { name: 'GOT IT' }).click();
  await page.getByTestId('scorecard-row-ones').click();
  const play = page.getByTestId('play-action');
  await expect(play).toHaveAccessibleName(/^PLAY Ones,/);
  const before = await play.boundingBox();
  await page.getByTestId('scorecard-row-threeKind').click();
  await expect(play).toHaveAccessibleName(/^PLAY Three of a Kind, 3 PIPS × 3 MULT = 9/);
  expect(await play.boundingBox()).toEqual(before);
  if (speed === 'normal') await capture(page, 'first-hand');
  expect((await readRunState(page))?.nextActionId).toBe(0);
  await play.click();
  await expect(card).toContainText('3 PIPS × 3 MULT', { timeout: 15000 });
  await expect(card).toContainText('used until the next refresh or Round');
  await expect(card).toContainText('press REROLL');
  await expect(page.getByTestId('round-score-progress')).toHaveText('9 / 100');
  if (speed === 'normal') await capture(page, 'first-score');
  await card.getByRole('button', { name: 'GOT IT' }).click();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).seen, TIPS_PROGRESS_STORAGE_KEY))
    .toEqual(expect.arrayContaining(['read-score@1', 'used-hands@1', 'reroll-dice@1']));
  expect((await readRunState(page))?.nextActionId).toBe(1);
});

for (const [action, title] of [[11, 'BUILD YOUR ROSTER'], [24, 'ENCOUNTER PREPARATION']] as const)
  test(`${title} survives exit unlock and a menu interruption`, async ({ page }) => {
    await resume(page, replay().states[action], 'sequenced');
    const card = page.getByTestId('tip-card');
    await expect(card).toContainText(title);
    await page.waitForTimeout(10000);
    await expect(card).toContainText(title);
    await capture(page, action === 11 ? 'first-shop' : 'boss-shop');
    await openGameMenu(page);
    await expect(card).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(card).toContainText(title);
    await page.locator('.dice-offer').first().getByRole('button', { name: /details/i }).click();
    await expect(card).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(card).toContainText(title);
    await card.getByRole('button', { name: 'GOT IT' }).click();
    await expect(card).toBeHidden();
  });

test('moving beyond an unread Shop decision retires it for that visit', async ({ page }) => {
  await resume(page, replay().states[24]);
  const card = page.getByTestId('tip-card');
  await expect(card).toContainText('ENCOUNTER PREPARATION');
  await page.getByTestId('shop-stage-train').click();
  await expect(page.getByText('ENCOUNTER PREPARATION', { exact: true })).toBeHidden();
  await page.getByTestId('shop-stage-shop').click();
  await expect(page.getByText('ENCOUNTER PREPARATION', { exact: true })).toBeHidden();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{"seen":[]}').seen, TIPS_PROGRESS_STORAGE_KEY))
    .not.toContain('boss-rounds@1');
});

test('earned currency, guaranteed rewards and zero receipts match the recorded path', async ({ page }) => {
  const { states } = replay();
  await page.setViewportSize({ width: 1280, height: 900 });
  await resume(page, states[10]);
  await expect(page.getByTestId('summary-temper')).toHaveCount(0);
  await expect(page.getByTestId('tip-card')).toContainText('Spend Gold');
  await capture(page, 'first-payout');
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('summary-score')).toHaveText('105 / 100');
  await expect(page.getByTestId('tip-card')).toContainText('Spend Gold');
  expect((await readRunState(page))?.nextActionId).toBe(10);
  await resume(page, states[22]);
  await expect(page.getByTestId('tip-card')).toContainText('2 Temper from overkill');
  await page.getByTestId('tip-card').getByRole('button', { name: 'Explain Temper' }).click();
  await expect(page.getByRole('dialog', { name: 'Temper definition' })).toBeVisible();
  await capture(page, 'first-temper');
  await page.keyboard.press('Escape');
  await resume(page, states[23]);
  await expect(page.getByTestId('boss-encounter-screen')).toContainText('+15 Gold +2 Temper');
  await capture(page, 'crawler-bonus');
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  await resume(page, states[56]);
  await expect(page.getByTestId('summary-gold-earned')).toHaveText('+9G');
  await expect(page.getByTestId('summary-temper-earned')).toHaveText('0T');
  const zero = page.locator('.summary-gold-row[data-zero]').first();
  const [label, symbol] = await Promise.all([zero.locator('p').first(), zero.locator('.currency-symbol')]
    .map(el => el.evaluate(e => getComputedStyle(e).color)));
  expect(label).toBe(symbol);
  const total = page.getByTestId('summary-temper-earned');
  for (const part of ['.currency-value', '.currency-symbol'])
    await expect(total.locator(part)).toHaveCSS('color', label);
  await capture(page, 'round-four-payout');
});

test('touch definitions protect the offer decision and expose Battery Pack investment', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
    await resume(page, replay().states[34]);
    const card = page.locator('.special-offer-card').filter({ hasText: 'Battery Pack' });
    await expect(card).toContainText('Triple stored Charge, up to Max Charge.');
    await card.getByRole('button',{name:'Inspect Battery Pack'}).tap();
    const details = page.getByRole('dialog',{name:'Battery Pack',exact:true});
    await expect(details).toContainText('stoking a Flame that builds Charge');
    await capture(page, 'battery-pack-mobile');
    await details.getByRole('button', { name: 'Explain Charge', exact: true }).first().tap();
    await page.getByRole('dialog', { name: 'Charge definition' }).getByRole('button', { name: 'Explain Max Charge' }).tap();
    await expect(page.getByRole('dialog', { name: 'Max Charge definition' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to previous definition' }).tap();
    await expect(page.getByRole('dialog', { name: 'Charge definition' }).getByRole('button', { name: 'Explain Max Charge' })).toBeFocused();
    await page.getByRole('button', { name: 'Close definition' }).tap();
    expect((await readRunState(page))?.nextActionId).toBe(34);
    const choose = card.getByRole('button', { name: 'TAKE' });
    await details.getByRole('button', { name: 'Explain Charge', exact: true }).first().tap();
    // Tap a choice outside the open definition to dismiss without making a selection.
    const otherChoice = page.locator('.special-offer-card').filter({ hasText: 'Care Package' }).getByRole('button', { name: 'CHOOSE' });
    const target = (await otherChoice.boundingBox())!;
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
    await expect(page.getByRole('dialog', { name: 'Charge definition' })).toBeHidden();
    expect((await readRunState(page))?.nextActionId).toBe(34);
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await choose.tap();
    await expect.poll(async () => (await readRunState(page))?.itemInventory.slots[0]?.type).toBe('batteryPack');
  } finally { await context.close(); }
});

for (const width of [1280, 390, 320]) test(`painted Conjoined offer and last Heart at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1280 ? 900 : width === 320 ? 740 : 844 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const { states } = replay();
  await resume(page, states[58], 'sequenced');
  const offer = page.getByTestId('dice-offer-12');
  await expect(offer.locator('[data-rive-initialized=true]')).toBeVisible();
  await expect.poll(() => paintedClearance(offer, '.dice-offer-buy')).toBeGreaterThanOrEqual(4);
  await capture(page, 'conjoined-' + width);
  await offer.getByRole('button', { name: /details/ }).click();
  await expect(page.getByRole('dialog')).toContainText('acts like two Dice');
  if (width === 390) await capture(page, 'conjoined-detail');
  await page.keyboard.press('Escape');
  const danger = states[93];
  danger.lives = 2;
  await resume(page, danger);
  await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
  await page.evaluate(() => {
    document.addEventListener('animationstart', event => {
      if (event.animationName === 'final-heart-pulse') {
        const log = document.documentElement.dataset;
        log.heartPulseStarts = String(Number(log.heartPulseStarts ?? 0) + 1);
      }
    });
  });
  await page.getByTestId('retreat-action').click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const map = page.getByTestId('run-map-transition');
  if (await map.isVisible()) await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('bust-shop-banner')).toContainText('1 Heart lost · 1 remaining', { timeout: 15000 });
  const hearts = page.getByTestId('stat-lives');
  await expect(hearts).toHaveAccessibleName(/Last Heart/);
  const indicator = page.locator('.hud-heart-indicator');
  await expect(indicator).not.toHaveAttribute('data-pulse', 'true');
  expect(await page.evaluate(() => Number(document.documentElement.dataset.heartPulseStarts ?? 0))).toBe(width === 320 ? 0 : 1);
  if (width <= 390) {
    for (const selector of ['.collection-slot', '.dice-offer']) {
      const art = page.locator(selector + ' [data-single-workout]').first();
      await expect(art.locator('[data-rive-initialized=true]')).toBeVisible();
      await expect.poll(() => art.evaluate((visual, slotSelector) => {
        const canvas = visual.querySelector('canvas')!;
        const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width, right = -1;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] <= 32) continue;
          const x = ((i - 3) / 4) % canvas.width;
          left = Math.min(left, x); right = Math.max(right, x);
        }
        if (right <= left) return -Infinity;
        const bounds = canvas.getBoundingClientRect();
        const card = visual.closest(slotSelector)!.getBoundingClientRect();
        const scale = bounds.width / canvas.width;
        return Math.min(bounds.left + left * scale - card.left, card.right - bounds.left - (right + 1) * scale);
      }, selector), { message: selector + ' needs horizontal clearance for Workout at ' + width }).toBeGreaterThanOrEqual(0);
    }
  }
  await capture(page, 'last-heart-' + width);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(indicator).toHaveCSS('animation-name', 'none');
  const rope = states[93]; rope.lives = 1;
  const item = grantItem(rope, 'escapeRope');
  const escaped = dispatch(rope, { type: 'ACTIVATE_ITEM', itemId: item.id });
  expect(escaped.error).toBeUndefined();
  await resume(page, escaped.state);
  await expect(page.getByTestId('bust-shop-banner')).toContainText('Hearts kept · 1 remaining');
  await expect(hearts).toHaveAccessibleName(/Last Heart/);
  if (width === 390) {
    escaped.state.gold = 100;
    await resume(page, escaped.state);
    await hearts.click();
    await page.getByTestId('restore-life').click();
    await expect.poll(async () => (await readRunState(page))?.lives).toBe(2);
    await expect(hearts).not.toHaveAttribute('data-last-heart', 'true');
  }
});

test('Flame selection explains Charge before choosing, even with Tips off', async ({ page }) => {
  const { states } = replay();
  await resume(page, states[100]);
  const tip = page.getByTestId('tip-card');
  await expect(tip).toContainText('These Flames build Charge');
  await tip.getByRole('button', { name: 'Explain Charge' }).click();
  await expect(page.getByRole('dialog', { name: 'Charge definition' })).toContainText('Arm Charge to multiply your next manual Play');
  await page.getByRole('button', { name: 'Close definition' }).click();
  await expect(page.getByRole('dialog', { name: 'Charge definition' })).toBeHidden();
  await tip.locator('label').filter({ hasText: 'Tips' }).click();
  await expect(tip).toBeHidden();
  await expect(page.getByTestId('flame-offer-thirdRail')).toContainText('Arm stored Charge');
  await capture(page, 'chapter-flames');
  expect((await readRunState(page))?.nextActionId).toBe(100);
  await page.getByTestId('flame-offer-thirdRail').getByRole('button', { name: 'SELECT FLAME' }).click();
  await expect.poll(async () => (await readRunState(page))?.flameSlots[0]?.type).toBe('thirdRail');
});

test('Conjoined in the collection, forge socket and combined result', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = replay().states[58];
  const id = state.diceInventory.roster[0]!;
  state.diceInventory.instances[id].effects = [createDieEffect(id, 'conjoined')];
  state.temper = 30;
  state.forgeUnlocked = true;
  await resume(page, state);
  const die = page.getByTestId('collection-slot-roster-0');
  await expect(die.locator('[data-rive-initialized=true]')).toBeVisible();
  await expect.poll(() => paintedClearance(die, '.collection-die-name')).toBeGreaterThanOrEqual(3);
  await capture(page, 'conjoined-collection');
  await page.getByTestId('shop-stage-forge').click();
  await die.locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-a').click();
  await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-b').click();
  await expect(page.getByTestId('forge-result-preview').locator('[data-rive-initialized=true]')).toBeVisible();
  await capture(page, 'conjoined-forge');
});

test('an armed Hammer forges at zero Temper', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = replay().states[58];
  state.temper = 0;
  state.forgeUnlocked = true;
  const hammer = grantItem(state, 'andresHammer');
  const armed = dispatch(state, { type: 'ACTIVATE_ITEM', itemId: hammer.id });
  expect(armed.error).toBeUndefined();
  await resume(page, armed.state);
  await page.getByTestId('shop-stage-forge').click();
  for (const [index, socket] of ['a', 'b'].entries()) {
    await page.getByTestId(`collection-slot-roster-${index}`).locator('.collection-slot-main').click();
    await page.getByTestId(`forge-socket-${socket}`).click();
  }
  const confirm = page.getByTestId('forge-confirm');
  await expect(confirm).toHaveAccessibleName('Forge for 0 Temper');
  await expect(page.getByTestId('forge-result-preview')).toHaveAttribute('aria-disabled', 'false');
  await confirm.click();
  await expect.poll(async () => (await readRunState(page))?.itemInventory.slots.some(item => item?.id === hammer.id)).toBe(false);
  expect((await readRunState(page))?.temper).toBe(0);
});

test('deploying Tank keeps the selected hand and updates the Play preview', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  const state = replay().states[1];
  const die = rosterDice(state)[0];
  die.effects = [createDieEffect(die.id, 'tank')];
  syncActiveDiceProjection(state); state.dieRoundState = resetDieRoundState(rosterDice(state));
  await resume(page, state);
  const chance = page.getByTestId('scorecard-row-chance');
  await chance.click();
  const selected = page.locator('.die-selection-target[aria-pressed="true"]');
  const selection = () => selected.evaluateAll(nodes => nodes.map(node => node.closest('[data-die-id]')?.getAttribute('data-die-id')));
  const before = await selection();
  expect(before).toContain(String(die.id));
  const play = page.getByTestId('play-action');
  const equation = await play.getAttribute('aria-label');
  await page.getByTestId(`tank-action-${die.id}`).click();
  await expect(chance).toHaveAttribute('aria-pressed', 'true');
  await expect(play).toBeEnabled();
  await expect(play).not.toHaveAttribute('aria-label', equation!);
  expect(await selection()).toEqual(before);
});

test('Tips-off mobile hand and reroll controls fit the same dock', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  await resume(page, replay().states[0]);
  const play = page.getByTestId('play-action');
  await page.getByTestId('scorecard-row-ones').click();
  const initial = await play.boundingBox();
  await page.getByTestId('scorecard-row-threeKind').click();
  await expect(play).toHaveAccessibleName(/^PLAY Three of a Kind,/);
  expect(await play.boundingBox()).toEqual(initial);
  await expect(page.getByTestId('manual-reroll')).toContainText('COST 3');
  for (const line of ['.play-action-title', '.play-equation']) {
    const box = (await play.locator(line).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(initial!.y);
    expect(box.y + box.height).toBeLessThanOrEqual(initial!.y + initial!.height);
  }
  await capture(page, 'first-hand-mobile');
});

test('a short landscape definition stays reachable with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await resume(page, replay().states[34]);
  await page.addStyleTag({ content: 'html {font-size:200% !important}' });
  const offer = page.locator('.special-offer-card').filter({ hasText: 'Battery Pack' });
  await offer.getByRole('button',{name:'Inspect Battery Pack'}).click();
  await page.getByRole('dialog',{name:'Battery Pack'}).getByRole('button', { name: 'Explain Charge', exact: true }).first().click();
  const close = page.getByRole('button', { name: 'Close definition' });
  await expect(close).toBeInViewport({ ratio: 1 });
  await close.focus();
  await page.keyboard.press('Escape');
  await expect(close).toBeHidden();
  expect((await readRunState(page))?.nextActionId).toBe(34);
});

test('Third Rail investment, rolled threes, arming and spending agree with the dock', async ({ page }) => {
  const { states } = replay();
  await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
  await resume(page, states[105]);
  const stoke = page.getByRole('button', { name: 'Stoke Third Rail for 5 Gold.' });
  for (const investment of [5, 10, 15]) {
    await stoke.click();
    await expect.poll(async () => (await readRunState(page))?.flameSlots[0]?.investedGold).toBe(investment);
  }
  await page.getByTestId('shop-progression-action').click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  const arm = page.getByRole('button', { name: 'ARM CHARGE', exact: true });
  await expect(arm).toBeDisabled();
  const die = page.getByRole('button', { name: /^Die 1, face/ });
  for (const expectedFace of [4, 3]) {
    await die.click();
    await page.getByTestId('manual-reroll').click();
    await expect(die).toHaveAccessibleName(new RegExp('^Die 1, face ' + expectedFace));
  }
  await arm.click();
  await expect(page.getByRole('button', { name: 'DISARM', exact: true })).toBeVisible();
  await page.getByTestId('scorecard-row-sixes').click();
  await capture(page, 'armed-third-rail');
  await page.getByTestId('play-action').click();
  await expect.poll(async () => (await readRunState(page))?.stats.chargeConsumed).toBeGreaterThan(0);
  expect((await readRunState(page))?.chargeArmed).toBe(false);
});

test('both guaranteed boss bonuses match the payout breakdown and are inspectable in the Shop', async ({ page }) => {
  const { states } = replay();
  for (const round of [3, 6]) {
    const intro = states.find(s => s.shop?.encounterIntro?.round === round && !s.shop.encounterIntro.acknowledged)!;
    const receipt = states.find(s => s.roundSummary?.round === round)!.roundSummary!;
    const promised = '+' + receipt.sources.bossRewardGold + ' Gold +' + (receipt.temper.miniBoss + receipt.temper.boss) + ' Temper';
    await resume(page, intro);
    await expect(page.getByTestId('boss-encounter-screen')).toContainText(promised);
    await page.getByRole('button', { name: /CONTINUE TO CAMP/i }).click();
    await page.getByTestId('shop-encounter-badge').click();
    const detail = page.getByRole('dialog');
    await expect(detail).toContainText(promised);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('tip-card')).toContainText('ENCOUNTER PREPARATION');
  }
});

for (const renderer of ['classic', 'animated']) test(renderer + ' Conjoined remains inspectable in the last offer slot before and after buying', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: DICE_RENDERER_STORAGE_KEY, value: renderer });
  const state = replay().states[58];
  state.gold = 100;
  state.shop!.offers.reverse();
  await resume(page, state);
  const offer = page.getByTestId('dice-offer-12');
  await expect(page.locator('.dice-offer').last()).toHaveAttribute('data-die-type', 'conjoined');
  await expect(offer.locator('.collectible-die-visual')).toHaveClass(new RegExp(renderer));
  const detail = offer.getByRole('button', { name: /details/ });
  await detail.click();
  await expect(page.getByRole('dialog')).toContainText('acts like two Dice');
  await page.keyboard.press('Escape');
  await offer.getByTestId('buy-die-12').click();
  await expect.poll(async () => (await readRunState(page))?.shop?.offers.find(o => o.id === 12)?.purchased).toBe(true);
  await expect(offer.getByTestId('buy-die-12')).toBeDisabled();
});

test.describe('high-density animated preview', () => {
  test.use({ deviceScaleFactor: 2, viewport: { width: 390, height: 844 } });
  test('Conjoined clears the purchase control after resizing the same Shop', async ({ page }) => {
    await resume(page, replay().states[58]);
    const offer = page.getByTestId('dice-offer-12');
    await expect(offer.locator('[data-rive-initialized=true]')).toBeVisible();
    expect(await page.evaluate(() => window.devicePixelRatio)).toBe(2);
    for (const width of [390, 1280, 320]) {
      await page.setViewportSize({ width, height: width === 320 ? 740 : 900 });
      await expect.poll(() => paintedClearance(offer, '.dice-offer-buy')).toBeGreaterThanOrEqual(4);
    }
    await offer.getByRole('button', { name: /details/i }).click();
    await expect(page.getByRole('dialog')).toContainText('acts like two Dice');
  });
});


// Use Range rectangles for the glyphs. A flex item can fit while its text paints outside it.
async function textBounds(locator: Locator) {
  return locator.evaluate(el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rects = [];
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) {
        if (rect.width && rect.height) rects.push({ text: walker.currentNode.textContent, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
      }
    }
    return rects;
  });
}

for (const width of [320, 390, 1280]) {
  const viewport = { width, height: width === 320 ? 740 : width === 390 ? 844 : 900 };
  test(`decision text and touch targets at ${width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const state = replay().states[0];
    await resume(page, state);
    const reroll = page.getByTestId('manual-reroll');
    const play = page.getByTestId('play-action');
    const initial = await Promise.all([reroll.boundingBox(), play.boundingBox()]);
    await page.getByTestId('scorecard-row-threeKind').click();
    await expect(play).toContainText('Three of a Kind');
    await expect(reroll).toContainText('COST 3');
    expect(await Promise.all([reroll.boundingBox(), play.boundingBox()])).toEqual(initial);
    await capture(page, 'dock-' + width);
    // Stress a continuing saved game with Charge, a large score and only one unused hand.
    state.diceInventory.instances[0].effects = [createDieEffect(0, 'flywheel')];
    syncActiveDiceProjection(state);
    state.dieRoundState = resetDieRoundState(rosterDice(state));
    for (const flame of ['thirdRail', 'bribery'] as const) placeFlameInstance(state, flame, 100);
    recalculateMaxCharge(state);
    state.chargeXMult = 4.125;
    state.chargeArmed = true;
    state.consumed = HAND_IDS.filter(hand => hand !== 'threeKind');
    state.infernoMultiplier = 12345n;
    state.target = 999999999999n;
    await page.addInitScript(key => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
    await resume(page, state);
    const boxes = await Promise.all([reroll.boundingBox(), play.boundingBox()]);
    await page.getByRole('button', { name: /^Die 1,/ }).click();
    await expect(reroll).toContainText('COST 0');
    await page.getByTestId('scorecard-row-threeKind').click();
    await expect(reroll).toContainText('COST 2');
    await expect(play).toContainText('LAST PLAY. Three of a Kind');
    await expect(play.locator('.play-equation')).toContainText('INFERNO');
    await expect(page.getByTestId('bribery-invest')).toBeInViewport();
    await expect(page.getByRole('button', { name: 'DISARM', exact: true })).toBeVisible();
    for (const [i, button] of [reroll, play].entries()) {
      const box = (await button.boundingBox())!;
      expect(box).toEqual(boxes[i]);
      expect(box.height).toBeGreaterThanOrEqual(44);
      for (const r of await textBounds(button)) {
        expect(r.left).toBeGreaterThanOrEqual(box.x - 1);
        expect(r.right, r.text!).toBeLessThanOrEqual(box.x + box.width + 1);
        expect(r.top).toBeGreaterThanOrEqual(box.y - 1);
        expect(r.bottom).toBeLessThanOrEqual(box.y + box.height + 1);
      }
    }
    for (const line of [reroll.locator('.reroll-action-resource'), play.locator('.play-equation')])
      expect(await line.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
    await capture(page, 'charged-dock-' + width);
  });

  test(`die detail text, signed valuation and closing at ${width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const state = replay().states[58];
    const ids = state.diceInventory.roster;
    state.diceInventory.instances[ids[0]!].effects = [];
    state.diceInventory.instances[ids[1]!].effects = [createDieEffect(ids[1]!, 'conjoined')];
    state.diceInventory.instances[ids[2]!].effects = (['missingLink', 'doubleTime', 'sustainable'] as const).map(type =>
      createDieEffect(ids[2]!, type, 3));
    state.diceInventory.instances[ids[3]!].effects = [createDieEffect(ids[3]!, 'jealous')];
    await resume(page, state);
    for (let slot = 0; slot < 4; slot++) {
      const open = page.getByTestId('collection-slot-roster-' + slot).getByRole('button', { name: 'INFO' });
      await open.click();
      const dialog = page.getByRole('dialog', { name: 'DIE DETAILS' });
      await expect(dialog.getByRole('button', { name: 'Close die details' })).toBeInViewport();
      const header = dialog.locator('.shop-die-details-identity');
      await expect(header.locator('[data-rive-initialized=true]')).toBeVisible();
      const value = dieSellBreakdown(state.diceInventory.instances[ids[slot]!]).total;
      await expect(header.locator('.currency-amount')).toHaveText(value + 'G');
      if (slot === 3) expect(value).toBeLessThan(0);
      if (slot === 2 && width < 600) await page.addStyleTag({ content: 'html {font-size:200% !important}' });
      const identity = await textBounds(header.locator(':scope > p'));
      const valuation = await textBounds(header.locator('.shop-die-valuation'));
      expect(identity.length).toBeGreaterThan(0);
      for (const a of identity) for (const b of valuation)
        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
      for (const r of [...identity, ...valuation]) {
        expect(r.left).toBeGreaterThanOrEqual(0);
        expect(r.right, r.text!).toBeLessThanOrEqual(width);
      }
      if (slot === 1 || slot === 2) await capture(page, (slot === 1 ? 'detail-' : 'multi-detail-') + width);
      await dialog.getByRole('button', { name: 'CLOSE', exact: true }).last().click();
      await expect(dialog).toBeHidden();
      if (slot === 2 && width < 600) await page.addStyleTag({ content: 'html {font-size:100% !important}' });
    }
  });
}

test('boss highlight follows its badge and unaffordable prices stay legible', async ({ page }) => {
  const state = replay().states[24];
  state.gold = 0;
  await resume(page, state);
  const badge = page.getByTestId('shop-encounter-badge');
  const highlight = page.getByTestId('tip-highlight');
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1280 ? 900 : width === 390 ? 844 : 740 });
    await openGameMenu(page);
    await expect(highlight).toBeHidden();
    await page.keyboard.press('Escape');
    await expect.poll(async () => {
      const [b, h] = await Promise.all([badge.boundingBox(), highlight.boundingBox()]);
      if (!b || !h) return Infinity;
      return Math.max(Math.abs(h.x + 5 - b.x), Math.abs(h.y + 5 - b.y),
        Math.abs(h.width - 10 - b.width), Math.abs(h.height - 10 - b.height));
    }).toBeLessThan(1);
    const buy = page.locator('.dice-offer-buy[data-unaffordable]').first();
    await expect(buy).toBeDisabled();
    const price = buy.locator('.currency-value');
    const contrast = await price.evaluate(el => {
      const luminance = (color: string) => color.match(/\d+/g)!.slice(0, 3).map(Number)
        .map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
        .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
      return (luminance(getComputedStyle(el).color) + .05) /
        (luminance(getComputedStyle(el.closest('button')!).backgroundColor) + .05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    await capture(page, 'shop-badge-price-' + width);
  }
});
