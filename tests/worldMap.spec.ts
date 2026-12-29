import { expect, test } from '@playwright/test';
import { enterRun, readRunState } from './uiHelpers';
import { KINGDOM_IDS } from '../src/game/kingdoms';
const root = 'artifacts/phase-5d/';
const shots = root + 'screenshots/';
test('seven landscapes, six stops and progressive travel', async ({ page }) => {
  test.setTimeout(75000);
  for (const [i, id] of KINGDOM_IDS.entries()) {
    const [width, height] = [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1280, 800],
      [430, 932],
      [1440, 900],
      [375, 667],
    ][i];
    await page.setViewportSize({ width, height });
    const step = [1, 4, 3, 6, 5, 6, 4][i];
    await page.goto('/map-lab?kingdom=' + id + '&round=' + step + '&seed=trail-' + i);
    const track = page.getByTestId('run-map-track');
    await expect(track.locator('.atlas-stop')).toHaveCount(6);
    await expect(track.locator('[data-segment]')).toHaveCount(step - 1);
    await expect(page.getByText(/Clearance passed/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.waitForTimeout(1480);
    await track.screenshot({ path: shots + id + '.png' });
  }
  await page.getByLabel('Reveal future paths').check();
  await expect(page.locator('[data-segment]')).toHaveCount(5);
  await page.getByLabel('Show grid').check();
  await page.getByLabel('Chapter').fill('1');
  await expect(page.locator('[data-damage]')).toHaveCount(0);
});
test('fresh development campaign, inspection, castle and rewind', async ({ page }) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?seed=clock-22&speed=instant&legacyCampaign=20');
  await enterRun(page);
  await page.getByTestId('chapter-splash').click();
  const track = page.getByTestId('run-map-track');
  await expect(track.locator('.atlas-stop')).toHaveCount(6);
  const positions = () =>
    track.locator('.atlas-stop').evaluateAll((all) => all.map((n) => n.getAttribute('style')));
  const first = await positions();
  await page.waitForTimeout(480);
  await page.screenshot({ path: shots + 'fresh.png' });
  await track.locator('.trial').click();
  await expect(page.getByRole('dialog')).toContainText('Pendulum');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
  expect((await readRunState(page))?.rulesRevision).toBe(20);
  // Resolve ordinary Hands from the saved opening and park at the last Camp.
  const camp = async (device: boolean) =>
    page.evaluate(async (device) => {
      const load = (url: string) => import(url);
      const { dispatch } = await load('/src/game/engine.ts');
      const { fixtureAction } = await load('/src/dev/characters/questFixtures.ts');
      const { browserRunRepository } = await load('/src/game/runRepository.ts');
      const { grantItem } = await load('/src/game/items.ts');
      const repo = browserRunRepository();
      let r = (await repo.load('normal')).session;
      const chunks = [];
      for (let i = 0; i < 130; i++) {
        const a = fixtureAction(r.state);
        if (r.state.round === 5 && a?.type === 'NEXT_ROUND') break;
        const result = dispatch(r.state, a);
        if (result.error) throw Error(result.error);
        chunks.push(result.ledgerChunk);
        r = result.session;
      }
      if (device) grantItem(r.state, 'timeMachine');
      await repo.commit('normal', r, chunks);
    }, device);
  await camp(true);
  await page.reload();
  await enterRun(page);
  await page.getByTestId('item-inventory-mobile').click();
  await page.getByRole('button', { name: 'Use Time Machine' }).click();
  await page.getByTestId('chapter-splash').click();
  await expect(track.locator('.atlas-stop')).toHaveCount(6);
  expect(await positions()).toEqual(first);
  await expect(track.locator('[data-segment],[data-damage]')).toHaveCount(0);
  await page.waitForTimeout(480);
  await page.screenshot({ path: shots + 'rewound.png' });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await camp(false);
  // Instant skips special arrival travel. Inspect the actual castle leg in Standard.
  await page.goto('/?seed=clock-22&speed=sequenced&legacyCampaign=20');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await expect(track.locator('[data-segment]')).toHaveCount(5);
  expect(await positions()).toEqual(first);
  await page.screenshot({ path: shots + 'castle.png' });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('trial-arrival')).toContainText('KING HORATIO', { timeout: 12000 });
  await page.getByRole('button', { name: 'Begin Battle' }).click();
  await expect(page.locator('.duel-names')).toContainText('KING HORATIO', { timeout: 15000 });
});
test('travel playback', async ({ browser, baseURL }) => {
  const dir = root + 'recordings';
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: 768, height: 1024 },
    recordVideo: { dir, size: { width: 768, height: 1024 } },
  });
  const p = await ctx.newPage();
  try {
    await p.goto('/map-lab?kingdom=feudal&seed=trail-5&round=1');
    await expect(p.getByTestId('run-map-track')).toBeVisible();
    for (let i = 1; i <= 5; i++) {
      await p.waitForTimeout(1650);
      await p.getByRole('button', { name: 'Next destination' }).click();
    }
    await p.waitForTimeout(1700);
  } finally {
    await ctx.close();
    await p.video()!.saveAs(dir + '/travel.webm');
    await p.video()!.delete();
  }
});

