import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const dir = 'artifacts/phase-5b4';
const fixtures = [
  [320, 'Wanderer', 'Beginner opponent'],
  [390, 'Police', 'Police-inspired'],
  [430, 'Enforcer', 'Enforcer-inspired'],
  [768, 'Police', 'NPC reroll study'],
  [1280, 'Enforcer', 'NPC comeback'],
] as const;
for (const [width, name, preset] of fixtures) {
  test(name + ' plays ' + preset + ' at ' + width, async ({ browser, baseURL }) => {
    await mkdir(dir + '/recordings', { recursive: true });
    await mkdir(dir + '/screenshots', { recursive: true });
    const ctx = await browser.newContext({
      baseURL,
      viewport: { width, height: 800 },
      recordVideo: { dir: dir + '/recordings' },
      hasTouch: width <= 430,
      reducedMotion: 'reduce',
    });
    try {
      const page = await ctx.newPage();
      const url = '/battle-lab?npc=' + name + '&first=opponent&preset=' + encodeURIComponent(preset);
      await page.addInitScript(() => {
        sessionStorage.setItem('roll-call.dev.npc.' + location.search + '.paused', 'yes');
      });
      await page.goto(url);
      await expect(page.getByText('The ' + name + '’s turn', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Play / })).toHaveCount(0);
      const step = page.getByRole('button', { name: 'Step NPC' });
      await step.click();
      const inspector = page.getByText(/^Decision inspector/);
      await expect(inspector).toHaveText('Decision inspector (1)');
      await inspector.click();
      await page.getByText(/^#1 ·/).click();
      const evidence = page.locator('.npc-controls pre').first();
      await expect(evidence).toContainText('"profile": "' + name + '"');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: dir + '/screenshots/' + name + '-' + width + '.png', fullPage: true });
      await page.reload();
      await expect(inspector).toHaveText('Decision inspector (1)');
      await page.getByLabel('NPC playback').selectOption('Accelerated');
      await page.getByRole('button', { name: 'Resume NPC' }).click();
      if (preset === 'NPC comeback') await expect(page.getByText(/Settlement complete/)).toBeVisible();
      else {
        await expect(page.getByText('Player’s turn')).toBeVisible();
        await page
          .getByRole('button', { name: /^Play / })
          .first()
          .click();
        await expect(page.getByText('Player’s turn')).toBeVisible();
      }
      await ctx.close();
      await page.video()!.saveAs(dir + '/recordings/' + name + '-' + width + '.webm');
    } finally {
      await ctx.close();
    }
  });
}
test('guaranteed victory executes exactly once and resets reproducibly', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/battle-lab?preset=NPC%20guaranteed%20win&npc=Wanderer');
  const receipt = page.getByText('Settlement complete');
  await expect(receipt).toBeVisible();
  const inspector = page.getByText(/^Decision inspector/);
  await inspector.click();
  await expect(page.getByText(/^#1 · Secure victory/)).toBeVisible();
  await page.reload();
  await expect(receipt).toBeVisible();
  await expect(inspector).toHaveText('Decision inspector (1)');
  await page.getByText('Development controls', { exact: true }).click();
  await page.getByRole('button', { name: 'Reset battle' }).click();
  await expect(inspector).toHaveText('Decision inspector (1)');
  await expect(receipt).toBeVisible();
});

test('playback speeds preserve the decision and standard playback visibly selects the physical Die', async ({
  browser,
  baseURL,
}) => {
  const receipts: string[] = [];
  for (const speed of ['Standard', 'Accelerated', 'Instant']) {
    const ctx = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        sessionStorage.setItem('roll-call.dev.npc.' + location.search + '.paused', 'yes');
      });
      await page.goto('/battle-lab?preset=NPC%20guaranteed%20win&npc=Police');
      await page.getByLabel('NPC playback').selectOption(speed);
      await page.evaluate(() => {
        const target = document.querySelector('.battle-board.opponent')!;
        new MutationObserver(() => {
          if (target.querySelector('[aria-pressed="true"]')) target.setAttribute('data-observed-selection', 'yes');
        }).observe(target, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
      });
      await page.getByRole('button', { name: 'Step NPC' }).click();
      await expect(page.getByText('Settlement complete')).toBeVisible();
      if (speed === 'Standard')
        await expect(page.locator('.battle-board.opponent')).toHaveAttribute('data-observed-selection', 'yes');
      receipts.push(
        await page.evaluate(() =>
          JSON.stringify(JSON.parse(sessionStorage.getItem('roll-call.dev.battle-lab.v1')!).snapshot),
        ),
      );
    } finally {
      await ctx.close();
    }
  }
  expect(new Set(receipts).size).toBe(1);
});
test('unlimited scorecard diagnostics pause automation without awarding an outcome', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/battle-lab?npc=Enforcer');
  await page.getByText('Development controls', { exact: true }).click();
  await page.getByText('Advanced configuration JSON').click();
  const editor = page.getByLabel('Encounter configuration');
  const config = JSON.parse(await editor.inputValue());
  config.first = 'opponent';
  config.opponent.hands = ['chance'];
  config.opponent.used = [];
  config.opponent.rerolls = 0;
  await editor.fill(JSON.stringify(config));
  await page.getByRole('button', { name: 'Apply configuration' }).click();
  await expect(page.getByRole('status')).toContainText('Unlimited refreshes');
  await expect(page.getByText('Settlement complete')).toHaveCount(0);
  await page.getByRole('button', { name: 'Step NPC' }).click();
  await expect(page.getByText('Player’s turn')).toBeVisible();
});
