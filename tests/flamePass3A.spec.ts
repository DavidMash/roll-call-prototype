import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { placeFlameInstance, recalculateMaxCharge } from '../src/game/flames';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import { enterRun, installRunState, readRunState } from './uiHelpers';

function interactiveRound() {
  const state = newRun('flame-context-ui', { next: () => .8 }).state;
  state.target = 100n; state.score = 25n; state.gold = 100;
  state.stats.rounds.at(-1)!.target = state.target;
  state.dice.forEach(die => { die.value = 5; });
  for (const flame of ['burnItDown', 'greaseTheEngine', 'lightningStrike', 'dareDevil'] as const)
    placeFlameInstance(state, flame, 100);
  recalculateMaxCharge(state);
  return state;
}

test('Burn It Down and Grease the Engine use contextual Score and Charge controls with no Flame Actions surface', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const state = interactiveRound();
  await installRunState(page, state); await enterRun(page);
  const meter = page.getByRole('meter', { name: 'Charge' });
  await expect(meter).toHaveText(`×1 / ×${state.maxCharge}`);
  await expect(meter).toHaveAttribute('aria-valuenow', '0');

  await expect(page.getByTestId('flame-actions-trigger')).toHaveCount(0);
  await expect(page.getByTestId('flame-actions-list')).toHaveCount(0);
  const burn = page.getByTestId('burn-it-down-bar');
  await expect(burn).toContainText('Sacrifice 25 Score');
  await expect(burn).toContainText('Charge ×1 → ×1.75');
  await burn.getByTestId('burn-it-down-action').click();
  await expect(page.getByTestId('round-score-progress')).toContainText('0 / 100');
  await expect(page.getByTestId('burn-it-down-action')).toBeDisabled();
  await expect(burn).toContainText('Build Round Score');
  await expect(meter).toHaveText(`×1.75 / ×${state.maxCharge}`);
  await expect(meter).toHaveAttribute('aria-valuenow', String(.75 / (state.maxCharge - 1) * 100));

  const grease = page.getByTestId('grease-the-engine-action');
  await expect(grease).toHaveText('GREASE 1G');
  await grease.click();
  await expect(page.getByTestId('stat-gold')).toHaveAttribute('aria-label', 'Gold 99');
  await expect(grease).toHaveText('GREASE 1G');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('a Flame zap connects the triggering badge to the meter and counts up to the capped gain on impact', async ({ page }) => {
  const state = interactiveRound();
  state.chargeXMult = state.maxCharge - 1;
  const flame = state.flameSlots.find(slot => slot?.type === 'burnItDown')!;
  await page.setViewportSize({ width: 390, height: 844 });
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByTestId('burn-it-down-action').click();

  const path = page.locator('.charge-zap path');
  const meter = page.getByRole('meter', { name: 'Charge' });
  await expect(path).toHaveAttribute('d', /^M /);
  await expect(meter).toHaveText(`×${state.chargeXMult} / ×${state.maxCharge}`);
  const widths = [];
  for (const width of [390, 800, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    const endpoints = await path.evaluate(element => {
      const bolt = element as SVGPathElement;
      const start = bolt.getPointAtLength(0);
      const end = bolt.getPointAtLength(bolt.getTotalLength());
      return { x1: start.x, y1: start.y, x2: end.x, y2: end.y, width: parseFloat(getComputedStyle(bolt).strokeWidth) };
    });
    const badge = (await page.getByTestId(`active-flame-${flame.instanceId}`).boundingBox())!;
    const bar = (await meter.boundingBox())!;
    expect(endpoints.x1).toBeCloseTo(badge.x + badge.width / 2, 0);
    expect(endpoints.y1).toBeCloseTo(badge.y + badge.height / 2, 0);
    expect(endpoints.x2).toBeCloseTo(bar.x + bar.width / 2, 0);
    expect(endpoints.y2).toBeCloseTo(bar.y + bar.height / 2, 0);
    widths.push(endpoints.width);
  }
  expect(widths[1]).toBeGreaterThan(widths[0]);
  expect(widths[2]).toBeGreaterThan(widths[1]);
  await page.clock.runFor(380);
  const midway = Number(await meter.getAttribute('aria-valuenow'));
  expect(midway).toBeGreaterThan((state.chargeXMult - 1) / (state.maxCharge - 1) * 100);
  expect(midway).toBeLessThan(100);
  await page.clock.runFor(240);
  await expect(path).toHaveCount(0);
  await expect(meter).toHaveText(`×${state.maxCharge} / ×${state.maxCharge}`);
});

test('Jump Start zaps once for each die that adds Charge in a Manual Reroll', async ({ page }) => {
  const state = newRun('jump-start-zaps', undefined, { rulesRevision: 23 }).state;
  placeFlameInstance(state, 'jumpStart', 100);
  recalculateMaxCharge(state);
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await page.getByRole('button', { name: /^Die 2,/ }).click();
  await page.evaluate(() => {
    const meter = document.querySelector('[data-testid="charge-status"]')!;
    const gains: string[] = [];
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node instanceof SVGSVGElement && node.matches('.charge-zap')) gains.push(meter.textContent!);
      }
      meter.setAttribute('data-observed-zaps', gains.join(', '));
    }).observe(document.body, { childList: true });
  });
  await page.getByTestId('manual-reroll').click();
  const meter = page.getByRole('meter', { name: 'Charge' });
  await expect(meter).toHaveText('×2.25 / ×5', { timeout: 12000 });
  await expect(meter).toHaveAttribute('data-observed-zaps', '×1 / ×5, ×1.5 / ×5');
});

