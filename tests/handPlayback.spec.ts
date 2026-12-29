import { compactScore } from '../src/game/copy';
import { expect, test } from '@playwright/test';
import { newRun, dispatch } from '../src/game/engine';
import { placeFlameInstance } from '../src/game/flames';
import { projectHandPlayback } from '../src/game/handPlayback';
import { scoreTint } from '../src/game/scorePresentation';
import { deriveScorecardAvailability } from '../src/game/scorecardAvailability';
import { HAND_IDS } from '../src/game/hands';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { rivePlaybackDelay } from '../src/game/riveDicePresentation';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import type { Rank } from '../src/game/types';
import { enterRun, installRunState, readRunState } from './uiHelpers';

function straight(seed: string) {
  const state = newRun(seed).state;
  state.stats.rounds[0].target = state.target = 1_000_000n;
  const dice = rosterDice(state);
  dice.forEach((die, index) => { die.value = (index + 1) as Rank; });
  (['bonus', 'doubleTime', 'golden'] as const).forEach((type, index) => {
    dice[index].effects = [createDieEffect(dice[index].id, type)];
  });
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(dice);
  placeFlameInstance(state, 'lowball', 50);
  placeFlameInstance(state, 'straightShooter', 50);
  state.handFamilyFlameStages.straightShooter = 'payoff';
  state.consumed.push('smallStraight');
  state.scorecardCycleConsumed.push('smallStraight');
  return state;
}

test('Instant settles score and faces without waiting for the save acknowledgement', async ({ page }) => {
  const state = straight('straight-audit-0');
  state.engulfmentLevel = 1;
  state.infernoMultiplier = 25n;
  placeFlameInstance(state, 'jumpStart', 50);
  state.chargeXMult = 2;
  const result = dispatch(state, { type: 'PLAY', hand: 'largeStraight', dieIds: state.dice.map(d => d.id) });
  const final = result.events.find(event => event.type === 'HAND_SCORE_FINALIZED')!;
  const roll = result.events.find(event => event.rollReason === 'post_hand')!;
  await installRunState(page, state, 'instant');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await page.getByTestId('scorecard-row-largeStraight').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  // Hold the save acknowledgement so the first frame must come directly from the accepted play.
  await page.evaluate(() => {
    const property = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete')!;
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', { ...property,
      set(this: IDBTransaction, callback: (event: Event) => void) {
        Object.defineProperty(IDBTransaction.prototype, 'oncomplete', property);
        property.set!.call(this, (event: Event) => setTimeout(() => callback.call(this, event), 700));
      } });
  });
  await page.getByTestId('play-action').click();
  await expect(page.locator('.score-flight, .is-merging, .die.rolling')).toHaveCount(0);
  await expect(page.getByTestId('round-score-progress')).toHaveText(`${result.state.score.toLocaleString('en-US')} / 1M`);
  await page.clock.runFor(750);
  for (const { dieId, resultFace } of roll.rollResults!) {
    await expect.poll(async () => JSON.parse(await page.getByTestId(`rive-die-${dieId}`).getAttribute('data-rive-applied-values') ?? '{}').targetFace).toBe(resultFace);
  }
  await expect.poll(async () => (await readRunState(page))?.score).toBe(result.state.score);
  expect(final.amount).toBe(result.state.score);
  await page.getByRole('button', { name: 'ARM CHARGE' }).click();
  await expect(page.getByRole('button', { name: 'DISARM' })).toBeVisible();
  await expect(page.locator('.score-flight')).toHaveCount(0);
  await expect(page.getByTestId('round-score-progress')).toHaveText(`${result.state.score.toLocaleString('en-US')} / 1M`);
});

