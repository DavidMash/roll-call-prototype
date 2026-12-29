import { test, expect } from '@playwright/test';

test.use({ video: 'on', hasTouch: true });
for (const name of [
  'chapter',
  'intercept',
  'interceptLoss',
  'interceptEscape',
  'additional',
  'retry',
  'fairy',
  'badDream',
  'caravan',
  'terminal',
  'hunter',
  'gold',
  'trialEscape',
]) {
  test('run battle ' + name, async ({ page }) => {
    const desktop = ['chapter', 'retry', 'additional', 'hunter'].includes(name);
    await page.setViewportSize(desktop ? { width: 1280, height: 800 } : { width: 390, height: 844 });
    const btn = (name: string | RegExp) =>
      page.getByRole('button', { name, exact: typeof name === 'string' });
    const playback = process.env.FILM_INTEGRATION ? '&speed=Standard&banner=1' : '&speed=Instant';
    await page.goto('/battle-integration?case=' + name + playback);
    await btn('Enter battle').tap();
    const escape = name.endsWith('Escape');
    if (escape || name === 'fairy') {
      await btn(/^Open item inventory/).click();
      await btn(escape ? 'Escape Rope' : 'Fairy in a Bottle').click();
    }
    const go = page.locator('.human .go');
    if (!escape) {
      await page.locator('.human [data-testid=scorecard-row-chance]').click();
      await go.click();
    }
    if (name === 'hunter') {
      await btn('DECIDE').click();
      await btn('Sell Playbook for Pelt').click();
    }
    const lost = ['interceptLoss', 'retry', 'fairy', 'badDream', 'caravan', 'terminal'].includes(name);
    if (lost) {
      for (let i = 0; i < (name === 'fairy' ? 1 : 2); i++) {
        await page.locator('.human .scorecard-row.playable:enabled').first().click();
        await go.click();
      }
    }
    const end = page.locator('.outcome-continue');
    await expect(end).toBeVisible({ timeout: process.env.FILM_INTEGRATION ? 45000 : 10000 });
    if (lost)
      await expect(page.locator('.finish-lives')).toContainText(
        name === 'terminal' ? 'GAME OVER' : name === 'badDream' ? 'Bad Dream' : '2 remaining',
      );
    await end.click();
    const receipt = page.getByTestId('receipt');
    await expect(receipt).toContainText((escape || lost || name === 'additional' ? 0 : 10) + ' Interest');
    if (name === 'chapter' || name === 'intercept') {
      await page
        .getByText(/CONTINUE/i)
        .first()
        .click();
      if (name === 'intercept') await btn(/CONTINUE TO CAMP/).click();
      await expect(btn('Leave Camp')).toBeVisible();
      if (name === 'chapter') {
        await btn('Leave Camp').click();
        await btn('Continue · Skip dialogue').click();
        await expect(page.getByTestId('inferno-meter-screen')).toBeVisible();
        await btn('Continue').first().click();
        await btn('SELECT FLAME').first().click();
        await btn('Not now').click();
        await btn('Next Chapter').click();
        await expect(page.getByTestId('chapter-splash')).toHaveAttribute('data-chapter', '2');
      }
    } else if (name === 'terminal')
      await expect(page.getByRole('heading', { name: 'Game Over' })).toBeVisible();
    else if (name === 'retry' || name === 'trialEscape') {
      await btn('Retry Final Trial').click();
      await expect(go).toBeVisible();
    } else if (name === 'badDream')
      await expect(page.locator('main[data-phase=shop]')).toHaveAttribute('data-round', '3');
    else if (name === 'caravan') await expect(page.getByTestId('wallet')).toContainText('failed');
    else if (name === 'interceptLoss' || name === 'interceptEscape') {
      if (escape) await btn('Leave Camp').click();
      await expect(page.locator('main[data-phase="round"]')).toHaveAttribute('data-round', '2');
    } else if (name === 'additional') await expect(page.getByTestId('wallet')).toContainText('125 Gold');
    else if (name === 'gold') await expect(page.getByTestId('wallet')).toContainText('168 Gold');
    else if (name === 'hunter') await expect(receipt).toContainText('roundSummary');
  });
}
