import { test, expect, type Page } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';
const dir = 'artifacts/phase-5b5b3/screenshots/';
const stored = (p: Page) =>
  p.evaluate(() => JSON.parse(sessionStorage['roll-call.dev.battle-preview.v1']).snapshot);
const settled = (p: Page) =>
  expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false', { timeout: 18000 });
const faces = (p: Page) =>
  p
    .locator('.duel-board .rive-die-visual')
    .evaluateAll((nodes) =>
      nodes.map((x) => JSON.parse(x.getAttribute('data-rive-applied-values')!).targetFace),
    );
test('character entry, scoped sequential throws, first banner, restore and skip agree', async ({
  page: p,
}) => {
  await p.goto('/battle-preview?intro=1&character=Enforcer&build=density&hold=1100');
  await expect(p.locator('.battle-greeting [data-character=enforcer]')).toBeVisible();
  const start = await stored(p);
  await p.keyboard.press('Enter');
  await p.locator('.opponent [data-rive-opening-phase=flying]').first().waitFor();
  await expect(p.locator('.human [data-rive-opening-phase]')).toHaveCount(0);
  await p.waitForSelector('[data-stage=hold]');
  const tanks = await p
    .locator('.opponent .rive-die-visual')
    .evaluateAll((ns) => ns.map((n) => JSON.parse(n.getAttribute('data-rive-applied-values')!)));
  expect(tanks.filter((x) => x.bootlegLevel && x.tankLevel)).toHaveLength(4);
  await expectPaintedTray(p);
  await p.locator('.human [data-rive-opening-phase=flying]').first().waitFor();
  await expect(p.locator('.opponent [data-rive-opening-phase]')).toHaveCount(0);
  await expect(p.locator('.turn-band')).toHaveText('YOUR TURN');
  await expect(p.locator('.turn-band .character-art')).toHaveCount(0);
  await settled(p);
  await expectPaintedTray(p);
  const full = await faces(p);
  expect(full.length).toBe(12);
  expect(await stored(p)).toEqual(start);
  await p.reload();
  await settled(p);
  await expect(p.locator('[data-rive-opening-phase],.turn-band,.battle-greeting')).toHaveCount(0);
  await expect.poll(() => faces(p)).toEqual(full);
  await p.goto('/battle-preview?intro=1&character=Enforcer&build=density&hold=650');
  await p.getByText('Skip', { exact: true }).click();
  await settled(p);
  await expect.poll(() => faces(p)).toEqual(full);
  expect(await stored(p)).toEqual(start);
});
test('restoring interrupted entry never replays old events', async ({ page: p }) => {
  for (const stage of ['dialogue', 'opponent', 'banner']) {
    await p.goto(
      '/battle-preview?character=Police&intro=1&case=' +
        stage +
        (stage === 'banner' ? '&banner=opponent&stand&freeze&immediate' : ''),
    );
    if (stage === 'opponent') {
      await p.locator('.battle-greeting button').click();
      await p.locator('.opponent [data-rive-opening-phase]').first().waitFor();
    }
    await p.waitForSelector('[data-stage=' + stage + ']', { timeout: 6000 });
    const saved = await stored(p);
    await p.reload();
    await expect(p.locator('[data-stage=live]')).toBeVisible();
    await expectPaintedTray(p);
    expect(await stored(p)).toEqual(saved);
  }
});
test('NPC reroll and incoming Hand use only the submitted physical targets', async ({ page: p }) => {
  await p.addInitScript(() => {
    const trace: string[] = [];
    new MutationObserver(() => {
      const ui = document.querySelector<HTMLElement>('.duel');
      if (!ui) return;
      const action = ui.dataset.action;
      if (action !== 'REROLLING' && action !== 'PLAY') return;
      const ids = Array.from(ui.querySelectorAll('.opponent .die.selected')).map((n) =>
        Number(n.closest<HTMLElement>('[data-die-id]')!.dataset.dieId),
      );
      const row = ui.querySelector('.opponent .scorecard-row.selected')?.getAttribute('data-testid');
      const projection = ui.querySelector<HTMLElement>('.pressure-projection')?.dataset.difference;
      trace[Number(ui.dataset.sequence)] = JSON.stringify({ ids, row, projection });
      document.body.dataset.trace = JSON.stringify(trace);
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-action'] });
  });
  await p.goto('/battle-preview?character=Hunter&level=1&first=opponent&zone=100&intro=rolls');
  await expect(p.locator('.turn-band')).toContainText('HUNTER', { timeout: 15000 });
  await p.waitForSelector('.pressure-projection[data-side=opponent]');
  await p.screenshot({ path: dir + 'attack.png' });
  await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 20000 });
  await settled(p);
  const commands = (await stored(p)).commands;
  const trace = JSON.parse((await p.locator('body').getAttribute('data-trace'))!);
  expect(commands[0].action.type).toBe('MANUAL_REROLL');
  for (const [i, { action }] of commands.entries()) {
    const got = JSON.parse(trace[i]);
    expect(got.ids).toEqual([...action.dieIds].sort((a, b) => a - b));
    if (action.type === 'PLAY') {
      expect(got.row).toBe('scorecard-row-' + action.hand);
      expect(got.projection).toMatch(/^-/);
    }
  }
  await expect(p.locator('.turn-band,.pressure-projection')).toHaveCount(0);
});
test('grouped and solo banners fit short, tall and wide boards', async ({ page: p }) => {
  for (const [i, [width, height]] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
  ].entries()) {
    const name = ['Police', 'Wanderer', 'Enforcer', 'Hunter'][i % 4];
    await p.setViewportSize({ width, height });
    await p.goto(
      '/battle-preview?banner=opponent&immediate&freeze&stand&character=' +
        name +
        '&build=density&width=' +
        width,
    );
    const banner = p.locator('.turn-band');
    await expect(banner).toHaveAttribute('data-mood', 'stressed');
    await expect(banner).toContainText('THE ' + name.toUpperCase() + '’S TURN');
    await expect(banner.locator('[data-lead]')).toHaveCount(
      name === 'Police' ? 3 : name === 'Wanderer' ? 2 : 1,
    );
    await expect(p.locator('.duel-board .character-art')).toHaveCount(0);
    await expectPaintedTray(p);
    const r = await banner.boundingBox();
    expect(r!.x).toBeGreaterThanOrEqual(0);
    expect(r!.x + r!.width).toBeLessThanOrEqual(width);
    expect(r!.y + r!.height).toBeLessThan(height);
    await p.screenshot({ path: dir + name + width + '.png' });
  }
});
test('matched NPC turn commits exactly once at every playback setting', async ({ page: p }) => {
  let reference;
  for (const mode of ['Standard', 'Accelerated', 'Instant', 'Standard&reduced', 'Standard&skip']) {
    await p.goto('/battle-preview?intro=1&character=Hunter&level=1&first=opponent&speed=' + mode);
    if (mode !== 'Instant') {
      await p.waitForSelector('.battle-greeting');
      await p.keyboard.press(mode.includes('skip') ? 'Escape' : 'Enter');
    }
    await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 25000 });
    await settled(p);
    const result = await stored(p);
    expect(result.commands.length).toBeGreaterThan(0);
    expect(result).toEqual(reference ?? result);
    reference = result;
  }
});

