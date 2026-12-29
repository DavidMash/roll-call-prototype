import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7d3d/';
const url = (args: string) => '/camp-review?reset&pockets&' + args;
const normal = { width: 390, height: 844 };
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
async function resume(p: Page) {
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 18000 });
}
async function shot(p: Page, name: string, delay = 450) {
  await p.waitForTimeout(delay);
  await p.screenshot({ path: root + 'screenshots/' + name + '.png' });
}
const scenes: Record<string, string> = {
  progression: 'stop=fresh',
  merchant: 'until=merchant',
  reward: 'until=reward',
  accelerated: 'demo=merchant',
  instant: 'demo=merchant',
  reduced: 'demo=merchant',
  early: 'demo=early',
  pelt: 'demo=pelt',
  full: 'demo=full',
  ally: 'demo=ally',
  fresh: 'stop=fresh',
  receipt: 'stop=receipt',
  trainer: 'stop=trainer',
  taught: 'until=taught',
  dealer: 'stop=dealer',
  treasury: 'stop=treasury',
  guardian: 'stop=chapter',
  inferno: 'stop=inferno',
  second: 'until=second',
  smith: 'stop=smith',
  third: 'stop=later',
  onroad: 'until=onroad',
  cartel: 'assignment=cartel&leg=2&scene=offer',
  replacement: 'demo=replacement',
  interrupt: 'demo=merchant',
  disabled: 'demo=merchant',
  narrow: 'demo=full',
  wide: 'demo=full',
};
for (const [key, args] of Object.entries(scenes)) {
  test('view ' + key, async ({ browser, baseURL }) => {
    const movie = [
      'progression',
      'merchant',
      'reward',
      'early',
      'accelerated',
      'instant',
      'reduced',
      'pelt',
      'trainer',
      'narrow',
      'wide',
      'ally',
    ].includes(key);
    const viewport =
      key === 'narrow' ? { width: 320, height: 568 } : key === 'wide' ? { width: 667, height: 375 } : normal;
    const ctx = await browser.newContext({
      baseURL,
      viewport,
      reducedMotion: key === 'reduced' ? 'reduce' : 'no-preference',
      ...(movie ? { recordVideo: { dir: root + 'raw', size: viewport } } : {}),
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8500);
    const id = (v: string) => p.getByTestId(v);
    const btn = (name: RegExp) => p.getByRole('button', { name }).first();
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const tips = ['merchant', 'reward', 'interrupt', 'reduced', 'instant', 'accelerated'].includes(key);
    const speed =
      key === 'accelerated'
        ? 'accelerated'
        : [
              'progression',
              'instant',
              'pelt',
              'ally',
              'guardian',
              'treasury',
              'taught',
              'second',
              'third',
              'onroad',
              'receipt',
              'cartel',
              'full',
              'wide',
              'narrow',
              'early',
            ].includes(key)
          ? 'instant'
          : 'standard';
    await p.addInitScript(
      ({ speed, tips }) => {
        localStorage.setItem('roll-call:game-speed', speed);
        localStorage.setItem('roll-call:tips-enabled', String(tips));
        const w = window as unknown as Window & { flights: number; motion: number };
        w.flights = 0;
        w.motion = 0;
        new MutationObserver((list) => {
          for (const m of list)
            for (const n of m.addedNodes)
              if (n instanceof HTMLElement && n.classList.contains('first-item-flight')) {
                w.flights++;
                w.motion += n.querySelectorAll('svg').length;
              }
        }).observe(document, { childList: true, subtree: true });
      },
      { speed, tips },
    );
    const inventory = id('header-item-inventory');
    const reload = async () => {
      await p.reload();
      await resume(p);
    };
    try {
      await p.goto(url(args));
      await resume(p);
      if (key === 'progression') {
        for (const stage of ['', 'until=second', 'until=onroad', 'until=merchant']) {
          if (stage) {
            await p.goto(url(stage));
            await resume(p);
          }
          await id('stat-round').waitFor();
          await p.waitForTimeout(1650);
        }
      } else if (args.includes('merchant') || key === 'reward') {
        const buy = key === 'reward' ? btn(/^TAKE$/) : p.locator('.merch-buy:enabled').first();
        await buy.waitFor();
        await expect(inventory).toHaveCount(0);
        if (key === 'interrupt' || key === 'reward') {
          await reload();
          await buy.waitFor();
          await expect(inventory).toHaveCount(0);
        }
        await shot(p, key + '-before');
        await buy.click();
        await expect(inventory).toBeVisible();
        if (key === 'interrupt') {
          await id('first-item-flight').waitFor({ state: 'attached' });
          await reload();
          await expect(inventory).toHaveAttribute('aria-label', /^1 of/);
          await expect(id('first-item-flight')).toHaveCount(0);
        }
        if (key === 'merchant') {
          await id('first-item-flight').waitFor({ state: 'attached' });
          await shot(p, 'flight', 160);
        }
        if (key === 'reward') {
          const prep = p.getByText('ENCOUNTER PREPARATION', { exact: true });
          await prep.waitFor();
          await btn(/got it/i).click();
        }
        if (tips) await expect(id('tip-card')).toContainText('Items are stored here', { timeout: 12000 });
        else await expect(id('tip-card')).toHaveCount(0);
        await expect(inventory).toHaveAttribute('aria-label', /^1 of/);
        await shot(p, key, 950);
        if (key !== 'interrupt') {
          const info = await p.evaluate(() => [(window as any).flights, (window as any).motion]);
          expect(info).toEqual([
            speed === 'instant' ? 0 : 1,
            speed === 'instant' || key === 'reduced' ? 0 : 1,
          ]);
        }
        if (key === 'merchant') {
          await reload();
          await expect(id('tip-card')).toContainText('Items are stored here');
          await btn(/got it/i).click();
          await p.waitForTimeout(350);
          await reload();
          await expect(inventory).toBeVisible();
          await expect(p.getByText(/Items are stored here/)).toHaveCount(0);
        }
        if (key === 'reward') {
          await reload();
          await expect(inventory).toHaveAttribute('aria-label', /^1 of/);
          await expect(btn(/^Quest$/)).toHaveCount(0);
          await expect(btn(/^TAKE$/)).toHaveCount(0);
        }
      } else if (['trainer', 'dealer', 'inferno', 'smith'].includes(key)) {
        const proceed = p.locator('.camp-film').getByRole('button', { name: /continue/i });
        await proceed.waitFor();
        await shot(p, key + '-discovery', 750);
        await proceed.click();
        await p.locator('.camp-film').waitFor({ state: 'detached' });
        await expect(inventory).toHaveCount(0);
        await expect(id('stat-temper')).toHaveCount(key === 'smith' ? 1 : 0);
        await shot(p, key, 1000);
        if (key === 'inferno') {
          await p.getByText('SELECT FLAME', { exact: true }).first().click();
          await p.locator('[data-testid^=stoke-flame-][data-testid$="-1"]').first().click();
          await shot(p, 'invest', 700);
          await p.getByText('FINISH INVESTING').click();
          await id('shop-stage-flames').waitFor();
          await shot(p, 'opening');
        }
      } else if (key === 'early') {
        await id('item-inventory-mobile').click();
        await btn(/Use Whistle/).click();
        await expect(inventory).toHaveAttribute('aria-label', /^0 of/);
        await shot(p, 'empty', 1000);
        await reload();
        await expect(inventory).toHaveAttribute('aria-label', /^0 of/);
        await p.goto(url('stop=fresh'));
        await resume(p);
        await id('stat-round').waitFor();
        await expect(inventory).toHaveCount(0);
        await shot(p, 'new-run');
      } else if (key === 'pelt') {
        await id('scorecard-row-chance').click();
        await shot(p, 'hunt');
        await id('play-action').click();
        await expect(inventory).toHaveAttribute('aria-label', /^1 of/);
        await shot(p, key, 1100);
      } else if (key === 'replacement') {
        await p.locator('.merch-buy:enabled').first().click();
        await p.getByRole('dialog').waitFor();
        await reload();
        await expect(inventory).toHaveAttribute('aria-label', /^3 of/);
        await expect(p.getByRole('dialog')).toHaveCount(0);
      } else if (key === 'guardian' || key === 'treasury') {
        await id('shop-progression-action').click();
        await btn(/^Begin (Round|Battle|Trial)/i).waitFor();
        await shot(p, key);
        if (key === 'guardian') {
          await btn(/^Begin/i).click();
          await p.locator('.duel-names').waitFor();
          await shot(p, 'battle');
        }
      } else {
        if (key === 'ally') {
          await id('shop-progression-action').click();
          await btn(/^Begin Battle/i).click({ timeout: 20000 });
          await p.locator('.duel-names').waitFor();
        } else await id('stat-round').waitFor();
        if (['full', 'wide', 'narrow', 'ally'].includes(key))
          await expect(inventory).toHaveAttribute('aria-label', /^5 of/);
        else await expect(inventory).toHaveCount(0);
        if (key === 'onroad') await expect(btn(/^Quest$/)).toBeVisible();
        if (key === 'second') {
          await id('flames-strip').waitFor();
          await expect(id('stat-temper')).toHaveCount(0);
        }
        await shot(p, key, 1100);
        if (key === 'ally') {
          await p.locator('.duel-names .opponent').click();
          await expect(p.locator('.duel-names .opponent')).toHaveAttribute('aria-pressed', 'true');
          await shot(p, 'opponent');
        }
      }
      expect(errors).toEqual([]);
    } catch (e) {
      console.log(key, errors, (await p.locator('body').innerText()).slice(0, 500));
      throw e;
    } finally {
      await ctx.close();
      if (movie) await p.video()!.saveAs(root + 'recordings/' + key + '.webm');
    }
  });
}

for (const [step, preset, dice] of [
  ['minimal', 'stop=fresh', 5],
  ['loaded', 'demo=full', 7],
  ['flames', 'until=second', 5],
  ['quest', 'assignment=pilgrim&leg=3&scene=active', 5],
  ['depleted', 'demo=early', 5],
] as const) {
  test('rotate ' + step, async ({ page: p }) => {
    await p.addInitScript(() => {
      localStorage.setItem('roll-call:game-speed', 'instant');
      localStorage.setItem('roll-call:tips-enabled', 'false');
    });
    await p.goto(url(preset));
    await resume(p);
    if (step === 'depleted') {
      await p.locator('[data-pocket]:visible').first().click();
      await p.getByRole('button', { name: 'Use Whistle' }).click();
      await expect(p.getByTestId('header-item-inventory')).toHaveAttribute('aria-label', /^0 of/);
    }
    await p.getByTestId('play-action').waitFor();
    const cdp = await p.context().newCDPSession(p);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      if (width === 412) {
        await p.evaluate(() => (document.documentElement.style.fontSize = '115%'));
        await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
        await cdp.send('Page.setWebLifecycleState', { state: 'active' });
      } else await p.evaluate(() => (document.documentElement.style.fontSize = ''));
      await p.waitForTimeout(200);
      const result = await p.evaluate(() => {
        const boxes = (selector: string) =>
          [...document.querySelectorAll(selector)]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.height > 0);
        const row = boxes('.game-title-block,.hud-resources,.hud-items,.hud-controls');
        const dice = boxes('.die-slot[data-die-id]');
        const controls = boxes('.menu-trigger,[data-testid=play-action],[data-testid=manual-reroll]');
        const overlaps = (rs: DOMRect[]) => rs.some((r, i) => i > 0 && r.left + 1 < rs[i - 1].right);
        const clipped = [...row, ...dice, ...controls].some(
          (r) => r.x < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1,
        );
        return [
          row.length,
          dice.length,
          controls.length,
          overlaps(row),
          overlaps(dice),
          clipped,
          document.documentElement.scrollWidth > innerWidth + 1,
        ];
      });
      if (step === 'loaded' || (step === 'minimal' && width === 320)) await shot(p, step + '-' + width, 50);
      expect
        .soft(result, step + ' ' + width)
        .toEqual([step === 'loaded' || step === 'depleted' ? 4 : 3, dice, 3, false, false, false, false]);
    }
    await cdp.detach();
  });
}