for (const [seed, ms] of [['straight-audit-0', 6400], ['straight-audit-1', 6400]] as const) {
  test(`Large Straight (${seed}) resolves in ${ms} ms and accepts input during its score flight`, async ({ page }) => {
    const state = straight(seed);
    const result = dispatch(state, { type: 'PLAY', hand: 'largeStraight', dieIds: state.dice.map(d => d.id) });
    const events = projectHandPlayback(result, true).events;
    expect(events.reduce((sum, e) => sum + rivePlaybackDelay(e, 'sequenced', false), 0)).toBe(ms);
    await page.setViewportSize(seed === 'straight-audit-0' ? { width: 390, height: 844 } : { width: 1280, height: 850 });
    await installRunState(page, state, 'sequenced');
    await enterRun(page);
    await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
    await page.getByTestId('scorecard-row-largeStraight').click();
    await page.clock.install();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    await page.getByTestId('play-action').click();
    const playedRow = page.getByTestId('scorecard-row-largeStraight');
    for (const event of events) {
      if (event === events[0]) await expect(page.getByTestId('hand-pips')).toHaveText('1');
      await expect(playedRow).toHaveAttribute('data-state', 'resolving');
      await expect(page.locator('.scorecard-row.resolving')).toHaveCount(1);
      await expect(page.locator('.scorecard-row.playable, .scorecard-row.selected')).toHaveCount(0);
      if (event === events[0]) {
        await expect(playedRow).toHaveCSS('background-color', 'rgb(114, 44, 54)');
        await expect(page.getByTestId('scorecard-row-chance')).toHaveCSS('filter', 'grayscale(1)');
      }
      if (event.dieGoldAward?.source === 'golden') await expect(page.locator('[data-die-id="2"] .golden-pop')).toHaveText('+1 Gold');
      const flight = page.locator('.score-contribution-flight');
      if (event.type === 'DIE_PIPS_RESOLVED') {
        const label = page.locator(`[data-die-id="${event.resolvedDiePips!.dieId}"] .die-pips-pop`);
        expect(await label.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
        const offset = await label.evaluate(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const text = range.getBoundingClientRect();
          const die = el.closest('.die-slot')!.querySelector('.die-selection-target')!.getBoundingClientRect();
          return (text.left + text.width / 2) - (die.left + die.width / 2);
        });
        expect(Math.abs(offset)).toBeLessThan(1);
        await expect(flight).toHaveAttribute('data-metric', 'pips');
        await expect(flight).toHaveAttribute('data-particles', String(event.resolvedDiePips!.totalPips));
        await expect(flight).toHaveCSS('color', await page.getByTestId('score-box-pips').evaluate(el => getComputedStyle(el).color));
      }
      if (event.type === 'HAND_MULTIPLIER_CHANGED') {
        await expect(flight).toHaveAttribute('data-metric', 'mult');
        await expect(flight).toHaveAttribute('data-particles', String(Math.ceil(event.multiplier!)));
        await expect(page.getByTestId('live-score-panel').getByText('MULT UPDATED')).not.toBeVisible();
        expect(await playedRow.evaluate(el => el.getAnimations().some(animation =>
          (animation.effect as KeyframeEffect).getKeyframes().some(frame => frame.backgroundColor)))).toBe(true);
      }
      if (event.type === 'HAND_XMULT_CHANGED') {
        await expect(page.getByTestId('hand-xmult')).toHaveText(String(event.xMult));
        expect(await page.getByTestId('score-box-xmult').evaluate(el => getComputedStyle(el).getPropertyValue('--award-color').trim()))
          .toBe(scoreTint(event.xMult!));
        await expect(flight).toHaveAttribute('data-metric', 'xmult');
        await expect(flight).toHaveAttribute('data-particles', String(Math.ceil(event.xMultFactor!.value)));
        const badge = await page.getByTestId(`active-flame-${event.xMultFactor!.flameInstanceId}`).boundingBox();
        expect(await flight.evaluate(el => parseFloat(getComputedStyle(el).left))).toBeCloseTo(badge!.x + badge!.width / 2, 0);
      }
      if (event.scoreAward) {
        await expect(page.locator('.is-merging .score-box')).toHaveCount(3);
        await expect(page.getByTestId('hand-final-score')).toContainText(result.state.score.toLocaleString('en-US'));
        await expect(page.getByTestId('stat-gold')).toHaveAttribute('aria-label', `Gold ${state.gold + 1}`);
      }
      await page.clock.runFor(rivePlaybackDelay(event, 'sequenced', false));
    }
    await expect(page.locator('.score-flight')).toBeAttached();
    await expect(page.locator('.scorecard-row.resolving')).toHaveCount(0);
    const nextHands = deriveScorecardAvailability(result.state, { hand: null, dieIds: [] }).playableHands;
    const litRows = await page.locator('.scorecard-row.playable').evaluateAll(rows => rows.map(row => row.getAttribute('data-testid')));
    expect(litRows.sort()).toEqual([...nextHands].map(hand => `scorecard-row-${hand}`).sort());
    const colors = await page.locator('.score-flight i').first().evaluate(el => {
      const animation = el.getAnimations()[0];
      animation.pause();
      animation.currentTime = 0;
      const start = getComputedStyle(el).color;
      animation.currentTime = Number(animation.effect!.getTiming().duration) * .9;
      return { start, end: getComputedStyle(el).color, award: getComputedStyle(el.parentElement!).color,
        fill: getComputedStyle(document.querySelector('[data-score-bar-fill]')!).backgroundColor };
    });
    expect(colors.start).toBe(colors.award);
    expect(colors.end).toBe(colors.fill);
    expect(colors.start).not.toBe(colors.end);
    const die = page.locator('[data-die-id="0"] .die-selection-target');
    await expect(die).toBeEnabled();
    await die.click();
    await page.getByTestId('manual-reroll').click();
    await expect(page.locator('.die.rolling,.resolution.active').first()).toBeAttached();
    await page.clock.runFor(700);
    await expect(page.getByTestId('round-score-progress')).toHaveText(`${result.state.score.toLocaleString('en-US')} / 1M`);
  });
}

