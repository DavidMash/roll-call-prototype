import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';

test('specialty', async ({ page }) => {
  await page.goto('/merchant-lab?balance&fixture=premium');
  const card = page.locator('.merch-card[data-special=true]');
  const regular = parseInt(await card.locator('del').innerText());
  expect([35, 50]).toContain(regular);
  await card.getByRole('button', { name: new RegExp('for ' + (regular * 4) / 5 + ' Gold') }).click();
  await expect(card).toHaveAttribute('data-sold', 'true');
});
test('street and graduated arrival', async ({ page }) => {
  for (const url of ['street=police', 'street=debt', 'kingdom=militant&chapter=2&build=training']) {
    await page.goto('/guardian?zone=50&instant&' + url);
    if (!url.includes('street'))
      await page.getByRole('button', { name: 'Begin Battle', exact: true }).click();
    await expect(page.locator('.human [data-testid=scorecard-row-chance]')).toBeAttached({ timeout: 10000 });
  }
});
if (process.env.G2_CLIPS) {
  const files = process.env.G2_CLIPS.split(',');
  for (const file of files) {
    const data = fs
      .readFileSync('artifacts/memory-performance/g2' + file + '.log', 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.startsWith('G2 '))
      .map((l) => JSON.parse(l.slice(3)));
    for (const r of data) {
      const name = [r.build, r.index, r.pct].join('-');
      if (!process.env.G2_NAMES?.split(',').includes(name)) continue;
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
            '&model=' +
            r.model +
            (r.build === 'aided' ? '&ally=Wanderer' : r.build === 'lesson' ? '&lesson' : ''),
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
