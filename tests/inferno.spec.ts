import { expect, test } from '@playwright/test';
import { createDieEffect } from '../src/game/specialDice';
import { createInfernoEvaluation, infernoPowerForInterest } from '../src/game/engulfment';
import { prepareInfernoMeterPresentation } from '../src/game/infernoMeter';
import { TIPS_PROGRESS_STORAGE_KEY } from '../src/tips/persistence';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { readyDormantInfernoMeter, readyInfernoDeal, readyInfernoMeter } from './infernoFixtures';

async function storedState(page: import('@playwright/test').Page) {
  return (await readRunState(page))!;
}

async function markInfernoTipSeen(page: import('@playwright/test').Page) {
  await page.addInitScript(({ key }) => localStorage.setItem(key,
    JSON.stringify({ version: 2, seen: ['inferno@1'] })), { key: TIPS_PROGRESS_STORAGE_KEY });
}

for (const speed of ['sequenced', 'instant'] as const) {
  test(`frozen Inferno Deal waits for TAKE THE DEAL or NOT YET at ${speed}`, async ({ page }) => {
    const state = readyInfernoDeal(`inferno-deal-${speed}`);
    const frozen = structuredClone(state.infernoEvaluation!);
    await installRunState(page, state, speed);
    await enterRun(page);
    const deal = page.getByTestId('inferno-deal');
    await expect(deal).toBeVisible();
    await expect(deal.getByRole('heading', { name: 'TAKE THE DEAL?', exact: true })).toBeVisible();
    await expect(deal).toContainText('Vineyard');
    await expect(deal).toContainText('Inferno ×1 → ×20');
    await expect(deal).toContainText('CHOOSE 1 INFERNO REWARDS');
    await expect(deal.getByRole('button', { name: 'TAKE THE DEAL', exact: true })).toBeVisible();
    await expect(deal.getByRole('button', { name: 'NOT YET', exact: true })).toBeVisible();
    await expect(deal).not.toContainText('Interest');
    await expect(deal).not.toContainText('Tier');
    await expect(deal).not.toContainText('Power Rating');
    await page.reload();
    await enterRun(page);
    expect((await storedState(page)).infernoEvaluation).toEqual(frozen);
    await page.getByRole('button', { name: 'NOT YET', exact: true }).click();
    const deferred = await storedState(page);
    expect(deferred.flameSlots[0]?.type).toBe('vineyard');
    expect(deferred.infernoEvaluation).toBeNull();
    expect(createInfernoEvaluation(deferred)).toBeNull();
  });
}

test('TAKE THE DEAL resolves the exact frozen Flame and die request', async ({ page }) => {
  const state = readyInfernoDeal('inferno-take-deal', 24);
  const die = state.diceInventory.instances[1];
  die.effects = [createDieEffect(die.id, 'magnetic', 2)];
  state.infernoEvaluation = createInfernoEvaluation(state)!;
  const requestedDieId = state.infernoEvaluation.requestedDieId!;
  const requestedSlot = state.diceInventory.roster.indexOf(requestedDieId);
  await installRunState(page, state, 'instant');
  await enterRun(page);
  const deal = page.getByTestId('inferno-deal');
  await expect(deal.getByTestId(`requested-die-${requestedDieId}`)).toContainText('Magnetic II');
  await deal.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click();
  const resolved = page.getByTestId('engulfment-success');
  await expect(resolved).toBeVisible();
  await expect(resolved).toContainText('Vineyard · GIVEN');
  const stored = await storedState(page);
  expect(stored.flameSlots[0]).toBeNull();
  expect(stored.diceInventory.instances[requestedDieId]).toBeUndefined();
  const replacementId = stored.diceInventory.roster[requestedSlot]!;
  expect(stored.diceInventory.instances[replacementId].effects.map(effect => [effect.type, effect.level]))
    .toEqual([['basic', 1]]);
});

test('Inferno Deal remains usable on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await installRunState(page, readyInfernoDeal('inferno-mobile'), 'instant');
  await enterRun(page);
  const deal = page.getByTestId('inferno-deal');
  await expect(deal).toBeVisible();
  await expect(deal.getByRole('button', { name: 'TAKE THE DEAL' })).toBeVisible();
  await expect(deal.getByRole('button', { name: 'NOT YET' })).toBeVisible();
  await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
});

