import { test, expect } from '@playwright/test';
import { recordedBefore, archive } from '../../../tests/playtestReplay';
import { installRunState, enterRun } from '../../../tests/uiHelpers';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';
import fs from 'node:fs';

// Local archive only. Drive the existing action handler at the first available frame.
test.use({ video: 'on' });
for (const start of [85, 239])
  for (const mode of ['Instant', 'Accelerated', 'Standard', 'Previous']) {
    test.describe(start + ' ' + mode, () => {
      test('playback', async ({ page }) => {
        test.skip(!fs.existsSync(archive));
        const moves = JSON.parse(fs.readFileSync(archive, 'utf8'))
          .chunks.filter((c: any) => c.ordinal > start && c.ordinal <= start + 22)
          .map((c: any) => c.action.command.action);
        await page.addInitScript(
          (keys) =>
            localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
          TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
        );
        await page.route('**/AlliedStage.tsx*', async (route) => {
          const response = await route.fetch();
          const body = (await response.text())
            .replace(
              'function accept(a, response) {',
              `
          const expected = ${JSON.stringify(moves)};
          const log = window.study ??= [];
          const key = [scene.stage,seq,!!frames.length,launching].join('/');
          if(log.at(-1)?.key!==key) log.push({key, at:performance.now(), seq, stage:scene.stage, frames:!!frames.length});
          if(!waiting && actor==='human') setTimeout(()=>accept(expected[seq]),20);
          function accept(a, response) {
        `,
            )
            .replace('p.commit(b);', '(window.actions??=[]).push(a); p.commit(b);')
            .replace(
              'recurringTurn: b.recurringTurn',
              mode === 'Previous' ? 'recurringTurn: false' : 'recurringTurn: b.recurringTurn',
            )
            .replace(
              'p.instant || options.has("instant") ? "Instant" : options.has("fast") ? "Accelerated" : "Standard"',
              JSON.stringify(mode === 'Previous' ? 'Standard' : mode),
            );
          await route.fulfill({ response, body });
        });
        await installRunState(page, recordedBefore(start), 'sequenced');
        await enterRun(page);
        await page.getByRole('button', { name: /NEXT ROUND/ }).click();
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        await page.getByRole('button', { name: 'Begin Battle', exact: true }).click({ timeout: 12000 });
        await page.waitForFunction(() => !!(window as any).study, null, { timeout: 10000 });
        await expect(page.locator('.battle-finish')).toContainText('VICTORY', {
          timeout: mode === 'Instant' ? 15000 : 235000,
        });
        const { log, actions } = await page.evaluate(() => ({
          log: (window as any).study,
          actions: (window as any).actions,
        }));
        expect(actions).toEqual(moves);
        const duration = (f: (x: any) => boolean) =>
          Math.round(
            log
              .slice(0, -1)
              .reduce((s: number, x: any, i: number) => s + (f(x) ? log[i + 1].at - x.at : 0), 0),
          );
        console.log(
          start,
          mode,
          'ms to finish entry / frames / banners / after last lead',
          duration(() => true),
          duration((x) => x.frames),
          duration((x) => x.stage === 'banner'),
          duration(
            (x) =>
              x.seq > (start === 85 ? 7 : 5) || (x.seq === (start === 85 ? 7 : 5) && x.stage === 'banner'),
          ),
        );
      });
    });
  }
