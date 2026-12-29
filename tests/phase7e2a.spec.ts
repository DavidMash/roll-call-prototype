import { test, expect, type Page } from '@playwright/test';
const root = 'artifacts/phase-7e2a/';
const open = async (p: Page, key: string, speed = 'sequenced') => {
  await p.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  await p.goto(
    (key === 'mine' ? '/treasury-review?id=mine&mode=win' : '/camp-review?impact=' + key) +
      '&reset&speed=' +
      speed,
  );
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 16000 });
  await p.getByTestId('scorecard-row-chance').click({ timeout: 10000 });
};
const shot = (p: Page, key: string) => p.screenshot({ path: root + key + '.png' });
test('ranges', async ({ page: p }) => {
  test.setTimeout(90000);
  p.on('pageerror', (e) => console.log('error', e.message));
  await p.setViewportSize({ width: 390, height: 844 });
  for (const k of ['short', 'exact', 'narrow', 'moderate', 'strong', 'extreme', 'sliver', 'first', 'timed']) {
    await open(p, k);
    const bar = p.getByTestId('round-goal-progress');
    await expect(bar.locator('.goal-projection')).toBeAttached();
    console.log(
      k,
      await bar.getAttribute('style'),
      (await bar.locator('.goal-projection').getAttribute('data-endpoint'))?.slice(0, 18),
    );
    expect(await bar.getAttribute('data-radiant')).toBe(['short', 'timed'].includes(k) ? null : 'true');
    await p.waitForTimeout(300);
    await shot(p, k);
  }
});
for (const k of [
  'terminal',
  'pelt',
  'pelt-next',
  'charge',
  'narrow',
  'sliver',
  'first',
  'extreme',
  'short',
  'mine',
  'fast',
  'instant',
  'still',
  'landscape',
  'threat',
  'recover',
]) {
  test('movie ' + k, async ({ browser, baseURL }) => {
    const size = k === 'landscape' ? { width: 667, height: 375 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      viewport: size,
      baseURL,
      reducedMotion: k === 'still' ? 'reduce' : 'no-preference',
      recordVideo: { dir: root + 'raw', size },
    });
    const p = await ctx.newPage(),
      v = p.video()!;
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    try {
      if (k === 'threat' || k === 'recover') {
        await p.goto(
          '/battle-preview?select=chance&' +
            (k === 'threat' ? 'character=Hunter&zone=25&humanAP=1' : 'build=stand&steps=chance&zone=103'),
        );
        await expect(p.locator('.duel-status')).toContainText(k === 'threat' ? 'THREATENS' : 'RECOVERY', {
          timeout: 13000,
        });
        await p.waitForTimeout(850);
        await shot(p, k);
        await p.waitForTimeout(450);
        await p.locator('.human .go').click();
        await p.waitForTimeout(7500);
        await shot(p, k + '-after');
      } else {
        const key = ['fast', 'instant', 'still', 'landscape'].includes(k) ? 'strong' : k;
        await open(p, key, k === 'fast' ? 'accelerated' : k === 'instant' ? 'instant' : 'sequenced');
        await p.waitForTimeout(550);
        if (k === 'charge') {
          const bar = p.getByTestId('round-goal-progress');
          const before = await bar.getAttribute('style');
          await p.locator('.charge-action').click();
          await p.waitForTimeout(800);
          expect(await bar.getAttribute('style')).not.toEqual(before);
        }
        await shot(p, k + '-play');
        await p.evaluate(() => {
          const w = window as any;
          w.samples = [];
          w.beats = [];
          let prev = performance.now();
          function sample(t: number) {
            const a = document.querySelector('.currency-particle');
            const status = [
              '.round-outcome-pulse',
              '.score-award',
              '.pot-flight',
              '.first-item-flight',
              '.currency-particle',
              '.round-summary-screen',
            ]
              .filter((s) => document.querySelector(s))
              .join(',');
            if (w.beats.at(-1)?.[1] !== status) w.beats.push([Math.round(t), status]);
            w.samples.push([t - prev, a?.getBoundingClientRect().x, a?.getBoundingClientRect().y]);
            prev = t;
            if (w.samples.length < 1600) requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        });
        await p.getByTestId('play-action').click();
        if (k.startsWith('pelt')) {
          await p.waitForFunction(() => !!document.querySelector('.first-item-flight'), null, {
            timeout: 18000,
          });
          await expect(p.locator('.score-flight')).toHaveCount(0);
          await p.waitForTimeout(230);
          await shot(p, k + '-flight');
          await expect(p.locator('[data-pocket]:visible')).toHaveCount(k === 'pelt' ? 1 : 2);
        } else if (k !== 'short') {
          if (!['instant', 'still', 'fast'].includes(k)) {
            await p.waitForFunction(() => !!document.querySelector('.round-outcome-pulse'), null, {
              timeout: 18000,
            });
            await shot(p, k + '-win');
          }
          await p.getByTestId('round-summary').waitFor({ timeout: 20000 });
        }
        await p.waitForTimeout(k === 'short' ? 4500 : 1600);
        console.log(
          k,
          await p.evaluate(() => {
            const w = window as any;
            const f = w.samples.map((x: number[]) => x[0]).sort((a: number, b: number) => a - b);
            return JSON.stringify([
              w.beats,
              f[f.length >> 1],
              f[Math.floor(f.length * 0.95)],
              w.samples.filter((a: number[]) => a[1] != null).slice(0, 24),
            ]);
          }),
        );
        await shot(p, k + '-end');
      }
      expect(errors).toEqual([]);
    } finally {
      await ctx.close();
      await v.saveAs(root + k + '.webm');
      await v.delete();
    }
  });
}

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
test('rotation and selection stability', async ({ page: p }) => {
  test.setTimeout(90000);
  const session = await p.context().newCDPSession(p);
  for (const key of ['sliver', 'extreme', 'mine', 'pelt-next', 'battle']) {
    if (key === 'battle') {
      await p.goto('/battle-preview?character=Hunter&zone=25&humanAP=3&select=chance');
      await expect(p.locator('[role=meter][data-radiant]')).toBeVisible();
    } else await open(p, key);
    const bar = key === 'battle' ? p.locator('.pressure [role=meter]') : p.getByTestId('round-goal-progress');
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(100);
      for (const element of [
        bar,
        key === 'battle' ? p.locator('.human .go') : p.getByTestId('play-action'),
        p.getByTestId('stat-gold'),
        ...(key === 'mine'
          ? [p.getByTestId('gold-pot')]
          : key === 'pelt-next'
            ? [p.locator('[data-pocket]:visible').first(), p.getByTestId('stat-temper')]
            : []),
      ]) {
        const rect = await element.boundingBox();
        expect(rect, key + ' ' + width + ' ' + element).toBeTruthy();
        expect(
          Math.min(rect!.x, rect!.y, width - rect!.x - rect!.width, height - rect!.y - rect!.height),
          key + ' ' + width + ' ' + element,
        ).toBeGreaterThanOrEqual(-1);
      }
    }
  }
  await open(p, 'charge', 'accelerated');
  const bar = p.getByTestId('round-goal-progress');
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 6; j++) {
      await p.locator('.charge-action').click();
      await expect(bar).toHaveAttribute('data-radiant', 'true');
      await p.locator('.die-selection-target').first().click();
      if (j % 2) await expect(bar).not.toHaveAttribute('data-radiant', 'true');
      await p.locator('.die-selection-target').first().click();
      if (!(await bar.locator('.goal-projection').count()))
        await p.getByTestId('scorecard-row-chance').click();
    }
    await session.send('HeapProfiler.collectGarbage');
    console.log(
      'stability',
      await session.send('Memory.getDOMCounters'),
      await p.evaluate(() => [document.getAnimations().length, document.querySelectorAll('*').length]),
    );
  }
});
test('optimized guest projection and final award', async ({ page: p }) => {
  await p.goto('/@vite/client');
  await p.evaluate(async () => {
    const root = '/src/';
    const { overkillReview } = await import(root + 'dev/overkillReview.ts');
    const { IndexedDbRunRepository, RUN_DATABASE_NAME } = await import(root + 'game/runRepository.ts');
    const { sessionForState, chunkForResolution } = await import(root + 'game/ledger.ts');
    const repo = new IndexedDbRunRepository(RUN_DATABASE_NAME + '-guest');
    const s = overkillReview('narrow');
    localStorage.setItem('roll-call:tips-enabled', 'false');
    await repo.commit('normal', sessionForState(s), [chunkForResolution(s, null, null, 0)]);
  });
  await p.route('**/*', (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.startsWith('/api/')) return r.fulfill({ json: { configured: false, user: null } });
    return r.fulfill({
      path: path.startsWith('/assets/') || path.endsWith('.svg') ? 'dist' + path : 'dist/index.html',
    });
  });
  await p.goto('/?guest=1');
  await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 10000 });
  await p.getByTestId('scorecard-row-chance').click();
  await expect(p.getByTestId('round-goal-progress')).toHaveAttribute('data-radiant', 'true');
  await p.getByTestId('play-action').click();
  await expect(p.getByTestId('summary-score')).toContainText('210 / 209', { timeout: 17000 });
});
for (const key of ['solo', 'ally', 'police', 'enforcer', 'hexer'])
  test('parked encounter ' + key, async ({ page: p }) => {
    p.on('pageerror', (e) => console.log(e.message));
    await p.goto('/camp-review?reset&victory=impact-' + key + '&speed=instant');
    await p.getByRole('button', { name: /^Continue Free Play/ }).click({ timeout: 10000 });
    if (key === 'solo')
      await p.getByRole('button', { name: 'Die 1 · 4', exact: true }).click({ timeout: 8000 });
    const row = p.locator('.human [data-testid=scorecard-row-chance]');
    await row.click({ timeout: 9000 });
    await expect(p.locator('.pressure [role=meter]')).toHaveAttribute('data-radiant', 'true');
  });