for (const speed of ['sequenced', 'instant'] as const) {
  test(`Inferno meter auto-continues after five real-time seconds at ${speed} playback speed`, async ({ page }) => {
    await markInfernoTipSeen(page);
    await installRunState(page, readyInfernoMeter(`inferno-meter-auto-${speed}`), speed);
    const time = new Date('2026-01-01T12:00:00Z');
    await page.clock.install({time});
    await page.clock.pauseAt(new Date(time.getTime() + 1000));
    await enterRun(page);
    const meter = page.getByTestId('inferno-meter-screen');
    await expect(meter).toBeVisible();
    await expect(meter).toContainText('Utilize your Flames to impress The Inferno.');
    await page.clock.fastForward(4_900);
    await expect(meter).toBeVisible();
    await page.clock.fastForward(100);
    await expect(page.getByTestId('inferno-deal')).toBeVisible();
  });
}

test('the Inferno tip pauses auto-continue until it is dismissed', async ({ page }) => {
  await installRunState(page, readyInfernoMeter('inferno-meter-tip-pause'), 'instant');
  await page.clock.install();
  await enterRun(page);

  const meter = page.getByTestId('inferno-meter-screen');
  const tip = page.getByTestId('tip-card');
  await expect(tip).toContainText('THE INFERNO');
  await expect(page.getByTestId('inferno-meter-countdown')).toHaveCount(0);
  await page.clock.fastForward(10_000);
  await expect(meter).toBeVisible();
  await expect(meter.locator('.inferno-eyes')).toHaveAttribute('data-pose', 'watching');
  await expect(meter.getByText(/getting this much out of your Flames/)).toHaveCSS('opacity', '1');

  await tip.getByRole('button', { name: 'GOT IT', exact: true }).click();
  await expect(page.getByTestId('inferno-meter-countdown')).toHaveText('5');
  await page.clock.fastForward(4_900);
  await expect(meter).toBeVisible();
  await expect(meter.locator('.inferno-eyes')).toHaveAttribute('data-pose', 'offer');
  await page.clock.fastForward(100);
  await expect(page.getByTestId('inferno-deal')).toBeVisible();
});

test('Inferno keeps the Flame message until the powerful die message appears', async ({ page }) => {
  await installRunState(page, readyInfernoMeter('inferno-meter-messages', 24, true));
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await enterRun(page);
  const flameMessage = page.getByText(/getting this much out of your Flames/);
  const dieMessage = page.getByText(/and you have a powerful die/);
  await page.clock.runFor(1_300);
  await expect(flameMessage).toHaveCSS('opacity', '1');
  await expect(dieMessage).toHaveCSS('opacity', '0');
  await page.clock.runFor(400);
  await expect(dieMessage).toHaveCSS('opacity', '1');
  await expect(flameMessage).toHaveCSS('opacity', '0');
});

