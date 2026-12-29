import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { rivePlaybackDelay } from '../src/game/riveDicePresentation';
import { dispatch, newRun } from '../src/game/engine';
import { hasPlayableHand, handOptions, HANDS, HAND_IDS } from '../src/game/hands';
import { handScore } from '../src/game/scoring';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from '../src/game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import type { Action, GameState } from '../src/game/types';
import { enterRun, goToShopStage, readRunState, seedRunSession, setPlaybackSpeed } from './uiHelpers';

async function ready(page: Page) {
  await page.locator('main').waitFor();
  await enterRun(page);
  for (let barrier = 0; barrier < 2; barrier++) {
    await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0);
    const bustContinue = page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true });
    if (await bustContinue.count()) { await bustContinue.click(); continue; }
    const map = page.getByTestId('run-map-transition');
    if (await map.count()) {
      await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).evaluate(element => (element as HTMLElement).click());
      await expect(map).toHaveCount(0);
      continue;
    }
    break;
  }
}
async function matchRound(page: Page, game: GameState) {
  await ready(page);
  await expect(page.getByTestId('round-score-progress')).toHaveText(`${game.score} / ${game.target}`);
  for (const die of game.dice) {
    const slot = game.dice.filter(item => item.owner === 'player').findIndex(item => item.id === die.id) + 1;
    const button = page.getByRole('button', { name: new RegExp(`^Die ${slot}, face ${die.value},`) });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('aria-pressed', 'false');
  }
}
async function reroll(page: Page, game: GameState, dieIds: number[]) {
  for (const id of dieIds) {
    const slot = game.dice.filter(item => item.owner === 'player').findIndex(item => item.id === id) + 1;
    await page.getByRole('button', { name: new RegExp(`^Die ${slot},`) }).click();
  }
  await page.getByTestId('manual-reroll').click();
  const next = dispatch(game, { type: 'MANUAL_REROLL', dieIds });
  await matchRound(page, next.state);
  await expect(page.getByTestId('play-action')).toBeDisabled();
  return next;
}

test('Flywheel makes a fully covered Manual Reroll visibly free and has no command button', async ({ page }) => {
  const game = newRun('flywheel-ui', { next: () => .2 }).state;
  game.target = 1_000_000n; game.stats.rounds.at(-1)!.target = game.target;
  game.manualRerollsRemaining = 0;
  game.diceInventory.instances[0].effects = [createDieEffect(0, 'flywheel')];
  syncActiveDiceProjection(game); game.dieRoundState = resetDieRoundState(rosterDice(game));
  await page.goto('/?seed=flywheel-ui&speed=instant');
  await installRun(page, game);
  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await expect(page.getByTestId('manual-reroll').locator('.reroll-action-main')).toHaveText('FLYWHEEL');
  await expect(page.getByTestId('manual-reroll')).toBeEnabled();
  await page.getByRole('button', { name: 'View details for Flywheel' }).click();
  await expect(page.getByRole('button', { name: 'USE FLYWHEEL' })).toHaveCount(0);
  await expect(page.getByTestId('die-details-modal')).toContainText('covers only its own one-Die Reroll cost');
  await page.getByTestId('die-details-modal').getByRole('button', { name: 'CLOSE' }).click();
  await page.getByTestId('manual-reroll').click();
  await expect.poll(async () => (await readRunState(page))?.manualRerollsRemaining).toBe(0);
  await expect.poll(async () => {
    const saved = await readRunState(page);
    const die = saved?.diceInventory.instances[0];
    return die && saved ? effectRuntime(saved.dieRoundState[0], effectOf(die, 'flywheel'))?.invocationsRemaining : undefined;
  }).toBe(0);
});