test('Pelt receipts survive reload and never fly on sale', async ({ page: p }) => {
  test.setTimeout(55000);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.addInitScript(() => {
    const w = window as any;
    w.flights = 0;
    new MutationObserver((list) =>
      list.forEach((m) =>
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement && n.classList.contains('first-item-flight')) w.flights++;
        }),
      ),
    ).observe(document, { childList: true, subtree: true });
  });
  for (const choice of ['sale', 'replace', 'held', 'instant']) {
    await open(
      p,
      choice === 'instant' ? 'pelt' : choice === 'held' ? 'pelt-held' : 'pelt-full',
      choice === 'instant' ? 'instant' : 'accelerated',
    );
    await p.getByTestId('play-action').click();
    if (choice === 'sale' || choice === 'replace') {
      const dialog = p.getByRole('dialog');
      await expect(dialog).toContainText('Make room for Pelt', { timeout: 10000 });
      expect(await p.evaluate(() => (window as any).flights)).toBe(0);
      if (choice === 'sale') {
        await p.locator('[data-incoming-pelt-sale]').click();
        await p.waitForTimeout(650);
        expect(await p.evaluate(() => (window as any).flights)).toBe(0);
        continue;
      }
      await dialog.getByText('SELECT TO SELL').first().click();
      await dialog.getByRole('button', { name: /Sell for .*Take/i }).click();
    }
    if (choice !== 'instant') {
      await p.waitForFunction(() => (window as any).flights === 1);
      await p.reload();
      await p.getByRole('button', { name: /^Continue Free Play/ }).click();
    }
    await expect(p.locator('[data-pocket]:visible')).toHaveCount(
      choice === 'replace' ? 3 : choice === 'held' ? 2 : 1,
    );
    expect(await p.evaluate(() => (window as any).flights)).toBe(0);
  }
});
