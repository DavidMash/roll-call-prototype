import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7e2b/';
async function play(p: Page, key: string, speed = 'instant', tips = false) {
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  if (!tips) await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  const battle = key.startsWith('impact-') || key === 'guardian';
  await p.goto(
    (battle
      ? '/camp-review?victory=' + key
      : key === 'mine'
        ? '/treasury-review?id=mine&mode=win&resolution'
        : '/camp-review?impact=' + key) +
      '&reset&speed=' +
      speed,
  );
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 16000 });
  if (key === 'impact-solo')
    await p.getByRole('button', { name: 'Die 1 · 4', exact: true }).click({ timeout: 8500 });
  const row = p.locator((battle ? '.human ' : '') + '[data-testid=scorecard-row-chance]');
  await row.click({ timeout: 12000 });
  await (battle ? p.locator('.human .go') : p.getByTestId('play-action')).click({ timeout: 5000 });
}

const ready = '.resolution-film[data-phase=ready]';
const viewports = [
  [320, 568],
  [360, 800],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [667, 375],
  [844, 390],
  [932, 430],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
];
const shot = (p: Page, k: string) => p.screenshot({ path: root + k + '.png' });
test('responsive totals and wallet', async ({ page: p }) => {
  test.setTimeout(55000);
  for (const k of ['rich', 'seven', 'mine', 'impact-solo']) {
    await play(p, k);
    await p.locator(ready).waitFor({ timeout: 6500 });
    for (const [width, height] of viewports) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(100);
      const b = await p.locator(ready + ' footer button').boundingBox();
      expect(b!.height).toBeGreaterThanOrEqual(44);
      expect(b!.y + b!.height).toBeLessThanOrEqual(height);
      expect(await p.locator('.resolution-scroll').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(
        true,
      );
      if (k === 'seven') await expect(p.locator('.die-slot')).toHaveCount(7);
      if (width === 320 || width === 667) await shot(p, k + '-' + width);
    }
    if (k === 'rich') {
      await expect(p.locator('[data-counter=gold]')).toHaveText('+18G');
      await expect(p.locator('[data-counter=temper]')).toHaveText('+15T');
      await expect(p.getByTestId('stat-gold')).toContainText('100');
      await p.locator(ready + ' footer button').click();
      await expect(p.locator(ready)).toHaveCount(0);
    }
  }
});
for (const key of [
  'teaching',
  'first',
  'impact-ally',
  'impact-police',
  'impact-hexer',
  'impact-enforcer',
  'boss',
])
  test('outcome ' + key, async ({ page: p }) => {
    await p.setViewportSize({ width: 390, height: 844 });
    if (key === 'boss') await play(p, key);
    else {
      await p.goto(
        '/camp-review?pilot&reset&speed=instant&' + (key === 'teaching' ? 'impact=' : 'victory=') + key,
      );
      await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 9000 });
    }
    await p.waitForTimeout(1700);
    console.log(key, (await p.locator('body').innerText()).slice(-220));
    await shot(p, 'check-' + key);
    if (['impact-ally', 'first'].includes(key)) {
      await p.locator(ready + ' footer button').click({ timeout: 6000 });
      await expect(p.locator('.cq-action')).toBeVisible({ timeout: 6500 });
    } else if (key === 'boss') await expect(p.locator(ready)).toContainText('Boss reward');
    else {
      await expect(p.locator('.battle-finish .resolution-title')).toBeVisible({ timeout: 4000 });
      await expect(p.locator('[data-counter]')).toHaveCount(0);
      if (key === 'teaching') await expect(p.locator('.fracture b')).toHaveCount(4);
    }
  });

