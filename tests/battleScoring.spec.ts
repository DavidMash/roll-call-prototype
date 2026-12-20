import { test, expect, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

async function trace(page: Page) {
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    function sample() {
      const u = document.querySelector<HTMLElement>('.duel');
      const side = u?.dataset.view ?? 'ordinary';
      const prefix = side === 'ordinary' ? '' : '.duel-board.' + side + ' ';
      const flight = document.querySelector<HTMLElement>('.score-contribution-flight');
      if (
        flight?.getAnimations().some((a) => a.playState === 'running') &&
        Number(getComputedStyle(flight).opacity) > 0
      ) {
        const canvas = flight.querySelector('canvas');
        const rect = flight.getBoundingClientRect();
        if (
          canvas &&
          rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x < innerWidth &&
          rect.y < innerHeight &&
          canvas
            .getContext('2d')
            ?.getImageData(0, 0, canvas.width, canvas.height)
            .data.some((v) => v > 0)
        )
          seen.add(side + ':' + flight.dataset.metric);
      }
      if (document.querySelector('.currency-particle')) seen.add('currency');
      if (document.querySelector('.charge-zap path[d]')) seen.add('charge');
      const diff = document.querySelector('.battle-difference')?.textContent;
      if (document.querySelector(prefix + '.score-award') && !document.querySelector('.score-flight'))
        seen.add('hold' + diff);
      if (document.querySelector('.score-flight i')?.getAnimations().length) seen.add(side + ':transfer');
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
}
const seen = (page: Page) =>
  page.evaluate(() => Array.from((window as Window & typeof globalThis & { seen: Set<string> }).seen));
for (const variant of ['ordinary', 'human', 'opponent']) {
  test('visible scoring flights and held award on ' + variant, async ({ page }) => {
    await trace(page);
    const ordinary = variant === 'ordinary',
      npc = variant === 'opponent';
    await page.goto(
      ordinary
        ? '/score-preview?match=flames'
        : npc
          ? '/battle-preview?character=Enforcer&seed=lab86&first=opponent&zone=25'
          : '/battle-preview?character=Hunter&build=flames&humanAP=3',
    );
    if (!npc) {
      await page.locator((ordinary ? '' : '.human ') + '[data-testid=scorecard-row-chance]').click();
      await page.locator(ordinary ? '[data-testid=play-action]' : '.human .go').click();
    }
    await expect(page.locator('.score-box-pips')).toBeVisible({ timeout: 30000 });
    await expectPaintedTray(page);
    await expect.poll(() => seen(page), { timeout: 30000 }).toContain(variant + ':transfer');
    const history = await seen(page);
    expect(history).toContain(variant + ':pips');
    expect(history).toContain(variant + ':mult');
    if (!npc) {
      expect(history).toContain(variant + ':xmult');
      expect(history).toContain('currency');
    } else expect(history).not.toContain('currency');
    if (!ordinary) {
      expect(history).toContain('hold0');
      await expect(page.locator('.battle-difference')).toHaveText(npc ? /^−/ : '+38');
      await page.reload();
      await expect(page.locator('.duel')).toBeVisible();
      await expect(page.locator('.score-flight')).toHaveCount(0);
    }
  });
}
test('Burn It Down fills the meter and the armed Charge flies into XMULT', async ({ page }) => {
  await trace(page);
  await page.goto('/battle-preview?character=Hunter&build=charge');
  await page.getByText('Burn It Down', { exact: true }).click();
  await expect.poll(() => seen(page)).toContain('charge');
  await page.getByText('Arm Charge', { exact: true }).click();
  await page.locator('.human [data-testid=scorecard-row-chance]').click();
  await page.locator('.human .go').click();
  await expect.poll(() => seen(page), { timeout: 15000 }).toContain('human:xmult');
  await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByTestId('charge-status')).toHaveAttribute('aria-valuenow', '0');
});

test('Hot Potato stays on the human tray and Temper lands after a full card', async ({ page }) => {
  await page.goto('/battle-preview?character=Hunter&flame=hotPotatoClock');
  await expect(page.locator('.human .hot-potato-badge')).toBeVisible();
  await expect(page.locator('.opponent .hot-potato-badge')).toHaveCount(0);
  await page.goto('/battle-preview?character=Hunter&build=completion&select=chance&humanAP=2');
  await page.locator('.human .go').click();
  await page.waitForSelector('.currency-particle[data-currency=temper]', { timeout: 12000 });
  await expect(page.getByTestId('scorecard-refresh-celebration')).toBeVisible();
  await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByTestId('stat-temper')).toContainText('3');
});

for (const build of ['quickDecision', 'previousCampPurchase']) {
  test(build + ' uses the human Flame and paints its XMULT flight', async ({ page }) => {
    await trace(page);
    await page.goto('/battle-preview?character=Hunter&build=' + build + '&humanAP=3&select=chance');
    await page.locator('.human .play-action').click();
    await expect.poll(() => seen(page), { timeout: 15000 }).toContain('human:xmult');
    await expect.poll(() => seen(page)).toContain('human:transfer');
    await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false');
    const score = await page.locator('.battle-difference').innerText();
    await page.reload();
    await expect(page.locator('.battle-difference')).toHaveText(score);
    expect(await seen(page)).not.toContain('human:xmult');
  });
}

test('two Curtain Calls finish both score flights for one paid reroll', async ({ page }) => {
  await page.addInitScript(() => {
    const counts = { awards: 0, spends: 0 };
    new MutationObserver((records) => {
      for (const record of records) for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches('.score-flight')) counts.awards++;
        if (node.matches('.ap-flight')) counts.spends++;
      }
      if (document.body) document.body.dataset.flights = JSON.stringify(counts);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/battle-preview?build=free&humanAP=3&speed=Accelerated');
  for (const i of [0, 1]) await page.locator('.human .die-selection-target').nth(i).click();
  await page.locator('.human .reroll-action').click();
  await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 25000 });
  await expect(page.locator('body')).toHaveAttribute('data-flights', '{"awards":2,"spends":1}');
});
