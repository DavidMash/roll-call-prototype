import { availableShopStages, dispatch, newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { ensureChapterPlan } from '../src/game/chapters';
import { createChapterQuest, emptyQuestJournal, liveQuestRegistry, selectChapterCharacter } from '../src/game/quests';
import { enterRun, installRunState } from './uiHelpers';
import { expect, test } from '@playwright/test';

for (const [width, speaker, variant] of [
  [320, 'caravan', 'kingdom'], [390, 'collector', 'kingdom'], [430, 'pilgrim', 'first'],
  [768, 'hexer', 'late'], [1280, 'inferno', 'declines'],
] as const) {
  test('contextual dialogue fits at ' + width, async ({browser, baseURL}, info) => {
    const context = await browser.newContext({baseURL, viewport:{width, height:width < 768 ? 690 : 900},
      hasTouch:width < 768, reducedMotion:'reduce'});
    try {
      const page = await context.newPage();
      await page.goto('/character-gallery#dialogue');
      await page.getByRole('combobox', {name:'Character', exact:true}).selectOption(speaker);
      await page.getByRole('combobox', {name:'Variation', exact:true}).selectOption(variant);
      const line = page.locator('.encounter-line');
      await expect(line).toBeVisible();
      if (speaker === 'pilgrim' || speaker === 'inferno' || speaker === 'hexer') {
        const first = await line.innerText();
        const next = page.getByRole('button', {name:'Next line'});
        if (width < 768) await next.tap();
        else { await next.focus(); await page.keyboard.press('Enter'); }
        await expect(line).not.toHaveText(first);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(line).toBeInViewport();
      await expect(line).toHaveCSS('animation-name','none');
      await page.screenshot({path:info.outputPath(speaker + '-' + width + '.png')});
    } finally { await context.close(); }
  });
}

test('returning Caravan speaks the saved greeting and still presents its shipment', async ({page}, info) => {
  const registry = liveQuestRegistry(21);
  let state = newRun('returning-caravan').state;
  for (let n = 0; n < 300; n++) {
    state = newRun('returning-caravan-' + n, undefined, { rulesRevision: 21 }).state;
    if (selectChapterCharacter(structuredClone(state), 3, registry) === 'caravan') break;
  }
  state.quests = emptyQuestJournal();
  state.quests.opportunities.push(2);
  createChapterQuest(state, 2, 'caravan', registry).stage = 'declined';
  state.round = 12;
  ensureChapterPlan(state, 2);
  new Resolver(state).openShop();
  state.shop!.stage = availableShopStages(state).at(-1)!;
  state.shop!.exitUnlocked = true;
  const next = dispatch(state, {type:'NEXT_CHAPTER'});
  expect(next.error).toBeUndefined();
  expect(next.state.phase).toBe('quest');
  const quest = next.state.quests!.contracts.at(-1)!;
  expect(quest.character).toBe('caravan');
  await page.setViewportSize({width:390, height:780});
  await page.emulateMedia({reducedMotion:'reduce'});
  await installRunState(page,next.state,'sequenced');
  await enterRun(page);
  const greeting = page.locator('.encounter-intro').getByText(quest.terms.dialogue![0], {exact:true});
  await expect(greeting).toBeVisible();
  await page.reload();
  await enterRun(page);
  await expect(greeting).toBeVisible();
  await page.screenshot({path:info.outputPath('live-caravan.png')});
  await page.getByRole('button', {name:'Skip dialogue'}).click();
  await expect(page.getByRole('button',{name:'Accept Quest', exact:true})).toBeVisible();
});
