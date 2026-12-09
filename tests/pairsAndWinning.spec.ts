import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { HANDS } from '../src/game/hands';
import { firstPresentedEventIndex, nextPresentedEventIndex } from '../src/game/playback';
import { rivePlaybackDelay } from '../src/game/riveDicePresentation';
import { projectHandPlayback } from '../src/game/handPlayback';
import { handScore } from '../src/game/scoring';
import { pairSelectionRun, winningSettleRun } from './handFixtures';
import { enterRun, installRunState, setPlaybackSpeed } from './uiHelpers';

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
const die = (page: Page, id: number) => page.getByRole('button', { name: new RegExp(`^Die ${id + 1},`) });

for (const hand of ['pair', 'twoPair'] as const) {
  test(`${HANDS[hand].name}: stable default, physical replacement, scoring and consumed display`, async ({ page }) => {
    const fixture = pairSelectionRun(hand);
    const { game, initial, action, result } = fixture;
    await installRunState(page, game, 'instant');
    await ready(page);
    const handButton = page.getByRole('button', { name: new RegExp(`^${HANDS[hand].name} `) });
    await handButton.click();
    for (const id of initial) await expect(die(page, id)).toHaveAttribute('aria-pressed', 'true');
    const removed = initial.find(id => !action.dieIds.includes(id))!;
    const added = action.dieIds.find(id => !initial.includes(id))!;
    await die(page, removed).click();
    if (hand === 'pair') {
      const leftName = ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes'][game.dice[initial.find(id => id !== removed)!].value - 1];
      await expect(page.getByRole('button', { name: new RegExp(`^${leftName} `) })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('button', { name: 'PLAY', exact: true })).toBeEnabled();
    } else await expect(page.getByRole('button', { name: 'PLAY', exact: true })).toBeDisabled();
    await die(page, added).click();
    if (hand === 'pair') await handButton.click();
    await expect(handButton).toHaveAttribute('aria-pressed', 'true');
    await expect(die(page, removed)).toHaveAttribute('aria-pressed', 'false');
    for (const id of action.dieIds) await expect(die(page, id)).toHaveAttribute('aria-pressed', 'true');
    const score = handScore(game.dice, hand, action.dieIds);
    expect(score.multiplier).toBe(2);
    await expect(page.getByRole('button', { name: 'PLAY', exact: true })).toHaveText(
      `${score.pips} PIPS × ${score.multiplier} MULT = ${score.score.toLocaleString('en-US')} • PLAY`,
    );
    await expect(page.getByTestId('round-score-progress')).toHaveText(`0 / ${game.target}`);
    await page.getByRole('button', { name: 'PLAY', exact: true }).click();
    await ready(page);
    await expect(page.getByTestId('round-score-progress')).toHaveText(`${score.score} / ${game.target}`);
    await expect(handButton).toBeDisabled();
    await expect(handButton).toHaveAccessibleName(/· Used$/);
    for (const physical of result.state.dice) {
      await expect(page.getByRole('button', { name: new RegExp(`^Die ${physical.id + 1}, face ${physical.value},`) })).toBeVisible();
      if (!action.dieIds.includes(physical.id)) expect(physical.value).toBe(game.dice[physical.id].value);
    }
    expect(result.events.filter(event => event.type === 'DIE_ROLLED').map(event => event.dieIds![0])).toEqual(action.dieIds);
  });
}

test('winning hand shows its final award, physical settle, and ROUND CLEARED in order', async ({ page }) => {
  const fixture = winningSettleRun();
  const game = fixture.game;
  await installRunState(page, game);
  await ready(page);
  await page.getByRole('button', { name: new RegExp(`^${HANDS[fixture.action.hand].name} `) }).click();
  for (const physical of game.dice) {
    const selected = await die(page, physical.id).getAttribute('aria-pressed') === 'true';
    if (selected !== fixture.action.dieIds.includes(physical.id)) await die(page, physical.id).click();
  }
  await page.clock.install({ time: new Date('2026-09-17T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-09-17T12:00:01Z'));
  await setPlaybackSpeed(page, 'SEQUENCED');
  await page.getByRole('button', { name: 'PLAY', exact: true }).click();
  const presentedEvents = projectHandPlayback(fixture.result, true).events;
  const finalIndex = presentedEvents.findIndex(event => event.scoreAward);
  for (let index = firstPresentedEventIndex(presentedEvents); index < finalIndex;
    index = nextPresentedEventIndex(presentedEvents, index)) {
    await page.clock.runFor(rivePlaybackDelay(presentedEvents[index], 'sequenced', false));
  }
  const award = presentedEvents[finalIndex];
  await expect(page.getByTestId('hand-final-score')).toContainText(`+${award.amount}`);
  await expect(page.locator('.die.rolling')).not.toHaveCount(0);
  await page.clock.runFor(500);
  await expect(page.locator('.score-flight')).toBeAttached();
  await expect(page.getByTestId('play-action')).toBeDisabled();
  await page.clock.runFor(640);
  await expect(page.locator('[data-outcome="win"]')).toBeAttached();
  await expect(page.getByTestId('round-score-progress')).toContainText(fixture.result.state.score.toLocaleString('en-US'));
  await expect(page.getByTestId('round-summary')).toHaveCount(0);
  await page.clock.runFor(350);
  await expect(page.getByTestId('round-summary')).toBeVisible();
  await page.clock.runFor(550);
  await ready(page);
  await expect(page.getByTestId('summary-score')).toContainText(`${fixture.result.state.score}`);
  await page.clock.resume();
  await page.getByRole('button', { name: 'CONTINUE', exact: false }).click();
  await ready(page);
  for (const [slot, dieId] of fixture.result.state.diceInventory.roster.entries()) {
    const die = dieId === null ? null : fixture.result.state.diceInventory.instances[dieId];
    const card = page.getByTestId(`collection-slot-roster-${slot}`);
    await expect(card).toHaveAttribute('data-die-id', String(dieId));
    const rive = card.locator('.rive-die-visual');
    await expect(rive).toHaveAttribute('data-rive-initialized', 'true');
    expect(JSON.parse(await rive.getAttribute('data-rive-values') ?? '{}').initialFace).toBe(die!.value);
  }
});