test('mixed Flywheel selections preview the authoritative uncovered-die cost', async ({ page }) => {
  const game = newRun('flywheel-mixed-cost-ui', { next: () => .2 }).state;
  game.target = 1_000_000n; game.stats.rounds.at(-1)!.target = game.target;
  game.diceInventory.instances[0].effects = [createDieEffect(0, 'flywheel')];
  syncActiveDiceProjection(game); game.dieRoundState = resetDieRoundState(rosterDice(game));
  await page.goto('/?seed=flywheel-mixed-cost-ui&speed=instant');
  await installRun(page, game);
  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await page.getByRole('button', { name: /^Die 2,/ }).click();
  await page.getByRole('button', { name: /^Die 3,/ }).click();

  const reroll = page.getByTestId('manual-reroll');
  await expect(reroll.locator('.reroll-action-main')).toHaveText('REROLL 3 DICE');
  await expect(reroll.locator('.reroll-action-resource > span')).toHaveText(['COST 2', '3 LEFT']);
  await expect(reroll).toHaveAccessibleName('REROLL 3 DICE · COST 2 · 3 REROLLS LEFT');
});
function deadBoardRun(rescue: boolean, rulesRevision: 18 | 21 = 21) {
  for (let i = 0; i < 1000; i++) {
    let game = newRun(`dead-manual-${i}`, undefined, {rulesRevision}).state;
    const prefix: Action[] = [];
    // This fixture targets ordinary dead-board behavior; stay before the first Boss.
    for (let round = 1; round <= 2 && game.phase !== 'lost'; round++) {
      let attempt = structuredClone(game);
      const attemptActions: Action[] = [];
      while (attempt.phase === 'round') {
        const choices = handOptions(attempt.dice, attempt.consumed).filter(hand => !hand.consumed)
          .flatMap(hand => hand.combinations.map(dieIds => ({ type: 'PLAY' as const, hand: hand.id, dieIds })))
          .sort((a, b) => {
            const aScore = handScore(attempt.dice, a.hand, a.dieIds).score;
            const bScore = handScore(attempt.dice, b.hand, b.dieIds).score;
            return aScore > bScore ? 1 : aScore < bScore ? -1 : 0;
          });
        const action = choices.find(choice => attempt.score + handScore(attempt.dice, choice.hand, choice.dieIds).score < attempt.target);
        if (!action) break;
        attemptActions.push(action);
        attempt = dispatch(attempt, action).state;
      }
      if (attempt.phase === 'round' && !hasPlayableHand(attempt.dice, attempt.consumed)) {
        const original = structuredClone(attempt);
        let resolved = attempt;
        if (rescue) {
          resolved = dispatch(resolved, { type: 'MANUAL_REROLL', dieIds: [0] }).state;
          if (resolved.phase === 'round' && hasPlayableHand(resolved.dice, resolved.consumed)) {
            return { seed: game.seed, actions: [...prefix, ...attemptActions], game: original };
          }
        } else {
          let remainsDeadUntilLoss = true;
          for (let step = 0; step < 3; step++) {
            resolved = dispatch(resolved, { type: 'MANUAL_REROLL', dieIds: [0] }).state;
            if (step < 2 && (resolved.phase !== 'round' || hasPlayableHand(resolved.dice, resolved.consumed))) {
              remainsDeadUntilLoss = false;
            }
          }
          if (remainsDeadUntilLoss && resolved.phase === 'shop' && resolved.bust) {
            return { seed: game.seed, actions: [...prefix, ...attemptActions], game: original };
          }
        }
      }
      while (game.phase === 'round') {
        const best = handOptions(game.dice, game.consumed).filter(hand => !hand.consumed)
          .flatMap(hand => hand.combinations.map(dieIds => ({ type: 'PLAY' as const, hand: hand.id, dieIds })))
          .sort((a, b) => {
            const aScore = handScore(game.dice, a.hand, a.dieIds).score;
            const bScore = handScore(game.dice, b.hand, b.dieIds).score;
            return bScore > aScore ? 1 : bScore < aScore ? -1 : 0;
          })[0];
        const action: Action = best ?? { type: 'MANUAL_REROLL', dieIds: [0] };
        prefix.push(action);
        game = dispatch(game, action).state;
      }
      if (game.phase === 'roundSummary') {
        const action: Action = { type: 'CONTINUE_ROUND_SUMMARY' };
        prefix.push(action);
        game = dispatch(game, action).state;
      }
      if (game.phase === 'shop') {
        game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
        prefix.push({ type: 'SET_SHOP_STAGE', stage: 'train' });
        if (game.flameSlots.some(Boolean)) {
          game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'flames' }).state;
          prefix.push({ type: 'SET_SHOP_STAGE', stage: 'flames' });
        }
        const action: Action = game.bust ? { type: 'RETRY_ROUND' } : { type: 'NEXT_ROUND' };
        prefix.push(action);
        game = dispatch(game, action).state;
      }
    }
  }
  throw new Error('No suitable deterministic dead-board run found');
}
async function installRun(page: Page, state: GameState) {
  await seedRunSession(page, state);
  await page.reload();
  await ready(page);
}
async function reachDeadBoard(page: Page, rescue: boolean, rulesRevision: 18 | 21 = 21) {
  const fixture = deadBoardRun(rescue, rulesRevision);
  await page.goto(`/?seed=${fixture.seed}&speed=instant`);
  await installRun(page, fixture.game);
  await matchRound(page, fixture.game);
  await expect(page.getByRole('heading', { name: 'Run Over' })).toHaveCount(0);
  await expect(page.getByText('Try a Manual Reroll.', { exact: true })).toBeVisible();
  return fixture.game;
}

