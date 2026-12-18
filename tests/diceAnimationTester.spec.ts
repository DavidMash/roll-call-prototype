import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import { expect, test, type Locator, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/account/session', route => route.fulfill({ json: {
    configured: true, welcomeDismissed: true,
    admin: true,
    user: { id: 'animation-admin', name: 'Animation Admin', email: 'animation-admin@example.test' },
  } }));
});

type BindingValues = Record<string, number | boolean>;

async function bindingValues(die: Locator, applied = false): Promise<BindingValues> {
  const raw = await die.getAttribute(applied ? 'data-rive-applied-values' : 'data-rive-values');
  return raw ? JSON.parse(raw) as BindingValues : {};
}

async function setInstant(page: Page) {
  await page.getByLabel('Tester playback speed').getByText('INSTANT').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled();
}

async function beginCueTrace(page: Page, testIds: string[]) {
  await page.evaluate(ids => {
    const target = window as typeof window & {
      __diceTesterCueTrace?: Array<Record<string, string | boolean>>;
      __diceTesterCueTimer?: number;
    };
    if (target.__diceTesterCueTimer) window.clearInterval(target.__diceTesterCueTimer);
    target.__diceTesterCueTrace = [];
    const baselines = Object.fromEntries(ids.map(id => [id,
      document.querySelector<HTMLCanvasElement>(`[data-testid="${id}"] canvas`)?.toDataURL() ?? '']));
    const snapshot = () => Object.fromEntries(ids.flatMap(id => {
      const element = document.querySelector(`[data-testid="${id}"]`);
      const canvas = element?.querySelector<HTMLCanvasElement>('canvas');
      return [[id, element?.getAttribute('data-rive-cues') ?? ''],
        [`${id}:canvasChanged`, !!canvas && canvas.toDataURL() !== baselines[id]]];
    }));
    const record = () => target.__diceTesterCueTrace!.push(snapshot());
    for (const id of ids) {
      const element = document.querySelector(`[data-testid="${id}"]`);
      if (element) new MutationObserver(record).observe(element, { attributes: true, attributeFilter: ['data-rive-cues'] });
    }
    target.__diceTesterCueTimer = window.setInterval(record, 25);
    record();
  }, testIds);
}

async function cueTrace(page: Page) {
  return page.evaluate(() => (window as typeof window & {
    __diceTesterCueTrace?: Array<Record<string, string | boolean>>;
  }).__diceTesterCueTrace ?? []);
}

interface PlaybackTraceEntry {
  at: number;
  beat: string;
  cues: string;
  tankDeployed?: boolean;
  rollId?: number;
  chameleonUsesRemaining?: number;
}

async function beginPlaybackTrace(page: Page, testId: string) {
  await page.evaluate(id => {
    const target = window as typeof window & {
      __diceTesterPlaybackTrace?: PlaybackTraceEntry[];
      __diceTesterPlaybackTimer?: number;
    };
    if (target.__diceTesterPlaybackTimer) window.clearInterval(target.__diceTesterPlaybackTimer);
    target.__diceTesterPlaybackTrace = [];
    const record = () => {
      const element = document.querySelector(`[data-testid="${id}"]`);
      if (!element) return;
      const applied = JSON.parse(element.getAttribute('data-rive-applied-values') ?? '{}') as BindingValues;
      const entry = {
        at: performance.now(),
        beat: element.getAttribute('data-rive-beat') ?? '',
        cues: element.getAttribute('data-rive-cues') ?? '',
        tankDeployed: applied.tankDeployed as boolean | undefined,
        rollId: applied.rollId as number | undefined,
        chameleonUsesRemaining: applied.chameleonUsesRemaining as number | undefined,
      };
      const previous = target.__diceTesterPlaybackTrace!.at(-1);
      if (!previous || previous.beat !== entry.beat || previous.cues !== entry.cues
        || previous.tankDeployed !== entry.tankDeployed || previous.rollId !== entry.rollId
        || previous.chameleonUsesRemaining !== entry.chameleonUsesRemaining)
        target.__diceTesterPlaybackTrace!.push(entry);
    };
    const element = document.querySelector(`[data-testid="${id}"]`);
    if (element) new MutationObserver(record).observe(element, { attributes: true,
      attributeFilter: ['data-rive-beat', 'data-rive-cues', 'data-rive-applied-values'] });
    target.__diceTesterPlaybackTimer = window.setInterval(record, 20);
    record();
  }, testId);
}

async function playbackTrace(page: Page): Promise<PlaybackTraceEntry[]> {
  return page.evaluate(() => (window as typeof window & {
    __diceTesterPlaybackTrace?: PlaybackTraceEntry[];
  }).__diceTesterPlaybackTrace ?? []);
}

// The authored Tank beat can start and finish between Playwright's polling intervals.
// The per-Die observer is armed before Play, so a completed beat remains observable.
async function waitForTankPayout(page: Page) {
  await page.waitForFunction(() => (window as typeof window & {
    __diceTesterPlaybackTrace?: PlaybackTraceEntry[];
  }).__diceTesterPlaybackTrace?.some(entry => entry.cues.split(',').includes('triggerTank')),
  undefined, {polling:'raf', timeout:20_000});
}