test('short viewport, reduced motion and keyboard inspection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=castle-44&legacyCampaign=22');
  await enterRun(page);
  const intro = page.getByTestId('chapter-splash');
  await intro.press('Space');
  const track = page.getByTestId('run-map-track');
  await expect(track.locator('.traveler')).toHaveCSS('display', 'none');
  await expect(track.locator('.atlas-stop')).toHaveCount(6);
  await expect(page.locator('.travel-inspect button').last()).toBeInViewport();
  await expect(page.locator('.map-continue-button')).toBeInViewport();
  await track.locator('.treasury').press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + 'short.png' });
  await page.getByRole('button', { name: 'Continue', exact: true }).press('Enter');
  await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
});

test('restored Chapter two Camp travels with committed local damage', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.evaluate(async () => {
    const load = (url: string) => import(url);
    const { newRun, dispatch } = await load('/src/game/engine.ts');
    const { Resolver } = await load('/src/game/effects.ts');
    const { fixtureAction } = await load('/src/dev/characters/questFixtures.ts');
    const { questCommand, currentQuest } = await load('/src/game/quests.ts');
    const { browserRunRepository } = await load('/src/game/runRepository.ts');
    // Prepared Chapter boundary, with actual scoring and Quest decisions.
    let r = newRun('road-10', undefined, { rulesRevision: 20 });
    r.state.round = 7;
    r.state.infernoMultiplier = 20n;
    new Resolver(r.state).startChapterRound();
    const chunks = [r.ledgerChunk];
    for (let n = 0; n < 26 && r.state.phase !== 'shop'; n++) {
      const q = currentQuest(r.state);
      const a = q
        ? questCommand(q, q.stage === 'encounter' ? 'SHOW_QUEST_OFFER' : 'DECLINE_QUEST')
        : fixtureAction(r.state);
      r = dispatch(r.state, a);
      if (r.error) throw Error(r.error);
      chunks.push(r.ledgerChunk);
    }
    await browserRunRepository().commit('normal', r.session, chunks);
  });
  await page.goto('/?seed=road-10');
  await enterRun(page);
  const { goToShopStage } = await import('./uiHelpers');
  await goToShopStage(page, 'flames');
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  const track = page.getByTestId('run-map-track');
  await expect(track.locator('[data-damage="3"]')).toHaveCount(1);
  await expect(track.locator('[data-segment]')).toHaveCount(1);
  const opacity = () =>
    track.locator('.traveling rect').evaluateAll((d) => d.map((x) => Number(getComputedStyle(x).opacity)));
  expect((await opacity()).at(-1)).toBe(0);
  await page.waitForTimeout(1380);
  expect((await opacity()).every((x) => x === 1)).toBe(true);
  await page.screenshot({ path: shots + 'after-camp.png' });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(track).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator('.travel-inspect button').last()).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator('.map-continue-button')).toBeInViewport();
  await expect(track.locator('[data-damage="3"]')).toHaveCount(1);
  await expect(track).toHaveCount(0);
});