test('six and twenty PIPS form separate clumps and Inferno lands before the four tiles merge', async ({ page }) => {
  const state = newRun('inferno-particle-clumps').state;
  state.stats.rounds[0].target = state.target = 1_000_000n;
  state.engulfmentLevel = 1;
  state.infernoMultiplier = 25n;
  state.handLevels.pair = 2;
  const dice = rosterDice(state);
  dice.forEach((die, i) => { die.value = i < 2 ? 6 : i as Rank; });
  dice[0].effects = [createDieEffect(dice[0].id, 'bonus', 5)];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(dice);
  placeFlameInstance(state, 'missingPair', 25);
  const result = dispatch(state, { type: 'PLAY', hand: 'pair', dieIds: [0, 1] });
  const events = projectHandPlayback(result, true).events;
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await page.getByTestId('scorecard-row-pair').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByTestId('play-action').click();
  const flight = page.locator('.score-contribution-flight');
  const pips: string[] = [];
  for (const event of events) {
    if (event.type === 'DIE_PIPS_RESOLVED') pips.push((await flight.getAttribute('data-particles'))!);
    if (event.type === 'HAND_MULTIPLIER_CHANGED' || event.type === 'HAND_XMULT_CHANGED') {
      const factor = event.xMultFactor?.value ?? event.multiplier!;
      expect(Number.isInteger(factor)).toBe(false);
      await expect(flight).toHaveAttribute('data-particles', String(Math.ceil(factor)));
    }
    if (event.type === 'HAND_INFERNO_APPLIED') {
      await expect(flight).toHaveAttribute('data-metric', 'inferno');
      await expect(flight).toHaveAttribute('data-particles', '25');
      await expect(flight.locator('canvas')).toHaveCSS('animation-name', 'inferno-embers');
      const badge = await page.getByTestId('inferno-badge').boundingBox();
      expect(await flight.evaluate(el => parseFloat(getComputedStyle(el).left))).toBeCloseTo(badge!.x + badge!.width / 2, 0);
      await expect(page.getByTestId('score-box-inferno')).toBeVisible();
      await expect(page.getByTestId('hand-final-score')).toHaveCount(0);
      await page.setViewportSize({ width: 390, height: 844 });
      const mobileSize = await flight.evaluate(el => el.clientWidth);
      await page.setViewportSize({ width: 1280, height: 850 });
      expect(await flight.evaluate(el => el.clientWidth)).toBeGreaterThan(mobileSize);
    }
    if (event.scoreAward) {
      await expect(page.locator('.is-merging .score-box')).toHaveCount(4);
      await expect(flight).toHaveCount(0);
      break;
    }
    await page.clock.runFor(rivePlaybackDelay(event, 'sequenced', false));
  }
  expect(pips).toEqual(['6', '20', '6']);
});

