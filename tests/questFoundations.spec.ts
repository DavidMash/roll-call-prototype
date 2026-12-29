import { expect, test, type Page } from '@playwright/test';
import { advanceFixture, fixtureRegistry, questFixture } from '../src/dev/characters/questFixtures';
import { dispatch } from '../src/game/engine';
import { currentQuest } from '../src/game/quests';
import { enterRun, installRunState, readRunState } from './uiHelpers';

async function capture(page: Page, file: string) {
  await page.screenshot({ path: test.info().outputPath(file + '.png'), animations: 'disabled' });
}
test.use({ hasTouch: true });
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
async function start(page: Page, fixture: string) {
  await page.goto('/quest-lab');
  await page.getByRole('combobox', { name: 'Fixture' }).click();
  await page.getByRole('option', { name: fixture, exact: true }).click();
  await button(page, 'Enter next Chapter').click();
  await expect(page.getByTestId('chapter-splash')).toBeVisible();
  const intro = page.getByTestId('chapter-splash');
  if (await intro.getAttribute('role') === 'button') await intro.click();
  await expect(button(page, 'Continue · Skip dialogue')).toBeVisible();
}
async function continueMap(page: Page) {
  await button(page, 'Continue').click();
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
}

test('the delivery survives reload from encounter through partial Item collection', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await start(page, 'High Risk delivery');
  await page.reload();
  await button(page, 'Continue · Skip dialogue').focus();
  await page.keyboard.press('Enter');
  await expect(button(page,'Continue · Skip dialogue')).toHaveCount(0);
  await expect(button(page, 'Accept Quest')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Accept Quest')).toBeVisible();
  await capture(page, 'delivery-offer-390');
  await button(page, 'Accept Quest').click();
  await continueMap(page);
  await button(page, 'Quest').click();
  const modal = page.getByRole('dialog');
  await expect(modal.getByText('Active Quest')).toBeVisible();
  await expect(modal.getByText('Choose 2 of 3 Items')).toBeVisible();
  await capture(page, 'active-contract-390');
  await modal.getByRole('button', {name:'Inspect Fragile Cargo Die'}).tap();
  await expect(page.getByTestId('die-details-modal')).toContainText('Left Hand');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('die-details-modal')).toHaveCount(0);
  await expect(modal.getByText('Active Quest')).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Play to next Camp').click();
  await expect(page.getByRole('heading',{name:/Chapter 2 · Camp/})).toBeVisible();
  await button(page, 'Play to settlement').click();
  await expect(button(page, 'Settle Quest')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Settle Quest')).toBeVisible();
  await expect(page.getByText('35 Gold', {exact:true})).toBeVisible();
  await capture(page, 'settlement-390');
  await button(page, 'Settle Quest').click();
  await page.getByRole('button',{name:'TAKE',exact:true}).first().click();
  await expect(button(page,'TAKEN')).toBeDisabled();
  await page.reload();
  await expect(button(page,'TAKEN')).toBeDisabled();
  await expect(page.getByText('Choose 1 more Item')).toBeVisible();
  await page.setViewportSize({width:1280,height:800});
  await capture(page,'restored-reward-desktop');
  await page.getByRole('button',{name:'TAKE',exact:true}).last().click();
  await expect(page.getByText('Settlement · completed')).toBeVisible();
});

test('mandatory encounter allows refusal at settlement', async ({page}) => {
  await start(page,'Mandatory encounter');
  await button(page,'Continue · Skip dialogue').click();
  await expect(button(page,'Decline')).toHaveCount(0);
  await button(page,'Receive shipment').click();
  await continueMap(page);
  await button(page,'Play to settlement').click();
  await button(page,'Refuse settlement').click();
  await expect(page.getByText('Settlement · refused')).toBeVisible();
});

test('the encounter fits the five review widths and dialogue skipping preserves the decision', async ({page}) => {
  await start(page, 'Favored High Risk delivery');
  await button(page, 'Continue · Skip dialogue').click();
  await expect(page.getByText('Choose 3 of 3 Items')).toBeVisible();
  for (const width of [320,390,430,768,1280]) {
    await page.setViewportSize({width,height:width < 400 ? 660 : 800});
    const dialog = page.getByRole('region',{name:/Quest .*CARAVAN/i});
    expect(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true);
    const accept = button(page,'Accept Quest');
    await accept.scrollIntoViewIfNeeded();
    await expect(accept).toBeInViewport();
    await expect(button(page,'Decline')).toBeInViewport();
    if (width === 1280) await capture(page,'delivery-offer-desktop');
  }
  await button(page,'Decline').tap();
  await continueMap(page);
  await expect(button(page,'Quest')).toHaveCount(0);
});

test('a restored encounter in the game opens the first Round once after a decline', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  const preset = 'standard';
  const pending = dispatch(questFixture(preset).state, { type:'NEXT_CHAPTER' }, undefined,
    {questRegistry:fixtureRegistry(preset)}).state;
  await installRunState(page,pending);
  await enterRun(page);
  await expect(button(page,'Continue · Skip dialogue')).toHaveCount(0);
  await expect(button(page,'Accept Quest')).toBeVisible();
  await button(page,'Decline').click();
  await expect.poll(async () => (await readRunState(page))?.phase).toBe('round');
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('stat-round')).toHaveAttribute('aria-label','Chapter 2, Round 1');
  await expect(button(page,'Quest')).toHaveCount(0);
  const state = (await readRunState(page))!;
  expect(state.quests!.contracts[0].stage).toBe('declined');
  expect(state.actionJournal.filter(a => a.type === 'DECLINE_QUEST')).toHaveLength(1);
});

for (const width of [320,390,430,768,1280]) test('Quest shortcut and modal in the actual Round and Shop at ' + width, async ({page}) => {
  await page.setViewportSize({width,height:width < 400 ? 700 : 850});
  await page.emulateMedia({reducedMotion:'reduce'});
  const preset = 'highRisk';
  let state = questFixture(preset).state;
  const options = {questRegistry:fixtureRegistry(preset)};
  state = dispatch(state,{type:'NEXT_CHAPTER'},undefined,options).state;
  const questId = currentQuest(state)!.id;
  state = dispatch(state,{type:'SHOW_QUEST_OFFER',questId},undefined,options).state;
  state = dispatch(state,{type:'ACCEPT_QUEST',questId},undefined,options).state;
  for (const phase of ['round','shop']) {
    if (phase === 'shop') {
      state = advanceFixture(state,preset,'shop').at(-1)!.state;
      // Complete the Shop's independently timed entry unlock before checking for modal side effects.
      state = dispatch(state,{type:'UNLOCK_SHOP_EXIT'},undefined,options).state;
    }
    await installRunState(page,state);
    await enterRun(page);
    const shortcut = button(page,'Quest');
    await expect(shortcut).toBeInViewport();
    await shortcut.click();
    const modal = page.getByRole('dialog',{name:/CARAVAN/i});
    await expect(modal.getByText('Active Quest')).toBeVisible();
    await expect(modal.getByText('Choose 2 of 3 Items')).toBeVisible();
    const rect = await modal.boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    expect((await readRunState(page))?.nextActionId).toBe(state.nextActionId);
    if (width === 320 || width === 1280) await capture(page,phase + '-' + width);
  }
});
