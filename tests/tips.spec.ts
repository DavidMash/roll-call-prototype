import { expect, test, type Browser, type Page } from '@playwright/test';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { TIPS_PROGRESS_STORAGE_KEY } from '../src/tips/persistence';
import { openGameMenu, readRunState } from './uiHelpers';

async function enterFreshRound(page: Page) {
  await page.goto('/?speed=instant');
  await expect(page.getByText(/Tutorial/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await page.getByTestId('chapter-splash').click();
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0);
  const map = page.getByTestId('run-map-transition');
  await expect(map).toBeVisible();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(map).toHaveCount(0);
  await expect(page.getByTestId('tip-card')).toBeVisible({ timeout: 5_000 });
}

interface BrowserRect { x: number; y: number; width: number; height: number }

function rectanglesOverlap(left: BrowserRect, right: BrowserRect) {
  return left.x < right.x + right.width && left.x + left.width > right.x
    && left.y < right.y + right.height && left.y + left.height > right.y;
}

test('fresh runs show the nonmodal opening sequence and shared Tips control', async ({ page }) => {
  await enterFreshRound(page);
  const card = page.getByTestId('tip-card');
  await expect(card).toContainText('WELCOME TO ROLL CALL');
  await expect(page.getByTestId('tips-layer')).toHaveCSS('pointer-events', 'none');
  await expect(card).toHaveCSS('pointer-events', 'none');
  await expect(card.getByRole('button', { name: 'GOT IT', exact: true })).toHaveCSS('pointer-events', 'auto');

  await card.getByRole('button', { name: 'GOT IT', exact: true }).click();
  await expect(card).toContainText('ROUND GOAL');
  await expect(page.getByTestId('tip-highlight')).toBeVisible();

  await card.getByRole('button', { name: 'GOT IT', exact: true }).click();
  await expect(card).toContainText('PLAY A HAND');

  const cardToggle = card.getByRole('switch', { name: 'Tips', exact: true });
  await cardToggle.focus();
  await page.keyboard.press('Space');
  await expect(card).toHaveCount(0);

  const menu = await openGameMenu(page);
  await expect(menu.getByRole('switch', { name: 'Tips', exact: true })).not.toBeChecked();
  await menu.getByRole('switch', { name: 'Tips', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});

test('an unread opening resumes on reload and acknowledgment persists across replacement', async ({ page }) => {
  await enterFreshRound(page);
  await expect(page.getByTestId('tip-card')).toContainText('WELCOME TO ROLL CALL');
  await page.reload();
  await page.getByRole('button', { name: /^Continue Free Play, (?:Chapter [0-9,]+ )?Round / }).click();
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0, { timeout: 5_000 });
  const map = page.getByTestId('run-map-transition');
  if (await map.isVisible().catch(() => false))
    await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('tip-card')).toContainText('WELCOME TO ROLL CALL');
  await page.getByRole('button', { name: 'GOT IT' }).click();

  const menu = await openGameMenu(page);
  await menu.getByRole('button', { name: 'Return to main menu' }).click();
  await page.getByRole('button', { name: 'NEW FREE PLAY' }).click();
  await page.getByRole('button', { name: 'START FREE PLAY' }).click();
  await page.getByTestId('chapter-splash').click();
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0);
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('tip-card')).not.toContainText('WELCOME TO ROLL CALL');
});

