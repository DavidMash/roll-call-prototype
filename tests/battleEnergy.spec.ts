import { test, expect, type Page } from '@playwright/test';

async function open(page: Page, query: string) {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { energyLog: log });
    new MutationObserver((records) => {
      for (const change of records)
        for (const node of change.addedNodes) {
          if (!(node instanceof HTMLCanvasElement) || !node.matches('.ap-flight')) continue;
          const { side, source, kind } = node.dataset;
          const anim = node.getAnimations()[0];
          const hit = node.getContext('2d')!.getImageData(node.width / 2, node.height / 2, 1, 1).data;
          if (!hit[3] || !anim || !node.getBoundingClientRect().width) continue;
          const frame = document.querySelector<HTMLElement>('.duel')!.dataset.frame;
          log.push(
            [
              side,
              source,
              kind,
              Math.round(Number(anim.effect!.getTiming().duration)),
              frame ?? 'before',
            ].join('/'),
          );
        }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/battle-preview?' + query);
  await expect(page.locator('.duel')).toBeVisible();
}
const log = (page: Page) => page.evaluate(() => (window as Window & { energyLog?: string[] }).energyLog);
async function play(page: Page) {
  await page.locator('.human [data-testid=scorecard-row-chance]').click();
  await page.locator('.human .play-action').click();
  await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 18000 });
}
test('A paid Hand spends green before scoring, returns one Flurry and spends yellow next', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'build=cycle&q=2&flurry=1');
  await play(page);
  await play(page);
  expect(await log(page)).toEqual([
    'human/recurring/PLAY/210/before',
    expect.stringMatching(/^human\/bonus\/flurry\/210\/HAND_SCORE_FINALIZED/),
    'human/bonus/PLAY/210/before',
  ]);
  await page.reload();
  await expect(page.locator('.human .duel-ap .spent')).toHaveCount(1);
  expect(await log(page)).toEqual([]);
});
test('Compact AP and consumed mobile Item keep their anchors during launch', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'build=density&q=5');
  await page.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await page.keyboard.press('Escape');
  expect(await log(page)).toEqual([]);
  await page.locator('[data-testid=header-item-inventory] button:visible').first().click();
  await page.getByRole('button', { name: /^Cherry Bomb/ }).click();
  await expect(page.locator('.human .ap-number')).toHaveText('5/6');
  await expect(page.locator('[data-testid=item-slot-3]')).toHaveAttribute('data-item-state', 'empty');
  expect(await log(page)).toEqual(['human/recurring/ACTIVATE_ITEM/210/before']);
});
test('Red reroll spends once at accelerated speed and Instant or reduced motion suppress travel', async ({
  page,
}) => {
  for (const speed of ['Accelerated', 'Instant', 'Standard&reduced']) {
    await open(page, 'build=stand&q=1&steps=chance&speed=' + speed);
    await page.locator('.human button[aria-label^="Die 1,"]').click();
    await page.locator('.human .reroll-action').click();
    await expect(page.locator('.human .duel-ap')).toHaveAccessibleName(/3 of 4 AP/);
    expect(await log(page)).toEqual(
      speed === 'Accelerated' ? ['human/adrenaline/MANUAL_REROLL/88/before'] : [],
    );
  }
});
test('Hunter receives two red particles and directs the next one to his own action', async ({ page }) => {
  await open(page, 'character=Hunter&zone=1&select=chance');
  await page.locator('.human .play-action').click();
  await expect.poll(() => log(page), { timeout: 20000 }).toContain('opponent/adrenaline/PLAY/210/before');
  expect((await log(page))?.filter((s) => s.includes('/grant/'))).toEqual(
    Array(2).fill('opponent/adrenaline/grant/240/before'),
  );
});

test('NPC rerolls spend on the opponent board and a Charge toggle costs nothing', async ({ page }) => {
  await open(page, 'build=charge&humanAP=3&speed=Accelerated');
  await page.getByRole('button', { name: 'Burn It Down', exact: true }).click();
  await page.getByRole('button', { name: 'Arm Charge', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Disarm Charge', exact: true })).toBeVisible();
  expect(await log(page)).toEqual([]);
  await page.goto('/battle-preview?character=Hunter&level=1&first=opponent&zone=100&speed=Accelerated');
  await expect
    .poll(() => log(page), { timeout: 10000 })
    .toContain('opponent/recurring/MANUAL_REROLL/88/before');
});
