import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-5b4b';
for (const width of [320, 390, 430, 768, 1280])
  test('Pressure, restoration and counterattack ' + width, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({
      baseURL,
      viewport: { width, height: 760 },
      hasTouch: true,
      reducedMotion: 'reduce',
      recordVideo: width === 768 ? { dir: root + '/recordings' } : undefined,
    });
    const page = await ctx.newPage();
    try {
      await page.goto('/battle-lab?preset=Counterattack');
      const play = page.getByRole('button', { name: 'Play Chance', exact: true });
      await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '50');
      await play.tap();
      await expect(page.getByText(/Opponent · LAST STAND/)).toBeVisible();
      await expect(page.getByText('2 / 2 AP', { exact: true })).toBeVisible();
      await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '100');
      await page.reload();
      await expect(page.getByText(/1 PTS TO SURVIVE/)).toBeVisible();
      await page.getByRole('button', { name: 'Play Sixes' }).press('Enter');
      await expect(page.getByText(/Recovered ·/)).toBeVisible();
      await expect(page.getByText('1 / 2 AP', { exact: true })).toBeVisible();
      await play.click();
      await expect(page.getByText(/Player · LAST STAND/)).toBeVisible();
      await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '0');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: root + '/screenshots/counter-' + width + '.png', fullPage: true });
      await page.getByRole('button', { name: 'Play Sixes' }).click();
      await expect(page.getByText('VICTORY', { exact: true })).toBeVisible();
    } finally {
      await ctx.close();
      if (page.video()) await page.video()!.saveAs(root + '/recordings/counter.webm');
    }
  });
test('NPC group release, Knockout and Escape', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, recordVideo: { dir: root + '/recordings' } });
  const page = await ctx.newPage();
  try {
    await page.goto('/battle-lab?preset=Keep%20Fives&npc=Enforcer');
    await expect(page.getByText('Player’s turn')).toBeVisible({ timeout: 15000 });
    await page.getByText(/^Decision inspector/).click();
    await page.getByText(/^#1 · Reroll unmatched/).click();
    await expect(page.locator('.npc-controls details[open] > pre').first()).toContainText(
      /"dieIds":\s*\[\s*0,\s*1,\s*3\s*\]/,
    );
    const report = JSON.parse(await page.locator('.npc-controls details[open] > pre').first().innerText());
    expect(report).toMatchObject({ apBefore: 2, apAfter: 1, apCost: 1, rerollCost: 3 });
    await page.goto('/battle-lab?preset=Group%20reroll&npc=Police');
    await expect(page.getByText('Player’s turn')).toBeVisible({ timeout: 15000 });
    await page.getByText(/^Decision inspector/).click();
    await page.getByText(/^#1 · Release multiple/).click();
    await expect(page.locator('.npc-controls details[open] > pre').first()).toContainText(
      /"dieIds":\s*\[\s*0,\s*1\s*\]/,
    );
    await page.screenshot({ path: root + '/screenshots/group.png', fullPage: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/battle-lab?preset=Exact%20boundary&npc=Police');
    await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
    await expect(page.getByText(/KNOCKOUT/)).toBeVisible();
    await page.goto('/battle-lab?preset=Escape%20pressure');
    await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
    await expect(page.getByText(/Player · LAST STAND/)).toBeVisible();
    await page.getByRole('button', { name: 'Escape Rope' }).click();
    await expect(page.getByText('ESCAPE', { exact: true })).toBeVisible();
  } finally {
    await ctx.close();
    await page.video()!.saveAs(root + '/recordings/group.webm');
  }
});
