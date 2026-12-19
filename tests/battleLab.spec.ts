import { visiblePipCount } from './helpers/visiblePipCount';
import { test, expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const artifacts = 'artifacts/phase-5b3';
const open = async (page: Page, preset: string) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/battle-lab?preset=' + encodeURIComponent(preset));
  await expect(page.getByRole('heading', { name: 'Battle lab' })).toBeVisible();
};
test('alternates ordinary manual Hands and restores the same board after reload', async ({ page }) => {
  await open(page, 'Equal boards');
  await expect(page.getByText('Player’s turn')).toBeVisible();
  await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
  await expect(page.getByText('Opponent’s turn')).toBeVisible();
  const score = await page.getByRole('meter').getAttribute('aria-valuenow');
  expect(Number(score)).toBeGreaterThan(50);
  expect(Number(score)).toBeLessThan(100);
  await page.reload();
  await expect(page.getByText('Opponent’s turn')).toBeVisible();
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', score!);
  await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
  await expect(page.getByText('Player’s turn')).toBeVisible();
  await page.getByText('Inspect opponent board').click();
  await page
    .getByRole('region', { name: 'Opponent board' })
    .getByRole('button', { name: /Die 0 ·/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Opponent · Die 0' })).toBeVisible();
});
for (const width of [320, 390, 430, 768, 1280])
  test('solo lead, claim and reset at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 });
    await open(page, 'Early victory');
    await expect(page.getByText('FINISHED', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Claim Victory' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Play Sixes' }).click();
    await expect(page.getByRole('button', { name: 'Claim Victory' })).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await mkdir(artifacts + '/screenshots', { recursive: true });
    await page.screenshot({ path: artifacts + '/screenshots/lead-' + width + '.png', fullPage: true });
    await page.getByRole('button', { name: 'Claim Victory' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('VICTORY', { exact: true })).toBeVisible();
    await page.getByText('Development controls', { exact: true }).click();
    await page.getByLabel('Dice display').selectOption('numerals');
    await page.getByRole('button', { name: 'Reset battle' }).click();
    await expect(page.getByRole('button', { name: 'Play Sixes' })).toBeEnabled();
  });
test('recovery decline settles defeat, the tie favors the player, and Escape Rope returns to Camp', async ({
  page,
}) => {
  await open(page, 'Recovery and exhaustion');
  await page.getByRole('button', { name: 'Decline recovery' }).click();
  await expect(page.getByText('DEFEAT', { exact: true })).toBeVisible();
  await expect(page.getByText(/Lives 3 → 2/)).toBeVisible();
  await page.getByLabel('Scenario', { exact: true }).selectOption('Exact tie');
  await expect(page.getByText('VICTORY', { exact: true })).toBeVisible();
  await page.getByLabel('Scenario', { exact: true }).selectOption('Escape Rope');
  await page.getByRole('button', { name: 'Escape Rope' }).click();
  await expect(page.getByText('ESCAPE', { exact: true })).toBeVisible();
  await expect(page.getByText(/Continue to Camp. Lives 3 → 3/)).toBeVisible();
  await page.reload();
  await expect(page.getByText('ESCAPE', { exact: true })).toBeVisible();
});
test('records a complete lead change through the real interface', async ({ browser, baseURL }) => {
  await mkdir(artifacts + '/recordings', { recursive: true });
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 768, height: 800 },
    recordVideo: { dir: artifacts + '/recordings' },
  });
  try {
    const page = await context.newPage();
    await open(page, 'Player comeback');
    await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '30');
    await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
    await page.getByRole('button', { name: 'Claim Victory' }).click();
    await expect(page.getByText('VICTORY', { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('plays a Curtain Call during preparation and retains the manual turn', async ({ page }) => {
  await open(page, 'Free Play chain');
  const human = page.getByRole('region', { name: 'Player board', exact: true });
  const peer = page.getByRole('region', { name: 'Opponent board', exact: true });
  const peerFaces = await peer.locator('[data-die-id] .die').allTextContents();
  await human.locator('[data-die-id="0"] .die').click();
  await page.getByRole('button', { name: 'Reroll selected' }).click();
  await expect(page.getByText('Turn 1', { exact: true })).toBeVisible();
  expect(Number(await page.getByRole('meter').getAttribute('aria-valuenow'))).toBeGreaterThan(50);
  expect(await peer.locator('[data-die-id] .die').allTextContents()).toEqual(peerFaces);
  await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
  await expect(page.getByText('Opponent’s turn')).toBeVisible();
});
test('lands the two opening throws and starts with no playback on restoration', async ({ page }) => {
  await page.goto('/battle-lab?preset=Equal%20boards');
  await expect(page.getByRole('button', { name: 'Play Chance', exact: true })).toBeEnabled();
  for (const board of ['Player board', 'Opponent board']) {
    await expect(page.getByRole('region', { name: board, exact: true }).locator('canvas')).toHaveCount(5);
  }
  await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
  await page.reload();
  await expect(page.getByText('Opponent’s turn')).toBeVisible();
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
});

test('renders both physical Die zeros independently in Pips and Numbers', async ({ page }) => {
  await open(page, 'Early victory');
  const die = (owner: string) =>
    page.getByRole('region', { name: owner + ' board', exact: true }).locator('[data-die-id="0"]');
  await expect.poll(() => visiblePipCount(die('Player'))).toBe(6);
  await expect.poll(() => visiblePipCount(die('Opponent'))).toBe(1);
  const painted = async (owner: string) =>
    die(owner)
      .locator('canvas')
      .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const before = await painted('Player');
  await page.getByText('Development controls', { exact: true }).click();
  await page.getByLabel('Dice display').selectOption('numerals');
  await expect.poll(() => painted('Player')).not.toBe(before);
  await expect
    .poll(
      async () =>
        JSON.parse(
          (await die('Player').locator('[data-rive-applied-values]').getAttribute('data-rive-applied-values'))!,
        ).showNumbers,
    )
    .toBe(true);
  await page.getByLabel('Dice display').selectOption('pips');
  await page.getByRole('button', { name: 'Play Sixes' }).click();
  await expect.poll(() => visiblePipCount(die('Player'))).toBe(6);
  await expect.poll(() => visiblePipCount(die('Opponent'))).toBe(1);
});
