import { test, expect } from '@playwright/test';
import { hexerChapterStart } from '../src/dev/characters/hexerChapterFixtures';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { HEXER_CURSES } from '../src/game/hexer';

test.use({hasTouch:true});

for (const width of [320,390,430,768,1280]) test('Chapter-opening Hexer reveals one Curse and opens the map at ' + width, async ({ page }) => {
  await page.setViewportSize({width,height:width > 768 ? 800 : 850});
  await page.emulateMedia({reducedMotion: width === 320 ? 'reduce' : 'no-preference'});
  const afflict = width === 390 || width === 1280;
  await installRunState(page, hexerChapterStart(afflict ? 'hexerFull' : 'hexerChapter').state, 'sequenced');
  await enterRun(page);
  await page.getByRole('button',{name:'NEXT CHAPTER',exact:true}).click();
  await expect(page.getByTestId('chapter-splash')).toBeVisible();
  await page.getByTestId('chapter-splash').tap();
  const encounter = page.getByTestId('hexer-encounter');
  await expect(encounter.getByRole('heading',{name:'THE HEXER'})).toBeVisible();
  await expect(encounter.getByRole('button',{name:/Accept|Decline/})).toHaveCount(0);
  if (width === 768) await page.screenshot({path:test.info().outputPath('dialogue.png')});
  if (width === 430) { await page.reload(); await enterRun(page); }
  else if (width === 320) await page.keyboard.press('Escape');
  else if (width === 390) await encounter.getByRole('button',{name:'SKIP'}).tap();
  else { await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); }
  const reveal = page.getByTestId('hexer-reveal');
  await expect(reveal).toBeVisible();
  const saved = (await readRunState(page))!;
  const committed = saved.hexer.pendingEncounter!;
  expect(committed.kind).toBe(afflict ? 'affliction' : 'manifestation');
  expect(HEXER_CURSES).toContain(committed.curse);
  expect(saved.quests?.contracts).toHaveLength(0);
  const visual = reveal.locator('.rive-die-visual');
  await expect(visual).toHaveAttribute('data-rive-initialized','true');
  await expect(visual.locator('canvas')).toBeVisible();
  await expect.poll(async () => JSON.parse(await visual.getAttribute('data-rive-applied-values') ?? '{}')[committed.curse+'Level'])
    .toBe(committed.resultingLevel);
  await reveal.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  if (width === 390 || width === 768)
    await page.screenshot({path:test.info().outputPath(committed.kind+'.png')});
  if (width === 1280) { await page.reload(); await enterRun(page); await expect(reveal).toBeVisible(); }
  const proceed = page.getByTestId('hexer-continue');
  if (width === 390) await proceed.tap(); else await proceed.click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  if (width === 768) await page.screenshot({path:test.info().outputPath('map.png'),animations:'disabled'});
  await page.getByTestId('run-action-row').getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  await expect(page.getByTestId('manual-reroll')).toBeVisible();
  const opening = (await readRunState(page))!;
  expect(opening.round).toBe(7);
  expect(opening.diceInventory.instances[committed.dieId].effects).toContainEqual(expect.objectContaining({type:committed.curse,level:committed.resultingLevel}));
  expect(opening.hexer.encounterCount).toBe(1);
  expect(opening.hexer.pendingEncounter).toBeNull();
  const rosterDie=page.locator('[data-die-id="'+committed.dieId+'"] .rive-die-visual').first();
  await expect(rosterDie.locator('canvas')).toBeVisible();
  await expect.poll(async () => JSON.parse(await rosterDie.getAttribute('data-rive-applied-values') ?? '{}')[committed.curse+'Level'])
    .toBe(committed.resultingLevel);
  const slot=page.getByTestId('flame-die-'+committed.dieId);
  await expect(slot).not.toHaveAttribute('data-opening-hidden','true');
  const button=slot.getByRole('button',{name:/^Die [0-9]+,/});
  await expect(button).toBeEnabled();
  if (width === 1280) await page.screenshot({path:test.info().outputPath('roster.png')});
  await button.click();
  await page.getByTestId('manual-reroll').click();
  await expect.poll(async () => (await readRunState(page))?.nextActionId).toBeGreaterThan(opening.nextActionId);
});