test('strategic single-die and multi-die rerolls cost charges, clear selection and preserve hand play', async ({ page }) => {
  let game = newRun('manual-browser').state;
  await page.goto('/?seed=manual-browser&speed=instant');
  await page.locator('main').waitFor();
  await enterRun(page);
  await expect(page.getByTestId('play-action')).toBeVisible();
  await matchRound(page, game);
  await expect(page.getByTestId('manual-reroll')).toHaveAccessibleName('REROLL · 3 REROLLS LEFT');
  await expect(page.getByTestId('manual-reroll')).toHaveAttribute('data-normal-fill-percent', '100');
  await expect(page.getByTestId('manual-reroll')).toBeDisabled();
  const single = await reroll(page, game, [1]);
  game = single.state;
  expect(game.manualRerollsRemaining).toBe(2);
  await expect(page.getByTestId('manual-reroll')).toHaveAccessibleName('REROLL · 2 REROLLS LEFT');
  await expect(page.getByTestId('manual-reroll')).toHaveAttribute('data-normal-fill-percent', '67');
  expect(single.events.filter(event => event.type === 'DIE_ROLLED').map(event => event.dieIds)).toEqual([[1]]);
  for (const id of [0, 2, 4]) await page.getByRole('button', { name: new RegExp(`^Die ${id + 1},`) }).click();
  await expect(page.getByTestId('manual-reroll')).toHaveAccessibleName('REROLL 3 DICE · COST 3 · 2 REROLLS LEFT');
  await expect(page.getByTestId('manual-reroll')).toBeDisabled();
  await page.getByRole('button', { name: /^Die 5,/ }).click();
  const button = page.getByTestId('manual-reroll');
  await expect(button).toBeEnabled();
  await setPlaybackSpeed(page, 'SEQUENCED');
  await button.click();
  await expect(page.getByTestId('manual-reroll')).toBeDisabled();
  await expect(page.getByTestId('play-action')).toBeDisabled();
  await expect(page.getByRole('button', { name: /^Die 1,/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Skip playback' }).click();
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 2] }).state;
  await matchRound(page, game);
  expect(game.manualRerollsRemaining).toBe(0);
  await expect(page.getByTestId('manual-reroll')).toHaveAttribute('data-normal-fill-percent', '0');
  expect(game.phase).toBe('round');
  await setPlaybackSpeed(page, 'INSTANT');
  const option = handOptions(game.dice, game.consumed).find(hand => !hand.consumed)!;
  await page.getByRole('button', { name: new RegExp(`^${HANDS[option.id].name} `) }).click();
  await expect(page.getByTestId('manual-reroll')).toBeDisabled();
  await page.getByTestId('play-action').click();
  game = dispatch(game, { type: 'PLAY', hand: option.id, dieIds: option.combinations[0] }).state;
  await matchRound(page, game);
  expect(game.manualRerollsRemaining).toBe(0);
});