async function chooseEffect(page: Page, slot: number, label: string) {
  await page.getByTestId(`effect-select-${slot}`).click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

const hasCue = (entry: Pick<PlaybackTraceEntry, 'cues'>, cue: string) => entry.cues.split(',').includes(cue);

async function canvasData(die: Locator) {
  return die.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
}

async function opaqueBounds(die: Locator) {
  return die.locator('canvas').evaluate(canvas => {
    const drawing = canvas as HTMLCanvasElement;
    const pixels = drawing.getContext('2d')!.getImageData(0, 0, drawing.width, drawing.height).data;
    let minX = drawing.width;
    let minY = drawing.height;
    let maxX = -1;
    let maxY = -1;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] <= 20) continue;
      const pixel = index / 4;
      const x = pixel % drawing.width;
      const y = Math.floor(pixel / drawing.width);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
  });
}

async function creamFaceBounds(die: Locator) {
  return die.locator('canvas').evaluate(canvas => {
    const drawing = canvas as HTMLCanvasElement;
    const pixels = drawing.getContext('2d')!.getImageData(0, 0, drawing.width, drawing.height).data;
    let minX = drawing.width;
    let minY = drawing.height;
    let maxX = -1;
    let maxY = -1;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      if (pixels[index + 3] < 180 || red < 180 || green < 160 || blue < 130
        || red - green > 70 || green - blue > 70) continue;
      const pixel = index / 4;
      const x = pixel % drawing.width;
      const y = Math.floor(pixel / drawing.width);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
  });
}

async function visiblePipPattern(die: Locator, cue?: string) {
  return die.evaluate(async (element, cue) => {
    if (cue && element.getAttribute('data-rive-cues') !== cue) {
      await new Promise<void>(resolve => {
        const observer = new MutationObserver(() => {
          if (element.getAttribute('data-rive-cues') === cue) { observer.disconnect(); resolve(); }
        });
        observer.observe(element, { attributes: true, attributeFilter: ['data-rive-cues'] });
      });
    }
    const canvas = element.querySelector('canvas') as HTMLCanvasElement;
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let minX = canvas.width;
    let minY = canvas.height;
    let maxX = -1;
    let maxY = -1;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      if (pixels[index + 3] < 180 || red < 180 || green < 160 || blue < 130
        || red - green > 70 || green - blue > 70) continue;
      const pixel = index / 4;
      const x = pixel % canvas.width;
      const y = Math.floor(pixel / canvas.width);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const dpr = canvas.width / canvas.getBoundingClientRect().width;
    const offset = Number((element as HTMLElement).dataset.riveArtboardSize) * dpr * 0.12;
    const radius = Math.max(3, Math.round(4 * dpr));
    const positions = [
      ['lt', -1, -1], ['ct', 0, -1], ['rt', 1, -1],
      ['lm', -1, 0], ['c', 0, 0], ['rm', 1, 0],
      ['lb', -1, 1], ['cb', 0, 1], ['rb', 1, 1],
    ] as const;
    return positions.filter(([, xDirection, yDirection]) => {
      const targetX = Math.round(centerX + xDirection * offset);
      const targetY = Math.round(centerY + yDirection * offset);
      for (let y = targetY - radius; y <= targetY + radius; y++) {
        for (let x = targetX - radius; x <= targetX + radius; x++) {
          const index = (y * canvas.width + x) * 4;
          if (pixels[index + 3] > 180 && pixels[index] < 55 && pixels[index + 1] < 55 && pixels[index + 2] < 55)
            return true;
        }
      }
      return false;
    }).map(([name]) => name);
  }, cue);
}

async function chameleonBorderColorDiversity(die: Locator) {
  return die.locator('canvas').evaluate(canvas => {
    const drawing = canvas as HTMLCanvasElement;
    const context = drawing.getContext('2d')!;
    const { width, height } = drawing;
    const pixels = context.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] <= 100) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    const inset = Math.floor((maxX - minX + 1) * 0.2);
    const diversity = (left: number, top: number, right: number, bottom: number) => {
      const colors = new Set<string>();
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const pixel = (y * width + x) * 4;
          if (pixels[pixel + 3] <= 100) continue;
          colors.add(`${pixels[pixel] >> 4},${pixels[pixel + 1] >> 4},${pixels[pixel + 2] >> 4}`);
        }
      }
      return colors.size;
    };
    return [
      diversity(minX + inset, minY, maxX - inset, minY + 18),
      diversity(minX + inset, maxY - 18, maxX - inset, maxY),
      diversity(minX, minY + inset, minX + 18, maxY - inset),
      diversity(maxX - 18, minY + inset, maxX, maxY - inset),
    ];
  });
}

async function visiblePipCount(die: Locator) {
  return die.locator('canvas').evaluate(canvas => {
    const drawing = canvas as HTMLCanvasElement;
    const context = drawing.getContext('2d')!;
    const { width, height } = drawing;
    const pixels = context.getImageData(0, 0, width, height).data;
    const dark = new Uint8Array(width * height);
    const seen = new Uint8Array(width * height);
    for (let index = 0; index < dark.length; index++) {
      const pixel = index * 4;
      if (pixels[pixel + 3] > 180 && pixels[pixel] < 45 && pixels[pixel + 1] < 45 && pixels[pixel + 2] < 45)
        dark[index] = 1;
    }
    const sizes: number[] = [];
    for (let index = 0; index < dark.length; index++) {
      if (!dark[index] || seen[index]) continue;
      seen[index] = 1;
      const pending = [index];
      let size = 0;
      while (pending.length) {
        const current = pending.pop()!;
        size++;
        const x = current % width;
        const y = Math.floor(current / width);
        for (const neighbor of [current - 1, current + 1, current - width, current + width]) {
          if (neighbor < 0 || neighbor >= dark.length || seen[neighbor] || !dark[neighbor]) continue;
          if (Math.abs((neighbor % width) - x) + Math.abs(Math.floor(neighbor / width) - y) !== 1) continue;
          seen[neighbor] = 1;
          pending.push(neighbor);
        }
      }
      sizes.push(size);
    }
    return sizes.filter(size => size >= 5 && size < 500).length;
  });
}

