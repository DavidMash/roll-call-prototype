import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-5b4d';
for (const [i, width] of [320, 390, 430, 768, 1280].entries())
  test('Upgrade projections and Deal cards ' + width, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({
      baseURL,
      hasTouch: true,
      reducedMotion: 'reduce',
      viewport: { width, height: 790 },
    });
    try {
      const p = await ctx.newPage();
      await p.goto('/battle-lab?build=pair&rewards=1&q=2');
      await expect(p.locator('.upgrade-cards')).toContainText('QUICKEN II → III');
      await expect(p.locator('.upgrade-cards')).toContainText('×0.25 → ×0.125');
      await p.screenshot({ path: root + '/screenshots/deals-' + width + '.png', fullPage: true });
      await p.getByLabel('Quicken', { exact: true }).selectOption(String(i + 1));
      await p.getByLabel('Flurry', { exact: true }).check();
      await p.getByRole('button', { name: 'Apply & restart' }).tap();
      await expect(p.getByText(i + 2 + ' / ' + (i + 2) + ' AP', { exact: true })).toBeVisible();
      const pair = p.getByRole('button', { name: 'Play Pair', exact: true });
      await expect(pair.locator('.upgrade-score')).toHaveCSS(
        'color',
        await pair.evaluate((el) => getComputedStyle(el).color),
      );
      const points = [12, 6, 3, 1, 1][i];
      await expect(pair).toContainText('→ ' + points + ' projected');
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await pair.tap();
      await expect(p.locator('.battle-scores strong').last()).toHaveText(String(points));
      await expect(p.locator('.upgrade-live')).toContainText(i ? 'triggered' : 'available');
      await p.reload();
      await expect(p.locator('.upgrade-live')).toContainText(i ? 'triggered' : 'available');
      await expect(p.getByText(i + 1 + Number(i > 0) + ' / ' + (i + 2) + ' AP', { exact: true })).toBeVisible();
      await p.screenshot({ path: root + '/screenshots/flurry-' + width + '.png', fullPage: true });
    } finally {
      await ctx.close();
    }
  });
test('Flurry on the last AP, exact boundary, recovery and counterattack', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const play = (hand: string) => p.getByRole('button', { name: 'Play ' + hand, exact: true }).press('Enter');
  for (const zone of [60, 61]) {
    await p.goto('/battle-lab?build=boundary&flurry=1&zone=' + zone);
    await play('Chance');
    await expect(p.getByText((zone === 60 ? 'Opponent' : 'Player') + '’s turn', { exact: true })).toBeVisible();
  }
  for (const build of ['rescue', 'counter', 'stand']) {
    await p.goto('/battle-lab?build=' + build + '&flurry=1&q=' + (build === 'stand' ? 5 : 0));
    await play('Chance');
    await expect(p.getByText(/Player · LAST STAND/)).toBeVisible();
    if (build === 'stand') {
      await play('Chance');
      await p.reload();
      await expect(p.getByText('12 / 12 AP', { exact: true })).toBeVisible();
      await expect(p.locator('.upgrade-live')).toContainText('triggered');
      await p.screenshot({ path: root + '/screenshots/adrenaline.png', fullPage: true });
      for (let i = 0; i < 12; i++) await play('Chance');
    } else {
      await play('Ones');
      await play('Twos');
      await play('Chance');
    }
    await expect(p.getByText('Opponent’s turn', { exact: true })).toBeVisible();
    await expect(p.getByText(/Opponent · LAST STAND/)).toHaveCount(build === 'counter' ? 1 : 0);
  }
});
test('Rogue preview against Hunter and Enforcer', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({
    baseURL,
    recordVideo: { dir: root + '/recordings' },
    viewport: { width: 1080, height: 900 },
  });
  const p = await ctx.newPage();
  try {
    for (const character of ['Hunter', 'Enforcer']) {
      await p.goto('/battle-lab?character=' + character + '&level=10&build=rogue&q=5&flurry=1&zone=6400');
      await expect(p.locator('.combat-identity')).toContainText(character);
      for (let n = 0; n < 3; n++) {
        const hand = p.getByRole('button', { name: /^Play (Ones|Twos|Threes|Fours|Fives|Sixes)$/ }).first();
        await hand.click();
        await expect(p.locator('.battle-score')).toHaveAttribute('aria-busy', 'false');
      }
      await expect(p.locator('.upgrade-live')).toContainText('triggered');
      await p.screenshot({ path: root + '/screenshots/rogue-' + character + '.png', fullPage: true });
    }
  } finally {
    await ctx.close();
    await p.video()!.saveAs(root + '/recordings/rogue.webm');
  }
});

test('upgrade refunds and saved battle state agree at each playback speed', async ({ page }) => {
  const snapshots = [];
  for (const speed of ['Standard', 'Accelerated', 'Instant']) {
    await page.goto('/battle-lab?build=pair&q=3&flurry=1&speedCase=' + speed);
    await page.getByLabel('Opponent controller').selectOption('Police');
    await page.getByLabel('NPC playback').selectOption(speed);
    await page.getByRole('button', { name: 'Play Pair', exact: true }).click();
    await expect(page.locator('.battle-score')).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('.upgrade-live')).toContainText('triggered');
    snapshots.push(
      await page.evaluate(() => JSON.parse(sessionStorage.getItem('roll-call.dev.battle-lab.v1')!).snapshot),
    );
  }
  expect(snapshots[1]).toEqual(snapshots[0]);
  expect(snapshots[2]).toEqual(snapshots[0]);
});