for (const speed of ['instant', 'sequenced'] as const) test(`multi-die manual reroll starts on click at ${speed} speed`, async ({ page }) => {
  const game = newRun('batch-roll-browser').state;
  const dieIds = [0, 2, 4];
  const expected = dispatch(game, { type: 'MANUAL_REROLL', dieIds });
  await page.goto(`/?seed=batch-roll-browser&speed=${speed}`);
  await installRun(page, game);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(game.dice.length);
  await page.clock.install({ time: new Date('2026-10-27T12:00:00Z') });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));

  for (const dieId of dieIds) await page.getByRole('button', { name: new RegExp(`^Die ${dieId + 1},`) }).click();
  await page.getByTestId('manual-reroll').click();
  const panel = page.getByTestId('live-score-panel');
  if (speed === 'sequenced') {
    await expect(panel.getByRole('button', { name: 'Skip playback' })).toBeVisible();
    const beat = rivePlaybackDelay(null, 'sequenced', false);
    await expect(page.locator('.die.rolling')).toHaveCount(dieIds.length);
    await page.clock.runFor(beat - 1);
    await expect(page.locator('.die.rolling')).toHaveCount(dieIds.length);
    await page.clock.runFor(1);
  } else await expect(panel.getByRole('button', { name: 'Skip playback' })).toHaveCount(0);
  await expect(page.locator('.die.rolling')).toHaveCount(0);
  for (const dieId of dieIds) {
    const face = expected.state.dice.find(die => die.id === dieId)!.value;
    await expect(page.getByRole('button', { name: new RegExp(`^Die ${dieId + 1}, face ${face},`) })).toBeVisible();
  }
  await page.clock.resume();
});

test('Reroll control separates selected dice from Care Package resources responsively', async ({ page }) => {
  let game = newRun('care-package-reroll-ui').state;
  game.specialOfferEffects.carePackageRerolls = 3;
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(`/?seed=${game.seed}&speed=instant`);
  await installRun(page, game);

  const button = page.getByTestId('manual-reroll');
  await expect(button).toHaveAccessibleName('REROLL · 3 REROLLS LEFT, PLUS 3 CARE PACKAGE REROLLS');
  await expect(button).toHaveAttribute('data-normal-fill-percent', '100');
  await expect(page.getByTestId('special-effect-carePackage')).toHaveText('Care Package · 3 Manual Rerolls Left');

  for (const id of [0, 1]) await page.getByRole('button', { name: new RegExp(`^Die ${id + 1},`) }).click();
  await expect(button).toHaveAccessibleName('REROLL 2 DICE · COST 2 · 3 REROLLS LEFT, PLUS 3 CARE PACKAGE REROLLS');
  await button.click();
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 1] }).state;
  await matchRound(page, game);
  const actionLayout = await page.evaluate(() => {
    const dock = document.querySelector<HTMLElement>('[data-testid="dice-dock"]')!.getBoundingClientRect();
    const row = document.querySelector<HTMLElement>('[data-testid="run-action-row"]')!.getBoundingClientRect();
    const reroll = document.querySelector<HTMLElement>('[data-testid="manual-reroll"]')!.getBoundingClientRect();
    const play = document.querySelector<HTMLElement>('[data-testid="play-action"]')!.getBoundingClientRect();
    return { dockBottom: dock.bottom, rowTop: row.top, rowRight: row.right, rerollLeft: reroll.left, playLeft: play.left, playRight: play.right };
  });
  expect(actionLayout.dockBottom).toBeLessThanOrEqual(actionLayout.rowTop + 1);
  expect(actionLayout.rerollLeft).toBeLessThan(actionLayout.playLeft);
  expect(actionLayout.rowRight - actionLayout.playRight).toBeLessThan(12);
  expect(game).toMatchObject({ manualRerollsRemaining: 1, specialOfferEffects: { carePackageRerolls: 3 } });
  await expect(button).toHaveAccessibleName('REROLL · 1 REROLL LEFT, PLUS 3 CARE PACKAGE REROLLS');
  await expect(button).toHaveAttribute('data-normal-fill-percent', '33');

  for (const id of [0, 1]) await page.getByRole('button', { name: new RegExp(`^Die ${id + 1},`) }).click();
  await button.click();
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 1] }).state;
  await matchRound(page, game);
  expect(game).toMatchObject({ manualRerollsRemaining: 0, specialOfferEffects: { carePackageRerolls: 2 } });
  await expect(button).toHaveAccessibleName('REROLL · 0 REROLLS LEFT, PLUS 2 CARE PACKAGE REROLLS');
  await expect(button).toHaveAttribute('data-normal-fill-percent', '0');
  await expect(page.getByTestId('special-effect-carePackage')).toHaveText('Care Package · 2 Manual Rerolls Left');
  await expect(button.locator('.reroll-action-resource')).not.toContainText('CARE PACKAGE');
  expect(await button.locator('.reroll-action-resource').evaluate(element => ({
    singleLine: element.getBoundingClientRect().height < parseFloat(getComputedStyle(element).lineHeight) * 1.5,
    fits: element.scrollWidth <= element.clientWidth,
  }))).toEqual({ singleLine: true, fits: true });

  for (const id of [0, 1]) await page.getByRole('button', { name: new RegExp(`^Die ${id + 1},`) }).click();
  await button.click();
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 1] }).state;
  await ready(page);
  expect(game.specialOfferEffects.carePackageRerolls).toBe(0);
  await expect(page.getByTestId('special-effect-carePackage')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('dead-board UI and engine stay usable while only Care Package Rerolls remain', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  let game = newRun('care-package-dead-board-ui').state;
  game.target = 999n;
  game.consumed = [...HAND_IDS];
  game.manualRerollsRemaining = 0;
  game.specialOfferEffects.carePackageRerolls = 3;
  await page.goto(`/?seed=${game.seed}&speed=instant`);
  await installRun(page, game);

  const button = page.getByTestId('manual-reroll');
  await expect(page.getByRole('status', { name: 'NO PLAYABLE HANDS' })).toContainText('Try a Manual Reroll.');
  await expect(page.getByTestId('retreat-action')).toBeVisible();
  await expect(button).toHaveAccessibleName('REROLL · 0 REROLLS LEFT, PLUS 3 CARE PACKAGE REROLLS');
  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await expect(button).toBeEnabled();
  await button.click();
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0] }).state;
  await matchRound(page, game);
  expect(game.phase).toBe('round');
  expect(game.specialOfferEffects.carePackageRerolls).toBe(2);
  await expect(button).toHaveAccessibleName('REROLL · 0 REROLLS LEFT, PLUS 2 CARE PACKAGE REROLLS');
  await expect(page.getByTestId('special-effect-carePackage')).toHaveText('Care Package · 2 Manual Rerolls Left');
  await expect(page.getByRole('heading', { name: 'Run Over' })).toHaveCount(0);
});