const movies = [
  'first',
  'rich',
  'strong',
  'mine',
  'terminal',
  'boss',
  'guardian',
  'road',
  'bust',
  'teaching',
  'final',
  'tips',
  'fast',
  'instant',
  'still',
  'skip',
  'wide',
  'deal',
];
for (const key of movies)
  test('film ' + key, async ({ browser, baseURL }) => {
    test.setTimeout(65000);
    const size = key === 'wide' ? { width: 667, height: 375 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: key === 'still' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage();
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const w = window as any;
      w.moments = {};
      const sample = () => {
        for (const sel of [
          '.round-outcome-pulse',
          '.resolution-film',
          '.resolution-title',
          '.resolution-film .currency-particle',
          '.resolution-film[data-phase=ready]',
          '.resolution-film[data-phase=pay]',
          '.fracture',
          '.cq-stage',
          '.cq-action',
          '.battle-finish[data-stage=results]',
        ]) {
          if (!w.moments[sel] && document.querySelector(sel)) w.moments[sel] = Math.round(performance.now());
        }
        if (
          w.moments['.resolution-film[data-phase=pay]'] &&
          !w.moments.exit &&
          !document.querySelector('.resolution-film')
        )
          w.moments.exit = Math.round(performance.now());
        if (document.querySelector('.resolution-film[data-phase=pay]'))
          w.wallet = ['gold', 'temper'].map(
            (k) => document.querySelector('[data-testid=stat-' + k + ']')?.textContent,
          );
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    try {
      if (key === 'deal') {
        await p.goto('/camp-review?reset&pilot&identity=meter&level=3&speed=sequenced');
        await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 12000 });
        await p.locator('.inferno-meter-continue button').click({ timeout: 8000 });
        await p.getByRole('button', { name: 'TAKE THE DEAL', exact: true }).click({ timeout: 5500 });
        await p.locator('.engulf-film[data-settled=true]').waitFor({ timeout: 8500 });
        await shot(p, key);
        await p.waitForTimeout(1500);
      } else {
        if (['guardian', 'road', 'teaching'].includes(key)) {
          const q =
            key === 'guardian'
              ? 'victory=first'
              : key === 'road'
                ? 'victory=impact-police'
                : 'impact=teaching';
          await p.goto('/camp-review?reset&pilot&speed=sequenced&' + q);
          await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 12000 });
        } else
          await play(
            p,
            ['tips', 'skip', 'wide', 'fast', 'still', 'instant'].includes(key) ? 'partial' : key,
            key === 'instant' ? 'instant' : key === 'fast' ? 'accelerated' : 'sequenced',
            key === 'tips',
          );
        if (key === 'road' || key === 'teaching') {
          await p.locator('.battle-finish[data-stage=results]').waitFor({ timeout: 36500 });
          await expect(p.locator('.resolution-title')).toBeVisible();
          await shot(p, key);
          await p.waitForTimeout(1200);
          await p.locator('.outcome-continue').click();
          await p.waitForTimeout(1600);
        } else {
          const film = p.locator('.resolution-film');
          await film.waitFor({ timeout: 30000 });
          if (key === 'skip') {
            await film.locator('footer button').dblclick({ delay: 40 });
            await expect(film).toHaveAttribute('data-phase', 'ready');
            await p.waitForTimeout(450);
            await p.reload();
            await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 9500 });
          }
          if (['rich', 'mine', 'terminal'].includes(key)) {
            await film.locator('.currency-particle').first().waitFor({ timeout: 3300 });
            await shot(p, key + '-earning');
          }
          if (['bust', 'final'].includes(key)) {
            await p.waitForTimeout(535);
            await shot(p, key + '-heart');
          }
          await p.locator(ready).waitFor({ timeout: 5500 });
          if (key === 'tips') {
            await expect(p.getByTestId('tip-card')).toBeVisible();
            await p.locator('.resolution-rows button').filter({ hasText: 'Interest' }).click();
          }
          await shot(p, key);
          await p.waitForTimeout(1200);
          if (key !== 'final') {
            await film.locator('footer button').click();
            if (key === 'rich') {
              await p.waitForTimeout(275);
              await shot(p, 'payment');
            }
            await expect(film).toHaveCount(0, { timeout: 5000 });
            if (key === 'guardian') {
              await p.locator('.cq-C[data-ready=true]').waitFor({ timeout: 11500 });
              await shot(p, 'conquest');
            }
            await p.waitForTimeout(1200);
          }
        }
        console.log(
          'beats',
          key,
          await p.evaluate(() => JSON.stringify([(window as any).moments, (window as any).wallet])),
        );
        expect(errors).toEqual([]);
      }
    } finally {
      await ctx.close();
      await p.video()!.saveAs(root + key + '.webm');
    }
  });

test('payment interruption restores the same collection and settles once', async ({ page: p }) => {
  await p.setViewportSize({ width: 667, height: 375 });
  await play(p, 'rich', 'accelerated');
  const film = p.locator('.resolution-film');
  const next = p.locator(ready + ' footer button');
  await next.waitFor();
  await p.addStyleTag({ content: 'html { font-size: 125% !important }' });
  await expect(next).toBeInViewport();
  await next.click();
  await expect(film).toHaveAttribute('data-phase', 'pay');
  await p.reload();
  await p.getByRole('button', { name: /^Continue Free Play/ }).click();
  await next.waitFor();
  await expect(p.locator('[data-counter=gold]')).toHaveText('+18G');
  await expect(p.locator('[data-counter=temper]')).toHaveText('+15T');
  await expect(p.getByTestId('stat-gold')).toContainText('100');
  const wallet = await next.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
    return new Promise<string[]>((resolve) => {
      let values: string[] = [];
      const observe = () => {
        if (!document.querySelector('.resolution-film')) return resolve(values);
        values = ['gold', 'temper'].map(
          (k) => document.querySelector('[data-testid=stat-' + k + ']')?.textContent ?? '',
        );
        requestAnimationFrame(observe);
      };
      observe();
    });
  });
  expect(wallet).toEqual(['Gold118G', 'Temper15T']);
  await expect(p.locator('.resolution-film .currency-particle')).toHaveCount(0);
});

test('freeze, resume and remount during collection', async ({ page: p }) => {
  await play(p, 'partial', 'sequenced');
  const collecting = p.locator('.resolution-film[data-phase=collect]');
  await collecting.waitFor();
  const session = await p.context().newCDPSession(p);
  try {
    await session.send('Page.setWebLifecycleState', { state: 'frozen' });
    await p.waitForTimeout(250);
  } finally {
    await session.send('Page.setWebLifecycleState', { state: 'active' });
    await session.detach();
  }
  await p.reload();
  await p.getByRole('button', { name: /^Continue Free Play/ }).click();
  await p.locator(ready).waitFor();
  await expect(p.locator('[data-counter=gold]')).toHaveText('+17G');
  await expect(p.locator('[data-counter=temper]')).toHaveText('+15T');
  await expect(p.getByTestId('stat-gold')).toContainText('100');
});
