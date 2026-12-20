import { expectPaintedTray } from './helpers/paintedTray';
import { test, expect, type Page } from '@playwright/test';

async function inspect(page: Page) {
  const summary = page.getByLabel('Battle save diagnostics');
  await summary.click();
  await page.getByText('Inspect replay', { exact: true }).click();
  const data = page.locator('details div').filter({ hasText: '"bytes":' }).last();
  await expect(data).toBeVisible();
  const result = JSON.parse(await data.innerText());
  await summary.click();
  const { writeMs, exportMs, replayMs, ...state } = result;
  console.log('IndexedDB', state.bytes, writeMs, exportMs, replayMs);
  return state;
}
for (const [name, actor, sequence, ap, last] of [
  ['formation', 'opponent', 2, 1, 'DEPLOY_TANK'],
  ['hunterAP', 'opponent', 1, 1, 'PLAY'],
  ['reroll', 'human', 1, 1, 'MANUAL_REROLL'],
  ['npc', 'opponent', 0, 2, undefined],
  ['afterFlurry', 'human', 1, 6, 'PLAY'],
  ['stand', 'human', 1, 12, 'PLAY'],
  ['counter', 'opponent', 3, 2, 'PLAY'],
  ['huge', 'human', 1, 12, 'PLAY'],
  ['pelt', 'human', 1, 0, 'PLAY'],
] as const)
  test('resume committed ' + name, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/battle-integration?case=' + name + '&pause&speed=Instant');
    const prior = await inspect(page);
    expect(prior).toMatchObject({ actor, sequence, ap: { remaining: ap } });
    expect(prior.last.command?.action.type).toBe(last);
    await page.reload();
    expect(await inspect(page)).toEqual(prior);
    await expect(page.locator('.duel-board.' + actor + ' canvas').first()).toBeVisible();
    await expectPaintedTray(page);
    await expect(page.locator('.ap-flight,[data-rive-opening-phase],.duel[data-frame]')).toHaveCount(0);
    if (name === 'pelt') {
      await page.getByRole('button', { name: 'DECIDE' }).click();
      await page.getByRole('button', { name: 'Sell Playbook for Pelt' }).click();
      await page.reload();
      expect((await inspect(page)).last.command.action.type).toBe('RESOLVE_PELT');
    }
  });
test('reload during action playback and after acknowledgment', async ({ page }) => {
  await page.goto('/battle-integration?case=chapter&speed=Standard');
  await page.getByText('Enter battle').click();
  await page.locator('.human [data-testid=scorecard-row-chance]').click();
  await page.locator('.human .go').click();
  await page.reload();
  await page.locator('.outcome-continue').click();
  await page.reload();
  await expect(page.getByTestId('receipt')).toContainText('Attempt 1');
  await page
    .getByText(/CONTINUE/i)
    .first()
    .click();
  await page.getByRole('button', { name: 'Leave Camp' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Skip dialogue' }).click();
  await expect(page.getByTestId('inferno-meter-screen')).toBeVisible();
  expect((await inspect(page)).receipts).toHaveLength(1);
});
test('restored result acknowledgment cannot pay again', async ({ page }) => {
  await page.goto('/battle-integration?case=settled');
  const result = await inspect(page);
  await page.reload();
  await page.locator('.outcome-continue').click();
  await expect(page.getByTestId('receipt')).toBeVisible();
  const ack = await inspect(page);
  expect(ack.receipts).toEqual(result.receipts);
  expect(ack.ordinal).toBe(result.ordinal + 1);
});

test('write interruption before IndexedDB publication and stale tab conflict', async ({ page, context }) => {
  const path = '/battle-integration?case=human&speed=Instant';
  await page.goto(path);
  await page.getByText('Enter battle').click();
  const start = await inspect(page);
  const stale = await context.newPage();
  await stale.goto(path);
  expect(await inspect(stale)).toEqual(start);
  const play = async (p: Page) => {
    await p.locator('.human [data-testid=scorecard-row-chance]').click();
    await p.locator('.human .go').click();
  };
  // Simulate the tab losing its storage connection after the synchronous command write.
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      if (args[1] === 'readwrite') throw Error('simulated storage interruption');
      return original.apply(this, args);
    };
  });
  await play(page);
  await expect(page.getByText(/simulated storage interruption/)).toBeVisible();
  await page.reload();
  const recovered = await inspect(page);
  expect(recovered.sequence).toBe(1);
  expect(recovered.ap).toMatchObject({ spent: 1, earned: 1 });
  await play(stale);
  await expect(stale.getByText(/Reload to check/)).toBeVisible();
  await stale.reload();
  expect(await inspect(stale)).toEqual(recovered);
});
