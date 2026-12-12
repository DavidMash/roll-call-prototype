import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { HANDS } from '../src/game/hands';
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
      await expect(page.getByTestId('play-action')).toBeEnabled();
    } else await expect(page.getByTestId('play-action')).toBeDisabled();
    await die(page, added).click();
    if (hand === 'pair') await handButton.click();
    await expect(handButton).toHaveAttribute('aria-pressed', 'true');
    await expect(die(page, removed)).toHaveAttribute('aria-pressed', 'false');
    for (const id of action.dieIds) await expect(die(page, id)).toHaveAttribute('aria-pressed', 'true');
    const score = handScore(game.dice, hand, action.dieIds);
    expect(score.multiplier).toBe(2);
    await expect(page.getByTestId('play-action').locator('.play-equation')).toHaveText(
      `${score.pips} PIPS × ${score.multiplier} MULT = ${score.score.toLocaleString('en-US')}`,
    );
    await expect(page.getByTestId('round-score-progress')).toHaveText(`0 / ${game.target}`);
    await page.getByTestId('play-action').click();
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
  await setPlaybackSpeed(page, 'SEQUENCED');
  // Record visible beats at DOM updates. Sampling sleeps can miss the score in flight.
  const beats = await page.evaluateHandle(() => {
    const frames: { beat: string; score: string }[] = [];
    const observer = new MutationObserver(() => {
      const record = (beat: string, score: string | null | undefined) => {
        if (!frames.some(frame => frame.beat === beat)) frames.push({ beat, score: score ?? '' });
      };
      const award = document.querySelector('[data-testid="hand-final-score"]');
      if (award && document.querySelector('.die.rolling')) record('settle', award.textContent);
      if (document.querySelector('.score-flight')) record('flight', '');
      if (document.querySelector('[data-outcome="win"]'))
        record('clear', document.querySelector('[data-testid="round-score-progress"]')?.textContent);
      if (document.querySelector('[data-testid="round-summary"]')) { record('summary', ''); observer.disconnect(); }
    });
    observer.observe(document.querySelector('main')!.parentElement!, { subtree: true, childList: true, attributes: true, characterData: true });
    return frames;
  });
  await page.getByTestId('play-action').click();
  await expect(page.getByTestId('round-summary')).toBeVisible({ timeout: 20_000 });
  const frames = await beats.jsonValue();
  expect(frames.map(frame => frame.beat)).toEqual(['settle', 'flight', 'clear', 'summary']);
  const award = fixture.result.events.find(event => event.type === 'HAND_SCORE_FINALIZED')!;
  expect(frames[0].score).toContain('+' + award.amount);
  expect(frames[2].score).toContain(fixture.result.state.score.toLocaleString('en-US'));
  await expect(page.getByTestId('summary-score')).toContainText(String(fixture.result.state.score));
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
