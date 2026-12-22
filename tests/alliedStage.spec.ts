import { test, expect, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => console.log('browser exception', e.message));
  page.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED')
      console.log('failed load', r.url().slice(0, 110), r.failure()?.errorText);
  });
});
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
];
const root = 'artifacts/phase-5b7c5c/';
const waitHuman = async (p: Page) => {
  await expect(p.locator('.duel[data-turn=human][data-stage=live][aria-busy=false]')).toBeVisible({
    timeout: 25000,
  });
};
async function hand(p: Page, h: string) {
  await waitHuman(p);
  await p.locator('.human [data-testid=scorecard-row-' + h + ']').click();
  await p.locator('.human .go').click();
}
test.use({ hasTouch: true });
test('inspect three painted boards and retain a human hand', async ({ page: p }) => {
  p.setDefaultTimeout(4000);
  await p.goto('/team-lab?match=Dense&instant');
  await waitHuman(p);
  await p.locator('.human [data-testid=scorecard-row-chance]').tap();
  await expect(p.locator('.human .go')).toBeEnabled();
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    for (const id of ['opponent', 'ally', 'human']) {
      await p.locator('.duel-names .' + id).tap();
      await expect(p.locator('.duel')).toHaveAttribute('data-view', id);
      await expectPaintedTray(p);
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(p.locator('.duel-board:not(.away)')).toHaveCount(1);
      expect(
        await p
          .locator('.duel-board:not(.away) .die')
          .evaluateAll((ds) => new Set(ds.map((d) => d.getBoundingClientRect().x)).size === ds.length),
      ).toBe(true);
    }
    await expect(p.locator('.human .go')).toBeEnabled();
    if ([320, 390, 1280].includes(width)) await p.screenshot({ path: root + 'dense-' + width + '.png' });
  }
  await p.locator('.duel-names .human').press('ArrowRight');
  await expect(p.locator('.duel-names .ally')).toBeFocused();
  await p.keyboard.press('ArrowLeft');
  await expect(p.locator('.human .go')).toBeEnabled();
  await expect(p.locator('.duel')).toHaveAttribute('data-sequence', '0');
});
test.use({ video: process.env.ALLIED_MOVIES ? 'on' : 'off' });
test.describe('actual team playback', () => {
  for (const [match, width] of [
    ['Combined', 390],
    ['Learned', 1280],
  ] as const)
    test('standard ' + match, async ({ page: p }) => {
      test.setTimeout(100000);
      await p.setViewportSize({ width, height: width === 390 ? 844 : 720 });
      await p.addInitScript(() => {
        const stamps: any[] = ((window as any).stamps = []);
        const watch = new MutationObserver((changes) => {
          for (const m of changes) {
            const el = m.target as Element;
            if (el.matches('.duel,.battle-finish'))
              stamps.push([
                performance.now(),
                el.getAttribute('data-stage'),
                el.getAttribute('data-view'),
                el.getAttribute('data-frame'),
                el.getAttribute('data-sequence'),
              ]);
          }
        });
        watch.observe(document, {
          subtree: true,
          attributes: true,
          attributeFilter: ['data-stage', 'data-frame', 'data-view', 'data-sequence'],
        });
      });
      await p.goto('/team-lab?match=' + match);
      await p.locator('.battle-greeting button').click();
      await expect(p.locator('.joining')).toBeVisible();
      await p.waitForTimeout(550);
      await p.screenshot({ path: root + 'join-' + width + '.png' });
      await p.locator('.joining').click();
      await hand(p, 'sixes');
      if (match === 'Combined') await hand(p, 'chance');
      await expect(p.locator('.battle-finish[data-stage=results]')).toBeVisible({ timeout: 50000 });
      const stamps = await p.evaluate(() => (window as any).stamps);
      console.log(match, JSON.stringify(stamps));
      const snapshot = () => p.evaluate((name) => sessionStorage.getItem('team-stage/' + name), match);
      const journal = await snapshot();
      expect(journal).toBeTruthy();
      if (match === 'Learned') expect(journal).toContain('"hand":"pair"');
      for (const seat of ['opponent', 'human', 'ally'])
        expect(stamps.some((s: any) => s[1] === seat && s[2] === seat)).toBe(true);
      expect(stamps.some((s: any) => s[2] === 'ally' && s[3] === 'HAND_SCORE_FINALIZED')).toBe(true);
      await p.getByText('Battle Details').click();
      await expect(p.locator('.battle-finish table')).toContainText('Wanderer');
      await p.screenshot({ path: root + 'finish-' + width + '.png' });
      await p.reload();
      await expect(p.locator('.battle-finish[data-stage=results]')).toBeVisible();
      await expect(p.locator('.battle-greeting')).toHaveCount(0);
      expect(await snapshot()).toEqual(journal);
      if (!process.env.ALLIED_MOVIES)
        for (const speed of ['instant', 'fast']) {
          await p.evaluate((name) => sessionStorage.removeItem('team-stage/' + name), match);
          await p.goto('/team-lab?match=' + match + '&' + speed);
          if (speed === 'fast') await p.getByRole('button', { name: 'Skip', exact: true }).click();
          await hand(p, 'sixes');
          if (match === 'Combined') await hand(p, 'chance');
          await expect(p.locator('.battle-finish')).toBeVisible({ timeout: 25000 });
          expect(await snapshot()).toEqual(journal);
        }
    });
});
test('restoration drops historical introductions, rolls, and committed allied scoring', async ({
  page: p,
}) => {
  test.setTimeout(80000);
  const stage = p.locator('.duel');
  for (const step of ['dialogue', 'interject', 'opponent', 'human', 'ally']) {
    await p.goto('/team-lab?match=Wanderer&fast');
    if (step !== 'dialogue') await p.locator('.battle-greeting button').click();
    if (!['dialogue', 'interject'].includes(step)) await p.locator('.joining').click();
    await p.waitForFunction(
      (stage) => document.querySelector('.duel')?.getAttribute('data-stage') === stage,
      step,
      { polling: 'raf', timeout: 9000 },
    );
    await expect(stage).toHaveAttribute('data-sequence', '0');
    await p.reload();
    await waitHuman(p);
    await expect(p.locator('.battle-greeting')).toHaveCount(0);
    await expect(stage).toHaveAttribute('data-sequence', '0');
    await p.evaluate(() => sessionStorage.removeItem('team-stage/Wanderer'));
  }
  await p.goto('/team-lab?match=Combined&fast');
  await p.locator('.skip-entry').click();
  await waitHuman(p);
  await hand(p, 'sixes');
  await hand(p, 'chance');
  await expect(p.locator('.duel[data-view=ally][data-sequence="4"][data-frame]')).toBeVisible({
    timeout: 12000,
  });
  await p.reload();
  await expect(p.locator('.battle-finish')).toHaveAttribute('data-result', 'victory', { timeout: 12000 });
  await expect(stage).toHaveAttribute('data-sequence', '5');
});
test('Hunter joins and exhausted owners restore without borrowing human actions', async ({ page: p }) => {
  await p.goto('/team-lab?match=Hunter&fast');
  await p.locator('.battle-greeting button').click();
  await expect(p.locator('.joining')).toContainText('THE HUNTER');
  await p.locator('.skip-entry').click();
  await waitHuman(p);
  await p.locator('.duel-names .ally').click();
  await expect(p.locator('.duel-board.ally .duel-ap')).toHaveAccessibleName(/2 of 2 AP/);
  await p.goto('/team-lab?match=Solo%20ally&fast');
  await p.locator('.skip-entry').click();
  await expect(p.locator('.duel-names .human')).toHaveAttribute('data-finished','true');
  await p.reload();
  await expect(p.locator('.battle-finish')).toHaveAttribute('data-result','victory',{timeout:12000});
  await expect(p.locator('.duel')).toHaveAttribute('data-sequence','1');
  await p.goto('/team-lab?match=Solo%20human&instant');
  await waitHuman(p);
  await expect(p.locator('.duel-names .ally')).toHaveAttribute('data-finished','true');
  await p.locator('.duel-names .ally').click();
  await expect(p.getByRole('region',{name:'Ally board'})).toBeVisible();
});