test('spending Charge after the award keeps the breakdown closed, including when skipping', async ({ page }) => {
  const state = straight('straight-audit-0');
  placeFlameInstance(state, 'momentum', 100);
  state.chargeArmed = true;
  state.chargeXMult = 3;
  const result = dispatch(state, { type: 'PLAY', hand: 'largeStraight', dieIds: state.dice.map(die => die.id) });
  const events = projectHandPlayback(result, true).events;
  const awardIndex = events.findIndex(event => event.scoreAward);
  expect(awardIndex).toBeGreaterThan(0);
  expect(events[awardIndex + 1].type).toBe('CHARGE_CHANGED');

  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await page.getByTestId('scorecard-row-largeStraight').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const transitions = await page.evaluateHandle(() => {
    const phases: string[] = [];
    const monitor = new MutationObserver(() => {
      const formula = document.querySelector('.score-formula');
      const phase = !formula ? 'gone' : formula.classList.contains('is-merging') ? 'merge' : 'tiles';
      if (phase !== phases.at(-1)) phases.push(phase);
    });
    monitor.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
    return {monitor, phases};
  });
  await page.getByTestId('play-action').click();
  for (const event of events.slice(0, awardIndex)) await page.clock.runFor(rivePlaybackDelay(event, 'sequenced', false));
  await expect(page.getByTestId('hand-final-score')).toBeVisible();
  await page.clock.runFor(rivePlaybackDelay(events[awardIndex], 'sequenced', false));
  await expect(page.getByTestId('scorecard-row-largeStraight')).toHaveAttribute('data-state', 'resolving');
  await expect(page.locator('.scorecard-row.playable')).toHaveCount(0);
  await expect(page.locator('.score-flight')).toBeAttached();
  await expect(page.getByTestId('hand-accumulator')).toHaveCount(0);
  await page.clock.runFor(650);
  await expect(page.locator('.score-flight')).toHaveCount(0);
  await expect(page.getByTestId('hand-accumulator')).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip playback' }).click();
  await expect(page.getByTestId('hand-accumulator')).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(page.getByTestId('round-score-progress')).toHaveText(`${result.state.score.toLocaleString('en-US')} / 1M`);
  const trace = await transitions.evaluate(({monitor, phases}) => { monitor.disconnect(); return phases; });
  expect(trace).toContain('merge');
  expect(trace.slice(trace.indexOf('merge'))).toEqual(['merge','gone']);
});

for (const lives of [1, 2]) {
  test(`a bust with ${lives} lives shows the failed board before the bust screen`, async ({ page }) => {
    const state = straight('straight-audit-0');
    state.lives = lives;
    state.manualRerollsRemaining = 0;
    state.consumed = HAND_IDS.filter(hand => hand !== 'largeStraight' && hand !== 'fiveKind');
    const committed = dispatch(state, {type:'PLAY', hand:'largeStraight', dieIds:state.dice.map(die=>die.id)});
    expect(committed.state.bust?.livesAfter).toBe(lives-1);
    await installRunState(page, state, 'sequenced');
    await enterRun(page);
    await page.getByTestId('scorecard-row-largeStraight').click();
    await page.clock.install();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    await page.getByTestId('play-action').click();
    const pulse = page.locator('[data-outcome="bust"]');
    for (let i = 0; i < 100 && !await pulse.count(); i++) await page.clock.runFor(150);
    await expect(pulse).toBeAttached();
    await expect(page.getByTestId('round-score-progress')).toHaveText(`${committed.state.bust!.score.toLocaleString('en-US')} / 1M`);
    await expect(page.getByTestId('play-action')).toBeDisabled();
    await page.clock.runFor(2500);
    await expect(page.locator('.resolution-film')).toContainText('BUST');
    await expect(page.getByRole('img',{name:new RegExp((lives-1)+' remaining')})).toBeVisible();
  });
}