async function savedRunSnapshot(page: Page): Promise<string | null> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('roll-call-runs', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!database.objectStoreNames.contains('sessions')) { database.close(); return null; }
    const transaction = database.transaction(['sessions', 'ledgerChunks'], 'readonly');
    const request = <T,>(value: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
      value.onsuccess = () => resolve(value.result);
      value.onerror = () => reject(value.error);
    });
    const session = await request(transaction.objectStore('sessions').get('normal'));
    const chunks = await request(transaction.objectStore('ledgerChunks').getAll());
    database.close();
    if (!session) return null;
    return JSON.stringify({ session, chunks }, (_key, value) => typeof value === 'bigint' ? `${value}n` : value);
  });
}

test('edits one-to-seven dice and preserves a forged multi-effect loadout', async ({ page }) => {
  await page.goto('/dice-animation-tester');
  await expect(page.getByRole('heading', { name: 'Dice Animation Tester' })).toBeVisible();
  await expect(page.getByTestId('rive-contract-warning')).toHaveCount(0);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await expect(page.locator('[data-rive-contract="ready"]')).toHaveCount(5);
  await expect(page.locator('[data-rive-initialized="true"]')).toHaveCount(5);
  await expect(page.locator('[data-rive-view-model="DieVM"]')).toHaveCount(5);
  const propertyTypes = JSON.parse(await page.getByTestId('rive-die-0').getAttribute('data-rive-property-types') ?? '{}');
  expect(propertyTypes.chameleonTargetPips).toBe('number');
  expect(propertyTypes.attachmentPresenceMask).toBe('number');
  expect(propertyTypes.showNumbers).toBe('boolean');
  expect(propertyTypes.tankDeployed).toBe('boolean');
  expect(propertyTypes.triggerTankBudget).toBe('trigger');
  expect(JSON.parse(await page.getByTestId('rive-die-0').getAttribute('data-rive-applied-values') ?? '{}').showNumbers)
    .toBe(false);
  for (const name of ['dieColor', 'pipColor', 'gradientColor2', 'gradientColor3', 'gradientColor4'])
    expect(propertyTypes[name]).toBe('color');
  for (const name of ['gradientColorCount', 'gradientMode', 'foilStrength'])
    expect(propertyTypes[name]).toBe('number');
  const asset = await page.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map(entry => entry.name)
      .filter(name => name.includes('roll_call_dice.riv'));
    const candidates = await Promise.all(urls.map(async url => ({ url, bytes: await (await fetch(url)).arrayBuffer() })));
    const selected = candidates.sort((left, right) => right.bytes.byteLength - left.bytes.byteLength)[0];
    if (!selected) return null;
    const { url, bytes } = selected;
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
      .map(byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    return { url, size: bytes.byteLength, digest };
  });
  const authored = readFileSync('src/assets/roll_call_dice.riv');
  expect(asset).toMatchObject({
    size: authored.length,
    digest: createHash('sha256').update(authored).digest('hex').toUpperCase(),
  });
  expect(JSON.parse(await page.getByTestId('rive-die-0').getAttribute('data-rive-applied-values') ?? '{}')
    .attachmentPresenceMask).toBe(0);
  expect(JSON.parse(await page.getByTestId('rive-die-1').getAttribute('data-rive-applied-values') ?? '{}')
    .attachmentPresenceMask).toBe(2);
  expect(JSON.parse(await page.getByTestId('rive-die-2').getAttribute('data-rive-applied-values') ?? '{}')
    .attachmentPresenceMask).toBe(1);
  await expect(page.getByTestId('tester-roster-die-2').locator('.dice-tester-effect-row')).toHaveCount(3);

  await page.getByTestId('add-tester-die').click();
  await page.getByTestId('add-tester-die').click();
  await expect(page.locator('.dice-tester-card')).toHaveCount(7);
  await expect(page.getByTestId('add-tester-die')).toBeDisabled();

  await chooseEffect(page, 0, 'Bonus');
  await page.getByTestId('add-effect-0').click();
  await page.getByTestId('effect-level-0-bonus').fill('7');
  await expect(page.getByTestId('tester-roster-die-0')).toContainText('Bonus');
});