test('Inferno meter Continue is immediate and a deal still waits for a decision', async ({ page }) => {
  await installRunState(page, readyInfernoMeter('inferno-meter-continue'), 'sequenced');
  await enterRun(page);
  await expect(page.getByTestId('inferno-dice-contribution')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const deal = page.getByTestId('inferno-deal');
  await expect(deal).toBeVisible();
  await page.waitForTimeout(5_200);
  await expect(deal).toBeVisible();
});

for (const target of [32, 8]) {
  test(`Inferno meter moves smoothly from 18 to ${target} through a tip dismissal`, async ({ page }) => {
    const state = readyInfernoMeter(`inferno-motion-${target}`, 18);
    state.infernoMeter = prepareInfernoMeterPresentation(state.infernoMeter, {
      round: state.round + 1, actualFlamePower: target, maximumPotential: target,
      evaluation: null, cooldownRounds: 0,
    });
    await installRunState(page, state);
    await enterRun(page);
    const meter = page.getByTestId('inferno-meter-screen');
    await expect(meter.getByTestId('inferno-power-label')).toHaveText('×18.0');
    const sampling = meter.evaluate(async element => {
      const fill = element.querySelector('.inferno-meter-flame-fill')!;
      const label = element.querySelector('.inferno-power-label')!;
      const frames: { power: number; edge: number; labelCenter: number }[] = [];
      const start = performance.now();
      do {
        const bounds = label.getBoundingClientRect();
        frames.push({ power: Number(label.textContent!.slice(1)), edge: fill.getBoundingClientRect().right,
          labelCenter: bounds.left + bounds.width / 2 });
        await new Promise(requestAnimationFrame);
      } while (performance.now() - start < 2400);
      return frames;
    });
    await expect(meter.getByTestId('inferno-power-label')).not.toHaveText('×18.0');
    await page.getByRole('button', { name: 'GOT IT', exact: true }).click();
    const frames = await sampling;
    const direction = Math.sign(target - 18);
    expect(frames[0].power).toBe(18);
    expect(frames.at(-1)!.power).toBe(target);
    expect(frames.some(frame => frame.power !== 18 && frame.power !== target)).toBe(true);
    for (const [i, frame] of frames.entries()) {
      if (i === 0) continue;
      expect((frame.power - frames[i - 1].power) * direction).toBeGreaterThanOrEqual(0);
      expect((frame.edge - frames[i - 1].edge) * direction).toBeGreaterThanOrEqual(-0.05);
      expect(Math.abs(frame.labelCenter - frame.edge)).toBeLessThan(1);
    }
  });
}

test('rejected Inferno meter stays frozen and gray while factual power keeps updating', async ({ page }) => {
  await installRunState(page, readyDormantInfernoMeter('inferno-meter-dormant'), 'instant');
  await enterRun(page);
  const meter = page.getByTestId('inferno-meter-screen');
  await expect(meter).toHaveAttribute('data-dormant', 'true');
  await expect(meter.locator('.inferno-eyes')).toHaveAttribute('data-pose', 'dormant');
  await expect(meter.locator('.inferno-open, .inferno-fire')).toHaveCount(0);
  await expect(meter).toHaveAttribute('data-actual-power', '2');
  await expect(meter).toContainText('You rejected the last offer. The Inferno will return in 3 rounds.');
  await expect(meter.getByTestId('inferno-power-label')).toContainText('\u00d725.0');
  await expect(meter.getByTestId('inferno-flame-fill')).toHaveCSS('filter', 'grayscale(1)');
});

test('Inferno meter supports reduced motion and a narrow mobile layout', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await installRunState(page, readyInfernoMeter('inferno-meter-mobile', 24, true), 'instant');
  await enterRun(page);
  const meter = page.getByTestId('inferno-meter-screen');
  await expect(meter).toBeVisible();
  await expect(meter.getByTestId('inferno-power-label')).toContainText('\u00d724.0');
  await expect(meter.getByTestId('inferno-dice-contribution')).toBeVisible();
  await expect(meter.locator('.inferno-eyes')).toHaveAttribute('data-pose', 'offer');
  await expect(meter.locator('.inferno-fire-left')).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
});

test('an active evaluation opens the eyes, then closes them when there is no offer', async ({ page }) => {
  await installRunState(page, readyInfernoMeter('eyes-no-offer', 10));
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await enterRun(page);
  const eyes = page.locator('.inferno-eyes');
  await expect(eyes).toHaveAttribute('data-pose', 'closed');
  await page.clock.runFor(420);
  await expect(eyes).toHaveAttribute('data-pose', 'watching');
  await page.clock.runFor(2000);
  await expect(eyes).toHaveAttribute('data-pose', 'closed');
  await expect(eyes.locator('.inferno-fire')).toHaveCount(0);
});

for (const tier of [1, 2, 3, 4, 5, 6]) {
  test(`the committed tier ${tier} flares before the offer`, async ({ page }) => {
    // A qualifying die promotes 24 Flame power directly to the third offer tier.
    const power = tier === 3 ? 24 : Math.ceil(infernoPowerForInterest((tier - 1) * 15 + 3));
    const state = readyInfernoMeter(`eye-tier-${tier}`, power, tier === 3);
    expect(state.infernoEvaluation?.tier).toBe(tier);
    await page.setViewportSize({ width: 320, height: 640 });
    await markInfernoTipSeen(page);
    await installRunState(page, state);
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    await enterRun(page);
    const eyes = page.locator('.inferno-eyes');
    await page.clock.runFor(4000);
    await expect(eyes).toHaveAttribute('data-pose', 'watching');
    await page.clock.runFor(600);
    await expect(eyes).toHaveAttribute('data-pose', 'offer');
    await expect(eyes).toHaveAttribute('data-tier', String(tier));
    await expect(eyes.locator('.inferno-fire-left')).toHaveAttribute('src', new RegExp(`tier-${tier}\\.webp`));
    await expect(eyes.locator('.inferno-fire')).toBeInViewport({ ratio: 1 });
    await page.clock.runFor(400);
    await expect(page.getByTestId('inferno-deal')).toBeVisible();
    await expect(eyes).toHaveCount(0);
  });
}