for (const width of [320, 1280]) {
  test(`a full Charge meter and its button stay stable when armed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const state = newRun('electric-charge', undefined, { rulesRevision: 23 }).state;
    state.stats.rounds[0].target = state.target = 1_000_000n;
    placeFlameInstance(state, 'burnItDown', 100);
    recalculateMaxCharge(state);
    state.chargeXMult = state.maxCharge;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installRunState(page, state);
    await enterRun(page);
    const meter = page.getByRole('meter', { name: 'Charge' });
    await expect(meter).toHaveAttribute('aria-valuenow', '100');
    const fill = meter.locator('.charge-meter-fill');
    expect(await fill.evaluate(el => getComputedStyle(el, '::before').animationName)).toBe('none');
    const arm = page.getByRole('button', { name: 'ARM CHARGE', exact: true });
    await page.addStyleTag({ content: '.charge-action { letter-spacing: 0.12em; }' });
    expect(await arm.locator('.mantine-Button-label').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    const buttonWidth = await arm.evaluate(el => el.getBoundingClientRect().width);
    await arm.click();
    const disarm = page.getByRole('button', { name: 'DISARM', exact: true });
    expect(await disarm.evaluate(el => el.getBoundingClientRect().width)).toBe(buttonWidth);
    await expect(meter).toHaveAttribute('aria-valuetext', '×5 / ×5, armed');
    await page.getByTestId('scorecard-row-chance').click();
    await page.getByTestId('play-action').click();
    await expect(meter).toHaveText('×1 / ×5');
    await expect(meter).toHaveAttribute('aria-valuenow', '0');
    await expect(fill).toHaveCSS('width', '0px');
  });
}

test('Lightning Strike intercepts one normal mixed-die reroll and renders the real special dice', async ({ page }) => {
  const state = interactiveRound();
  const chameleon = rosterDice(state)[0];
  chameleon.effects = [createDieEffect(chameleon.id, 'chameleon', 1)];
  chameleon.faces.forEach((face, index) => { face.rank = ([2, 2, 3, 3, 4, 4] as const)[index]; });
  syncActiveDiceProjection(state); state.dieRoundState = resetDieRoundState(rosterDice(state));
  await installRunState(page, state); await enterRun(page);

  await page.getByRole('button', { name: /^Die 1,/ }).click();
  await page.getByRole('button', { name: /^Die 2,/ }).click();
  const reroll = page.getByTestId('manual-reroll');
  await expect(reroll).toHaveAccessibleName(/Opens Lightning Strike prediction/);
  await reroll.click();
  const dialog = page.getByRole('dialog', { name: /Lightning Strike/ });
  await expect(dialog).toContainText('Submit your prediction');
  await expect(page.getByTestId('lightning-prediction-row').locator('.die-slot')).toHaveCount(2);
  await expect(page.getByTestId(`lightning-prediction-${chameleon.id}`)).toContainText('Chameleon');
  await page.getByRole('button', { name: 'Next prediction for Die 1' }).click();
  await page.getByTestId('confirm-lightning-strike').click();
  await expect.poll(async () => (await readRunState(page))?.manualRerollsUsedThisRound).toBe(1);
  await expect.poll(async () => (await readRunState(page))?.manualRerollsRemaining).toBe(1);
});

test('Dare Devil intercepts an eligible Ultimate and supports PLAY NOW and RISK IT', async ({ page }) => {
  const state = interactiveRound();
  await installRunState(page, state); await enterRun(page);
  await page.getByTestId('scorecard-row-fiveKind').click();
  await page.getByTestId('play-action').click();
  const dialog = page.getByRole('dialog', { name: /Dare Devil/ });
  await expect(dialog).toContainText('Up the ante by rerolling all Dice?');
  await expect(dialog).toContainText('DARE 0/4');
  await page.getByTestId('dare-devil-play-now').click();
  await expect.poll(async () => (await readRunState(page))?.roundPlayCount).toBe(1);

  await installRunState(page, interactiveRound()); await enterRun(page);
  await page.getByTestId('scorecard-row-fiveKind').click();
  await page.getByTestId('play-action').click();
  await page.getByTestId('dare-devil-risk-it').click();
  await expect.poll(async () => (await readRunState(page))?.interactiveFlames.dareDevilCount).toBe(1);
  await expect.poll(async () => (await readRunState(page))?.roundPlayCount).toBe(0);
  await expect(page.getByTestId('score-wager-status')).toContainText('DARE DEVIL ×3');
});