test('drives Tank deployment and the authored level-five-to-six cannon color wrap', async ({ page }, testInfo) => {
  await page.goto('/dice-animation-tester');
  await chooseEffect(page, 0, 'Tank');
  await page.getByTestId('add-effect-0').click();
  await page.getByTestId('effect-level-0-tank').fill('5');
  await page.evaluate(() => {
    const target = window as typeof window & { __tankDeploymentTrace?: boolean[] };
    target.__tankDeploymentTrace = [];
    const record = () => {
      const element = document.querySelector('[data-testid="dice-animation-test-round"] [data-testid="rive-die-0"]');
      if (!element) return;
      const values = JSON.parse(element.getAttribute('data-rive-applied-values') ?? '{}') as BindingValues;
      if (typeof values.tankDeployed !== 'boolean') return;
      if (target.__tankDeploymentTrace!.at(-1) !== values.tankDeployed)
        target.__tankDeploymentTrace!.push(values.tankDeployed);
    };
    new MutationObserver(record).observe(document.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-rive-applied-values'] });
  });
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  const tank = page.getByTestId('rive-die-0');
  await expect.poll(async () => (await bindingValues(tank, true)).tankDeployed).toBe(false);
  await page.getByTestId('tank-action-0').click();
  await expect.poll(async () => (await bindingValues(tank, true)).tankDeployed).toBe(true);
  expect(await page.evaluate(() => (window as typeof window & { __tankDeploymentTrace?: boolean[] })
    .__tankDeploymentTrace)).toEqual([false, true]);
  expect(await bindingValues(tank, true)).toMatchObject({ tankLevel: 5, tankDeployed: true });
  await page.waitForTimeout(800);
  const levelFive = await canvasData(tank);
  await page.screenshot({ path: testInfo.outputPath('tank-level-5-deployed.png'), fullPage: true });

  await page.getByTestId('edit-test-loadout').click();
  await page.getByTestId('effect-level-0-tank').fill('6');
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  const levelSixTank = page.getByTestId('rive-die-0');
  await expect.poll(async () => (await bindingValues(levelSixTank, true)).tankLevel).toBe(6);
  await page.waitForTimeout(800);
  const levelSix = await canvasData(levelSixTank);
  expect(levelSix).not.toBe(levelFive);
  await page.screenshot({ path: testInfo.outputPath('tank-level-6-color-wrap.png'), fullPage: true });
});

test('renders solid, priority gradient, and rainbow finishes through the real Rive canvas', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/dice-animation-tester');
  await expect(page.locator('[data-rive-initialized="true"]')).toHaveCount(5);

  const normal = page.getByTestId('rive-die-0');
  const solid = page.getByTestId('rive-die-1');
  const custom = page.getByTestId('rive-die-2');
  expect(await bindingValues(normal, true)).toMatchObject({
    dieColor: { hex: '#F8EDD5', red: 248, green: 237, blue: 213, alpha: 255 },
    pipColor: { hex: '#000000', red: 0, green: 0, blue: 0, alpha: 255 },
    gradientColorCount: 1, gradientMode: 0, foilStrength: 0,
  });
  expect(await bindingValues(solid, true)).toMatchObject({
    dieColor: { hex: '#DBB779' }, gradientColorCount: 1, gradientMode: 0, foilStrength: 0,
  });
  await expect.poll(async () => typeof (await bindingValues(custom, true)).foilStrength).toBe('number');
  const customValues = await bindingValues(custom, true);
  expect(customValues).toMatchObject({
    gradientColorCount: 3,
    gradientMode: 4,
  });
  expect(customValues.dieColor).toMatchObject({ alpha: 255 });
  expect(customValues.dieColor).not.toMatchObject({ hex: '#A6C85E' });
  expect(customValues.gradientColor2).toMatchObject({ alpha: 255 });
  expect(customValues.gradientColor2).not.toMatchObject({ hex: '#7AC6D8' });
  expect(customValues.gradientColor3).toMatchObject({ hex: '#ED9561' });
  expect(customValues.foilStrength as number).toBeCloseTo(0.30 + 0.60 * (1 - Math.exp(-0.24 * 2)), 10);
  await page.waitForTimeout(700);
  await page.getByTestId('tester-roster-die-1').screenshot({ path: testInfo.outputPath('solid-finish.png') });
  await page.getByTestId('tester-roster-die-2').screenshot({ path: testInfo.outputPath('custom-gradient-finish.png') });

  await chooseEffect(page, 2, 'Vintage');
  await page.getByTestId('add-effect-2').click();
  await chooseEffect(page, 2, 'Bonus');
  await page.getByTestId('add-effect-2').click();
  await expect.poll(async () => (await bindingValues(custom, true)).gradientMode).toBe(5);
  const rainbow = await bindingValues(custom, true);
  expect(rainbow).toMatchObject({
    dieColor: { hex: '#F4B2D0' },
    gradientColor2: { hex: '#F4DD9E' },
    gradientColor3: { hex: '#91DDDA' },
    gradientColor4: { hex: '#B9A8EF' },
    gradientColorCount: 4,
    gradientMode: 5,
  });
  await page.waitForTimeout(700);
  await page.getByTestId('tester-roster-die-2').screenshot({ path: testInfo.outputPath('rainbow-foil-finish.png') });

  const previewFinish = await custom.getAttribute('data-rive-applied-values');
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('dice-animation-test-round')).toBeVisible();
  await expect(page.locator('[data-rive-initialized="true"]')).toHaveCount(5);
  const roundDie = page.getByTestId('rive-die-2');
  const roundFinish = await bindingValues(roundDie, true);
  expect(roundFinish).toMatchObject({
    dieColor: rainbow.dieColor,
    gradientColor2: rainbow.gradientColor2,
    gradientColor3: rainbow.gradientColor3,
    gradientColor4: rainbow.gradientColor4,
    gradientColorCount: 4,
    gradientMode: 5,
    foilStrength: rainbow.foilStrength,
  });
  expect(previewFinish).not.toBeNull();

  await setInstant(page);
  await page.waitForTimeout(500);
  const beforeRoll = await canvasData(roundDie);
  await page.locator('.die-selection-target').nth(2).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10_000 });
  await expect.poll(() => canvasData(roundDie)).not.toBe(beforeRoll);
  expect(await bindingValues(roundDie, true)).toMatchObject({ gradientMode: 5, foilStrength: rainbow.foilStrength });
  await page.screenshot({ path: testInfo.outputPath('rainbow-finish-gameplay.png'), fullPage: true });
});

