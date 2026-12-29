import { test, expect } from '@playwright/test';
import { KINGDOM_IDS, guardian } from '../src/game/kingdoms';
import { enterRun, readRunState } from './uiHelpers';

for (const id of KINGDOM_IDS)
  test('Guardian ' + id, async ({ page }) => {
    const g = guardian(id);
    const ally = id === 'clockwork';
    await page.setViewportSize(ally ? { width: 1280, height: 800 } : { width: 375, height: 667 });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto('/guardian?kingdom=' + id + (ally ? '&ally=Wanderer' : '') + '&fast');
    await page.getByRole('button', { name: 'Continue', exact: true }).click({ timeout: 10000 });
    const beat = page.locator('.royal-intro');
    await expect(beat).toContainText(g.line);
    await expect(beat.locator('strong')).toBeHidden();
    await expect(beat.locator('q')).toBeVisible();
    await expect(beat).toContainText(g.subtitle.replace(/^and the /,'and The '));
    await expect(beat.locator('strong')).toBeVisible();
    await expect(beat.locator('strong')).toHaveText(g.king);
    const shot = async (name: string) => {
      await page.screenshot({ path: test.info().outputPath(name + '.png') });
    };
    await shot(id);
    if (ally) {
      await expect(beat).toContainText('THE WANDERER');
      await expect(beat.locator('q')).toBeVisible();
      await shot('intervention');
      await page.getByRole('button',{name:/Skip dialogue/}).click();
    }
    await expect(page.getByTestId('trial-arrival')).toContainText(g.trialName);
    await page.getByRole('button',{name:'Begin Battle'}).click();
    await expect(page.locator('.king-pendulum')).toContainText(g.trialName);
    await expect(page.locator('.duel-names')).toContainText(g.king);
    if (id === 'draconian') {
      await page.locator('.dungeon-choice button').first().click({ timeout: 10000 });
      await expect(page.locator('.king-pendulum')).toContainText('1/5 unlocked');
    }
    await expect(page.locator('.human [data-testid=scorecard-row-chance]')).toBeVisible();
    await page.waitForTimeout(2200);
    await shot(id + '-play');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  });

for (const [seed, outcome] of [
  ['clock-22', 'VICTORY'],
  ['castle-87', 'DEFEAT'],
])
  test('development Free Play through normal Camp ' + outcome, async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/?seed=' + seed + '&legacyCampaign=19');
    await enterRun(page);
    await expect(page.getByTestId('chapter-splash')).toContainText('CLOCKWORK');
    await page.waitForTimeout(3050);
    await page.screenshot({ path: 'artifacts/phase-5c/screenshots/kingdom.png' });
    await expect.poll(async () => (await readRunState(page))?.rulesRevision).toBe(19);
    await page.evaluate(async (seed) => {
      const load = (path: string) => import(path);
      const { newRun, dispatch } = await load('/src/game/engine.ts');
      const { fixtureAction } = await load('/src/dev/characters/questFixtures.ts');
      const { browserRunRepository } = await load('/src/game/runRepository.ts');
      let r = newRun(seed, undefined, { rulesRevision: 19 });
      const chunks = [r.ledgerChunk];
      for (let i = 0; i < 120; i++) {
        const a = fixtureAction(r.state);
        if (r.state.round === 5 && a.type === 'NEXT_ROUND') break;
        r = dispatch(r.state, a);
        if (r.error) throw Error(r.error);
        chunks.push(r.ledgerChunk);
      }
      await browserRunRepository().commit('normal', r.session, chunks);
    }, seed);
    await page.goto('/?seed=' + seed + '&speed=instant');
    await enterRun(page);
    const lives = (await readRunState(page))!.lives;
    await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
    await page.getByRole('button',{name:'Begin Battle'}).click();
    await expect(page.locator('.duel-names')).toContainText('KING HORATIO');
    for (let i = 0; i < 26; i++) {
      const end = page.locator('.outcome-continue');
      await expect(page.locator('.duel[data-turn=human] .human.current').or(end).first()).toBeVisible();
      if (await end.isVisible()) break;
      const seq = await page.locator('.duel').getAttribute('data-sequence');
      const next = await page.evaluate(async () => {
        const load = (path: string) => import(path);
        const { browserRunRepository } = await load('/src/game/runRepository.ts');
        const { resumeLesson } = await load('/src/dev/alliedTrial.ts');
        const { battlePlays } = await load('/src/game/battleAvailability.ts');
        const s = await browserRunRepository().load('normal');
        const b = resumeLesson(s.session.state);
        const h = b.inspect('human').board;
        const v = (p: any) => b.preview('human', p.hand, p.dieIds).movement;
        return battlePlays(h).sort((x: any, y: any) => Number(v(y) - v(x)))[0] ?? { dieIds: [0] };
      });
      for (const id of next.dieIds) await page.locator('.human [data-die-id="' + id + '"] .die').click();
      if (next.hand) await page.locator('.human [data-testid=scorecard-row-' + next.hand + ']').click();
      await page.locator('.human ' + (next.hand ? '.play-action' : '.reroll-action')).click();
      await expect(page.locator('.duel')).not.toHaveAttribute('data-sequence', seq!);
      if (i === 0) {
        await expect.poll(async () => (await readRunState(page))?.battleJournal?.flight?.sequence).toBe(2);
        await page.reload();
        await enterRun(page);
      }
      await page.waitForTimeout(230);
    }
    await expect(page.locator('.outcome-card')).toContainText(outcome);
    await page.screenshot({ path: 'artifacts/phase-5c/screenshots/' + outcome.toLowerCase() + '.png' });
    await page.locator('.outcome-continue').click();
    if (outcome === 'VICTORY')
      await expect.poll(async () => (await readRunState(page))?.phase).toBe('roundSummary');
    else {
      await expect
        .poll(async () => (await readRunState(page))?.battleJournal?.retry?.offer.opponentName)
        .toBe('KING HORATIO');
      await expect.poll(async () => (await readRunState(page))?.lives).toBe(lives - 1);
    }
  });

for (const id of ['feudal', 'clockwork'] as const)
  test('Standard scoring ' + id, async ({ browser, baseURL }) => {
    const dir = 'artifacts/phase-5c/recordings';
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      recordVideo: { dir, size: { width: 390, height: 844 } },
    });
    const page = await context.newPage();
    try {
      await page.goto('/guardian?kingdom=' + id + (id === 'clockwork' ? '&ally=Wanderer' : ''));
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      const intro = page.locator('.royal-intro');
      await expect(intro).toContainText(guardian(id).king);
      if (id === 'clockwork') await expect(intro).toContainText('THE WANDERER', { timeout: 8500 });
      await expect(intro).toHaveCount(0, { timeout: 8500 });
      await page.getByRole('button',{name:'Begin Battle'}).click();
      await page.locator('.human [data-testid=scorecard-row-chance]').click();
      await page.locator('.human .play-action').click();
      if (id === 'feudal') {
        await page.locator('.royal-tribute').waitFor({ timeout: 8500 });
        await page.waitForTimeout(180);
        await page.screenshot({ path: 'artifacts/phase-5c/screenshots/tribute.png' });
      }
      await page.waitForTimeout(6000);
    } finally {
      await context.close();
    }
    await page.video()!.saveAs(dir + '/' + id + '.webm');
    await page.video()!.delete();
  });
