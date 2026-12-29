import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const root = 'artifacts/phase-7d2c/';
const media = !!process.env.CAMP_MEDIA;
for (const sub of ['screenshots', 'recordings']) mkdirSync(root + sub, { recursive: true });
for (const [name, stop, speed = 'sequenced', width = 390, height = 844] of [
  ['trainer', 'trainer'],
  ['dealer', 'dealer'],
  ['inferno', 'inferno'],
  ['smith', 'smith'],
  ['visit', 'visit'],
  ['landscape', 'smith', 'sequenced', 667, 375],
  ['accelerated', 'dealer', 'accelerated'],
  ['instant', 'trainer', 'instant'],
  ['reload', 'inferno'],
  ['ordinary', 'ordinary'],
  ['historical', 'historical', 'instant'],
] as const)
  test('campaign ' + name, async ({ browser, baseURL }) => {
    const size = { width, height };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      ...(media && { recordVideo: { dir: root + 'raw', size } }),
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(8500);
    await page.addInitScript((v) => localStorage.setItem('roll-call:game-speed', v), speed);
    const resume = () => page.getByRole('button', { name: /^Continue Free Play/ }).click();
    const shot = async (tag: string) => {
      if (media) await page.screenshot({ path: root + 'screenshots/' + name + '-' + tag + '.png' });
    };
    const film = page.locator('.camp-film');
    const id = (s: string) => page.getByTestId(s);
    const tabs = page.getByRole('tab');
    try {
      await page.goto('/camp-review?reset&stop=' + stop);
      const timing = page
        .evaluate(
          () =>
            new Promise<number[]>((resolve) => {
              const times: number[] = [];
              const begin = performance.now();
              function frame(t: number) {
                const f = document.querySelector('.camp-film');
                if (f) times.push(t);
                if (
                  (times.length && (!f || f.querySelector('[aria-live][aria-hidden=false]'))) ||
                  t - begin > 8000
                ) {
                  const gaps = times
                    .slice(1)
                    .map((n, i) => n - times[i])
                    .sort((a, b) => a - b);
                  resolve([
                    times.length,
                    Math.round(times.at(-1)! - times[0]),
                    gaps[Math.floor(gaps.length * 0.95)],
                  ]);
                } else requestAnimationFrame(frame);
              }
              requestAnimationFrame(frame);
            }),
        )
        .catch(() => []);
      await resume();
      if (stop === 'historical') {
        await expect(id('dice-shop')).toBeVisible();
        return;
      }
      await expect(film).toBeVisible();
      if (name === 'reload') {
        await page.waitForTimeout(650);
        await page.reload();
        await resume();
        await expect(film).toBeVisible();
      }
      const visit = stop === 'visit' || stop === 'ordinary';
      const start = Date.now();
      if (speed !== 'instant') {
        await page.waitForTimeout(
          visit ? 340 : speed === 'accelerated' ? 630 : stop === 'inferno' ? 1990 : 1510,
        );
        await shot('emerge');
      }
      if (!visit) {
        const button = film.getByRole('button', { name: 'CONTINUE' });
        await expect(button).toBeVisible();
        console.log(name, 'ready', Date.now() - start);
        await page.waitForTimeout(media ? 900 : 350);
        await shot('ready');
        await button.click();
      }
      await expect(film).toHaveCount(0);
      const service =
        stop === 'inferno'
          ? 'flame-offer-'
          : stop === 'smith'
            ? 'forge-shop'
            : stop === 'dealer'
              ? 'dice-shop'
              : 'training-shop';
      await expect(page.locator('[data-testid^="' + service + '"]').first()).toBeVisible();
      console.log(name, await timing);
      await expect(id('stat-temper')).toHaveCount(stop === 'smith' || stop === 'ordinary' ? 1 : 0);
      await page.waitForTimeout(1120);
      await shot('service');
      if (stop === 'inferno') {
        await page.getByText('SELECT FLAME', { exact: true }).first().click();
        if (name === 'inferno') {
          for (const side of ['1', 'right']) {
            await page.locator('[data-testid^=stoke-flame-][data-testid$="-' + side + '"]').click();
            await expect(page.getByText('FINISH INVESTING')).toBeEnabled();
            await page.waitForTimeout(520);
            await shot(side);
          }
        }
        await page.getByText('FINISH INVESTING').click();
        await expect(id('shop-stage-flames')).toBeVisible();
        await page.waitForTimeout(1200);
        await shot('opening');
      } else if (stop === 'dealer') {
        await expect(tabs).toHaveCount(2);
        await page.locator('[data-testid^=buy-die-]:enabled').first().click();
        await expect(page.getByRole('button', { name: 'Purchased' })).toBeVisible();
        await page.waitForTimeout(560);
        await shot('purchase');
      } else if (stop === 'smith' || stop === 'ordinary') {
        await expect(tabs).toHaveCount(4);
        for (const stage of ['train', 'shop', 'flames', 'forge']) {
          await id('shop-stage-' + stage).click();
          await page.waitForTimeout(290);
        }
      } else await expect(tabs).toHaveCount(0);
      await page.waitForTimeout(650);
      expect(errors).toEqual([]);
    } finally {
      await ctx.close();
      if (media) {
        const v = page.video()!;
        await v.saveAs(root + 'recordings/' + name + '.webm');
        await v.delete();
      }
    }
  });

