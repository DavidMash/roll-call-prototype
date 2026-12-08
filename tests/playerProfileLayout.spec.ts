import { expect, test } from '@playwright/test';
import { achievementRows, EMPTY_ACHIEVEMENT_PROGRESS } from '../server/achievementEvaluator';

for (const width of [1024, 320]) {
  test(`profile badges, secret rows and fixed scroll regions at ${width}px`, async ({ browser }) => {
    const mobile = width === 320;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 568 : 800 }, hasTouch: mobile });
    try {
      const earned = new Map([['score-1k', 100], ['daily-champion', 101], ['five-time-champion', 102]]);
      let pendingSecret = false;
      const owner = () => ({
        playerId: 'TESTPLAYER01', displayName: 'Taylor', earnedBadgeKeys: [...earned.keys()],
        avatar: { source: 'themed', themeKey: 'die-2', imageUrl: null },
        avatarOptions: { googleAvailable: false, googlePreviewUrl: null },
        pendingNotifications: pendingSecret ? [{ badgeKey: 'its-alive', createdAt: 103 }] : [],
        achievements: achievementRows({ ...EMPTY_ACHIEVEMENT_PROGRESS, dailyWins: 5 }, earned),
      });
      await page.route('**/api/account/session', route => route.fulfill({ json: { configured: true, welcomeDismissed: true, admin: true,
        user: { id: 'fixture', name: 'Taylor', email: 'player@example.test' } } }));
      await page.route('**/api/players/me', route => route.fulfill({ json: owner() }));
      await page.route('**/api/achievement-notifications/its-alive/seen', route => {
        pendingSecret = false;
        return route.fulfill({ json: { seen: true } });
      });
      const visitor = { playerId: 'VISITOR01', displayName: 'Robin', avatar: owner().avatar, earnedBadgeKeys: ['chapter-5'] };
      await page.route('**/api/players/VISITOR01', route => route.fulfill({ json: visitor }));
      await page.route('**/api/daily', route => route.fulfill({ json: {
        challenge: { id: 'today', date: '2026-12-08' }, attempt: null, placement: null,
        leaderboard: [{ ...visitor, rank: 1, score: '500', furthestRoundReached: 2, status: 'active', isPlayer: false }],
      } }));
      await page.goto('/');
      const trigger = page.getByRole('button', { name: 'Taylor account' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Your player profile' });
      const badge = dialog.getByRole('button', { name: 'Score 1K', exact: true });
      const tooltip = page.getByRole('tooltip').filter({ hasText: 'Score 1K' });
      await expect(badge).toHaveText('');
      await expect(tooltip).toHaveCount(0);
      if (mobile) await badge.tap();
      else {
        await badge.hover();
        await expect(tooltip).toContainText('Score 1 thousand');
        await dialog.getByRole('tab', { name: 'Badges', exact: true }).hover();
        await expect(tooltip).toHaveCount(0);
        await badge.focus();
      }
      await expect(tooltip).toContainText('Score 1 thousand');
      const achievements = dialog.getByRole('tab', { name: 'Achievements' });
      const footer = dialog.locator('footer');
      const identity = dialog.getByRole('heading', { name: 'Taylor' });
      async function geometry() {
        return Promise.all([dialog, identity, achievements, footer].map(locator =>
          locator.evaluate(el => { const { top, height } = el.getBoundingClientRect(); return [top, height]; })));
      }
      const before = await geometry();
      await achievements.click();
      await expect(tooltip).toHaveCount(0);
      const row = (key: string) => dialog.locator(`[data-achievement-key="${key}"]`);
      await expect(row('score-1k').getByRole('img', { name: 'Completed' })).toBeVisible();
      await expect(dialog.getByRole('progressbar')).toHaveCount(2);
      await expect(row('twenty-time-champion')).toContainText('5/20');
      await expect(row('scenario-master')).toContainText('0/6');
      const secrets = dialog.getByRole('img', { name: 'Secret achievement' });
      await expect(secrets).toHaveCount(2);
      await secrets.last().scrollIntoViewIfNeeded();
      await expect(secrets.last()).toBeInViewport();
      await expect(dialog).not.toContainText('different effects');
      expect(await geometry()).toEqual(before);
      await expect(footer.getByRole('button', { name: 'SIGN OUT' })).toBeInViewport();
      await expect(dialog.getByRole('link', { name: 'RUN EXPLORER' })).toBeInViewport();
      await page.keyboard.press('Escape');
      earned.set('its-alive', 103);
      pendingSecret = true;
      await page.reload();
      await page.getByRole('button', { name: /View achievement/ }).click();
      await expect(row('its-alive')).toContainText('Forge a die with 6 different effects.');
      await expect(row('its-alive')).toBeInViewport({ ratio: 0.95 });
      await expect(footer).toBeInViewport();
      await expect(secrets).toHaveCount(1);
      await page.keyboard.press('Escape');
      await page.getByTestId('daily-run-card').click();
      await page.getByRole('button', { name: 'Open Robin player profile' }).click();
      const publicProfile = page.getByRole('dialog', { name: 'Player profile', exact: true });
      const chapter = publicProfile.getByRole('button', { name: 'Chapter 5' });
      if (mobile) await chapter.tap();
      else await chapter.click();
      await expect(page.getByRole('tooltip')).toContainText('Clear Chapter 5 in Free Play or a Daily Run.');
      await expect(publicProfile.getByRole('tab')).toHaveCount(0);
      await expect(publicProfile.locator('footer')).toHaveCount(0);
    } finally { await page.close(); }
  });
}