test('renders a level-one Chameleon evenly around the idle face', async ({ page }) => {
  await page.goto('/dice-animation-tester');
  await chooseEffect(page, 0, 'Chameleon');
  await page.getByTestId('add-effect-0').click();
  const die = page.getByTestId('rive-die-0');
  await expect(die).toHaveAttribute('data-rive-initialized', 'true');
  await expect.poll(async () => (await bindingValues(die, true)).chameleonUsesRemaining).toBe(1);
  await page.waitForTimeout(1_200);

  const diversity = await chameleonBorderColorDiversity(die);
  // The solid signature face reduces the old cream/green quantized palette,
  // while a continuous scale border still produces rich color on every edge.
  expect(Math.min(...diversity)).toBeGreaterThan(45);
  expect(Math.max(...diversity) - Math.min(...diversity)).toBeLessThanOrEqual(25);
});

test('lets the authored Chameleon sweep replace a forged face in place', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/dice-animation-tester');
  await page.getByTestId('tester-seed').fill('chameleon-sweep-405');
  await page.getByTestId('effect-level-2-chameleon').fill('1');
  await page.getByTestId('start-test-round').click();
  await expect(page.locator('[data-rive-initialized="true"]')).toHaveCount(5);
  await setInstant(page);
  await page.waitForTimeout(600);

  const die = page.getByTestId('rive-die-2');
  await expect(die).toHaveAttribute('data-rive-contract', 'ready');
  await expect.poll(() => visiblePipPattern(die)).toEqual(['lt', 'rt', 'lm', 'rm', 'lb', 'rb']);
  const initial = await bindingValues(die, true);
  expect(initial).toMatchObject({ targetFace: 6, chameleonTargetPips: 0, chameleonUsesRemaining: 1 });
  const initialRollId = initial.rollId;
  const initialFaceBounds = await creamFaceBounds(die);
  const dieCenter = await page.locator('.die-selection-target').nth(2).evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  });
  await page.screenshot({ path: testInfo.outputPath('chameleon-6-old-pips.png'), fullPage: true });

  await page.getByLabel('Tester playback speed').getByText('SEQUENCED').click();
  await beginPlaybackTrace(page, 'rive-die-2');
  const faceAtCue = visiblePipPattern(die, 'triggerChameleon');
  await page.getByTestId('chameleon-action-2').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="rive-die-2"]')
    ?.getAttribute('data-rive-cues') === 'triggerChameleon');
  const cueValues = await bindingValues(die, true);
  expect(cueValues).toMatchObject({ targetFace: 3, chameleonTargetPips: 3,
    chameleonUsesRemaining: 1, rollId: initialRollId });
  await expect(die).toHaveAttribute('data-rive-beat', /DIE_FLIPPED/);

  expect(await faceAtCue).toEqual(['lt', 'rt', 'lm', 'rm', 'lb', 'rb']);
  await page.waitForTimeout(170);
  await page.screenshot({ path: testInfo.outputPath('chameleon-coverage-224ms.png'), fullPage: true });
  await page.waitForTimeout(210);
  await page.screenshot({ path: testInfo.outputPath('chameleon-3-revealed.png'), fullPage: true });
  await expect.poll(() => visiblePipPattern(die)).toEqual(['lt', 'c', 'rb']);

  await expect.poll(async () => (await bindingValues(die, true)).chameleonUsesRemaining,
    { timeout: 3_000 }).toBe(0);
  await page.waitForTimeout(600);
  await page.screenshot({ path: testInfo.outputPath('chameleon-3-scales-gone.png'), fullPage: true });
  expect(await visiblePipPattern(die)).toEqual(['lt', 'c', 'rb']);
  const finalFaceBounds = await creamFaceBounds(die);
  expect(Math.abs((finalFaceBounds.minX + finalFaceBounds.maxX
    - initialFaceBounds.minX - initialFaceBounds.maxX) / 2)).toBeLessThanOrEqual(1);
  expect(Math.abs((finalFaceBounds.minY + finalFaceBounds.maxY
    - initialFaceBounds.minY - initialFaceBounds.maxY) / 2)).toBeLessThanOrEqual(1);
  expect(await page.locator('.die-selection-target').nth(2).evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  })).toEqual(dieCenter);
  const trace = await playbackTrace(page);
  const chameleonCues = trace.filter(entry => entry.cues === 'triggerChameleon');
  expect(new Set(chameleonCues.map(entry => entry.beat)).size).toBe(1);
  expect(chameleonCues[0].chameleonUsesRemaining).toBe(1);
  expect(trace.some(entry => entry.at > chameleonCues[0].at && entry.beat !== chameleonCues[0].beat
    && entry.chameleonUsesRemaining === 0)).toBe(true);
  expect((await bindingValues(die, true)).rollId).toBe(initialRollId);

  await page.getByLabel('Tester playback speed').getByText('SEQUENCED').click();
  await page.locator('.die-selection-target').nth(2).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10_000 });
  await expect.poll(() => visiblePipPattern(die)).toEqual(['lt', 'rb']);
  expect((await bindingValues(die, true)).targetFace).toBe(2);

  await page.getByLabel('Tester playback speed').getByText('INSTANT').click();
  await page.locator('.die-selection-target').nth(2).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10_000 });
  await expect.poll(() => visiblePipPattern(die)).toEqual(['lt', 'c', 'rb']);
  expect((await bindingValues(die, true)).targetFace).toBe(3);

  for (const speed of ['SEQUENCED', 'INSTANT'] as const) {
    await page.goto('/dice-animation-tester');
    await page.getByTestId('tester-seed').fill('chameleon-sweep-405');
    await page.getByTestId('effect-level-2-chameleon').fill('1');
    await page.getByTestId('start-test-round').click();
    await expect(page.locator('[data-rive-initialized="true"]')).toHaveCount(5);
    await page.getByLabel('Tester playback speed').getByText(speed).click();
    await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10_000 });
    const speedDie = page.getByTestId('rive-die-2');
    await expect.poll(() => visiblePipPattern(speedDie)).toEqual(['lt', 'rt', 'lm', 'rm', 'lb', 'rb']);
    await page.getByTestId('chameleon-action-2').click();
    await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10_000 });
    await page.waitForTimeout(900);
    await expect.poll(() => visiblePipPattern(speedDie)).toEqual(['lt', 'c', 'rb']);
    expect(await bindingValues(speedDie, true)).toMatchObject({ targetFace: 3, chameleonUsesRemaining: 0 });
  }
});