test('responsive services and persistence across a pending and completed discovery', async ({ page }) => {
  test.setTimeout(85000);
  const sizes = [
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
  const enter = () => page.getByRole('button', { name: /^Continue Free Play/ }).click();
  await page.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'instant'));
  for (const [stop, service] of [
    ['trainer', 'training-shop'],
    ['dealer', 'dice-shop'],
    ['smith', 'forge-shop'],
    ['inferno', 'flame-offer-'],
  ]) {
    await page.goto('/camp-review?reset&stop=' + stop);
    await enter();
    const ack = page.locator('.camp-film button');
    await expect(ack).toHaveText('CONTINUE');
    await page.reload();
    await enter();
    await expect(ack).toHaveText('CONTINUE');
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect(ack).toBeInViewport({ ratio: 0.98 });
      await expect(page.locator('.camp-title')).toBeInViewport();
    }
    await ack.click();
    const content = page.locator('[data-testid^="' + service + '"]').first();
    await expect(content).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await enter();
    await expect(content).toBeVisible();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect(content).toBeInViewport();
      if (stop !== 'inferno')
        await expect(page.getByTestId('shop-progression-action')).toBeInViewport({ ratio: 0.95 });
      for (const tab of await page.getByRole('tab').all()) await expect(tab).toBeInViewport({ ratio: 0.98 });
      if (media && width === 320)
        await page.screenshot({ path: root + 'screenshots/' + stop + '-narrow.png' });
    }
  }
});
test('Round results reach Training and an accepted purchase never reopens arrival', async ({ page }) => {
  await page.goto('/camp-review?reset&stop=receipt&speed=instant');
  await page.getByRole('button', { name: /^Continue Free Play/ }).click();
  await page.getByText('CONTINUE →', { exact: true }).click();
  const ack = page.locator('.camp-film button');
  await expect(ack).toHaveText('CONTINUE');
  await page.waitForTimeout(360); // deliberate post-reveal tap guard
  await ack.click();
  await page.getByTestId('train-ones').click();
  await expect(page.getByTestId('stat-gold')).toContainText('5');
  await page.getByTestId('shop-progression-action').click();
  await expect(page.getByTestId('training-shop')).toHaveCount(0);
  await expect(page.locator('.camp-film')).toHaveCount(0);
});

test('staged Smith operations spend Temper once and persist the result', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'instant'));
  for (const stop of ['fusion', 'forge']) {
    await page.goto('/camp-review?stop=' + stop + '&reset');
    const enter = () => page.getByRole('button', { name: /^Continue Free Play/ }).click();
    await enter();
    const confirm = page.getByTestId('forge-confirm');
    const balance = page.getByTestId('stat-temper');
    await expect(confirm).toBeEnabled();
    const before = await balance.textContent();
    if (media) await page.screenshot({ path: root + 'screenshots/' + stop + '-preview.png' });
    await confirm.click();
    await expect(confirm).toHaveCount(0);
    await expect(balance).not.toHaveText(before!);
    const after = await balance.textContent();
    await page.reload();
    await enter();
    await expect(balance).toHaveText(after!);
    await expect(confirm).toHaveCount(0);
  }
});

test('Time Machine restores the opening after the gift and before the Smith', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'instant'));
  await page.goto('/camp-review?stop=machine&reset');
  const enter = () => page.getByRole('button', { name: /^Continue Free Play/ }).click({timeout:9000});
  await enter();
  await expect(page.getByTestId('stat-temper')).toBeVisible();
  await page.getByTestId('item-inventory-mobile').click();
  await page.getByRole('button', { name: 'Use Time Machine' }).click({timeout:5000});
  await expect(page.getByTestId('forge-shop')).toHaveCount(0);
  await page.waitForTimeout(650);
  await page.reload();
  await enter();
  await expect(page.getByTestId('stat-temper')).toHaveCount(0);
  await expect(page.getByTestId('shop-stage-forge')).toHaveCount(0);
  await expect(page.locator('.camp-film')).toHaveCount(0);
});
test('conquest receipt reaches one gift, one investment session and a single boundary shop',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('roll-call:game-speed','instant'));
  await page.goto('/camp-review?reset&stop=conquest');
  await page.getByRole('button',{name:/^Continue Free Play/}).click({timeout:9000});
  await page.getByText('CONTINUE →',{exact:true}).click({timeout:5000});
  const ack=page.locator('.camp-film[data-take=Inferno] button');
  await expect(ack).toHaveText('CONTINUE');
  await page.waitForTimeout(360);
  await ack.click();
  await page.getByText('SELECT FLAME',{exact:true}).first().click({timeout:5000});
  await page.getByText('FINISH INVESTING').click({timeout:5000});
  await expect(page.getByRole('tab')).toHaveCount(3);
  await page.getByTestId('shop-progression-action').click({timeout:5000});
  await expect(page.getByTestId('shop-stage-indicator')).toHaveCount(0);
  await expect(page.locator('.camp-film')).toHaveCount(0);
  await expect(page.getByText('SELECT FLAME',{exact:true})).toHaveCount(0);
});
