import { test, expect } from '@playwright/test';
import { installRunState, enterRun, openGameMenu, readRunState } from './uiHelpers';
import { atInferno } from '../src/dev/inferno/fixture';
import { kingdomFixture } from '../src/dev/kingdoms/fixtures';
import { TIP_CATALOG, seenKeysForTopic } from '../src/tips/catalog';
import { newRun, dispatch } from '../src/game/engine';
import { cloneGameState, ledgerForState } from '../src/game/ledger';
import { replayBattleStep, type BattleStep } from '../src/game/battlePersistence';
import { guardianLaunch } from '../src/dev/king';
import { decodePortableJson } from '../src/game/portableJson';
import type { Action } from '../src/game/types';
import fs from 'node:fs';

const archive = 'artifacts/phase-6a/archive.json';
const baseline = process.env.ROLL_CALL_BEFORE === '1';
test.beforeEach(async ({page}) => {
  await page.addInitScript(keys => localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})), TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
});
test.use({ video: 'on' });
test('Mint uses the extra Die and credits it before clear', async ({page}, info) => {
  await page.setViewportSize({width:390,height:844});
  const {state} = kingdomFixture('clockwork','treasury',false,'mint','fresh',!baseline);
  state.dice.forEach((d,i) => {d.value=i<2?6:1;});
  await installRunState(page,state,'sequenced');
  await enterRun(page);
  await page.getByTestId('scorecard-row-sixes').click();
  await page.getByTestId('play-action').click();
  if (!baseline) {
    await expect(page.locator('.golden-pop').filter({hasText:'Rolled'})).toBeVisible({timeout:16000});
    await expect(page.getByTestId('currency-particle').first()).toBeVisible();
  }
  const panel = page.getByTestId('boss-panel');
  await expect(panel).toContainText('rolled',{timeout:15000});
  const saved = (await readRunState(page))!;
  const roll=saved.treasury!.mintRoll!;
  if (!baseline) {
    await expect(panel).toContainText('D'+(saved.dice.findIndex(d=>d.id===roll.dieId)+1)+' rolled '+roll.face);
    expect(saved.gold).toBe(state.gold+roll.earned);
  }
  await page.screenshot({path:info.outputPath('mint.png')});
  await page.reload(); await enterRun(page);
  expect((await readRunState(page))?.gold).toBe(saved.gold);
});
test('Flame investment holds the source until landing', async ({page},info) => {
  await page.setViewportSize({width:1280,height:800});
  await installRunState(page,atInferno('first'),'sequenced');
  await enterRun(page);
  await page.getByRole('button',{name:'Skip dialogue'}).click();
  await page.getByRole('button',{name:'SELECT FLAME',exact:true}).first().click();
  const slider = page.getByRole('slider');
  await slider.press('End');
  await page.getByRole('button',{name:/Stoke Flame · 100G/}).click();
  await expect(page.getByTestId('currency-particle').first()).toBeVisible();
  if (!baseline) await expect(slider).toBeDisabled();
  await page.screenshot({path:info.outputPath('investment.png')});
  await expect(page.getByRole('button',{name:'Next Chapter'})).toBeVisible();
  await expect(page.getByTestId('currency-particle')).toHaveCount(0);
  expect((await readRunState(page))?.gold).toBe(50);
  await page.reload(); await enterRun(page);
  await expect(page.getByRole('button',{name:'Next Chapter'})).toBeVisible();
  expect((await readRunState(page))?.gold).toBe(50);
});
test('ordinary selection and menu on mobile',async ({page},info)=>{
  await page.setViewportSize({width:375,height:667});
  const {state}=kingdomFixture('clockwork','treasury',false,'mine');
  await installRunState(page,state); await enterRun(page);
  await page.getByRole('button',{name:/^Die 1,/}).click();
  await expect(page.getByTestId('manual-reroll')).toContainText('REROLL 1 DIE');
  await page.screenshot({path:info.outputPath('controls.png')});
  await openGameMenu(page);
  await page.screenshot({path:info.outputPath('menu.png')});
});

// Optional local reproduction. Never check in the private archive or the resulting session.
function recordedBefore(ordinal: number, rulesRevision: 21 | 22 = 21) {
  const a=JSON.parse(fs.readFileSync(archive,'utf8'));
  let state=newRun(a.session.state.seed,undefined,{rulesRevision}).state;
  ledgerForState(state).runId=a.runId;
  for (const chunk of a.chunks) {
    if (chunk.ordinal>=ordinal) break;
    const x=decodePortableJson(chunk.action) as Action | BattleStep | null;
    if (x) state=x.type==='BATTLE' ? replayBattleStep(cloneGameState(state),x,x.op==='enter'?guardianLaunch(state):undefined).state : dispatch(state,x).state;
  }
  return state;
}
test('recorded King Horatio exhaustion and campaign menu',async ({page},info)=>{
  test.skip(!fs.existsSync(archive),'Requires the private Phase 6A archive');
  const state=recordedBefore(106);
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,state,'sequenced'); await enterRun(page);
  if (!baseline) {
    await page.locator('[data-testid=header-item-inventory] button:visible').first().click();
    const modal=page.getByRole('dialog',{name:'ITEM INVENTORY'});
    await expect(modal.getByRole('button',{name:'Use Whistle'})).toBeVisible();
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('button',{name:/^Sell /})).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
  const die=page.locator('.human button[aria-label^="Die 1,"]');
  await die.click();
  await page.screenshot({path:info.outputPath('battle.png')});
  await openGameMenu(page);
  await page.screenshot({path:info.outputPath('battle-menu.png')});
  if(!baseline) await expect(page.getByRole('button',{name:'How to Play'})).toBeVisible();
  await page.keyboard.press('Escape');
  await die.click();
  await page.locator('.human [data-testid=scorecard-row-chance]').click();
  await page.locator('.human .play-action').click();
  if (!baseline) {
    await expect(page.locator('.exhaustion-band')).toContainText('KING HORATIO',{timeout:30000});
    await page.screenshot({path:info.outputPath('horatio.png')});
  }
  await expect(page.locator('.battle-finish')).toContainText('VICTORY',{timeout:30000});
});

