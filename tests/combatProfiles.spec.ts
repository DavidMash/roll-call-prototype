import { test, expect } from '@playwright/test';
const root = 'artifacts/phase-5b4c';
for (const width of [320, 390, 430, 768, 1280])
  test('Combat profile editor at ' + width, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({
      baseURL,
      hasTouch: true,
      reducedMotion: 'reduce',
      viewport: { width, height: 790 },
    });
    try {
      const page = await ctx.newPage();
      await page.goto('/battle-lab?character=Wanderer&level=1');
      const editor = page.locator('.combat-editor');
      await expect(editor).toContainText('The Wanderer · Lv 1');
      await editor.locator('summary').tap();
      await expect(editor.locator('li')).toHaveCount(2);
      await page.screenshot({ path: root + '/screenshots/wanderer-' + width + '.png', fullPage: true });
      await page.getByLabel('NPC character').selectOption('Police');
      await page.getByLabel('NPC level').fill('20');
      await page.getByLabel('Loadout seed').fill('test');
      await page.getByRole('button', { name: 'Generate opponent' }).press('Enter');
      await expect(editor).toContainText('The Police · Lv 20');
      await editor.locator('summary').click();
      await expect(editor.locator('li')).toHaveCount(5);
      await expect(editor.locator('.character-art')).toHaveAttribute('data-character', 'police');
      const url = page.url();
      await page.getByRole('button', { name: 'Another loadout' }).click();
      await expect(editor).toContainText('test-1');
      expect(page.url()).not.toBe(url);
      await page.reload();
      await expect(editor).toContainText('test-1');
      await editor.locator('summary').click();
      await expect(editor).toContainText('Weighted');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: root + '/screenshots/police-' + width + '.png', fullPage: true });
      await page.getByRole('button', { name: 'Restore authored defaults' }).click();
      await expect(editor).toContainText('standard');
    } finally {
      await ctx.close();
    }
  });
