import { expect, test } from '@playwright/test';
import { enterRun, readRunState } from './uiHelpers';
const dir = 'artifacts/phase-6c/cartel/';
test('free play uses the development campaign', async ({ page }) => {
  await page.goto('/?seed=dispatch-147&speed=instant');
  await enterRun(page);
  await expect.poll(async () => (await readRunState(page))?.rulesRevision).toBe(34);
});
test('Cartel, patrol and debt review', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: dir + 'recordings', size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const shot = async (name: string) => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: dir + 'screenshots/' + name + '.png', fullPage: true });
  };
  try {
    await page.goto('/contraband?size=3');
    await button('Continue · Skip dialogue').click();
    await expect(button('Accept Quest')).toBeEnabled();
    await shot('proposal');
    await button('Accept Quest').click();
    await expect(page.getByText(/active · Round/)).toBeVisible();
    await page.goto('/contraband?scene=police');
    await button('Surrender').click();
    await shot('surrender');
    await button('Confirm surrender').click();
    await expect(page.getByText(/unsuccessful · Round/)).toBeVisible();
    await page.goto('/contraband?scene=extra');
    await button('Review delivery').click();
    await button('Restore snapshot').click();
    await expect(page.getByText(/30 Gold/)).toBeVisible();
    await shot('delivery');
    await button('Confirm delivery').click();
    await expect(page.getByText(/rewards · Round/)).toBeVisible();
    await page.goto('/contraband?scene=delivery');
    await button('Refuse delivery').click();
    await button('Confirm refusal').click();
    await expect(page.locator('.encounter-intro q')).toHaveText('We had an agreement.');
    await expect(page.getByText('comes to collect.', {exact:true})).toBeVisible();
    await shot('debt');
    expect(errors).toEqual([]);
  } finally {
    await context.close();
    await page.video()!.saveAs(dir + 'recordings/transactions.webm');
    await page.video()!.delete();
  }
});
test('Attack through the interception', async ({ page }) => {
  await page.goto('/contraband?scene=win');
  await page.getByRole('button', { name: 'Attack', exact: true }).click();
  await expect(page.locator('.duel-names')).toContainText(/POLICE/i);
  await page.waitForTimeout(700);
  await page.screenshot({ path: dir + 'screenshots/police.png' });
});

test('saved Free Play patrol resumes a real battle after reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const load = (url: string) => import(url);
    const { cartelFixture } = await load('/src/dev/cartelFixture.ts');
    const { browserRunRepository } = await load('/src/game/runRepository.ts');
    const { fixtureChunks } = await load('/src/dev/battleRecovery.ts');
    const { sessionForState } = await load('/src/game/ledger.ts');
    const s = cartelFixture('police');
    await browserRunRepository().commit('normal', sessionForState(s), fixtureChunks(s));
  });
  await page.goto('/?seed=dispatch-25&speed=instant');
  await enterRun(page);
  await page.getByRole('button', { name: 'Attack', exact: true }).click({ timeout: 6000 });
  await expect.poll(async () => (await readRunState(page))?.battleJournal?.pending?.source).toBe('police');
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('scorecard-row-chance').first()).toBeVisible({ timeout: 9000 });
  expect((await readRunState(page))?.battleJournal?.pending?.terms?.goalRound).toBe(25);
});