test('track all six presenters, including compulsory assignments', async ({ page: p }) => {
  await p.addInitScript(() => {
    localStorage.setItem('roll-call:game-speed', 'instant');
    localStorage.setItem('roll-call:tips-enabled', 'false');
  });
  for (const presenter of ['caravan', 'cartel', 'collector', 'hunter', 'pilgrim', 'hexer']) {
    await p.goto(url('assignment=' + presenter + '&leg=2&scene=active'));
    await resume(p);
    const tracker = p.getByRole('button', { name: /^Quest$/ });
    await expect(tracker, presenter).toBeVisible();
    await expect(p.getByTestId('header-item-inventory')).toHaveCount(0);
    await tracker.click();
    await expect(p.getByRole('dialog')).toBeVisible();
    await p.keyboard.press('Escape');
    await expect(p.getByRole('dialog')).toHaveCount(0);
  }
});

test('cancel at first paint without replaying an acquisition', async ({ page: p }) => {
  await p.addInitScript(() => {
    localStorage.setItem('roll-call:game-speed', 'standard');
    localStorage.setItem('roll-call:tips-enabled', 'true');
    new MutationObserver((_, observer) => {
      if (!document.querySelector('[data-receiving]')) return;
      observer.disconnect();
      window.dispatchEvent(new Event('resize'));
      document.documentElement.dataset.cancelled = 'yes';
    }).observe(document, { childList: true, subtree: true });
  });
  await p.goto(url('demo=merchant'));
  await resume(p);
  await p.locator('.merch-buy:enabled').first().click();
  await expect(p.locator('html')).toHaveAttribute('data-cancelled', 'yes');
  await expect(p.locator('[data-receiving],.first-item-flight')).toHaveCount(0);
  await p.reload();
  await resume(p);
  await expect(p.getByTestId('header-item-inventory')).toHaveAttribute('aria-label', /^1 of/);
  await expect(p.getByTestId('tip-card')).toContainText('Items are stored here');
  await expect(p.locator('[data-receiving],.first-item-flight')).toHaveCount(0);
});