test('touch, pause, speed change, reset, and Flame eligibility stay presentation-only', async ({
  browser,
  baseURL,
}) => {
  const p = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 360, height: 800 } });
  try {
    await p.goto('/battle-preview?character=Police&intro=1&review&build=density');
    await p.locator('.battle-greeting button').tap();
    await p.locator('.stage-tools button').first().tap();
    const saved = await stored(p);
    await p.getByText('Next stage', { exact: true }).tap();
    await p.getByLabel('Presentation speed').selectOption('Instant');
    await settled(p);
    await expect(p.locator('.duel-flames button')).toHaveCount(3);
    await expect(p.locator('.duel-flames button').first()).toBeDisabled();
    await expect(p.locator('.duel-flames button').last()).toBeEnabled();
    expect(await stored(p)).toEqual(saved);
    await p.goto('/battle-preview?banner=opponent&character=Police&stand&review');
    await p.waitForSelector('.turn-band');
    await p.goto('/battle-preview?character=Hunter&banner=human&freeze&review');
    await expect(p.locator('.turn-band')).toHaveText('YOUR TURN');
    await expect(p.locator('.character-art:visible')).toHaveCount(0);
    await expect(p.locator('.turn-band .character-art')).toHaveCount(0);
  } finally {
    await p.close();
  }
});
test('NPC playback restores from the accepted command without replaying a turn', async ({ page: p }) => {
  await p.goto('/battle-preview?character=Hunter&level=1&first=opponent&zone=100');
  await p.waitForSelector('.duel[data-frame][data-sequence="2"]');
  const state = await stored(p);
  await p.reload();
  await settled(p);
  await expect(p.locator('.turn-band,[data-rive-opening-phase]')).toHaveCount(0);
  expect(await stored(p)).toEqual(state);
  await expect(p.locator('.battle-difference')).toHaveText('−72');
});

test('one delayed reaction per transfer through four Adrenaline actions and a counterattack', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const calls: string[] = [];
    let last: Element | null = null;
    new MutationObserver(() => {
      const el = document.querySelector<HTMLElement>('.turn-band');
      if (!el) return;
      if (last !== el) {
        calls.push(el.dataset.side + ' ' + el.dataset.mood);
        last = el;
      }
      if (el.dataset.mood === 'stressed' && !calls.at(-1)?.endsWith('stressed'))
        calls[calls.length - 1] += ' stressed';
      document.body.dataset.calls = JSON.stringify(calls);
    }).observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-mood'],
    });
  });
  await p.goto('/battle-preview?character=Hunter&zone=1&select=chance&speed=Accelerated');
  await p.getByLabel('View Hunter board').click();
  await settled(p);
  await p.getByLabel('View your board').click();
  await settled(p);
  await p.locator('.human .go').click();
  await p.waitForSelector('[data-sequence="5"][data-turn=human][aria-busy=false]');
  expect(JSON.parse((await p.locator('body').getAttribute('data-calls'))!)).toEqual([
    'opponent neutral stressed',
    'human neutral stressed',
  ]);
  const { commands } = await stored(p);
  expect(commands.slice(1).map((x: { turn: number }) => x.turn)).toEqual([2, 2, 2, 2]);
});

test('visibility loss suspends an incoming turn without duplicating the announcement', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    let banners = 0;
    new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes)
          if (n instanceof Element && n.matches('.turn-shade'))
            document.body.dataset.banners = String(++banners);
    }).observe(document, { childList: true, subtree: true });
  });
  await p.goto('/battle-preview?banner=opponent&character=Enforcer&stand&first=opponent');
  await p.locator('.turn-band').evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(p.locator('.duel')).toHaveAttribute('data-frozen', 'true');
  expect((await stored(p)).commands).toHaveLength(0);
  await p.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForSelector('.duel[data-sequence="1"]');
  await expect(p.locator('body')).toHaveAttribute('data-banners', '1');
});