test('Hunter succession, Tank preparation, restoration, firing and defensive response', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(100000);
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: 1100, height: 920 },
    recordVideo: { dir: root + '/recordings' },
  });
  const page = await ctx.newPage();
  const capture = async (name: string) => {
    await expect(page.locator('.battle-score')).toHaveAttribute('aria-busy', 'false');
    await page.screenshot({ path: root + '/screenshots/' + name + '.png', fullPage: true });
  };
  const player = page.getByText('Player’s turn', { exact: true });
  const step = page.getByRole('button', { name: 'Step NPC' });
  const inspector = page.getByText(/^Decision inspector/);
  const open = async (query: string) => page.goto('/battle-lab?character=' + query + '&first=opponent');
  try {
    await open('Hunter&level=10&seed=lab0');
    await expect(player).toBeVisible({ timeout: 15000 });
    await inspector.click();
    await expect(page.locator('.npc-controls summary').filter({ hasText: /^#/ })).toHaveCount(3);
    await page.getByText(/^#1 ·/).click();
    await expect(page.locator('.npc-controls pre:visible')).toContainText('"archetype": "Rogue"');
    await capture('hunter');
    await page.addInitScript(() =>
      sessionStorage.setItem('roll-call.dev.npc.' + location.search + '.paused', 'yes'),
    );
    await open('Enforcer&level=10&seed=lab8&zone=500');
    await page.locator('.combat-editor summary').click();
    await expect(page.locator('.combat-editor li')).toHaveCount(5);
    await step.click();
    await expect(page.locator('.combat-editor li').filter({ hasText: 'deployed' })).toHaveCount(1);
    await page.reload();
    await expect(inspector).toHaveText('Decision inspector (1)');
    await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
    await page.locator('.combat-editor summary').click();
    await expect(page.locator('.combat-editor li').filter({ hasText: 'deployed' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Resume NPC' }).click();
    await expect(player).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.combat-editor li').filter({ hasText: 'deployed' })).toHaveCount(3);
    const dice = page.locator('.battle-board.opponent canvas');
    await expect(dice).toHaveCount(5);
    await expect
      .poll(() =>
        dice.evaluateAll((list) =>
          list.every((el) => {
            const c = el as HTMLCanvasElement;
            return c
              .getContext('2d')!
              .getImageData(0, 0, c.width, c.height)
              .data.some((v, i) => i % 4 === 3 && v > 128);
          }),
        ),
      )
      .toBe(true);
    await capture('forming');
    for (const name of ['Chance', 'Ones']) {
      await page.getByRole('button', { name: 'Play ' + name, exact: true }).click();
      await expect(player).toBeVisible({ timeout: 15000 });
    }
    await expect(page.locator('.combat-editor li').filter({ hasText: 'deployed' })).toHaveCount(5);
    await inspector.click();
    await page.getByText(/#\d+ · Fire the completed formation/).click();
    await expect(page.locator('.npc-controls pre:visible')).toContainText('"fiveKind"');
    await expect(page.getByText(/Player · LAST STAND/)).toBeVisible();
    await expect(page.locator('.battle-score')).toContainText('Opponent leads by');
    await capture('fired');
    await page.reload();
    await expect(page.getByText(/Player · LAST STAND/)).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open('Enforcer&level=10&seed=lab0&lead=90');
    await page.getByRole('button', { name: 'Resume NPC' }).click();
    await expect(player).toBeVisible();
    await inspector.click();
    await expect(page.getByText(/#\d+ · Abandon preparation/)).toBeVisible();
    await capture('pressure');
  } finally {
    await ctx.close();
    await page.video()!.saveAs(root + '/recordings/archetypes.webm');
  }
});

test('Hunter level and seeded equipment comparison, restored Adrenaline turn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    sessionStorage.setItem('roll-call.dev.npc.' + location.search + '.paused', 'yes'),
  );
  const rosters = [];
  for (const [level, gear] of [
    [1, 'a'],
    [10, 'a'],
    // The stable level-10 forge namespace maps a and b to the same Basic component.
    [30, 'd'],
    [30, 'b'],
  ]) {
    await page.goto('/battle-lab?character=Hunter&seed=lab0&zone=1&level=' + level + '&gear=' + gear);
    await page.locator('.combat-editor summary').click();
    const list = page.locator('.combat-editor li');
    await expect(list).toHaveCount(4);
    rosters.push((await list.allInnerTexts()).join('|'));
    await page.screenshot({ path: root + '/screenshots/hunter-' + level + '-' + gear + '.png', fullPage: true });
  }
  expect(new Set(rosters).size).toBe(4);
  await page.getByRole('button', { name: 'Play Chance', exact: true }).click();
  const ap = page.getByText('4 / 4 AP', { exact: true });
  await expect(ap).toBeVisible();
  await page.reload();
  await expect(ap).toBeVisible();
  await page.getByRole('button', { name: 'Step NPC' }).click();
  await expect(page.getByText(/^Decision inspector/)).toHaveText('Decision inspector (1)');
});

test('authored Rogue turn commits the same physical actions across playback speeds', async ({
  browser,
  baseURL,
}) => {
  const receipts = [];
  for (const speed of ['Standard', 'Accelerated', 'Instant']) {
    const ctx = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      await page.addInitScript(() =>
        sessionStorage.setItem('roll-call.dev.npc.' + location.search + '.paused', 'yes'),
      );
      await page.goto('/battle-lab?character=Hunter&level=10&seed=lab0&first=opponent');
      await page.getByLabel('NPC playback').selectOption(speed);
      await page.getByRole('button', { name: 'Resume NPC' }).click();
      await expect(page.getByText('Player’s turn', { exact: true })).toBeVisible();
      const receipt = await page.evaluate(() => {
        const history = JSON.parse(sessionStorage.getItem('roll-call.dev.npc.' + location.search)!);
        const { snapshot } = JSON.parse(sessionStorage.getItem('roll-call.dev.battle-lab.v1')!);
        return { snapshot, actions: history.reverse().map((r: { json: string }) => JSON.parse(r.json).action) };
      });
      expect(receipt.actions.map((a: { type: string }) => a.type)).toEqual(['PLAY', 'INVOKE_CHAMELEON', 'PLAY']);
      expect(receipt.actions.map((a: { hand?: string }) => a.hand)).toEqual(['fives', undefined, 'sixes']);
      receipts.push(JSON.stringify(receipt));
    } finally {
      await ctx.close();
    }
  }
  expect(new Set(receipts).size).toBe(1);
});