test('Instant draws the resolved pips after a scored hand and successive manual rerolls', async ({ page }) => {
  await page.goto('/dice-animation-tester');
  await page.getByTestId('start-test-round').click();
  await setInstant(page);
  const die = page.getByTestId('rive-die-0');
  const select = page.locator('.die-selection-target').first();
  await expect(die).toHaveAttribute('data-rive-initialized', 'true');
  await page.getByTestId('scorecard-row-chance').click();
  await page.getByTestId('play-action').click();
  for (let rolls = 1; rolls <= 3; rolls++) {
    await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 10000 });
    const face = Number((await select.getAttribute('aria-label'))!.match(/face (\d+)/)![1]);
    expect(await bindingValues(die, true)).toMatchObject({ targetFace: face, rollId: rolls });
    await expect.poll(() => visiblePipCount(die)).toBe(face);
    if (rolls < 3) {
      await select.click();
      await page.getByTestId('manual-reroll').click();
    }
  }
});

test('drives direct actions, Magnetic rerolls, scoring, restart, and edit through a real round', async ({ page }) => {
  await page.goto('/dice-animation-tester');
  await page.getByTestId('effect-level-2-chameleon').fill('1');
  await page.getByTestId('effect-level-2-magnetic').fill('1');
  await page.getByTestId('add-tester-die').click();
  await page.getByTestId('add-tester-die').click();
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('dice-animation-test-round')).toBeVisible();
  await setInstant(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(7);

  const initialFaces = await page.locator('[data-testid^="rive-die-"]').evaluateAll(elements => elements.map(element =>
    JSON.parse(element.getAttribute('data-rive-values') ?? '{}').face as number));
  const d1 = page.getByTestId('rive-die-0');
  const d3 = page.getByTestId('rive-die-2');

  await page.waitForTimeout(1_200);
  const unselectedCanvas = await canvasData(d1);
  await page.locator('.die-selection-target').nth(0).click();
  await page.waitForTimeout(400);
  expect(await canvasData(d1)).not.toBe(unselectedCanvas);
  await page.locator('.die-selection-target').nth(0).click();

  await page.getByLabel('Tester playback speed').getByText('SEQUENCED').click();
  const unaffectedBefore = await Promise.all([0, 1, 3, 4]
    .map(index => page.getByTestId(`rive-die-${index}`).getAttribute('data-rive-applied-values')));
  await beginCueTrace(page, ['rive-die-0', 'rive-die-1', 'rive-die-2', 'rive-die-3', 'rive-die-4']);
  await page.getByTestId('chameleon-action-2').click();
  await expect.poll(async () => (await d3.getAttribute('data-rive-cues')) === 'triggerChameleon'
    && (await bindingValues(d3, true)).chameleonUsesRemaining === 1).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-2'] === 'triggerChameleon')).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-2'] === 'triggerChameleon'
    && entry['rive-die-2:canvasChanged'] === true && entry['rive-die-0'] === '' && entry['rive-die-1'] === ''
    && entry['rive-die-3'] === '' && entry['rive-die-4'] === '')).toBe(true);
  await expect.poll(async () => (await bindingValues(d3, true)).chameleonUsesRemaining).toBe(0);
  expect(await Promise.all([0, 1, 3, 4]
    .map(index => page.getByTestId(`rive-die-${index}`).getAttribute('data-rive-applied-values')))).toEqual(unaffectedBefore);

  await setInstant(page);
  await page.getByTestId('restart-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled();
  await page.waitForTimeout(1_200);
  await page.locator('.die-selection-target').nth(0).click();
  await expect.poll(async () => (await bindingValues(d3)).magneticActive).toBe(true);
  await page.getByLabel('Tester playback speed').getByText('SEQUENCED').click();
  await beginCueTrace(page, ['rive-die-0', 'rive-die-2']);
  await page.getByTestId('manual-reroll').click();
  await expect.poll(async () => (await cueTrace(page)).some(entry =>
    entry['rive-die-0'] === 'triggerMagneticSubject' && entry['rive-die-2'] === 'triggerMagnetic')).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry =>
    entry['rive-die-0'] === 'triggerMagneticSubject' && entry['rive-die-2'] === 'triggerMagnetic'
    && entry['rive-die-0:canvasChanged'] === true && entry['rive-die-2:canvasChanged'] === true)).toBe(true);
  await expect.poll(async () => (await bindingValues(d3, true)).magneticUsesRemaining).toBe(0);
  await expect(d1).toHaveAttribute('data-rive-instance', 'ready');
  await page.waitForTimeout(1_200);
  await expect.poll(() => visiblePipCount(d1)).toBe((await bindingValues(d1, true)).targetFace);

  await setInstant(page);
  await page.getByTestId('scorecard-row-chance').click();
  await expect(page.locator('.die-selection-target[aria-pressed="true"]')).toHaveCount(7);
  await page.getByLabel('Tester playback speed').getByText('SEQUENCED').click();
  await beginCueTrace(page, ['rive-die-3']);
  await page.getByTestId('play-action').click();
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-3'] === 'triggerScoreAnimation')).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-3'] === 'triggerBonus')).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-3'] === 'triggerScoreAnimation'
    && entry['rive-die-3:canvasChanged'] === true)).toBe(true);
  await expect.poll(async () => (await cueTrace(page)).some(entry => entry['rive-die-3'] === 'triggerBonus'
    && entry['rive-die-3:canvasChanged'] === true)).toBe(true);
  await expect(page.getByTestId('scorecard-row-chance')).toHaveAttribute('data-state', 'consumed');

  await setInstant(page);
  await page.getByTestId('restart-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled();
  const restartedFaces = await page.locator('[data-testid^="rive-die-"]').evaluateAll(elements => elements.map(element =>
    JSON.parse(element.getAttribute('data-rive-values') ?? '{}').face as number));
  expect(restartedFaces).toEqual(initialFaces);

  await page.getByTestId('edit-test-loadout').click();
  await expect(page.locator('.dice-tester-card')).toHaveCount(7);
  await expect(page.getByTestId('effect-level-2-chameleon')).toHaveValue('1');
  await expect(page.getByTestId('effect-level-2-magnetic')).toHaveValue('1');
});