test('Magic selection, cancel, then pay one competitive AP', async ({page},info) => {
  await page.goto('/battle-preview?clean&build=left&q=1&speed=Instant');
  const board=page.locator('.duel-board.human');
  await board.getByRole('button',{name:/^Die 1,/}).click();
  const roll=board.getByTestId('manual-reroll');
  await expect(roll).toContainText('REROLL 1 DIE');
  await expect(roll).toContainText('1 AP');
  await roll.click();
  const magic=page.getByRole('dialog',{name:/Magic/});
  await expect(magic).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(board.locator('.duel-ap')).toHaveAccessibleName(/2 of 2 AP/);
  await roll.click();
  await magic.getByRole('button',{name:'Force die 1 to 5'}).click();
  await page.screenshot({path:info.outputPath('magic.png')});
  await magic.getByRole('button',{name:'ROLL DICE!'}).click();
  await expect(board.locator('.duel-ap')).toHaveAccessibleName(/1 of 2 AP/);
  await expect(roll).toContainText('2 LEFT');
});
test('recorded Third Rail investment survives refresh during the flight', async ({page},info) => {
  test.skip(!fs.existsSync(archive),'Requires the private Phase 6A archive');
  const state=recordedBefore(294);
  await page.setViewportSize({width:375,height:667});
  await installRunState(page,state,'sequenced'); await enterRun(page);
  const slider=page.getByRole('slider');
  await slider.fill('45');
  await page.getByRole('button',{name:/Stoke Flame · 45G/}).click();
  await expect(page.getByTestId('currency-particle').first()).toBeVisible();
  await expect(slider).toBeDisabled();
  await page.screenshot({path:info.outputPath('third-rail.png')});
  await expect.poll(async()=>(await readRunState(page))?.gold).toBe(50);
  await page.reload(); await enterRun(page);
  await expect(page.getByTestId('chapter-inferno')).toHaveAttribute('data-stage','closing');
  expect((await readRunState(page))?.gold).toBe(50);
});
test('recorded Mint physical 8 appears in position 3',async ({page},info)=>{
  test.skip(!fs.existsSync(archive),'Requires the private Phase 6A archive');
  const s=recordedBefore(164,22);
  const first=dispatch(s,{type:'PLAY',hand:'ones',dieIds:[0]});
  expect(first.state.treasury?.credited).toBe(3);
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,first.state,'sequenced'); await enterRun(page);
  await page.getByTestId('scorecard-row-twos').click();
  await page.getByTestId('play-action').click();
  await expect(page.locator('[data-die-id="8"][data-mint-roll="4"]')).toBeVisible({timeout:15000});
  await page.screenshot({path:info.outputPath('mint-D3.png')});
  await expect(page.getByTestId('boss-panel')).toContainText('D3 rolled 4 (+3 Gold)');
  expect((await readRunState(page))?.treasury?.credited).toBe(6);
});

test('recorded Magnus exhausts once before results',async ({page},info)=>{
  test.skip(!fs.existsSync(archive),'Requires the private Phase 6A archive');
  await page.setViewportSize({width:1280,height:800});
  await installRunState(page,recordedBefore(260),'sequenced'); await enterRun(page);
  await page.locator('.human [data-testid=scorecard-row-threes]').click();
  await page.locator('.human .play-action').click();
  await expect(page.locator('.exhaustion-band')).toContainText('KING MAGNUS',{timeout:30000});
  await page.screenshot({path:info.outputPath('magnus.png')});
  await expect(page.locator('.battle-finish')).toContainText('VICTORY',{timeout:15000});
  await page.reload(); await enterRun(page);
  await expect(page.locator('.exhaustion-band')).toHaveCount(0);
  expect((await readRunState(page))?.battleJournal?.receipts.at(-1)?.result.reason).toBe('exhaustion');
});
for (const mode of ['instant','skip','reduce']) test('Inferno transaction '+mode, async ({page})=>{
  if(mode==='reduce') await page.emulateMedia({reducedMotion:'reduce'});
  await installRunState(page,atInferno('first'),mode==='instant'?'instant':'sequenced');
  await enterRun(page);
  await page.getByRole('button',{name:'Skip dialogue'}).click();
  await page.getByRole('button',{name:'SELECT FLAME',exact:true}).first().click();
  await page.getByRole('button',{name:/Stoke Flame · 1G/}).dblclick();
  if (mode==='skip') await page.getByRole('button',{name:'Skip',exact:true}).click();
  await expect(page.getByTestId('chapter-inferno')).toHaveAttribute('data-stage','closing');
  await expect(page.getByTestId('currency-particle')).toHaveCount(0);
  await expect.poll(async()=>(await readRunState(page))?.gold).toBe(149);
});
