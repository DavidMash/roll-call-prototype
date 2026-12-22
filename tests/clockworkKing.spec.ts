import { expect, test } from '@playwright/test';
import { installRunState, enterRun, readRunState } from './uiHelpers';
import { newRun, dispatch } from '../src/game/engine';
import { fixtureAction } from '../src/dev/characters/questFixtures';
test('Free Play through Camp opens the Clockwork King and persists human Pendulum turns', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let run = newRun('clock-22', undefined, {rulesRevision:18}).state;
  for (let i = 0; i < 110; i++) {
    const a = fixtureAction(run)!;
    if (run.round === 5 && a.type === 'NEXT_ROUND') break;
    run = dispatch(run, a).state;
  }
  await installRunState(page, run);
  await page.goto(page.url()+'&legacyClockwork');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await expect(page.getByTestId('run-map-transition')).toHaveAttribute('data-destination','boss:6');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  const status = page.locator('.king-pendulum');
  await expect(status).toContainText('RIGHT REQUESTED');
  await expect(page.locator('.duel-names')).toContainText(/clockwork king/i);
  const play = async (hand: string) => {
    await page.locator('.human [data-testid=scorecard-row-' + hand + ']').click();
    const button = page.locator('.human .play-action');
    if (hand === 'sixes') {
      await expect(button).toContainText('3 PTS');
      await expect(status).toContainText('RIGHT REQUESTED');
    }
    await button.click();
  };
  await play('sixes');
  await expect.poll(async () => (await readRunState(page))?.battleJournal?.flight?.sequence).toBe(2);
  await page.reload();
  await enterRun(page);
  await expect(status).toContainText('RIGHT REQUESTED');
  await play('pair');
  await expect(status).toContainText('LEFT REQUESTED');
  for (const hand of ['smallStraight', 'threeKind', 'ones', 'twos']) await play(hand);
  await page.getByRole('button', { name: 'CONTINUE', exact: true }).click();
  await expect(status).toHaveCount(0);
  await expect.poll(async () => (await readRunState(page))?.phase).toBe('roundSummary');
  expect(errors).toEqual([]);
});
