import { test, expect } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

test('dense transition pixels, instance stability, swipes and reload', async ({ page: p }) => {
  const cdp = await p.context().newCDPSession(p);
  await p.addInitScript(() => {
    const state = ((window as any).probe = { webgl: 0, frames: [] as number[], long: [] as number[] });
    const seen = new WeakSet();
    for (const proto of [HTMLCanvasElement.prototype, OffscreenCanvas.prototype]) {
      const get = proto.getContext;
      (proto as any).getContext = function (...args: any[]) {
        const obj = Reflect.apply(get, this, args);
        if (obj && String(args[0]).includes('webgl') && !seen.has(obj)) {
          seen.add(obj);
          state.webgl++;
        }
        return obj;
      };
    }
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (state.long.length < 500) state.long.push(e.duration);
    }).observe({ type: 'longtask' });
    let t = 0;
    const tick = (n: number) => {
      if (t && state.frames.length < 2000) state.frames.push(n - t);
      t = n;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('/team-lab?match=Dense');
  await p.getByRole('button', { name: 'Skip', exact: true }).click();
  const ready = async () => {
    await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false');
    await expectPaintedTray(p);
  };
  await ready();
  const count = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return {
      dom: await cdp.send('Memory.getDOMCounters'),
      heap: (await cdp.send('Runtime.getHeapUsage')).usedSize,
      art: await p.evaluate(() => ({
        instances: document.querySelectorAll('[data-rive-instance-id]').length,
        canvas: document.querySelectorAll('.die canvas').length,
        webgl: (window as any).probe.webgl,
      })),
    };
  };
  const ids = () =>
    p
      .locator('[data-rive-instance-id]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-rive-instance-id')));
  await expect.poll(async () => (await ids()).length).toBe(await p.locator('.die').count());
  const first = await ids();
  const start = await count();
  const samples = [];
  for (let i = 0; i < 12; i++) {
    const dest = ['ally', 'human', 'opponent', 'human'][i % 4];
    samples.push(
      await p.evaluate(async (dest) => {
        const t = performance.now();
        document.querySelector<HTMLButtonElement>('.duel-names .' + dest)!.click();
        await new Promise((r) => setTimeout(r, 105));
        const visible = [...document.querySelectorAll<HTMLElement>('.duel-board .die')].filter((d) => {
          const r = d.getBoundingClientRect();
          return r.right > 0 && r.left < innerWidth && getComputedStyle(d).visibility === 'visible';
        });
        const blank = visible.filter((d) => {
          const c = d.querySelector('canvas')!;
          if (!c.width || !c.height) return true;
          return !c
            .getContext('2d')!
            .getImageData(0, 0, c.width, c.height)
            .data.some((v, i) => i % 4 === 3 && v > 160);
        });
        await new Promise<void>((resolve) => {
          const tick = () =>
            document.querySelector('.duel[data-moving=true]') ? requestAnimationFrame(tick) : resolve();
          tick();
        });
        return [visible.length, blank.length, performance.now() - t];
      }, dest),
    );
    await expect(p.locator('.duel')).toHaveAttribute('data-view', dest);
  }
  expect(await ids()).toEqual(first);
  expect(samples.every(([n, b]) => n > 0 && !b)).toBe(true);
  const end = await count();
  const perf = await p.evaluate(() => {
    const { frames, long } = (window as any).probe;
    frames.sort((a: number, b: number) => a - b);
    return [
      frames.length,
      frames[Math.floor(frames.length / 2)],
      frames[Math.floor(frames.length * 0.95)],
      long.length,
      Math.max(0, ...long),
    ];
  });
  console.log('motion', JSON.stringify({ start, end, perf, samples }));
  for (const [dx, view] of [
    [100, 'opponent'],
    [-100, 'human'],
    [-100, 'ally'],
    [100, 'human'],
  ] as const) {
    await p
      .locator('.human.duel-board:not(.away) .duel-caption,.duel-board:not(.away) .duel-caption')
      .first()
      .evaluate((el, dx) => {
        for (const type of ['touchstart', 'touchend']) {
          const touch = new Touch({
            identifier: 1,
            target: el,
            clientX: 180 + (type === 'touchend' ? dx : 0),
            clientY: 550,
          });
          el.dispatchEvent(
            new TouchEvent(type, { bubbles: true, touches: [touch], changedTouches: [touch] }),
          );
        }
      }, dx);
    await ready();
    await expect(p.locator('.duel')).toHaveAttribute('data-view', view);
  }
  await p.locator('.human [data-testid=scorecard-row-chance]').click();
  await p.reload();
  await ready();
  await expect(p.locator('.human .go')).toBeEnabled();
  await expect(p.locator('.duel')).toHaveAttribute('data-sequence', '0');
  for (let i = 0; i < 2; i++) {
    await p.getByRole('button', { name: 'Open menu' }).click();
    await p.getByRole('button', { name: 'Restart battle' }).click();
    await p.getByRole('button', { name: 'Skip', exact: true }).click();
    await ready();
    console.log('restart', await count());
  }
});
import { visiblePipCount } from './helpers/visiblePipCount';
test('Die zero and painted scoring effects belong to their own seat', async ({ page: p }) => {
  await p.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    function sample() {
      const seat = document.querySelector<HTMLElement>('.duel')?.dataset.view;
      const spark = document.querySelector<HTMLCanvasElement>('.ap-flight');
      if (
        spark &&
        spark
          .getContext('2d')!
          .getImageData(0, 0, spark.width, spark.height)
          .data.some((x) => x > 0)
      )
        seen.add(seat + '/' + spark.dataset.side + '/ap');
      const ink = document.querySelector<HTMLCanvasElement>('.score-contribution-flight canvas');
      if (
        ink &&
        ink.getBoundingClientRect().width &&
        ink
          .getContext('2d')!
          .getImageData(0, 0, ink.width, ink.height)
          .data.some((x) => x > 0)
      )
        seen.add(seat + '/contribution');
      if (document.querySelector('.score-flight i')?.getAnimations().length) seen.add(seat + '/transfer');
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await p.goto('/team-lab?match=Surfaces&fast');
  await p.locator('.skip-entry').click();
  for (const [seat, count] of [
    ['opponent', 1],
    ['ally', 6],
    ['human', 3],
  ] as const) {
    await p.locator('.duel-names .' + seat).click();
    await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false');
    await expect
      .poll(() => visiblePipCount(p.locator('.duel-board.' + seat + ' [data-die-id="0"]')))
      .toBe(count);
  }
  await p.locator('.human [data-testid=scorecard-row-threes]').click();
  await p.locator('.human .go').click();
  await expect(p.locator('.duel[data-sequence="3"][aria-busy=false]')).toBeVisible({ timeout: 18000 });
  const effects = await p.evaluate(() => [...(window as any).seen]);
  for (const seat of ['human', 'ally', 'opponent'])
    expect(effects).toEqual(
      expect.arrayContaining([seat + '/' + seat + '/ap', seat + '/transfer', seat + '/contribution']),
    );
});