for (const speed of ['instant', 'sequenced'] as const) test(`Classic reduced motion settles an exact-target award before showing results at ${speed} speed`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('roll-call:dice-renderer', 'classic'));
  const state = newRun('exact-target-merge').state;
  const dice = rosterDice(state);
  dice.forEach((die, index) => { die.value = (index + 1) as Rank; });
  syncActiveDiceProjection(state);
  state.infernoMultiplier = 25n ** 12n;
  state.engulfmentLevel = 12;
  state.score = 10n ** 24n;
  state.target = state.score + state.infernoMultiplier;
  state.stats.rounds[0].target = state.target;
  await installRunState(page, state, speed);
  await enterRun(page);
  await page.getByTestId('scorecard-row-ones').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByTestId('play-action').click();
  if (speed === 'instant') {
    await expect(page.locator('.score-flight, .is-merging')).toHaveCount(0);
    await expect(page.getByTestId('round-summary')).toBeVisible();
    await expect.poll(async () => (await readRunState(page))?.score).toBe(state.target);
    return;
  }
  const award = page.getByTestId('hand-final-score');
  for (let i = 0; i < 35 && !await award.count(); i++) await page.clock.runFor(50);
  await expect(award).toContainText(compactScore(state.infernoMultiplier));
  await expect(award).toHaveCSS('animation-name', 'none');
  await expect(award).toHaveCSS('background-color', 'rgb(112, 64, 200)');
  await expect(page.getByTestId('score-box-xmult')).toHaveCount(0);
  await page.clock.runFor(350);
  await expect(page.locator('[data-outcome="win"]')).toBeAttached();
  await expect(page.locator('.score-flight')).toHaveCount(0);
  await expect(page.getByTestId('round-score-progress')).toHaveText(
    `${compactScore(state.target)} / ${compactScore(state.target)}`);
  await page.clock.runFor(150);
  await expect(page.getByTestId('round-summary')).toBeVisible();
});

for (const speed of ['instant', 'sequenced'] as const) test(`a chained free hand stays locked through its award at ${speed} speed and a failed wager settles at zero`, async ({ page }) => {
  const state = newRun('chained-award').state;
  state.target = 1_000_000n;
  state.stats.rounds[0].target = state.target;
  const dice = rosterDice(state);
  dice.forEach(die => { die.value = 1; });
  const bean = createDieEffect(dice[0].id, 'jumpingBean', 1);
  bean.persistent.jumpingBeanNumber = 1;
  dice[0].faces.forEach(face => { face.rank = 1; });
  dice[0].effects = [bean];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(dice);
  placeFlameInstance(state, 'allIn', 100);
  const armed = dispatch(state, { type: 'TOGGLE_ALL_IN' }).state;
  const expected = dispatch(armed, { type: 'PLAY', hand: 'pair', dieIds: [0, 1] }).events
    .filter(event => event.type === 'HAND_SCORE_FINALIZED');
  expect(expected.length).toBeGreaterThan(1);
  await installRunState(page, armed, speed);
  await enterRun(page);
  await page.getByTestId('scorecard-row-pair').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByTestId('play-action').click();
  if (speed === 'instant') {
    await expect(page.locator('.resolution.active, .score-flight')).toHaveCount(0);
    await expect.poll(async () => (await readRunState(page))?.historyV2.filter(e => e.kind === 'hand_scored').map(e => e.hand)).toEqual(expected.map(e => e.hand));
    await expect(page.getByTestId('round-score-progress')).toHaveText('0 / 1M');
    return;
  }
  const totals: string[] = [];
  let last = '';
  for (let i = 0; i < 150; i++) {
    const total = await page.getByTestId('hand-final-score').allTextContents();
    if (total.length && !last) {
      await expect(page.locator('.scorecard-row.resolving')).toHaveAttribute('data-testid',
        `scorecard-row-${expected[totals.length].hand}`);
      totals.push(total[0]);
    }
    last = total[0] ?? '';
    if (totals.length && !await page.locator('.resolution.active').count()) break;
    if (total.length) await expect(page.getByTestId('play-action')).toBeDisabled();
    await expect(page.locator('[data-outcome="win"]')).toHaveCount(0);
    await page.clock.runFor(150);
  }
  expect(totals).toEqual(expected.map(event => `FINAL SCORE+${event.amount}`));
  await expect(page.locator('.resolution.active')).toHaveCount(0);
  await page.clock.runFor(650);
  await expect(page.getByTestId('round-score-progress')).toHaveText('0 / 1M');
});
