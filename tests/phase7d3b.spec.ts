import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { visiblePipCount } from './helpers/visiblePipCount';
const root = 'artifacts/phase-7d3b/',
  media = !!process.env.CAMP_MEDIA,
  lab = '/map-lab?road=1&clean=1&';
const shot = async (p: Page, key: string) => {
  if (media) await p.screenshot({ path: root + 'screenshots/' + key + '.png' });
};
const resume = (p: Page) => p.getByRole('button', { name: /^Continue Free Play/ }).click();
async function enter(p: Page, stop: string) {
  await p.goto('/camp-review?reset&road&stop=' + stop);
  await resume(p);
}
async function measure(p: Page) {
  await p.addInitScript(() => {
    const times: Record<string, number> = {},
      frames: number[] = [];
    let prev = 0;
    Object.assign(window, {
      report: () => {
        const a = frames.slice().sort((x, y) => x - y);
        return JSON.stringify({
          times,
          frames: [a.length, ...[0.5, 0.95, 0.99].map((f) => a[Math.floor(f * a.length)])],
        });
      },
    });
    function tick(t: number) {
      let active = false;
      for (const selector of [
        '.prologue',
        '[data-travel]',
        '.camp-film',
        '.dice-dock .die-selection-target',
        '.encounter-intro',
      ]) {
        if (document.querySelector(selector)) {
          times[selector] ??= Math.round(t);
          active = true;
        } else if (times[selector]) times[selector + ' end'] ??= Math.round(t);
      }
      if (active && prev) frames.push(t - prev);
      prev = active ? t : 0;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
async function leave(p: Page, key: string) {
  await p.getByTestId('shop-progression-action').click();
  if (key === 'third') await p.getByTestId('hexer-continue').click();
  else await p.getByRole('button', { name: 'Decline', exact: true }).click();
  await p.locator('[data-travel][data-round="1"]').waitFor();
  await p.waitForTimeout(710);
  await shot(p, key + '-road');
  await p.waitForTimeout(1520);
}
for (const name of [
  'fresh',
  'accelerated',
  'reduced',
  'landscape',
  'castle',
  'conquest',
  'third',
  'treasury',
  'trainer',
  'dealer',
  'title-A',
  'title-B',
  'title-C',
  'quest',
  'merchant',
  'police',
]) {
  test('film ' + name, async ({ browser, baseURL }) => {
    test.skip(!media && !['fresh', 'castle', 'conquest', 'third'].includes(name));
    test.setTimeout(46000);
    const size = name === 'landscape' ? { width: 844, height: 390 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      reducedMotion: name === 'reduced' ? 'reduce' : 'no-preference',
      ...(media && { recordVideo: { dir: root + 'raw', size } }),
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(10500);
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await measure(p);
    try {
      if (name.startsWith('title-') || ['quest', 'merchant', 'police'].includes(name)) {
        const title = name.startsWith('title-');
        await p.goto(
          lab +
            (title
              ? 'intro=' + name.at(-1)
              : 'event=' +
                name +
                '&round=' +
                ({ quest: 1, merchant: 3, police: 4 } as Record<string, number>)[name]),
        );
        await p.locator(title ? '.prologue' : '[data-sign=' + name + ']').waitFor();
        await p.waitForTimeout(title ? 1130 : 135);
        if (title) await shot(p, name);
        await p.locator(title ? '[data-travel]' : '.road-stop').waitFor();
        await p.waitForTimeout(640);
      } else if (['fresh', 'accelerated', 'reduced', 'landscape'].includes(name)) {
        if (name === 'accelerated')
          await p.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'accelerated'));
        await p.goto('/?guest=1&seed=clock-22');
        const start = p.getByRole('button', { name: 'FREE PLAY', exact: true });
        await start.waitFor();
        console.log('landing', await p.evaluate(() => performance.now()));
        await start.click();
        await p.locator('.prologue').waitFor();
        if (name === 'reduced') await expect(p.locator('.prologue i')).toHaveCount(0);
        await p.waitForTimeout(name === 'accelerated' ? 720 : 1430);
        await shot(p, name);
        await p.locator('[data-travel]').waitFor();
        await expect(p.locator('[data-location]')).toHaveCount(7);
        await p.waitForTimeout(name === 'accelerated' ? 330 : 720);
        await shot(p, name + '-road');
        await p.getByText('GOT IT', { exact: true }).first().click();
        const dice = p.locator('.dice-dock [data-die-id]');
        await expect(dice).toHaveCount(5);
        for (const die of await dice.all()) {
          const rank = Number(
            (await die.locator('.die-selection-target').getAttribute('aria-label'))!.match(/face (\d)/)![1],
          );
          await expect.poll(() => visiblePipCount(die)).toBe(rank);
        }
        await shot(p, name + '-dice');
      } else {
        await enter(p, name === 'castle' ? 'chapter' : name);
        if (name === 'conquest' || name === 'third') {
          await p.waitForTimeout(700);
          await p.getByText('CONTINUE →', { exact: true }).click();
          await p.locator('.chapter-name').waitFor();
          await p.waitForTimeout(1410);
          await shot(p, name);
          await p.locator('.camp-film').waitFor();
          await p.waitForTimeout(830);
          await shot(p, name + '-camp');
          if (name === 'conquest') {
            const ack = p.locator('.camp-film[data-take=Inferno] button');
            await expect(ack).toHaveText('CONTINUE', { timeout: 6500 });
            await p.waitForTimeout(880);
            await ack.click();
          } else {
            await p.locator('.encounter-intro').waitFor();
            await p.getByRole('button',{name:/Skip dialogue/}).click();
          }
          const gift = p.getByText('SELECT FLAME', { exact: true }).first();
          const finish = p.getByText(/^(FINISH INVESTING|Not now)$/i).first();
          await gift.or(finish).first().waitFor();
          if (await gift.isVisible()) {
            await p.waitForTimeout(790);
            await shot(p, name + '-gift');
            await gift.click();
          }
          await finish.waitFor();
          await p.waitForTimeout(580);
          await finish.click();
          if (name === 'third')
            await p.getByText('Continue to Camp', { exact: true }).click();
          await expect(p.getByRole('tab')).toHaveCount(name === 'third' ? 4 : 3, { timeout: 6500 });
          await shot(p, name + '-shop');
          await leave(p, name);
        } else if (name === 'trainer' || name === 'dealer') {
          await p.locator('.camp-film').waitFor();
          await p.waitForTimeout(1590);
          await shot(p, name);
          await p.waitForTimeout(2270);
        } else {
          await p.getByTestId('shop-progression-action').click();
          await p.locator('[data-travel]').waitFor();
          await p.waitForTimeout(800);
          await shot(p, name + '-road');
          if (name === 'castle') {
            await p.locator('.encounter-intro[data-beat=line]').waitFor();
            await p.waitForTimeout(820);
            await shot(p, 'flavor');
            await p.locator('.encounter-intro[data-beat=identity]').waitFor();
            await p.waitForTimeout(610);
            await shot(p, 'identity');
            await expect(p.getByTestId('trial-arrival')).toBeVisible({ timeout: 6500 });
          } else await p.waitForTimeout(2800);
          await shot(p, name);
        }
      }
      await p.waitForTimeout(550);
      expect(errors).toEqual([]);
    } catch (e) {
      console.log('stopped', name, (await p.locator('body').innerText()).slice(0, 360));
      throw e;
    } finally {
      console.log(name, await p.evaluate(() => (window as any).report()));
      const v = p.video();
      await ctx.close();
      if (v) {
        mkdirSync(root + 'recordings', { recursive: true });
        await v.saveAs(root + 'recordings/' + name + '.webm');
        await v.delete();
      }
    }
  });
}

test('breakpoints, typography, repeated dismissal and matched obstructions', async ({ page: p }) => {
  test.setTimeout(60000);
  const kingdoms = 'draconian clockwork hypnotized corrupted vassalized feudal militant'.split(' ');
  for (const [i, [width, height]] of [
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
  ].entries()) {
    await p.setViewportSize({ width, height });
    await p.goto(lab + 'intro=chapter&chapter=' + (i === 0 ? 123456 : i + 2) + '&kingdom=' + kingdoms[i % 7]);
    const heading = p.locator('.prologue h1');
    await heading.waitFor();
    await p.waitForTimeout(1270);
    const r = (await heading.boundingBox())!;
    expect(r.x >= 0 && r.y >= 0 && r.x + r.width <= width + 1 && r.y + r.height < height - 42).toBeTruthy();
    await shot(p, 'size-' + width);
    await p.locator('.prologue button').click();
    await expect(p.locator('[data-location]')).toHaveCount(7);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const [seed, chapter, kingdom] of [
    [10, 13, 'draconian'],
    [20, 11, 'clockwork'],
  ]) {
    for (const original of [1, 0]) {
      await p.goto(
        lab +
          'round=6&progress=100&seed=lantern-' +
          seed +
          '&kingdom=' +
          kingdom +
          '&chapter=' +
          chapter +
          '&original=' +
          original,
      );
      await p.locator('[data-origin]').waitFor();
      await shot(p, 'map-' + seed + '-' + original);
    }
  }
  await p.goto('/map-lab?road=1&progress=100');
  const c = await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  for (let i = 1; i <= 18; i++) {
    await p.getByRole('button', { name: 'Chapter', exact: true }).click();
    await p.locator('.prologue button').click();
    await p.locator('[data-origin]').waitFor();
    if (i % 6 === 0) {
      await c.send('HeapProfiler.collectGarbage');
      console.log(
        'cleanup',
        i,
        await c.send('Memory.getDOMCounters'),
        (await c.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value,
      );
    }
  }
});
test('reload bypasses decorative title and preserves the first gift', async ({ page: p }) => {
  await p.goto('/?guest=1&seed=clock-22');
  await p.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await p.locator('.prologue').waitFor();
  await p.waitForTimeout(460);
  await p.reload();
  await resume(p);
  await expect(p.locator('.dice-dock .die-selection-target')).toHaveCount(5);
  await expect(p.locator('.prologue')).toHaveCount(0);
  await enter(p, 'conquest');
  await p.getByText('CONTINUE →', { exact: true }).click();
  await p.locator('.chapter-name').waitFor();
  await p.waitForTimeout(870);
  await p.reload();
  await resume(p);
  await p.locator('.camp-film[data-take=Inferno]').waitFor();
  await p.reload();
  await resume(p);
  await p.locator('.camp-film button').click();
  await p.waitForTimeout(500);
  await p.locator('.camp-film button').click();
  await p.getByText('SELECT FLAME', { exact: true }).first().waitFor();
  await p.reload();
  await resume(p);
  await p.getByText('SELECT FLAME', { exact: true }).first().click();
  await p.getByText('FINISH INVESTING').waitFor();
});
test('Instant rewind restores discovery even after a reload', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.addInitScript(() => localStorage.setItem('roll-call:game-speed', 'instant'));
  await enter(p, 'machine');
  await p.getByTestId('item-inventory-mobile').click();
  await p.getByRole('button', { name: 'Use Time Machine' }).click();
  await p.locator('.camp-film[data-take=Inferno]').waitFor();
  await p.waitForTimeout(600);
  await p.reload();
  await resume(p);
  await expect(p.locator('.camp-film[data-take=Inferno] button')).toHaveText('CONTINUE');
});

test('opening readiness, rapid Skip and suspended travel restoration', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const url = '/?guest=1&seed=clock-22';
  const start = p.getByRole('button', { name: 'FREE PLAY', exact: true });
  await p.goto(url);
  await start.waitFor();
  const ready = await p.evaluate(() => performance.now());
  await start.click();
  const tips = p.getByText('GOT IT', { exact: true }).first();
  await tips.waitFor();
  const rolled = await p.evaluate(() => performance.now());
  await tips.click();
  const dice = p.locator('.dice-dock .die-selection-target');
  await expect(dice.first()).toBeEnabled();
  const ranks = () => dice.evaluateAll((ds) => ds.map((d) => d.getAttribute('aria-label')));
  const expected = await ranks();
  console.log(
    'navigation, roll through welcome, ready',
    ready,
    rolled,
    await p.evaluate(() => performance.now()),
  );
  const second = await p
    .context()
    .browser()!
    .newPage({ viewport: { width: 390, height: 844 } });
  try {
    await second.goto(p.url().split('?')[0] + url.slice(1));
    await second.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
    await second.locator('.prologue > button').dblclick();
    await second.locator('[data-travel]').waitFor();
    const c = await second.context().newCDPSession(second);
    await c.send('Page.setWebLifecycleState', { state: 'frozen' });
    await second.waitForTimeout(350);
    await c.send('Page.setWebLifecycleState', { state: 'active' });
    await second.reload();
    await resume(second);
    await expect(second.locator('.prologue')).toHaveCount(0);
    await expect
      .poll(() =>
        second
          .locator('.dice-dock .die-selection-target')
          .evaluateAll((ds) => ds.map((d) => d.getAttribute('aria-label'))),
      )
      .toEqual(expected);
  } finally {
    await second.close();
  }
});

test('paired signs remain clear across the six segment positions', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  for (const [event, label] of Object.entries({ quest: '??', merchant: '$!', police: '!!' })) {
    for (const round of [1, 2, 3, 4, 5, 6]) {
      await p.goto(lab + 'progress=50&event=' + event + '&round=' + round);
      const sign = p.locator('[data-sign=' + event + ']');
      await expect(sign).toHaveText(label);
      await expect(sign).toBeInViewport();
      await expect(p.locator('[data-segment]')).toHaveCount(round);
      if (round === ({ quest: 1, merchant: 3, police: 4 } as Record<string, number>)[event])
        await shot(p, event);
    }
  }
});