test('Bust UI and retry keep a depleted Care Package reserve depleted', async ({ page }) => {
  let game = newRun('care-package-bust-checkpoint-ui').state;
  game.specialOfferEffects.carePackageRerolls = 3;
  game.roundCheckpoint!.board.specialOfferEffects.carePackageRerolls = 3;
  game.target = 1_000_000n;
  game.consumed = [...HAND_IDS];
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 1, 2] }).state;
  game = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0, 1, 2] }).state;
  expect(game.phase).toBe('shop');
  expect(game.specialOfferEffects.carePackageRerolls).toBe(0);

  await page.goto(`/?seed=${game.seed}&speed=instant`);
  await installRun(page, game);
  await expect(page.getByTestId('bust-shop-banner')).toBeVisible();
  await expect(page.getByTestId('special-effect-carePackage')).toHaveCount(0);

  await goToShopStage(page, 'flames');
  game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
  if (game.flameSlots.some(Boolean)) game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'flames' }).state;
  await page.getByRole('button', { name: `RETRY ROUND ${game.round}`, exact: true }).click();
  game = dispatch(game, { type: 'RETRY_ROUND' }).state;
  await matchRound(page, game);
  await expect(page.getByTestId('manual-reroll')).toHaveAccessibleName('REROLL · 3 REROLLS LEFT');
  await expect(page.getByTestId('special-effect-carePackage')).toHaveCount(0);
});

for (const [remaining, fill] of [[3, 100], [2, 67], [1, 33], [0, 0]] as const) {
  test(`Reroll fill shows ${fill} percent with ${remaining} rerolls remaining`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    const state = newRun(`reroll-fill-${remaining}`).state;
    state.manualRerollsRemaining = remaining;
    await page.goto(`/?seed=${state.seed}&speed=instant`);
    await installRun(page, state);
    await expect(page.getByTestId('manual-reroll')).toHaveAttribute('data-normal-fill-percent', String(fill));
  });
}