test('a fresh run continues with Round Goal when Welcome was already seen', async ({ page }) => {
  await page.addInitScript(({ key }) => localStorage.setItem(key,
    JSON.stringify({ version: 2, seen: ['welcome@1'] })), { key: TIPS_PROGRESS_STORAGE_KEY });
  await enterFreshRound(page);
  await expect(page.getByTestId('tip-card')).toContainText('ROUND GOAL');
  await expect(page.getByTestId('tip-card')).not.toContainText('WELCOME TO ROLL CALL');
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`Round Goal tip leaves the goal number visible at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await enterFreshRound(page);
    const card = page.getByTestId('tip-card');
    await card.getByRole('button', { name: 'GOT IT', exact: true }).click();
    await expect(card).toContainText('ROUND GOAL');

    const [cardBox, goalBox, highlightBox] = await Promise.all([
      card.boundingBox(),
      page.getByTestId('round-score-progress').boundingBox(),
      page.getByTestId('tip-highlight').boundingBox(),
    ]);
    expect(cardBox).not.toBeNull();
    expect(goalBox).not.toBeNull();
    expect(highlightBox).not.toBeNull();
    expect(rectanglesOverlap(cardBox!, goalBox!)).toBe(false);
    expect(highlightBox!.x).toBeCloseTo(goalBox!.x - 5, 0);
    expect(highlightBox!.y).toBeCloseTo(goalBox!.y - 5, 0);
    expect(highlightBox!.width).toBeCloseTo(goalBox!.width + 10, 0);
    expect(highlightBox!.height).toBeCloseTo(goalBox!.height + 10, 0);
  });
}

test('Tips preference persists and can be changed in Settings without starting an opening', async ({ page }) => {
  await enterFreshRound(page);
  const menu = await openGameMenu(page);
  const toggle = menu.getByRole('switch', { name: 'Tips', exact: true });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await page.reload();
  await page.getByRole('button', { name: /^Continue Free Play, (?:Chapter [0-9,]+ )?Round / }).click();
  const reopened = await openGameMenu(page);
  await expect(reopened.getByRole('switch', { name: 'Tips', exact: true })).not.toBeChecked();
});

test('acting before the opening guidance skips ahead to frozen scoring and Used-hand guidance', async ({ page }) => {
  await enterFreshRound(page);
  const playable = page.locator('.scorecard-row[data-state="playable"]').first();
  await playable.click();
  await page.getByTestId('play-action').click();

  const card = page.getByTestId('tip-card');
  await expect(card).toContainText('READ THE SCORE', { timeout: 10_000 });
  await expect(card).toContainText(/\d+ PIPS × [\d.]+ MULT/);
  await expect(card).toContainText('used until the next refresh or Round');
  await expect(card).toContainText('press REROLL');
  await card.getByRole('button', { name: 'GOT IT', exact: true }).click();
  await expect(card).toHaveCount(0);
});

test('the mobile tip card leaves the gameplay action dock usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterFreshRound(page);
  const card = page.getByTestId('tip-card');
  const play = page.getByTestId('play-action');
  const [cardBox, playBox] = await Promise.all([card.boundingBox(), play.boundingBox()]);
  expect(cardBox).not.toBeNull();
  expect(playBox).not.toBeNull();
  expect(cardBox!.y + cardBox!.height).toBeLessThan(playBox!.y);
  await expect(play).toBeVisible();
});

test('a fresh Scenario uses the same opening Tips sequence', async ({ page }) => {
  await page.goto('/?speed=instant');
  await page.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
  await page.getByRole('button', { name: 'View Extra Die! Scenario', exact: true }).click();
  await page.getByRole('button', { name: 'Start Extra Die!', exact: true }).click();
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0, { timeout: 5_000 });
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('tip-card')).toContainText('WELCOME TO ROLL CALL');
});

async function playFirstHand(browser: Browser, tipsEnabled: boolean) {
  const context = await browser.newContext();
  await context.addInitScript(({ key, value }) => localStorage.setItem(key, value),
    { key: TIPS_ENABLED_STORAGE_KEY, value: String(tipsEnabled) });
  const page = await context.newPage();
  await page.goto('/?seed=tips-determinism&speed=instant');
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await page.getByTestId('chapter-splash').click();
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0);
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('.scorecard-row[data-state="playable"]').first().click();
  await page.getByTestId('play-action').click();
  await expect.poll(async () => (await readRunState(page))?.nextActionId).toBe(1);
  const settled = (await readRunState(page))!;
  await expect(page.getByTestId('round-score-progress')).toHaveText(
    `${settled.score} / ${settled.target}`, { timeout: 10_000 });
  const projection = {
    score: await page.getByTestId('round-score-progress').textContent(),
    gold: await page.getByTestId('stat-gold').getAttribute('aria-label'),
    temper: await page.getByTestId('stat-temper').getAttribute('aria-label'),
    lives: await page.getByTestId('stat-lives').getAttribute('aria-label'),
    rerolls: await page.getByTestId('manual-reroll').getAttribute('aria-label'),
    consumed: await page.locator('.scorecard-row[data-state="used"]').evaluateAll(rows => rows.map(row => row.getAttribute('aria-label'))),
    dice: await page.locator('.die-selection-target').evaluateAll(dice => dice.map(die => die.getAttribute('aria-label'))),
  };
  await context.close();
  return projection;
}

test('Tips on and off produce identical gameplay for the same seed and action', async ({ browser }) => {
  expect(await playFirstHand(browser, true)).toEqual(await playFirstHand(browser, false));
});
