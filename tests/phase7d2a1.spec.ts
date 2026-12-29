import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = 'artifacts/phase-7d2a1/';
const mixed = 'left=pines&right=houses';
const woodland = 'chapter=3&round=2&kingdom=clockwork&seed=ember-5&edge=Woodland';
const realms = ['draconian', 'clockwork', 'hypnotized', 'corrupted', 'vassalized', 'feudal', 'militant'];
const dimensions = [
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
async function open(page: Page, q: string) {
  await page.goto('/camp-lab?' + q);
  await page.locator('.night-stage>svg').first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.querySelectorAll('image')).map((el) => {
        const im = new Image();
        im.src = el.href.baseVal;
        return im.decode();
      }),
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
test('same clearing and watcher anchors through discovery, damage confined to the paired map', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await open(page, 'pause=1&view=Map&' + woodland);
  const scene = page.locator('.clearing');
  const original = await scene.screenshot();
  await page.getByLabel('Map only').check();
  await expect(page.locator('.atlas [data-scar="3"]')).not.toHaveCount(0);
  expect((await scene.screenshot()).equals(original)).toBe(true);
  const landscape = await scene.locator('[data-layer="surroundings"]').innerHTML();
  const coords = () =>
    scene
      .locator('[data-eye]')
      .evaluateAll((xs) => xs.map((x) => x.parentElement!.getAttribute('transform')));
  const poses = await coords();
  for (let i = 0; i <= 4; i++) {
    await page.getByLabel('Discovery').selectOption(String(i));
    expect(await coords()).toEqual(poses.slice(0, i));
    expect(await scene.locator('[data-layer="surroundings"]').innerHTML()).toEqual(landscape);
  }
  await page.getByLabel('Eye bounds').check();
  await expect(page.locator('[data-eye] rect')).toHaveCount(4);
  await page.getByText('Fullscreen', { exact: true }).click();
  await expect(page.locator('[data-eye] rect')).toHaveCount(0);
});
test('all map motifs plus the manual desert study render at fixed B', async ({ page }) => {
  await open(page, 'pause=1');
  const side = page.getByLabel('left', { exact: true });
  const choices = await side
    .locator('option')
    .evaluateAll((list) => list.slice(1).map((x) => x.textContent!));
  expect(choices).toContain('cactus');
  for (const kind of choices) {
    await side.selectOption(kind);
    await expect(page.locator('[data-reflection] path').first()).toHaveAttribute('d', /^M/);
  }
  console.log('Motifs', choices.length);
});
test('review plates', async ({ page }) => {
  test.skip(!process.env.CAMP_MEDIA);
  test.setTimeout(180000);
  const manifest: Record<string, string> = {};
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function shot(name: string, query: string, width = 960, height = 720) {
    await page.setViewportSize({ width, height });
    await open(page, 'clean=1&pause=1&' + query);
    manifest[name] = page.url();
    await page.screenshot({ path: out + 'screenshots/' + name + '.png' });
  }
  const frames = ['Original', 'F1', 'F2', 'F3'];
  for (const v of frames) {
    await shot('phone' + v, mixed + '&frame=' + v, 390, 844);
    await shot('wide' + v, mixed + '&frame=' + v, 1440, 900);
  }
  for (let i = 0; i <= 4; i++) await shot('state' + i, mixed + '&state=' + i, 600, 1100);
  for (const [i, k] of realms.entries()) {
    const region = 'kingdom=' + k + '&chapter=3&round=6';
    const outer =
      'kingdom=' +
      k +
      '&chapter=3&round=1&edge=' +
      ['Woodland', 'Farmland', 'Grassland', 'Foothills', 'Rocky+wilderness', 'Riverside', 'Village'][i];
    for (const [name, params] of [
      [k, region],
      ['edge' + i, outer],
    ]) {
      await shot(name, params, 1280, 800);
      await shot(name + 'map', params + '&view=Map', 1800, 900);
    }
  }
  for (const [name, q] of Object.entries({
    grove: 'left=pines&right=pine',
    desert: 'left=cactus&right=rock',
    agriculture: 'left=field&right=wall',
    shore: 'left=pines&right=water',
    mountain: 'left=peaks&right=clock',
    village: 'left=houses&right=watch',
    mill: 'left=mill&right=gate',
    open: 'left=pond&right=grass&frame=F1',
    enclosed: 'left=pines&right=watch&frame=F3',
    shaded: mixed + '&ambient=62&shade=190&warmth=30',
    light: mixed + '&ambient=125&shade=35&warmth=175',
    regular: mixed,
    eyes: mixed + '&moon=6',
    scars: woodland + '&view=Map&scar=1',
    peace: woodland + '&view=Map',
  })) {
    await shot(name, q, 1600, 900);
  }
  for (const [w, h] of dimensions) await shot('size' + w, mixed, w, h);
  writeFileSync(out + 'views.json', JSON.stringify(manifest, null, 2));
  expect(errors).toEqual([]);
});
for (const [name, params, ms] of [
  ['embers', mixed + '&state=0', 6500],
  ['watchers', mixed, 9200],
  ['landscapes', 'chapter=3&round=1&edge=Rocky+wilderness', 3500],
  ['woodland', 'left=pines&right=pine', 5800],
  ['desert', 'left=cactus&right=rock', 5400],
  ['village', 'left=houses&right=watch', 6500],
  ['still', mixed + '&reduced=1', 3500],
] as const) {
  test('uninterrupted clip ' + name, async ({ browser, baseURL }) => {
    test.skip(!process.env.CAMP_MEDIA);
    test.setTimeout(32000);
    mkdirSync(out + 'recordings', { recursive: true });
    const size = name === 'watchers' ? { width: 540, height: 1170 } : { width: 1080, height: 780 };
    const ctx = await browser.newContext({
      baseURL,
      viewport: size,
      recordVideo: { dir: out + 'raw', size },
    });
    try {
      const page = await ctx.newPage();
      await open(page, 'clean=1&' + params);
      await page.waitForTimeout(ms);
      if (name === 'landscapes')
        for (const edge of ['Riverside', 'Village']) {
          await page.keyboard.press('ArrowRight');
          await expect(page).toHaveURL(new RegExp('edge=' + edge));
          await page.waitForTimeout(ms);
        }
      await page.close();
      await page.video()!.saveAs(out + 'recordings/' + name + '.webm');
      await page.video()!.delete();
    } finally {
      await ctx.close();
    }
  });
}
test('eye clearance, sky and reserved footer through orientation and framing changes', async ({ page }) => {
  await open(page, 'clean=1&pause=1&frame=F1&' + mixed);
  for (const frame of ['F1', 'F2', 'F3']) {
    await expect(page.locator('.clearing')).toHaveAttribute('data-frame', frame);
    for (const [width, height] of dimensions) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() =>
          page.evaluate(() => {
            const svg = document.querySelector<SVGSVGElement>('.clearing')!,
              vb = svg.viewBox.baseVal;
            return Math.abs(vb.width / vb.height - innerWidth / innerHeight) < 0.001;
          }),
        )
        .toBe(true);
      const report = await page.evaluate(() => {
        const eyes = Array.from(document.querySelectorAll('[data-eye]'), (e) => e.getBoundingClientRect());
        const top = Math.min(...eyes.map((e) => e.top));
        const sky = Array.from(document.querySelectorAll('[data-layer=night] rect')).every(
          (e) => e.getBoundingClientRect().bottom < top,
        );
        const clear = Array.from(
          document.querySelectorAll<SVGPathElement>('[data-layer=surroundings] path, [data-object] path'),
        ).every((path) => {
          const matrix = path.getScreenCTM()!;
          const length = path.getTotalLength();
          for (let i = 0; i <= length; i += 2) {
            const p = path.getPointAtLength(i).matrixTransform(matrix);
            if (
              eyes.some(
                (r) => p.x >= r.left - 3 && p.x <= r.right + 3 && p.y >= r.top - 3 && p.y <= r.bottom + 3,
              )
            )
              return false;
          }
          return true;
        });
        const footer = Array.from(document.querySelectorAll('[data-object]')).every(
          (e) => e.getBoundingClientRect().bottom < innerHeight * 0.89,
        );
        return { count: eyes.length, sky, clear, footer };
      });
      expect(report, frame + ' ' + width).toEqual({ count: 4, sky: true, clear: true, footer: true });
    }
    await page.keyboard.press('ArrowUp');
  }
});
test('live light modulates fixed geometry and reduced motion freezes both layers', async ({ page }) => {
  await open(page, 'clean=1&' + mixed);
  const read = () =>
    page
      .locator('[data-reflection]')
      .first()
      .evaluate((e) => e.getAttribute('style'));
  const light = await read();
  await expect.poll(read).not.toEqual(light);
  console.log(
    'Scene DOM/SVG',
    await page.locator('.night-stage *').count(),
    await page.locator('.clearing *').count(),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(160);
  const still = await page.screenshot();
  await page.waitForTimeout(250);
  expect((await page.screenshot()).equals(still)).toBe(true);
});
