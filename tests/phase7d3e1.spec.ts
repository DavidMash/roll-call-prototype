import { test, expect, type Page } from '@playwright/test';
import { visitors } from '../src/dev/camp/visitor';
import { writeFileSync } from 'node:fs';
const out = 'artifacts/phase-7d3e1/';
const url = (query: string) => '/camp-lab?view=Visitors&clean=1&' + query;
const gardens = [
  'left=pines&right=pine&side=Left',
  'left=gate&right=wall&side=Right&heat=3',
  'left=water&right=grass&side=Left',
  'left=houses&right=barn&side=Right',
  'left=pines&right=houses&side=Right',
  'left=watch&right=gate&side=Left',
];
const films: Record<string, string> = {
  ...Object.fromEntries(visitors.map((id, i) => [id, 'visitor=' + id + '&' + gardens[i]])),
  sequence: 'visitor=Sequence&left=pines&right=houses',
  quick: 'visitor=caravan&pace=Quick&' + gardens[0],
  atmospheric: 'visitor=caravan&pace=Atmospheric&' + gardens[0],
  accelerated: 'visitor=cartel&speed=accelerated&' + gardens[1],
  reduced: 'visitor=caravan&reduced=1&' + gardens[0],
  landscape: 'visitor=caravan&' + gardens[1],
  skip: 'visitor=collector&' + gardens[3],
};
for (const [name, args] of Object.entries({ coldrun: films.caravan, ...films })) {
  test('record ' + name, async ({ browser, baseURL }) => {
    test.setTimeout(75000);
    const viewport = name === 'landscape' ? { width: 667, height: 375 } : { width: 390, height: 844 };
    const ctx = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: name === 'coldrun' ? undefined : { dir: out + 'raw', size: viewport },
    });
    const p = await ctx.newPage();
    const errors: string[] = [];
    p.on('pageerror', (e) => errors.push(e.message));
    try {
      await p.addInitScript(() => {
        const frames: number[] = [];
        let last = 0,
          eye: Element | null = null;
        const samples = { frames, start: 0, shown: 0, name: 0, done: 0, swaps: 0, dom: 0, svg: 0 };
        Object.assign(window, { samples });
        function sample(now: number) {
          const stage = document.querySelector<HTMLElement>('.visitor-film');
          if (stage) {
            if (!samples.start) samples.start = now;
            if (last) frames.push(now - last);
            last = now;
            const el = stage.querySelector('.character-art');
            if (eye && el !== eye) samples.swaps++;
            eye = el;
            const ms = Number(stage.dataset.ms);
            if (!samples.shown && ms > 2120) {
              samples.shown = now;
              samples.dom = document.querySelectorAll('*').length;
              samples.svg = document.querySelectorAll('svg *').length;
            }
            if (!samples.name && ms > 3500) samples.name = now;
            if (stage.dataset.ready === 'true') {
              samples.done = now;
              return;
            }
          }
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      await p.goto(url(args));
      const film = p.locator('.visitor-film');
      await film.waitFor({ timeout: 12000 });
      if (name === 'skip') {
        await p.waitForTimeout(1050);
        await film.getByRole('button').click();
        await p.keyboard.press('Enter');
      }
      for (const id of name === 'sequence' ? visitors : [args.split('&')[0].split('=')[1]]) {
        await p.locator('.visitor-film[data-id="' + id + '"][data-ready=true]').waitFor({ timeout: 12000 });
        await expect(p.locator('.encounter-line')).toHaveCSS('opacity', '1');
        await expect(p.locator('.character-art')).toHaveCount(1);
      }
      await p.waitForTimeout(2100);
      const data = await p.evaluate(() => (window as any).samples);
      expect(data.swaps).toBe(0);
      expect(data.done).toBeGreaterThan(data.start);
      const sorted: number[] = data.frames.sort((a: number, b: number) => a - b);
      const at = (p: number) => +sorted[Math.floor((sorted.length - 1) * p)].toFixed(1);
      console.log(
        'PROFILE',
        name,
        [
          data.start,
          data.name - data.start,
          data.done - data.start,
          at(0.5),
          at(0.95),
          at(1),
          data.dom,
          data.svg,
        ]
          .map(Math.round)
          .join(','),
      );
      writeFileSync(out + name + '.json', JSON.stringify(data));
      expect(errors).toEqual([]);
    } finally {
      await ctx.close();
      if (name !== 'coldrun') await p.video()!.saveAs(out + 'recordings/' + name + '.webm');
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
async function settle(p: Page) {
  await p.locator('.visitor-film').waitFor({ timeout: 9000 });
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.querySelectorAll('image'), (e) => {
        const im = new Image();
        im.src = e.href.baseVal;
        return im.decode();
      }),
    );
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
  });
}
async function snap(p: Page, name: string) {
  await p.screenshot({ path: out + 'screenshots/' + name + '.png' });
}
test('milestones and identities', async ({ page: p }) => {
  test.setTimeout(100000);
  await p.setViewportSize({ width: 390, height: 844 });
  const open = async (name: string, query: string, t: number) => {
    await p.goto(url(query + '&pause=1&at=' + t));
    await settle(p);
    await snap(p, name);
  };
  await p.goto(
    '/camp-lab?view=Cinema&film=Visit&prior=4&speed=sequenced&pause=1&clean=1&left=pines&right=houses',
  );
  await p.locator('.camp-film').waitFor();
  await p.waitForTimeout(300);
  await snap(p, 'ordinary');
  for (const t of [0, 780, 1020, 1340, 1580, 1750, 1950, 2300, 2660, 2980, 3250, 3550, 3800, 4350]) {
    await open('step-' + t, 'visitor=caravan&side=Left&left=pines&right=houses', t);
  }
  for (const [i, id] of visitors.entries()) {
    for (const [label, t] of [
      ['near', 2590],
      ['name', 3800],
      ['talk', 4350],
    ] as const)
      await open(id + '-' + label, 'visitor=' + id + '&' + gardens[i], t);
  }
  for (const side of ['Left', 'Right']) {
    for (const t of [1340, 2080])
      await open(side + t, 'side=' + side + '&visitor=hunter&left=pines&right=houses', t);
  }
  for (const heat of [0, 3]) await open('fire' + heat, 'heat=' + heat + '&' + gardens[0], 2430);
  for (const t of [1650, 2470, 4350]) await open('still' + t, 'reduced=1&' + gardens[0], t);
  for (const pace of ['Quick', 'Standard', 'Atmospheric'])
    await open(pace, 'pace=' + pace + '&' + gardens[0], 2350);
  await p.goto(url('details=1&visitor=cartel'));
  await p.locator('.quest-encounter').waitFor();
  await snap(p, 'read-only');
});

test('responsive passages and dialogue', async ({ page: p }) => {
  test.setTimeout(95000);
  for (const [name, side] of [
    ['caravan', 'Right'],
    ['hunter', 'Left'],
  ] as const) {
    for (const t of [1340, 2100, 2450, 3800, 4350]) {
      await p.goto(
        url('visitor=' + name + '&side=' + side + '&left=pines&right=houses&pause=1&heat=3&at=' + t),
      );
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        await p.evaluate(
          (large) => {
            document.documentElement.style.fontSize = large ? '130%' : '';
          },
          width === 320 || width === 667,
        );
        await settle(p);
        const data = await p.evaluate(() => {
          const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const visible = (r: DOMRect) =>
            r.x >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
          const box = rect('.character-art'),
            title = rect('.encounter-copy h1'),
            copy = rect('.encounter-line');
          const group = rect('.portrait-canvas > g:last-child');
          const gear = rect('[data-layer=hearth] > g:nth-last-child(2)');
          const overlap = group.right > gear.left && group.left < gear.right && group.bottom > gear.top;
          const line = document.querySelector('.encounter-line')!;
          const pupils = [...document.querySelectorAll('[data-eye] ellipse')].map((p) => {
            const dx = Number(p.getAttribute('transform')?.split('(')[1].split(' ')[0]);
            return p.parentElement!.getAttribute('transform')?.includes('scale(-1') ? -dx : dx;
          });
          return {
            eye: visible(box),
            center: Math.abs(box.left + box.width / 2 - innerWidth / 2),
            overlap,
            name: visible(title),
            line: visible(copy) && line.scrollHeight <= line.clientHeight + 1,
            order: title.bottom < copy.top,
            skip: visible(rect('.visitor-film button')),
            pupils,
          };
        });
        const info = [name, t, width].join('-');
        expect.soft(data.eye, info).toBeTruthy();
        if (t === 1340)
          expect
            .soft(
              data.pupils.every((v) => (side === 'Left' ? v < 0 : v > 0)),
              info,
            )
            .toBeTruthy();
        if (t <= 2450) expect.soft([data.overlap, data.skip], info).toEqual([false, true]);
        else {
          expect.soft(data.center, info).toBeLessThan(1);
          expect.soft(data.name, info).toBeTruthy();
          if (t === 4350) expect.soft([data.line, data.order], info).toEqual([true, true]);
        }
        if (name === 'caravan' && [2450, 4350].includes(t) && [320, 667, 768, 1280, 1920].includes(width))
          await snap(p, 'size-' + width + '-' + t);
      }
    }
  }
});
test('pause, visibility, rotation, playback and inspection', async ({ page: p }) => {
  await p.goto(url('visitor=collector&side=Left&guides=1'));
  await settle(p);
  await expect(p.locator('.visitor-guides')).toHaveCount(0);
  await p.keyboard.press('p');
  const film = p.locator('.visitor-film');
  await expect(film).toHaveAttribute('data-paused', 'true');
  const saved = await film.getAttribute('data-ms');
  await p.waitForTimeout(200);
  expect(await film.getAttribute('data-ms')).toBe(saved);
  await p.keyboard.press('p');
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  await p.waitForTimeout(400);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  await p.setViewportSize({ width: 844, height: 390 });
  await expect(film).toHaveAttribute('data-ready', 'false');
  await p.keyboard.press('Tab');
  await expect(film.getByRole('button')).toBeFocused();
  await p.keyboard.down('Enter');
  await p.keyboard.down('Enter');
  await p.keyboard.up('Enter');
  await expect(film).toHaveAttribute('data-ready', 'true');
  await expect(p.locator('.quest-encounter')).toHaveCount(0);
  await p.keyboard.press('Escape');
  await expect(p.locator('.visitor-guides')).toHaveCount(1);
  await p.getByText('Read-only settlement').click();
  await expect(p.locator('.quest-encounter')).toBeVisible();
  await p.keyboard.press('Escape');
  await expect(film).toHaveAttribute('data-ready', 'true');
  await p.goto(url('visitor=hexer&speed=instant'));
  await settle(p);
  await expect(film).toHaveAttribute('data-ready', 'true');
  await expect(film.getByRole('button')).toHaveCount(0);
  await cdp.detach();
});
test('repeated rehearsal and cleanup', async ({ page: p }) => {
  await p.goto('/camp-lab?view=Visitors&visitor=caravan&side=Left&heat=3');
  const cdp = await p.context().newCDPSession(p);
  await settle(p);
  for (let i = 1; i <= 20; i++) {
    await p.getByText('Restart', { exact: true }).click();
    await p.getByText('Approach', { exact: true }).click();
    await p.getByText('Resume', { exact: true }).click();
    await p.locator('.visitor-film button').click({ clickCount: 2 });
    await expect(p.locator('.visitor-film')).toHaveAttribute('data-ready', 'true');
    await expect(p.locator('.character-art')).toHaveCount(1);
    if (i % 5 === 0) {
      await p.waitForTimeout(150);
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      console.log(
        'cycle',
        i,
        Math.round(usedSize / 10485.76) / 100,
        await cdp.send('Memory.getDOMCounters'),
        await p.locator('*').count(),
        await p.locator('svg *').count(),
      );
    }
  }
  await p.getByLabel('View', { exact: true }).selectOption('Eyes');
  await expect(p.locator('.visitor-film,canvas,.character-art')).toHaveCount(0);
  await cdp.detach();
});

test('built client keeps visitor controls out of production', async ({ page: p }) => {
  test.skip(!process.env.CHECK_VISITOR_BUILD, 'Requires a fresh local production build');
  await p.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/camp-lab') return route.fulfill({ path: 'dist/index.html' });
    if (/^\/assets\/[a-zA-Z0-9_.-]+$/.test(path)) return route.fulfill({ path: 'dist' + path });
    return route.fulfill({ status: 404 });
  });
  await p.goto('http://127.0.0.1:5174/camp-lab?view=Visitors&guest=1');
  await expect(p.getByText(/Free Play/i).first()).toBeVisible();
  await expect(p.locator('.night-lab,.visitor-film')).toHaveCount(0);
});