for (const playbackSpeed of ['sequenced', 'instant'] as const) test(`dead board Bust waits for Continue at ${playbackSpeed} playback speed`, async ({ page }) => {
  let game = await reachDeadBoard(page, false, 18); // Legacy map has a backward Camp connector.
  expect(game.manualRerollsRemaining).toBe(3);
  for (const remaining of [2, 1]) {
    game = (await reroll(page, game, [0])).state;
    expect(game.manualRerollsRemaining).toBe(remaining);
    await expect(page.getByRole('heading', { name: 'Run Over' })).toHaveCount(0);
    await expect(page.getByText('Try a Manual Reroll.', { exact: true })).toBeVisible();
  }
  if (playbackSpeed === 'sequenced') await setPlaybackSpeed(page, 'SEQUENCED');
  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByRole('heading', { name: 'Run Over' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: `ROUND ${game.round} BUST`, exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/^1 Heart lost · \d remaining$/)).toBeVisible();
  const bustContinue = page.getByRole('button', { name: 'Continue', exact: true });
  await expect(bustContinue).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('heading', { name: `ROUND ${game.round} BUST`, exact: true })).toBeVisible();
  const failedRound = game.round;
  const expectedShop = structuredClone(game.roundCheckpoint?.board.shop);
  expect(expectedShop).toBeTruthy();
  expectedShop!.stage = 'shop';
  const bustResult = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [0] });
  const bustEventIndex = bustResult.events.findIndex(event => event.type === 'ROUND_BUST');
  const terminalDice = bustResult.events[bustEventIndex].board.bustPresentationDice!;
  expect(terminalDice).not.toBeNull();
  expect(bustResult.events.slice(bustEventIndex + 1).some(event => event.type === 'DICE_REROLL_STARTED')).toBe(false);
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  game = bustResult.state;
  await bustContinue.click();
  const fallbackMap = page.getByTestId('run-map-transition');
  await expect(fallbackMap).toBeVisible({ timeout: 15000 });
  await expect(fallbackMap).toHaveAttribute('data-direction', 'backward');
  const fallbackConnector = fallbackMap.getByTestId('active-map-connector');
  if (await fallbackConnector.count()) {
    await expect(fallbackConnector).toHaveClass(/route-backward/);
    const fallbackConnectorStyle = await fallbackConnector.evaluate(element => {
      const style = getComputedStyle(element);
      return { animationName: style.animationName, stroke: style.stroke, pathLength: element.getAttribute('pathLength') };
    });
    expect(fallbackConnectorStyle.animationName).toBe('map-route-fill-backward');
    expect(fallbackConnectorStyle.stroke).toBe('rgb(245, 158, 11)');
    expect(fallbackConnectorStyle.pathLength).toBe('1');
  }
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('bust-shop-banner')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/Round 1 BUST/)).toBeVisible();
  await expect(page.getByText(/^1 Heart lost · \d remaining$/)).toBeVisible();
  await expect(page.getByRole('button', { name: `RETRY ROUND ${game.round}`, exact: true })).toHaveCount(0);
  expect(game.phase).toBe('shop');
  expect(game.lives).toBe(2);
  expect(game.shop).toEqual(expectedShop);
  await page.getByTestId('collection-slot-roster-0').getByRole('button', { name: 'INFO' }).click();
  await expect(page.getByRole('dialog', { name: 'DIE DETAILS' })).toBeVisible();
  await page.getByRole('dialog', { name: 'DIE DETAILS' }).getByRole('button', { name: 'CLOSE', exact: true }).click();
  await page.getByTestId('stat-lives').click();
  await expect(page.getByRole('dialog', { name: 'RESTORE HEARTS' })).toBeVisible();
  await page.keyboard.press('Escape');
  await goToShopStage(page, 'flames');
  game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
  if (game.flameSlots.some(Boolean)) game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'flames' }).state;
  await page.getByRole('button', { name: `RETRY ROUND ${failedRound}`, exact: true }).click();
  game = dispatch(game, { type: 'RETRY_ROUND' }).state;
  await matchRound(page, game);
  expect(game.round).toBe(failedRound);
  expect(game.roundAttemptNumber).toBeGreaterThan(1);
});

test('a manual reroll rescues a dead board and restores legal hand controls', async ({ page }) => {
  const game = await reachDeadBoard(page, true);
  const result = await reroll(page, game, [0]);
  expect(result.state.stats.deadBoardRescues).toBe(1);
  await expect(page.getByText('Try a Manual Reroll.', { exact: true })).toHaveCount(0);
  const option = handOptions(result.state.dice, result.state.consumed).find(hand => !hand.consumed)!;
  await page.getByRole('button', { name: new RegExp(`^${HANDS[option.id].name} `) }).click();
  await expect(page.getByTestId('play-action')).toBeEnabled();
});