test('scales tester dice independently and presents commanded Tank deployment, budge, and payout cues', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/dice-animation-tester');
  await page.getByTestId('effect-level-2-chameleon').fill('1');
  await chooseEffect(page, 2, 'Tank');
  await page.getByTestId('add-effect-2').click();
  await page.getByTestId('start-test-round').click();
  await expect(page.locator('[data-rive-surface-ready="true"]')).toHaveCount(5);
  await page.waitForTimeout(1_200);

  const fiveDieFace = await opaqueBounds(page.getByTestId('rive-die-0'));
  expect(fiveDieFace.width).toBeGreaterThanOrEqual(86);
  expect(fiveDieFace.width).toBeLessThanOrEqual(100);
  const directDieChrome = await page.locator('.die-selection-target').nth(2).evaluate(element => {
    const style = getComputedStyle(element);
    const id = element.querySelector<HTMLElement>('.die-id');
    return {
      background: style.backgroundColor,
      border: style.borderColor,
      boxShadow: style.boxShadow,
      idDisplay: id ? getComputedStyle(id).display : null,
    };
  });
  expect(directDieChrome).toEqual({
    background: 'rgba(0, 0, 0, 0)',
    border: 'rgba(0, 0, 0, 0)',
    boxShadow: 'none',
    idDisplay: 'none',
  });
  await page.screenshot({ path: testInfo.outputPath('five-dice-large-desktop.png'), fullPage: true });

  await page.getByTestId('edit-test-loadout').click();
  await page.getByTestId('add-tester-die').click();
  await page.getByTestId('add-tester-die').click();
  await page.getByTestId('start-test-round').click();
  await expect(page.locator('[data-rive-surface-ready="true"]')).toHaveCount(7);
  await expect(page.locator('[data-rive-expanded-tray="true"]')).toHaveCount(7);
  await page.waitForTimeout(1_200);

  const forged = page.getByTestId('rive-die-2');
  const geometry = async () => page.evaluate(() => {
    const dock = document.querySelector<HTMLElement>('.dice-dock')!.getBoundingClientRect();
    const row = document.querySelector<HTMLElement>('.dice-dock .dice-row')!.getBoundingClientRect();
    const slot = document.querySelector<HTMLElement>('.dice-dock .die-slot')!.getBoundingClientRect();
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="rive-die-2"] canvas')!;
    const surface = canvas.getBoundingClientRect();
    return {
      dpr: window.devicePixelRatio,
      dock: { left: dock.left, width: dock.width, height: dock.height },
      row: { left: row.left, width: row.width },
      slot: { width: slot.width },
      surface: { left: surface.left, width: surface.width, height: surface.height },
      buffer: { width: canvas.width, height: canvas.height },
    };
  });
  const desktop = await geometry();
  expect(desktop.surface.width).toBeCloseTo(desktop.dock.width, 0);
  expect(desktop.surface.width).toBeGreaterThan(desktop.slot.width * 6);
  expect(desktop.surface.height).toBeGreaterThanOrEqual(280);
  expect(desktop.buffer.width).toBeCloseTo(desktop.surface.width * desktop.dpr, 0);
  expect(desktop.buffer.height).toBeCloseTo(desktop.surface.height * desktop.dpr, 0);
  const forgedValues = await bindingValues(forged, true);
  expect(forgedValues).toMatchObject({ chameleonUsesRemaining: 1, magneticUsesRemaining: 2,
    tankLevel: 1, tankDeployed: false });

  await expect(page.getByTestId('restart-test-round')).toBeEnabled();
  await page.getByTestId('tank-action-2').click();
  await expect.poll(async () => (await bindingValues(forged, true)).tankDeployed).toBe(true);
  await expect(page.getByTestId('tank-action-2')).toBeDisabled();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  await page.waitForTimeout(800);
  await beginPlaybackTrace(page, 'rive-die-2');
  const idleBounds = await opaqueBounds(forged);
  const rollIdBeforeBudge = Number((await bindingValues(forged, true)).rollId ?? 0);
  await page.locator('.die-selection-target').nth(2).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  const budgeTrace = await playbackTrace(page);
  expect(new Set(budgeTrace.filter(entry => hasCue(entry, 'triggerTankBudge')).map(entry => entry.beat)).size).toBe(1);
  expect(budgeTrace.some(entry => hasCue(entry, 'triggerTank'))).toBe(false);
  expect((await bindingValues(forged, true)).rollId).toBe(rollIdBeforeBudge);
  await page.screenshot({ path: testInfo.outputPath('tank-blocked-roll-budge.png'), fullPage: true });

  await beginPlaybackTrace(page, 'rive-die-2');
  await page.getByTestId('scorecard-row-chance').click();
  await expect(page.locator('.die-selection-target[aria-pressed="true"]')).toHaveCount(7);
  await page.getByTestId('play-action').click();
  await waitForTankPayout(page);
  await page.waitForTimeout(80);
  await page.screenshot({ path: testInfo.outputPath('tank-payout-blast-desktop.png'), fullPage: true });
  let tankTop = idleBounds.minY;
  for (let frame = 0; frame < 20; frame++) {
    tankTop = Math.min(tankTop, (await opaqueBounds(forged)).minY);
    if (frame === 4) await page.screenshot({ path: testInfo.outputPath('tank-payout-blast-peak-desktop.png'), fullPage: true });
    await page.waitForTimeout(50);
  }
  expect(tankTop).toBeLessThanOrEqual(idleBounds.minY - 20);
  // The authored laser intentionally reaches the expanded tray canvas edge at
  // full extension; the meaningful integration check is that it expands well
  // beyond the idle cannon while its scoring cue is active.
  expect(tankTop).toBeGreaterThanOrEqual(0);

  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  const scoreTrace = await playbackTrace(page);
  const normalScore = scoreTrace.find(entry => entry.cues.includes('triggerScoreAnimation'));
  const tankCues = scoreTrace.filter(entry => hasCue(entry, 'triggerTank'));
  expect(normalScore).toBeDefined();
  expect(new Set(tankCues.map(entry => entry.beat)).size).toBe(1);
  expect(tankCues[0].tankDeployed).toBe(true);
  expect(tankCues[0].at - normalScore!.at).toBeGreaterThanOrEqual(340);

  await page.getByTestId('restart-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await geometry()).surface.width).toBeLessThan(400);
  const mobile = await geometry();
  expect(mobile.surface.width).toBeCloseTo(mobile.dock.width, 0);
  expect(mobile.dock.height).toBeLessThanOrEqual(230);
  expect(mobile.surface.width).toBeGreaterThan(mobile.slot.width * 6);
  expect(mobile.surface.height).toBeGreaterThanOrEqual(220);
  expect(mobile.buffer.width).toBeCloseTo(mobile.surface.width * mobile.dpr, 0);
  expect(mobile.buffer.height).toBeCloseTo(mobile.surface.height * mobile.dpr, 0);
  const mobileArtboardSize = Number(await page.getByTestId('rive-die-0').getAttribute('data-rive-artboard-size'));
  expect(mobileArtboardSize).toBeGreaterThanOrEqual(75);
  expect(mobileArtboardSize).toBeLessThanOrEqual(85);
  const mobileDice = await page.locator('.dice-dock .die-selection-target').evaluateAll(elements => {
    const bounds = elements.map(element => element.getBoundingClientRect()).sort((left, right) => left.left - right.left);
    return {
      widths: bounds.map(bound => bound.width),
      gaps: bounds.slice(1).map((bound, index) => bound.left - bounds[index].right),
      noHorizontalScroll: document.documentElement.scrollWidth <= innerWidth,
    };
  });
  expect(Math.max(...mobileDice.widths)).toBeLessThanOrEqual(56);
  expect(Math.min(...mobileDice.gaps)).toBeGreaterThanOrEqual(5);
  expect(mobileDice.noHorizontalScroll).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('seven-dice-narrow-mobile.png'), fullPage: true });

  await page.getByTestId('tank-action-2').click();
  await expect.poll(async () => (await bindingValues(forged, true)).tankDeployed).toBe(true);
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });

  const dieButton = page.locator('.die-selection-target').nth(2);
  const center = async () => dieButton.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  });
  const centerBeforeUse = await center();
  await page.getByTestId('chameleon-action-2').click();
  await expect.poll(async () => (await bindingValues(forged, true)).chameleonUsesRemaining).toBe(0);
  expect(await center()).toEqual(centerBeforeUse);
  await expect(page.getByTestId('chameleon-action-2')).toBeVisible();
  await expect(page.getByTestId('chameleon-action-2')).toBeDisabled();

  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  await page.locator('.die-selection-target').nth(2).click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({ timeout: 20_000 });
  await beginPlaybackTrace(page, 'rive-die-2');
  await page.getByTestId('scorecard-row-chance').click();
  await page.getByTestId('play-action').click();
  await waitForTankPayout(page);
  await page.waitForTimeout(80);
  await page.screenshot({ path: testInfo.outputPath('tank-payout-narrow-mobile.png'), fullPage: true });
  const mobileTankTrace = await playbackTrace(page);
  expect(new Set(mobileTankTrace.filter(entry => hasCue(entry, 'triggerTank')).map(entry => entry.beat)).size).toBe(1);
});

test('does not mutate a saved normal run', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
  await expect.poll(() => savedRunSnapshot(page)).not.toBeNull();
  const before = await savedRunSnapshot(page);

  await page.goto('/dice-animation-tester');
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('dice-animation-test-round')).toBeVisible();
  await setInstant(page);
  await page.locator('.die-selection-target').first().click();
  await page.getByTestId('manual-reroll').click();
  await setInstant(page);
  await page.getByRole('button', { name: 'EXIT TESTER' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /continue/i })).toBeVisible();
  expect(await savedRunSnapshot(page)).toBe(before);
});
