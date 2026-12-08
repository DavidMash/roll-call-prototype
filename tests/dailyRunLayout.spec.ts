import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1024]) {
  test(`Daily standings fit at ${width}px and the countdown follows the challenge cutoff`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 680 });
    const now = Date.parse('2026-12-09T04:58:30Z');
    let cutoffAt = Date.parse('2026-12-09T07:00:00Z');
    await page.clock.install({ time: new Date(now) });
    const profile = { playerId: 'PLAYER01', displayName: 'Alex', earnedBadgeKeys: [],
      avatar: { source: 'themed', themeKey: 'die-1', imageUrl: null } };
    const leaderboard = Array.from({ length: 10 }, (_, index) => ({ ...profile,
      playerId: 'PLAYER' + index, displayName: index ? 'Player ' + index : 'ABCDEFGHIJKLMNOPQRSTUVWX',
      score: '1000000000000000001', furthestRoundReached: 42, rank: index + 1, status: index ? 'completed' : 'active',
      isPlayer: index === 1 }));
    await page.route('**/api/account/session', route => route.fulfill({ json: { configured: true, welcomeDismissed: true,
      user: { id: 'fixture', name: 'Alex', email: 'player@example.test' } } }));
    await page.route('**/api/players/me', route => route.fulfill({ json: { ...profile, avatarOptions: {},
      achievements: [], pendingNotifications: [] } }));
    await page.route('**/api/daily', route => route.fulfill({ json: { leaderboard, placement: null, attempt: null,
      challenge: { id: 'today', date: '2026-12-08', cutoffAt } } }));
    await page.goto('/');
    await page.getByTestId('daily-run-card').click();
    const dialog = page.getByRole('dialog', { name: 'Daily Run', exact: true });
    const timer = dialog.getByRole('timer');
    const action = dialog.getByRole('button', { name: 'START' });
    await expect(timer).toHaveText('2h 2m left');
    const board = dialog.getByRole(width > 640 ? 'table' : 'list', { name: 'Live standings' });
    const rows = width > 640 ? board.locator('tbody tr') : board.getByRole('listitem');
    await expect(rows).toHaveCount(10);
    await expect(rows.first()).toContainText('1,000,000,000,000,000,001 · Round 42');
    await expect(rows.first()).toContainText('IN PROGRESS');
    await expect(dialog.getByTestId('daily-player-placement')).toContainText('FINISHED');
    await expect(dialog.getByRole('button', { name: 'REFRESH' })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'Close Daily Run' })).toBeInViewport({ ratio: 1 });
    await expect(action).toBeInViewport({ ratio: 1 });
    // Check actual content widths, not just whether overflow has been hidden on the dialog.
    expect(await dialog.evaluate(el => [el, ...el.querySelectorAll('.daily-modal-scroll, .daily-leaderboard, li, td, button')]
      .every(node => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    // Measure inside the dialog so its entrance animation does not count as scrolling.
    const footerGap = () => action.evaluate(el =>
      el.closest('[role="dialog"]')!.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom);
    const before = await footerGap();
    await rows.last().scrollIntoViewIfNeeded();
    await expect(rows.last()).toBeInViewport();
    expect(await footerGap()).toBeCloseTo(before);
    await expect(timer).toBeInViewport({ ratio: 1 });

    if (width === 320) {
      await page.clock.fastForward(120 * 60_000);
      await expect(timer).toHaveText('2m left');
      await page.clock.fastForward(3 * 60_000);
      await expect(timer).toHaveText('Daily ended');
      cutoffAt += 24 * 60 * 60_000;
      await page.clock.fastForward(60_000);
      await expect(timer).toHaveText('23h 58m left');
    }
  });
}
