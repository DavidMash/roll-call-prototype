import { expect, test, type Page } from '@playwright/test';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { newRun } from '../src/game/engine';
import { fixtureAction } from '../src/dev/characters/questFixtures';
import { currentQuest } from '../src/game/quests';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import type { Action } from '../src/game/types';
import trace from './fixtures/chapter-opening-hunter.json' with { type: 'json' };
// Drive the same production controls for the recorded run and generated journeys.
async function performAction(page: Page, action: Action) {
  const id = (name: string) => page.getByTestId(name);
  const button = (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' });
  switch (action.type) {
    case 'PLAY':
    case 'MANUAL_REROLL': {
      const row = action.type === 'PLAY' ? id('scorecard-row-' + action.hand) : undefined;
      if (row) await row.click();
      const dock = id('dice-dock');
      // A recorded reroll may immediately follow Camp or playback. Wait for an
      // actual selectable Die before reading the selection for this board.
      const first = dock.locator('[data-die-id="'+action.dieIds[0]+'"] .die-selection-target');
      await expect(first).toBeEnabled();
      const selection = await dock.locator('[data-die-id] .die-selection-target').evaluateAll(buttons =>
        buttons.map(button => ({
          id:Number(button.closest('[data-die-id]')!.getAttribute('data-die-id')),
          selected:button.getAttribute('aria-pressed') === 'true',
        })));
      for (const die of selection) {
        if (die.selected !== action.dieIds.includes(die.id))
          await dock.locator('[data-die-id="'+die.id+'"] .die-selection-target').click();
      }
      if (row && (await row.getAttribute('aria-pressed')) !== 'true') await row.click();
      await id(row ? 'play-action' : 'manual-reroll').click();
      break;
    }
    case 'UNLOCK_WARDEN_DIE':
      await button(/selectable as the initial active die$/)
        .first()
        .click();
      await button('CHOOSE ACTIVE DIE').click();
      break;
    case 'CONTINUE_ROUND_SUMMARY':
      await id('round-summary').waitFor();
      await button(/^CONTINUE/i)
        .last()
        .click();
      break;
    case 'CONTINUE_BOSS_INTRO':
      if (((await readRunState(page))?.rulesRevision ?? 1) >= 13)
        await expect.poll(async () => (await readRunState(page))?.shop?.encounterIntro?.acknowledged).toBe(true);
      else await id('boss-encounter-continue').click();
      break;
    case 'SET_SHOP_STAGE':
      await id('shop-stage-' + action.stage).click();
      break;
    case 'TRAIN_HAND':
      await id('train-' + action.hand).click();
      break;
    case 'NEXT_ROUND':
      {
        const run = (await readRunState(page))!;
        await button('NEXT ROUND').click();
        if ((run.rulesRevision ?? 1) >= 18 && run.round % 6 === 2) {
          await expect(id('treasury-arrival')).toContainText('On completion');
          await button('Begin Round').click();
        }
      }
      break;
    case 'RETRY_ROUND':
      await button(/^RETRY ROUND/).click();
      break;
    case 'NEXT_CHAPTER':
      await button('VISIT CAMPFIRE').click();
      break;
    case 'UNLOCK_SHOP_EXIT':
      break; // Camp unlocks after its entrance settles.
    case 'MERCHANT':
      await button(/Continue to Camp/i).click();
      break;
    case 'ADVANCE_INFERNO_VISIT':
      if (action.stage === 'intro') {
        await expect.poll(async () => (await readRunState(page))?.infernoVisit?.stage).not.toBe('intro');
      } else await button(action.stage === 'invest' ? 'Not now' : 'Next Chapter').click();
      break;
    case 'CHOOSE_FLAME':
      await button('SELECT FLAME').first().click();
      break;
    case 'CONTINUE_INFERNO_METER':
    case 'CONTINUE_INFERNO_EVALUATION':
      await button('Continue').last().click();
      break;
    case 'NOT_YET':
      await button(/NOT YET/i).click();
      break;
    default:
      throw Error('Unhandled journey action ' + action.type);
  }
}
test.use({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' });
test('fresh Chapter one through the Inferno into a restored, playable Hunter Quest', async ({
  page,
}, info) => {
  test.setTimeout(240000);
  const id = (n: string) => page.getByTestId(n);
  const button = (n: string | RegExp) => page.getByRole('button', { name: n, exact: typeof n === 'string' });

  // This recorded trace plays the ordinary Pendulum at Round 6.
  await page.goto('/?seed=' + trace.seed + '&speed=instant&legacyCampaign=18');
  await button('FREE PLAY').click();
  await page.addLocatorHandler(id('chapter-splash'), async () => {
    await id('chapter-splash').click();
  });
  await page.addLocatorHandler(id('run-map-transition'), async () => {
    await id('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  });
  await page.addLocatorHandler(
    button('GOT IT'),
    async () => {
      await button('GOT IT').click();
    },
    { noWaitAfter: true },
  );
  await page.addLocatorHandler(page.locator('.bust-state'), async () => {
    await button('Continue').click();
  });

  for (const action of trace.trace as Action[]) await performAction(page, action);
  await expect(button('Continue · Skip dialogue')).toHaveCount(0);
  const accept = button('Accept Quest');
  await expect(accept).toBeVisible();
  await page.screenshot({ path: info.outputPath('hunter-offer.png') });
  await page.reload();
  await enterRun(page);
  await expect(accept).toBeVisible();
  await page.screenshot({ path: info.outputPath('restored-offer.png') });
  await page.removeLocatorHandler(id('run-map-transition'));
  await accept.click();
  await expect(id('run-map-transition')).toHaveAttribute('data-destination', 'round:7');
  await id('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await id('scorecard-row-chance').click();
  await page.screenshot({ path: info.outputPath('opening-round.png') });
  await id('play-action').click();
  await expect.poll(async () => (await readRunState(page))?.roundPlayCount).toBeGreaterThan(0);
  const state = (await readRunState(page))!;
  expect(state.round).toBe(7);
  expect(state.quests?.contracts.map((q) => [q.character, q.stage])).toEqual([['hunter', 'active']]);
});

for (const scenario of [
  { seed: 'boundary-7', opening: 'none', next: 'hexer' },
  { seed: 'boundary-228', opening: 'caravan', next: 'hunter' },
])
  test('two Chapters through ' + scenario.opening + ' into ' + scenario.next, async ({ page }) => {
    test.setTimeout(240_000);
    const initial = newRun(scenario.seed, undefined, {rulesRevision:18}).state;
    initial.infernoMultiplier = 10000n;
    await page.addInitScript((key) => localStorage.setItem(key, 'false'), TIPS_ENABLED_STORAGE_KEY);
    await installRunState(page, initial);
    await enterRun(page);
    const id = (name: string) => page.getByTestId(name);
    const button = (name: string | RegExp) =>
      page.getByRole('button', { name, exact: typeof name === 'string' });
    await page.addLocatorHandler(id('chapter-splash'), () => id('chapter-splash').click());
    await page.addLocatorHandler(id('run-map-transition'), () =>
      id('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click(),
    );
    const played = new Set<number>();
    let settlements = 0;
    let rewards = 0;
    let curses = 0;
    for (let step = 0; step < 180; step++) {
      const state = (await readRunState(page))!;
      const q = currentQuest(state);
      if (state.phase === 'quest' && q) {
        if (q.stage === 'encounter')
          await expect(button('Accept Quest')).toBeVisible();
        else if (q.stage === 'offer') {
          expect(q.character).toBe(state.round === 7 ? scenario.opening : scenario.next);
          await button(state.round === 7 ? 'Accept Quest' : 'Decline').click();
        } else {
          if (await button('Continue · Skip dialogue').isVisible()) await button('Continue · Skip dialogue').click();
          if (!q.delivery?.decision) await button('Hand over all Cargo').click();
          else {
            await button('Confirm handover').click();
            settlements++;
          }
        }
      } else if (state.phase === 'specialOffer') {
        await button('TAKE').first().click();
        rewards++;
      } else if (state.phase === 'hexer') {
        expect(scenario.next).toBe('hexer');
        expect(state.round).toBe(13);
        await expect(id('hexer-reveal')).toBeVisible();
        await id('hexer-continue').click();
        curses++;
      } else {
        const action =
          state.phase === 'flameSelection'
            ? { type: 'CHOOSE_FLAME' as const, offerId: state.flameSelection!.offers[0].id }
            : fixtureAction(state);
        if (!action) throw Error('No ordinary action in ' + state.phase);
        await performAction(page, action);
        if (action.type === 'PLAY') played.add(state.round);
      }
      await expect
        .poll(async () => (await readRunState(page))?.nextActionId)
        .toBeGreaterThan(state.nextActionId);
      if (played.has(13)) break;
    }
    expect([...played]).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(curses).toBe(scenario.next === 'hexer' ? 1 : 0);
    expect(settlements).toBe(scenario.opening === 'caravan' ? 1 : 0);
    if (settlements) expect(rewards).toBeGreaterThan(0);
  });
