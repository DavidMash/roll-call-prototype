import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';

test('narrow signature inspection shows the actual zone and trained row', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(keys => localStorage.setItem('roll-call:tips-progress', JSON.stringify({version:2,seen:keys})),
    TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
  await page.goto('/guardian?kingdom=clockwork&signature=D&index=7&instant&mark');
  await expect(page.getByTestId('encounter-details')).toContainText('132');
  await page.getByRole('button',{name:'Begin Battle'}).click();
  await page.locator('.duel-head button.opponent').click();
  const row = page.locator('.duel-board.opponent [data-testid="scorecard-row-smallStraight"]');
  await expect(page.locator('.duel-head button.opponent')).toHaveAttribute('aria-pressed','true');
  await expect(row).toBeVisible();
  await expect(row).toBeInViewport();
  expect(await row.evaluate(el=>getComputedStyle(el).boxShadow)).toContain('inset');
  await expect(row).toHaveAttribute('aria-label',/Small Straight.*Lv. 5.*21.5/);
  expect(await row.evaluate(el=>el.getBoundingClientRect().right)).toBeLessThanOrEqual(321);
});
if (process.env.G3_CLIPS) {
  const files = process.env.G3_CLIPS.split(',');
  for (const file of files) {
    const data = fs
      .readFileSync('artifacts/memory-performance/g3' + file + '.log', 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.startsWith('G2 '))
      .map((l) => JSON.parse(l.slice(3)));
    for (const r of data) {
      const name = [r.id,r.ch,r.build,r.index,r.model].join('-');
      if (!process.env.G3_NAMES?.split(',').includes(name)) continue;
      test(name, async ({ page }) => {
        await page.addInitScript(
          (keys) =>
            localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
          TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
        );
        await page.route('**/AlliedStage.tsx*', async (route) => {
          const response = await route.fetch();
          const body = (await response.text()).replace(
            'function accept(a, response) {',
            `
            const moves=${JSON.stringify(r.moves)};
            if (!waiting && actor==='human' && moves[seq]) setTimeout(()=>accept(moves[seq]),80);
            if (b.result) window.done={reason:b.result.reason,outcome:b.result.outcome,sequence:seq};
            function accept(a, response) {
          `,
          );
          await route.fulfill({ response, body });
        });
        await page.goto(
          '/guardian?kingdom=' +
            r.id +
            '&chapter=' +
            r.ch +
            '&index=' +
            r.index +
            '&build=' +
            r.build +
            '&zone=' +
            r.pct +
            '&signature=' +
            r.model +
            (['aided','teamTraining'].includes(r.build) ? '&ally=Wanderer' : r.build === 'lesson' ? '&lesson' : ''),
        );
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        await page.getByRole('button', { name: 'Begin Battle', exact: true }).click({ timeout: 20000 });
        await expect(page.locator('.battle-finish')).toBeVisible({ timeout: 195000 });
        expect(await page.evaluate(() => (window as any).done)).toEqual({
          reason: r.reason,
          outcome: r.outcome,
          sequence: r.actions,
        });
        await page.waitForTimeout(1800);
      });
    }
  }
}
