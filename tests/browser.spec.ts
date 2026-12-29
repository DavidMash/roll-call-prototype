import { itemRewardScope } from '../src/game/itemRewards';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { newRun, dispatch } from '../src/game/engine';
import { activeFace } from '../src/game/dice';
import { handOptions, handStats, HANDS, HAND_IDS, RIGHT_HAND_IDS, relativeHandStrengthTiers, LEFT_HAND_IDS } from '../src/game/hands';
import { handScore } from '../src/game/scoring';
import type { Action, GameState, Rank, SpecialDieType } from '../src/game/types';
import { activeEncounterDice, unavailableEncounterHands } from '../src/game/bosses';
import { enterRun, goToShopStage, installRunState, openGameMenu, openMenuItem, readRunState, setDiceDisplay, setPlaybackSpeed } from './uiHelpers';
import { specialOfferName } from '../src/game/specialOffers';
import { chapterLabel } from '../src/game/chapters';
import { createDieEffect, effectOf, resetDieRoundState, runtimeFor } from '../src/game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { rivePlaybackDelay } from '../src/game/riveDicePresentation';
import { projectHandPlayback } from '../src/game/handPlayback';
import { firstPresentedEventIndex, nextPresentedEventIndex, playbackTickMs } from '../src/game/playback';
import { Resolver } from '../src/game/effects';

function dieUiLabel(dice: GameState['dice'], die: GameState['dice'][number]): string {
  if (die.owner === 'boss') return 'Cursed Die';
  return `Die ${dice.filter(item => item.owner === 'player').findIndex(item => item.id === die.id) + 1}`;
}

async function expectCenteredPips(die: Locator) {
  const dieBox = await die.boundingBox();
  const faceBox = await die.locator('.pip-face').boundingBox();
  const pipBox = await die.locator('.pip').first().boundingBox();
  expect(dieBox).not.toBeNull();
  expect(faceBox).not.toBeNull();
  expect(pipBox).not.toBeNull();
  expect(Math.abs((faceBox!.x + faceBox!.width / 2) - (dieBox!.x + dieBox!.width / 2))).toBeLessThan(1);
  expect(Math.abs((faceBox!.y + faceBox!.height / 2) - (dieBox!.y + dieBox!.height / 2))).toBeLessThan(1);
  expect(pipBox!.width / dieBox!.width).toBeGreaterThan(.09);
}

function bestHand(game: GameState) {
  const dice = activeEncounterDice(game);
  const callerHand = game.boss?.type === 'caller' && !game.boss.satisfied ? game.boss.calledHand : null;
  return handOptions(dice, unavailableEncounterHands(game)).filter(option => !option.consumed)
    .flatMap(option => option.combinations.map(dieIds => ({ hand: option.id, dieIds,
      score: handScore(dice, option.id, dieIds, game.handLevels[option.id]).score })))
    .sort((a, b) => (callerHand ? Number(b.hand === callerHand) - Number(a.hand === callerHand) : 0)
      || (b.score > a.score ? 1 : b.score < a.score ? -1 : 0))[0];
}
function automaticAction(game: GameState): Action {
  if (game.boss?.type === 'warden' && game.boss.startingDieId === null) {
    const activeDieIds = game.boss.activeDieIds;
    const die = game.dice.find(item => item.owner === 'player' && !activeDieIds.includes(item.id))!;
    return { type: 'UNLOCK_WARDEN_DIE', dieId: die.id };
  }
  const choice = bestHand(game);
  if (game.boss?.type === 'caller' && !game.boss.satisfied && choice?.hand !== game.boss.calledHand && game.manualRerollsRemaining > 0) {
    return { type: 'MANUAL_REROLL', dieIds: [activeEncounterDice(game)[0].id] };
  }
  return choice ? { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds }
    : { type: 'MANUAL_REROLL', dieIds: [activeEncounterDice(game)[0].id] };
}
function unlockShopExit(game: GameState): GameState {
  let next = !game.bust && game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged
    ? dispatch(game, { type: 'CONTINUE_BOSS_INTRO' }).state : game;
  next = next.shop?.exitUnlocked === false ? dispatch(next, { type: 'UNLOCK_SHOP_EXIT' }).state : next;
  if (next.shop?.stage === 'shop') next = dispatch(next, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
  if (next.shop?.stage === 'train' && next.flameSlots.some(Boolean))
    next = dispatch(next, { type: 'SET_SHOP_STAGE', stage: 'flames' }).state;
  return next;
}
async function ready(page: Page) {
  await page.locator('main').waitFor();
  await enterRun(page);
  const splash = page.getByTestId('chapter-splash');
  if (await splash.getAttribute('role', { timeout: 100 }).catch(() => null) === 'button') await splash.click();
  for (let barrier = 0; barrier < 2; barrier++) {
    await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0);
    const map = page.getByTestId('run-map-transition');
    if (await map.count()) {
      await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).evaluate(element => (element as HTMLElement).click());
      await expect(map).toHaveCount(0);
      continue;
    }
    const bustContinue = page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true });
    if (await bustContinue.count()) { await bustContinue.click(); continue; }
    break;
  }
}
async function clickSelectedPlay(page: Page) {
  const primary = page.getByTestId('play-action');
  if (await primary.isVisible()) await primary.click();
  else await page.locator('.scorecard-quick-play').click();
}
async function matchBoard(page: Page, game: GameState) {
  await ready(page);
  if (game.phase === 'shop' && !game.bust && game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged) {
    if ((game.rulesRevision ?? 1) >= 13) {
      await expect(page.getByTestId('shop-encounter-badge')).toBeVisible();
      await expect.poll(async () => (await readRunState(page))?.shop?.encounterIntro?.acknowledged).toBe(true);
    } else await expect(page.getByTestId('boss-encounter-screen')).toBeVisible();
    return;
  }
  await expect(page.getByTestId('stat-round')).toHaveText(chapterLabel(game.round).replace(/^C1 /,'').replace(' ',''));
  await expect(page.getByTestId('stat-gold').getByText(String(game.gold), { exact: true })).toBeVisible();
  for (const stat of ['goal', 'score', 'rerolls']) await expect(page.getByTestId(`stat-${stat}`)).toHaveCount(0);
  if (game.phase === 'roundSummary') {
    await expect(page.getByTestId('round-summary')).toBeVisible();
    return;
  }
  if (game.phase === 'specialOffer') {
    await expect(page.getByRole('main').getByText('SPECIAL OFFER', { exact: true })).toBeVisible();
    return;
  }
  if (game.phase === 'shop' || game.phase === 'flameSelection') {
    if (game.phase === 'shop' && game.bust) await expect(page.getByTestId('bust-shop-banner')).toBeVisible();
    else if (game.phase === 'shop') await expect(page.getByTestId('shop-stage-shop')).toBeVisible();
    else await expect(page.getByRole('main').getByText('Choose a Flame', { exact: true })).toBeVisible();
    await expect(page.getByTestId('manual-reroll')).toHaveCount(0);
  } else if (game.phase === 'round') {
    await expect(page.getByTestId('round-score-progress')).toHaveText(
      `${game.score.toLocaleString('en-US')} / ${game.target.toLocaleString('en-US')}`,
    );
    await expect(page.getByTestId('round-goal-progress')).toHaveAttribute('aria-valuetext',
      `${game.score.toLocaleString('en-US')} of ${game.target.toLocaleString('en-US')} points toward the Goal`,
    );
  }
  if (game.phase !== 'round' && game.phase !== 'flameSelection')
    await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  if (game.phase === 'flameSelection')
    await expect(page.getByTestId('dice-dock')).toHaveAttribute('data-phase', 'flameSelection');
  if (game.phase === 'shop' && game.shop?.stage === 'shop') {
    for (const [index, dieId] of game.diceInventory.roster.entries()) {
      const slot = page.getByTestId(`collection-slot-roster-${index}`);
      if (dieId === null) await expect(slot.getByRole('button', { name: /empty/ })).toBeVisible();
      else await expect(slot).toHaveAttribute('data-die-id', String(dieId));
    }
    return;
  }
  if (game.phase !== 'round') return;
  const visibleDice = activeEncounterDice(game);
  for (const die of visibleDice) await expect(page.getByRole('button', { name: new RegExp(`^${dieUiLabel(visibleDice, die)}, face ${activeFace(die).rank},`) })).toBeVisible();
}
async function progressSpecialOffer(page: Page, game: GameState): Promise<GameState> {
  if (game.specialOffer!.acquired) {
    const next = dispatch(game, { type: 'CONTINUE_SPECIAL_OFFER' }).state;
    await matchBoard(page, next);
    return next;
  }
  const offer = game.specialOffer!.offers.find(item => item.type !== 'timeTravel') ?? game.specialOffer!.offers[0];
  await page.getByRole('heading', { name: specialOfferName(offer), exact: true }).locator('..').getByRole('button', { name: offer.type === 'item' ? 'TAKE' : 'CHOOSE' }).click();
  const next = dispatch(game, { type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, scope: itemRewardScope(game.specialOffer!) }).state;
  await matchBoard(page, next);
  return next;
}
async function playBest(page: Page, game: GameState): Promise<GameState> {
  if (game.boss?.type === 'warden' && game.boss.startingDieId === null) {
    const activeDieIds = game.boss.activeDieIds;
    const die = game.dice.find(item => item.owner === 'player' && !activeDieIds.includes(item.id))!;
    await page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},.*selectable as the initial active die$`) }).click();
    await page.getByRole('button', { name: 'CHOOSE ACTIVE DIE', exact: true }).click();
    const next = dispatch(game, { type: 'UNLOCK_WARDEN_DIE', dieId: die.id }).state;
    await matchBoard(page, next);
    return next;
  }
  const choice = bestHand(game);
  if (game.boss?.type === 'caller' && !game.boss.satisfied && choice?.hand !== game.boss.calledHand && game.manualRerollsRemaining > 0) {
    const die = activeEncounterDice(game)[0];
    await page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},`) }).click();
    await page.getByTestId('manual-reroll').click();
    const next = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [die.id] }).state;
    await matchBoard(page, next);
    return next;
  }
  if (!choice) {
    const vault = game.treasury;
    if (vault?.id === 'vault' && game.manualRerollsRemaining === 0 && vault.bonus >= 5) {
      await page.getByRole('button',{name:'Buy Reroll · 5G from reserve'}).click();
      const bought = dispatch(game,{type:'BUY_VAULT_REROLL',attemptKey:vault.attemptKey,purchases:vault.progress});
      expect(bought.error).toBeUndefined();
      await matchBoard(page,bought.state);
      return bought.state;
    }
    const die = activeEncounterDice(game)[0];
    await page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},`) }).click();
    await page.getByTestId('manual-reroll').click();
    const next = dispatch(game, { type: 'MANUAL_REROLL', dieIds: [die.id] }).state;
    await matchBoard(page, next);
    return next;
  }
  const handRow = page.getByRole('button', { name: new RegExp(`^${HANDS[choice.hand].name} `) });
  await handRow.click();
  for (const die of activeEncounterDice(game)) {
    const target = page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},`) });
    const selected = await target.getAttribute('aria-pressed') === 'true';
    if (selected !== choice.dieIds.includes(die.id)) await target.click();
  }
  if (await handRow.getAttribute('aria-pressed') !== 'true') await handRow.click();
  await page.getByTestId('play-action').click();
  const next = dispatch(game, { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds }).state;
  await matchBoard(page, next);
  return next;
}
function findShopSeed(required?: SpecialDieType) {
  for (let i = 0; i < 1000; i++) {
    const seed = `browser-${i}`;
    let game = newRun(seed, undefined, {rulesRevision:23}).state;
    for (let step = 0; step < 12 && game.phase === 'round'; step++) {
      game = dispatch(game, automaticAction(game)).state;
    }
    if (game.phase === 'roundSummary') game = dispatch(game, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
    if (game.phase === 'shop' && !game.bust && (!required || game.shop!.offers.some(offer => offer.dieType === required))) return seed;
  }
  throw new Error('No suitable shop seed found');
}
function findTrainingSeed() {
  for (let i = 0; i < 1000; i++) {
    const seed = `training-browser-${i}`;
    let game = newRun(seed, undefined, {rulesRevision:23}).state;
    for (let step = 0; step < 12 && game.phase === 'round'; step++) {
      game = dispatch(game, automaticAction(game)).state;
    }
    if (game.phase === 'roundSummary') game = dispatch(game, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
    if (game.phase !== 'shop' || game.bust) continue;
    game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
    const next = dispatch(unlockShopExit(game), { type: 'NEXT_ROUND' }).state;
    for (const option of handOptions(next.dice, next.consumed).filter(item => !item.consumed)) {
      const scored = handScore(next.dice, option.id, option.combinations[0], 2);
      if (!Number.isInteger(scored.rawScore) && scored.score < next.target) return { seed, hand: option.id };
    }
  }
  throw new Error('No suitable Hand Training seed found');
}
function highInterestState() {
  for (let index = 0; index < 500; index++) {
    const seed = `interest-browser-${index}`;
    let game = newRun(seed, undefined, {rulesRevision:23}).state;
    for (let step = 0; step < 250 && game.phase !== 'lost'; step++) {
      if (game.lastRoundPayout && game.lastRoundPayout.interestGold >= 6) return game;
      if (game.phase === 'round') {
        game = dispatch(game, automaticAction(game)).state;
      } else if (game.phase === 'roundSummary') {
        game = dispatch(game, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
      } else if (game.phase === 'shop') {
        game = dispatch(game, game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged
          ? { type: 'CONTINUE_BOSS_INTRO' }
          : game.shop?.stage === 'shop' ? { type: 'SET_SHOP_STAGE', stage: 'train' }
          : game.shop?.stage === 'train' && game.flameSlots.some(Boolean) ? { type: 'SET_SHOP_STAGE', stage: 'flames' }
            : game.shop?.exitUnlocked === false ? { type: 'UNLOCK_SHOP_EXIT' }
              : game.bust ? { type: 'RETRY_ROUND' }
                : game.shop?.kind === 'post_boss' ? { type: 'NEXT_CHAPTER' } : { type: 'NEXT_ROUND' }).state;
      } else if (game.phase === 'flameSelection') {
        game = game.flameSelection!.acquired
          ? dispatch(game, { type: 'CONTINUE_FLAME_SELECTION' }).state
          : dispatch(game, { type: 'CHOOSE_FLAME', offerId: game.flameSelection!.offers[0].id,
              ...(game.flameSlots.every(slot => slot !== null) ? { replaceSlot: 0 as const } : {}) }).state;
      } else if (game.phase === 'specialOffer') {
        const offer = game.specialOffer!.offers.find(item => item.type !== 'timeTravel') ?? game.specialOffer!.offers[0];
        game = dispatch(game, game.specialOffer!.acquired
          ? { type: 'CONTINUE_SPECIAL_OFFER' }
          : { type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, scope: itemRewardScope(game.specialOffer!) }).state;
      }
    }
  }
  throw new Error('No deterministic high-interest browser seed found');
}
function nearStraightRun() {
  for (let i = 0; i < 5000; i++) {
    const game = newRun(`left-subset-${i}`).state;
    if (game.dice.map(die => die.value).sort().join(',') !== '1,2,4,4,5') continue;
    const matches = game.dice.filter(die => die.value === 4).map(die => die.id);
    const next = dispatch(game, { type: 'PLAY', hand: 'fours', dieIds: [matches[1]] });
    if (next.state.dice[matches[1]].value === 3) return { game, matches, next };
  }
  throw new Error('No near-straight seed found');
}
async function reachShop(page: Page, seed: string) {
  let game = newRun(seed, undefined, {rulesRevision:23}).state;
  for (let step = 0; step < 50 && game.phase === 'round'; step++) game = dispatch(game, automaticAction(game)).state;
  if (game.phase === 'roundSummary') game = dispatch(game, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
  expect(game.phase).toBe('shop');
  await installRunState(page, game);
  await matchBoard(page, game);
  return game;
}

test('mobile home title grows with available height without introducing page scroll', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('roll-call:player-records:guest', JSON.stringify({
    highestScore: '12345678901234567890', furthestRoundReached: 12,
  })));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const measure = () => page.locator('.landing-container').evaluate(container => ({
    fontSize: Number.parseFloat(getComputedStyle(container.querySelector<HTMLElement>('.landing-title-block h1')!).fontSize),
    fits: container.scrollHeight <= container.clientHeight && container.scrollWidth <= container.clientWidth,
  }));
  const compact = await measure();
  expect(compact.fits).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  const tall = await measure();
  expect(tall.fits).toBe(true);
  expect(tall.fontSize).toBeGreaterThan(compact.fontSize + 15);
  expect(tall.fontSize).toBeGreaterThanOrEqual(80);
  await page.screenshot({ path: testInfo.outputPath('mobile-home-tall-title.png'), fullPage: true });
});

test('signed-out players see one Google sign-in action instead of game modes', async ({ page }) => {
  await page.route('**/api/account/session', route => route.fulfill({ json: {
    configured: true, user: null,
  } }));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  await expect(page.getByTestId('daily-run-card')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(1);
  await page.getByRole('link',{name:'Play as Guest on this device'}).click();
  await expect(page.getByRole('button',{name:'FREE PLAY',exact:true})).toBeVisible();
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 320, height: 568 }]) {
  test(`home title stays put through account lookup and retry at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => localStorage.setItem('roll-call:player-records:guest', JSON.stringify({
      highestScore: '250', furthestRoundReached: 4,
    })));
    let releaseLookup!: () => void;
    const pending = new Promise<void>(resolve => { releaseLookup = resolve; });
    let retry = false;
    await page.route('**/api/account/session', async route => {
      await pending;
      if (!retry) await route.fulfill({ status: 503 });
      else await route.fulfill({ json: { configured: false, user: null } });
    });
    await page.goto('/');
    await expect(page.getByText('Checking sign-in…')).toBeVisible();
    const title = page.getByRole('heading', { name: 'Roll Call Inferno' });
    const initial = await title.boundingBox();
    expect(initial).not.toBeNull();
    releaseLookup();
    const tryAgain = page.getByRole('button', { name: 'Try again' });
    await expect(tryAgain).toBeVisible();
    expect(await title.boundingBox()).toEqual(initial);
    retry = true;
    await tryAgain.click();
    await expect(page.getByTestId('daily-run-card')).toBeVisible();
    await expect(page.getByTestId('highest-score-record')).toBeVisible();
    expect(await title.boundingBox()).toEqual(initial);
  });
}

test('scorecard keeps all fourteen categories visible with simplified actionable states', async ({ page }) => {
  await page.goto('/?seed=persistent-scorecard&speed=instant');
  await ready(page);
  await expect(page.locator('[data-testid^="scorecard-row-"]')).toHaveCount(14);
  await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
  await expect(page.getByTestId('scorecard-stats-chance')).toContainText('×1MULT');
  await expect(page.getByTestId('scorecard-row-twoPair')).toHaveCount(0);
  const leftRows = await page.locator('#scorecard-left').locator('..').locator('[data-testid^="scorecard-row-"]')
    .evaluateAll(rows => rows.map(row => row.getAttribute('data-testid')));
  expect(leftRows).toEqual(['scorecard-row-ones', 'scorecard-row-twos', 'scorecard-row-threes',
    'scorecard-row-fours', 'scorecard-row-fives', 'scorecard-row-sixes', 'scorecard-row-chance']);
  const rightRows = await page.locator('#scorecard-right').locator('..').locator('[data-testid^="scorecard-row-"]')
    .evaluateAll(rows => rows.map(row => row.getAttribute('data-testid')));
  expect(rightRows).toEqual(['scorecard-row-pair', 'scorecard-row-threeKind', 'scorecard-row-smallStraight',
    'scorecard-row-fullHouse', 'scorecard-row-fourKind', 'scorecard-row-largeStraight', 'scorecard-row-fiveKind']);
  for (const hand of HAND_IDS) {
    const row = page.getByTestId(`scorecard-row-${hand}`);
    const stats = handStats(hand, 1);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`scorecard-stats-${hand}`)).toContainText(`Lv. ${stats.level}`);
    await expect(page.getByTestId(`scorecard-stats-${hand}`)).not.toContainText('PIPS');
    await expect(page.getByTestId(`scorecard-stats-${hand}`)).toContainText(`×${stats.handMultiplier}MULT`);
    const section = LEFT_HAND_IDS.includes(hand) ? LEFT_HAND_IDS : RIGHT_HAND_IDS;
    const expectedTier = relativeHandStrengthTiers(Object.fromEntries(HAND_IDS.map(id => [id, 1])) as GameState['handLevels'], section)[hand];
    await expect(row).toHaveAttribute('data-strength-tier', expectedTier!);
    await expect(page.getByTestId(`scorecard-score-${hand}`)).toHaveText('—');
  }
  await expect(page.locator('[data-state="playable"]')).not.toHaveCount(0);
  await expect(page.locator('[data-state="unavailable"]')).not.toHaveCount(0);
  await expect(page.locator('[data-state="unavailable"][data-strength-tier]')).not.toHaveCount(0);
  await expect(page.getByText('Scorecard', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Clear selection' })).toHaveCount(0);
  await expect(page.getByTestId('round-score-progress')).toHaveText('0 / 100');
  await expect(page.getByTestId('round-score-progress')).toHaveClass(/round-score-readout/);
  await expect(page.getByTestId('round-goal-progress')).toHaveAttribute('aria-valuetext', '0 of 100 points toward the Goal');
  await expect(page.getByLabel('Overkill: +1 Temper per 20% above target · max +5')).toHaveCount(0);
  await expect(page.locator('.hud-phase')).toHaveCount(0);

  const playable = page.locator('[data-state="playable"]').first();
  const playableTestId = await playable.getAttribute('data-testid');
  const playableRow = page.getByTestId(playableTestId!);
  await playableRow.click();
  await expect(playableRow).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.die[aria-pressed="true"]').count()).toBeGreaterThan(0);
  for (let click = 0; click < 32 && await playableRow.getAttribute('aria-pressed') === 'true'; click++) {
    await playableRow.click();
  }
  await expect(playableRow).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.die[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByTestId('play-action')).toBeDisabled();
  await expect(page.getByTestId('round-score-progress')).toHaveText('0 / 100');
});

test('desktop scorecard grows into tall viewports and returns to its compact floor when space is limited', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1200 });
  await page.goto('/?seed=responsive-desktop-scorecard&speed=instant');
  await ready(page);

  const panel = page.locator('.scorecard-panel');
  const firstRow = page.getByTestId('scorecard-row-ones');
  const tallPanel = await panel.boundingBox();
  const tallRow = await firstRow.boundingBox();
  expect(tallPanel).not.toBeNull();
  expect(tallRow).not.toBeNull();
  expect(tallPanel!.height).toBeLessThanOrEqual(440);
  await expect(panel).toHaveCSS('max-height', '440px');
  expect(tallRow!.height).toBeGreaterThan(36);
  expect(tallRow!.height).toBeLessThanOrEqual(52);
  await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
  await expect(page.getByTestId('scorecard-row-fiveKind')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('desktop-scorecard-expanded.png'), fullPage: true });

  const playableCandidate = page.locator('[data-state="playable"]').first();
  const playable = page.getByTestId((await playableCandidate.getAttribute('data-testid'))!);
  await playable.click();
  const tallQuickPlay = playable.locator('..').locator('.scorecard-quick-play');
  await expect(tallQuickPlay).toBeVisible();
  expect((await tallQuickPlay.boundingBox())!.height).toBeCloseTo((await playable.boundingBox())!.height, 0);

  await page.setViewportSize({ width: 1200, height: 900 });
  const mediumRow = await firstRow.boundingBox();
  expect(mediumRow).not.toBeNull();
  expect(mediumRow!.height).toBeGreaterThan(36);
  expect(mediumRow!.height).toBeLessThan(tallRow!.height);

  await page.setViewportSize({ width: 1200, height: 760 });
  const compactRow = await firstRow.boundingBox();
  expect(compactRow).not.toBeNull();
  expect(compactRow!.height).toBeCloseTo(36, 0);
  await expect(page.getByTestId('dice-dock')).toBeInViewport();
});

test('selected hands expose desktop score-slot and Enter PLAY shortcuts without adding the button to mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?seed=scorecard-quick-play&speed=instant');
  await ready(page);
  const initialPlayable = page.locator('[data-state="playable"]').first();
  const row = page.getByTestId((await initialPlayable.getAttribute('data-testid'))!);
  const shell = row.locator('..');
  await row.click();
  const quickPlay = shell.getByRole('button', { name: /^Play .* for \d+ points$/ });
  await expect(quickPlay).toBeVisible();
  await expect(quickPlay.locator('.quick-score-expression')).toHaveText(/^\d+ PIPS × \d+(?:\.\d+)? MULT(?: × \d+(?:\.\d+)? XMULT)? = [\d,]+$/);
  await expect(quickPlay).not.toContainText('PLAY');
  await expect(quickPlay.locator('.quick-submit-icon')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(quickPlay).toBeHidden();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(quickPlay).toBeVisible();
  await quickPlay.click();
  await ready(page);
  await expect(row).toHaveAttribute('data-state', 'consumed');

  const nextPlayable = page.locator('[data-state="playable"]').first();
  const keyboardRow = page.getByTestId((await nextPlayable.getAttribute('data-testid'))!);
  await keyboardRow.click();
  await keyboardRow.press('Enter');
  await ready(page);
  await expect(keyboardRow).toHaveAttribute('data-state', 'consumed');
});

test('Play action distinguishes possible, definite, and guaranteed final chances', async ({ page }) => {
  const state = newRun('last-play-language').state;
  const options = handOptions(state.dice, []);
  const selected = options[0];
  const unplayable = HAND_IDS.find(hand => !options.some(option => option.id === hand));
  expect(unplayable).toBeDefined();
  state.manualRerollsRemaining = 0;
  state.target = 500n;

  await page.goto('/?seed=last-play-language&speed=instant');
  const possible = newRun('possible-last-play-language').state;
  [1, 1, 2, 3, 4].forEach((value, index) => { possible.dice[index].value = value as Rank; });
  possible.consumed = HAND_IDS.filter(hand => hand !== 'pair' && hand !== 'ones');
  possible.target = 1_000_000n;
  await installRunState(page, possible);
  await page.reload();
  await ready(page);
  await page.getByTestId('scorecard-row-pair').click();
  await expect(page.getByRole('button', { name: /^LAST PLAY\? / })).toBeVisible();

  const safe = newRun('safe-alternate-language').state;
  [1, 1, 1, 2, 3].forEach((value, index) => { safe.dice[index].value = value as Rank; });
  safe.consumed = HAND_IDS.filter(hand => hand !== 'pair' && hand !== 'ones');
  safe.target = 1_000_000n;
  await installRunState(page, safe);
  await page.reload();
  await ready(page);
  await page.getByTestId('scorecard-row-pair').click();
  await expect(page.getByTestId('play-action')).toBeVisible();

  async function load(consumed: typeof HAND_IDS, score: bigint) {
    state.consumed = [...consumed];
    state.score = score;
    await installRunState(page, state);
    await page.reload();
    await ready(page);
    await page.getByTestId(`scorecard-row-${selected.id}`).click();
  }

  await load(HAND_IDS.filter(hand => hand !== selected.id && hand !== unplayable), 0n);
  await expect(page.getByRole('button', { name: /^LAST PLAY\. / })).toBeVisible();

  const finalConsumed = HAND_IDS.filter(hand => hand !== selected.id);
  await load(finalConsumed, 0n);
  await expect(page.getByRole('button', { name: /^LAST PLAY\. / })).toContainText('LAST PLAY.');

  const preview = handScore(state.dice, selected.id, selected.combinations[0], state.handLevels[selected.id]);
  await load(finalConsumed, state.target - preview.score);
  await expect(page.getByTestId('play-action')).toContainText('PLAY');
  await expect(page.getByRole('button', { name: /LAST PLAY/ })).toHaveCount(0);
});

test('compact HUD, Run Info and Help keep secondary information off the gameplay surface', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?seed=ui-overhaul&speed=instant');
  await ready(page);
  for (const stat of ['round', 'gold']) await expect(page.getByTestId(`stat-${stat}`)).toBeVisible();
  for (const stat of ['goal', 'score', 'rerolls']) await expect(page.getByTestId(`stat-${stat}`)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
  const menu = await openGameMenu(page);
  await expect(menu.getByLabel('Playback speed')).toBeVisible();
  await expect(menu.getByLabel('Dice renderer')).toBeVisible();
  await expect(menu.getByLabel('Dice display')).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Run Info' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'How to Play' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-testid^="scorecard-row-"]')).toHaveCount(14);
  await expect(page.getByRole('button', { name: /^Die 5,/ })).toBeVisible();
  const playBox = await page.getByTestId('play-action').boundingBox();
  expect(playBox && playBox.y + playBox.height).toBeLessThanOrEqual(768);

  await openMenuItem(page, 'Run Info');
  const runInfo = page.getByRole('dialog', { name: 'Run Info' });
  await expect(runInfo).toBeVisible();
  await runInfo.getByRole('tab', { name: 'Debug' }).click();
  await expect(runInfo.getByLabel('Run seed')).toHaveValue('ui-overhaul');
  await expect(runInfo.getByRole('button', { name: 'Restart same seed' })).toBeVisible();
  await page.keyboard.press('Escape');

  await openMenuItem(page, 'How to Play');
  const help = page.getByRole('dialog', { name: 'How to Play' });
  await expect(help).toBeVisible();
  await expect(help).toContainText('Reach the Goal before you run out of playable Hands and Manual Rerolls.');
  await expect(help).toContainText('PIPS × MULT × XMULT = Score');
  await expect(help).not.toContainText('pre-attempt');
  await expect(help).not.toContainText('interpolation');
  await help.getByRole('tab', { name: 'Dice' }).click();
  await expect(help.getByTestId('help-die-jackpot')).toContainText('you earn 3 Gold');
  await expect(help.getByTestId('help-die-golden')).toContainText('up to 3 Gold each Round');
  await expect(help.getByTestId('help-die-magic')).toContainText('Legendary');
  await help.getByTestId('help-die-bonus').getByRole('button', { name: 'Explain PIPS' }).click();
  const pipsDefinition = page.getByRole('dialog', { name: 'PIPS definition' });
  await expect(pipsDefinition).toContainText('points contributed by scoring Dice');
  await pipsDefinition.getByRole('button', { name: 'Close definition' }).click();
  await help.getByTestId('help-die-hitchhiker').getByRole('button', { name: 'Explain Hand' }).click();
  const handDefinition = page.getByRole('dialog', { name: 'Hand definition' });
  await expect(handDefinition).toContainText('scoring pattern');
  await handDefinition.getByRole('button', { name: 'Close definition' }).click();
  const scoreTerm = help.getByTestId('help-die-bonus').getByRole('button', { name: 'Explain Scores' });
  await scoreTerm.focus();
  await page.keyboard.press('Enter');
  const scoreDefinition = page.getByRole('dialog', { name: 'Score definition' });
  await expect(scoreDefinition).toBeVisible();
  await scoreDefinition.getByRole('button', { name: 'Close definition' }).click();
  await help.getByRole('tab', { name: 'Flames' }).click();
  await help.getByTestId('help-flame-fluxCapacitor').getByRole('button', { name: 'Explain Magnetic' }).click();
  const magneticDefinition = page.getByRole('dialog', { name: 'Magnetic definition' });
  await expect(magneticDefinition).toContainText('next other Die to be Rolled while this power is available');
  await magneticDefinition.getByRole('button', { name: 'Close definition' }).click();
  await expect(help.getByText('Boomerang', { exact: true })).toHaveCount(0);
  await expect(help.getByText('Personal Trainer', { exact: true })).toHaveCount(0);
});

test('header omits redundant phase labels and always reserves the menu on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const base = newRun('menu-safe-header', undefined, {rulesRevision:23}).state;
  base.round = 599_994;
  base.gold = 987_654_321;
  const fixtures: GameState[] = [
    structuredClone(base),
    Object.assign(structuredClone(base), {
      phase: 'shop' as const,
      shop: { kind: 'between_rounds' as const, offers: [], offerRerolls: 0, lifeRestores: 0 },
    }),
    Object.assign(structuredClone(base), {
      phase: 'flameSelection' as const,
      flameSelection: { offers: [{ id: 1, flame: 'ultimate' as const }], acquired: false },
    }),
    Object.assign(structuredClone(base), {
      phase: 'specialOffer' as const,
      specialOffer: { offers: [{ id: 1, type: 'carePackage' as const }], acquired: false },
    }),
  ];

  for (const state of fixtures) {
    await installRunState(page, state);
    await ready(page);
    await expect(page.locator('.hud-phase')).toHaveCount(0);
    await expect(page.locator('.game-title')).toBeVisible();
    await expect(page.getByTestId('stat-round')).toBeVisible();
    await expect(page.getByTestId('stat-lives')).toContainText('♥ ♥ ♥');
    await expect(page.getByTestId('item-inventory-mobile')).toBeVisible();
    await expect(page.getByTestId('item-inventory-mobile').locator('.mobile-item-indicator')).toHaveCount(3);
    await expect(page.getByTestId('item-inventory-mobile').locator('.mobile-item-indicator.overflow')).toHaveCount(0);
    const menu = page.getByRole('button', { name: 'Open menu', exact: true });
    await expect(menu).toBeInViewport();
    const geometry = await page.locator('.top-hud').evaluate(header => {
      const hud = header.getBoundingClientRect();
      const trigger = header.querySelector<HTMLElement>('.menu-trigger')!.getBoundingClientRect();
      return { hudLeft: hud.left, hudRight: hud.right, menuLeft: trigger.left, menuRight: trigger.right,
        documentWidth: document.documentElement.scrollWidth, viewportWidth: window.innerWidth };
    });
    expect(geometry.menuLeft).toBeGreaterThanOrEqual(geometry.hudLeft);
    expect(geometry.menuRight).toBeLessThanOrEqual(geometry.hudRight);
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    await menu.click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('guest speed is saved on the device and a speed link does not replace it', async ({ page }) => {
  await page.goto('/?seed=guest-settings&speed=sequenced');
  await ready(page);
  const menu = await openGameMenu(page);
  await expect(menu.getByLabel('Playback speed').getByRole('radio')).toHaveCount(3);
  await expect(menu.getByRole('radio', { name: 'STANDARD', exact: true })).toBeChecked();
  await menu.getByText('INSTANT', { exact: true }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await ready(page);
  await expect(page.locator('[data-playback-speed="sequenced"]')).toBeVisible();
  await page.goto('/?seed=guest-settings');
  await ready(page);
  await expect(page.locator('[data-playback-speed="instant"]')).toBeVisible();
  await page.goto('/?seed=guest-settings&speed=fast');
  await ready(page);
  await expect(page.locator('[data-playback-speed="accelerated"]')).toBeVisible();
});

test('physical dice default to Animated and persist the Classic Pips preference across gameplay, Shop, and face details', async ({ page }) => {
  const game = newRun('pip-browser').state;
  await page.goto('/?seed=pip-browser&speed=instant');
  await matchBoard(page, game);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await expect(page.locator('.die-number')).toHaveCount(0);
  await expect(page.locator('.pip-face')).toHaveCount(0);
  await setDiceDisplay(page, 'PIPS');
  for (const physical of game.dice) {
    const button = page.getByRole('button', { name: new RegExp(`^Die ${physical.id + 1}, face ${physical.value},`) });
    await expect(button.locator('.pip-face')).toHaveAttribute('aria-label', `Die ${physical.id + 1} showing ${physical.value}`);
    await expect(button.locator('.pip')).toHaveCount(physical.value);
    await expectCenteredPips(button);
  }
  await page.reload();
  await matchBoard(page, game);
  await expect(page.locator('.die-number')).toHaveCount(0);
  await expect(page.locator('.pip-face')).toHaveCount(5);
  const shop = await reachShop(page, findShopSeed());
  await expect(page.getByTestId('shop-roster-dock').locator('.pip-face')).toHaveCount(5);
  await page.getByTestId('collection-slot-roster-0').getByRole('button', { name: 'INFO' }).click();
  await expect(page.getByRole('dialog', { name: 'DIE DETAILS' })).toBeVisible();
  expect(shop.phase).toBe('shop');
});

test('successful normal encounter shows a reconciled Round Summary before the Shop map', async ({ page }) => {
  const seed = findShopSeed();
  let game = newRun(seed, undefined, {rulesRevision:19}).state;
  await page.goto(`/?seed=${seed}&speed=instant&legacyCampaign=19`);
  await matchBoard(page, game);
  while (game.phase === 'round') game = await playBest(page, game);
  expect(game.phase).toBe('roundSummary');
  const summary = game.roundSummary!;
  await expect(page.getByTestId('round-summary')).toBeVisible();
  await expect(page.getByRole('heading', { name: `ROUND ${game.round} CLEARED` })).toBeVisible();
  await expect(page.getByTestId('summary-score')).toHaveText(`${summary.score.toLocaleString()} / ${summary.target.toLocaleString()}`);
  await expect(page.getByTestId('summary-gold-earned')).toHaveText(`+${summary.totalGoldEarned}G`);
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('Base Reward');
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('Unused Rerolls');
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('Interest');
  await expect(page.getByTestId('summary-gold-before-after')).toContainText(`${summary.goldBefore}G → ${summary.goldAfter}G`);
  await expect(page.getByText('Flame Bonus')).toHaveCount(0);
  expect(summary.goldAfter - summary.goldBefore).toBe(summary.totalGoldEarned);

  await setPlaybackSpeed(page, 'SEQUENCED');
  await page.getByRole('button', { name: 'CONTINUE', exact: false }).click();
  const shopMap = page.getByTestId('run-map-transition');
  await expect(shopMap).toHaveAttribute('data-destination', `shop:before-round:${game.round + 1}`);
  await expect(shopMap.locator('[aria-current="step"] .node-label')).toHaveText('CAMP');
  await expect(shopMap.locator('[aria-current="step"]')).not.toContainText('Prepare for');
  await expect(shopMap.locator('[aria-current="step"]')).not.toContainText('Goal');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await ready(page);
  await expect(page.getByTestId('shop-stage-shop')).toBeVisible();
});

test('live scoring panel updates inside the fixed mobile gameplay viewport', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 520 });
  const game = newRun('sticky-panel').state;
  await page.goto('/?seed=sticky-panel&speed=instant');
  await matchBoard(page, game);
  const choice = bestHand(game)!;
  const row = page.getByRole('button', { name: new RegExp(`^${HANDS[choice.hand].name} `) });
  await row.click();
  for (const physical of game.dice) {
    const button = page.getByRole('button', { name: new RegExp(`^Die ${physical.id + 1},`) });
    const selected = await button.getAttribute('aria-pressed') === 'true';
    if (selected !== choice.dieIds.includes(physical.id)) await button.click();
  }
  const panel = page.getByTestId('live-score-panel');
  const scorecard = page.locator('.scorecard-panel');
  const selectedScore = handScore(game.dice, choice.hand, choice.dieIds, game.handLevels[choice.hand]);
  await expect(page.locator('.mobile-score-total')).toHaveCount(0);
  await expect(page.getByTestId('play-action').locator('.play-equation')).toHaveText(
    `${selectedScore.pips} PIPS × ${selectedScore.multiplier} MULT = ${selectedScore.score.toLocaleString('en-US')}`,
  );
  const before = await scorecard.boundingBox();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const after = await scorecard.boundingBox();
  expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
  const hudBox = await page.locator('.top-hud').boundingBox();
  const panelBox = await panel.boundingBox();
  expect(await panel.evaluate(element => getComputedStyle(element).position)).toBe('relative');
  expect(panelBox!.y).toBeGreaterThanOrEqual(hudBox!.y + hudBox!.height - 1);
  expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(520);
  expect(panelBox!.height).toBeLessThan(260);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight
    && document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.clock.install({ time: new Date('2026-09-24T12:00:00Z') });
  await setPlaybackSpeed(page, 'SEQUENCED');
  await page.getByTestId('play-action').click();
  const resolution = dispatch(game, { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds });
  const events = projectHandPlayback(resolution, true).events;
  const updateIndex = events.findIndex(event => event.type === 'DIE_PIPS_RESOLVED');
  for (let index = firstPresentedEventIndex(events); index < updateIndex; index = nextPresentedEventIndex(events, index))
    await page.clock.runFor(rivePlaybackDelay(events[index], 'sequenced', false));
  const update = events[updateIndex];
  await expect(page.getByTestId('hand-pips')).toHaveText(String(update.handScore!.currentPips));
  await expect(page.getByTestId('hand-multiplier')).toHaveText('—');
  await expect(page.locator('.die-pips-pop')).toHaveCount(1);
  await expect(page.locator('.die-pips-pop')).toHaveText(`+${update.resolvedDiePips!.totalPips} PIPS`);
  await expect(panel).toBeInViewport();
  await expect(page.getByTestId('play-action')).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('HUD hearts are interactive only in Shop and the restore modal enforces the three-life maximum', async ({ page }) => {
  await page.goto('/?seed=life-modal&speed=instant');
  await ready(page);
  await expect(page.getByTestId('stat-lives')).toHaveAccessibleName('3 of 3 Hearts');
  await expect(page.getByTestId('stat-lives')).not.toHaveAttribute('role', 'button');
  const game = await reachShop(page, findShopSeed());
  expect(game.lives).toBe(3);
  await expect(page.getByTestId('stat-lives')).toHaveAccessibleName('3 of 3 Hearts; restore Hearts');
  await page.getByTestId('stat-lives').click();
  const modal = page.getByRole('dialog', { name: 'RESTORE HEARTS' });
  await expect(modal).toContainText('All Hearts restored.');
  await expect(modal).toContainText('Next restore: 25G');
  await expect(modal.getByLabel('25 Gold')).toBeVisible();
  await expect(modal.getByRole('button', { name: 'ALL HEARTS RESTORED', exact: true })).toBeDisabled();
});

test('round payout UI displays interest above five', async ({ page }) => {
  const game = highInterestState();
  await installRunState(page, game);
  await matchBoard(page, game);
  expect(game.lastRoundPayout?.interestGold).toBeGreaterThanOrEqual(6);
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText('Interest');
  await expect(page.getByTestId('summary-gold-breakdown')).toContainText(`+${game.lastRoundPayout!.interestGold}`);
});

test('Hand Training purchase persists into scorecard and trained scoring playback', async ({ page }) => {
  const fixture = findTrainingSeed();
  let game = await reachShop(page, fixture.seed);
  const hand = fixture.hand;
  const level1 = handStats(hand, 1);
  const level2 = handStats(hand, 2);
  await goToShopStage(page, 'training');
  game = dispatch(game, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
  await expect(page.locator('[data-testid^="training-offer-"]')).toHaveCount(14);
  await expect(page.getByTestId(`training-stats-${hand}`)).toContainText(`Lv. 1`);
  await expect(page.getByTestId(`training-stats-${hand}`)).not.toContainText('PIPS');
  await expect(page.getByTestId(`training-stats-${hand}`)).toContainText(`×${level1.handMultiplier}MULT`);

  const goldBefore = game.gold;
  await page.getByTestId(`train-${hand}`).click();
  game = dispatch(game, { type: 'TRAIN_HAND', hand }).state;
  await matchBoard(page, game);
  expect(game.gold).toBe(goldBefore - 2);
  expect(game.handLevels[hand]).toBe(2);
  await expect(page.getByTestId(`train-${hand}`)).toBeEnabled();
  await expect(page.getByTestId(`training-offer-${hand}`)).not.toContainText('TRAINED');
  await page.getByRole('button',{name:'Inspect '+HANDS[hand].name+' Training'}).click();
  await expect(page.getByText('Next level ×'+handStats(hand,3).handMultiplier+' MULT')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId(`train-${hand}`)).toHaveText('TRAIN 4G');
  await expect(page.getByTestId(`train-${hand}`)).toHaveAccessibleName(`Train ${HANDS[hand].name} for 4 Gold`);
  await expect(page.getByTestId(`training-stats-${hand}`)).toContainText(`Lv. 2`);
  await expect(page.getByTestId(`training-stats-${hand}`)).not.toContainText('PIPS');
  await expect(page.getByTestId(`training-stats-${hand}`)).toContainText(`×${level2.handMultiplier}MULT`);

  await goToShopStage(page, 'flames');
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  game = unlockShopExit(game);
  game = dispatch(game, { type: 'NEXT_ROUND' }).state;
  await matchBoard(page, game);
  const row = page.getByTestId(`scorecard-row-${hand}`);
  await expect(row).toContainText(`Lv. 2`);
  await expect(page.getByTestId(`scorecard-stats-${hand}`)).toContainText(`Lv. 2`);
  await expect(page.getByTestId(`scorecard-stats-${hand}`)).not.toContainText('PIPS');
  await expect(page.getByTestId(`scorecard-stats-${hand}`)).toContainText(`×${level2.handMultiplier}MULT`);
  const section = LEFT_HAND_IDS.includes(hand) ? LEFT_HAND_IDS : RIGHT_HAND_IDS;
  const expectedTier = relativeHandStrengthTiers(game.handLevels, section)[hand];
  await expect(row).toHaveAttribute('data-strength-tier', expectedTier!);

  await page.clock.install({ time: new Date('2026-09-18T12:00:00Z') });
  await setPlaybackSpeed(page, 'SEQUENCED');
  await row.click();
  const option = handOptions(game.dice, game.consumed).find(item => item.id === hand && !item.consumed)!;
  const scored = handScore(game.dice, hand, option.combinations[0], 2);
  await expect(page.getByTestId('play-action').locator('.play-equation')).toHaveText(
    `${scored.pips} PIPS × ${scored.multiplier} MULT = ${scored.score.toLocaleString('en-US')}`,
  );
  await page.getByTestId('play-action').click();
  const result = dispatch(game, { type: 'PLAY', hand, dieIds: option.combinations[0] });
  const animated = await page.locator('.rive-dice-game').count() > 0;
  const events = projectHandPlayback(result, animated).events;
  const finalizedIndex = events.findIndex(event => event.scoreAward);
  for (let index = 0; index <= finalizedIndex; index++) {
    const event = events[index];
    await expect(page.getByTestId('round-score-progress')).toHaveText(
      `${(event.scoreAward?.before ?? event.board.score).toLocaleString('en-US')} / ${event.board.target.toLocaleString('en-US')}`,
    );
    if (index === 0) {
      await expect(page.getByTestId('hand-pips')).toHaveText(String(event.handScore!.currentPips));
    }
    if (event.scoreAward) {
      await expect(page.getByTestId('hand-pips')).toHaveText(String(scored.pips));
      await expect(page.getByTestId('hand-multiplier')).toHaveText(String(scored.multiplier));
      await expect(page.getByTestId('hand-final-score')).toContainText(`+${scored.score}`);
    } else await page.clock.runFor(animated ? rivePlaybackDelay(event, 'sequenced', false) : playbackTickMs(event, 'sequenced'));
  }
  await page.getByRole('button', { name: 'Skip playback' }).click();
  await page.clock.runFor(500);
  await ready(page);
  game = result.state;
  expect(typeof game.score).toBe('bigint');
  expect(Object.values(game.scoreByHand).every(score => typeof score === 'bigint')).toBe(true);
  await expect(page.getByTestId(`scorecard-score-${hand}`)).toHaveText(String(scored.score));
  await expect(page.getByTestId('round-score-progress')).toHaveText(`${scored.score} / ${game.target}`);
});

test('Training uses a compact fourteen-hand scorecard on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await reachShop(page, findShopSeed());
  await page.getByRole('button',{name:/CONTINUE TO TRAINING/}).click();
  await expect(page.locator('[data-testid^="training-offer-"]')).toHaveCount(14);
  await expect(page.getByTestId('training-scorecard')).toBeVisible();
  await expect(page.getByTestId('training-offer-team')).toHaveCount(0);
  await expect(page.getByText('Baseline · Lv. 1')).toHaveCount(2);
  await expect(page.locator('.dice-offer-grid .dice-offer')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.locator('.training-scorecard .scorecard-grid')
    .evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(1);
  expect(await page.getByTestId('training-scorecard').evaluate(element => element.getBoundingClientRect().height)).toBeLessThan(14 * 66); // One mobile row per Hand at the existing density.
  await expect(page.locator('.roster-grid .collection-slot')).toHaveCount(0);
  await expect(page.locator('.storage-grid .collection-slot')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByTestId('shop-stage-indicator')).toBeInViewport();
  await expect(page.locator('.shop-action-dock')).toBeInViewport();
  expect(await page.getByTestId('shop-stage-indicator').evaluate(element => getComputedStyle(element).position)).toBe('sticky');
  await expect(page.getByTestId('run-action-row').locator('.shop-action-dock')).toHaveCount(1);
  expect(await page.locator('.shop-action-dock').evaluate(element => getComputedStyle(element).position)).toBe('static');
  await page.screenshot({ path: test.info().outputPath('shop-mobile.png'), fullPage: true });
});

test.describe('inline glossary input', () => {
  test.use({hasTouch:true});
  test('touch and keyboard explain terms without leaving Help',async({page}, info)=>{
    await page.setViewportSize({width:320,height:568});
    await page.goto('/?seed=mobile-glossary&speed=instant');
    await ready(page);
    await openMenuItem(page,'How to Play');
    await page.getByRole('tab',{name:'Dice',exact:true}).click();
    const link=page.getByTestId('help-die-bonus').getByRole('button',{name:/Explain PIPS/i});
    await link.scrollIntoViewIfNeeded();
    await expect(link).toHaveCSS('text-decoration-line','underline');
    await expect(link).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await page.screenshot({path:info.outputPath('inline.png')});
    await link.tap();
    await expect(page.getByRole('button',{name:'Close definition'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('button',{name:'Close definition'}).click();
    await expect(link).toBeFocused();
  });
});

test('glossary drill-down stays tappable, dismissible, and inside a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?seed=mobile-glossary&speed=instant');
  await ready(page);
  await openMenuItem(page, 'How to Play');
  const help = page.getByRole('dialog', { name: 'How to Play' });
  await help.getByRole('tab', { name: 'Dice' }).click();
  const bonus = help.getByTestId('help-die-bonus');
  await bonus.scrollIntoViewIfNeeded();
  await bonus.getByRole('button', { name: 'Explain PIPS' }).click();
  let definition = page.getByRole('dialog', { name: 'PIPS definition' });
  const box = await definition.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await definition.getByRole('button', { name: 'Explain MULT' }).click();
  definition = page.getByRole('dialog', { name: 'MULT definition' });
  await expect(definition.getByRole('button', { name: 'Back to previous definition' })).toBeVisible();
  await page.waitForTimeout(250);
  await page.screenshot({ path: test.info().outputPath('mobile-nested-glossary.png'), fullPage: true });
  await definition.getByRole('button', { name: 'Close definition' }).click();
  await expect(page.getByRole('dialog', { name: 'MULT definition' })).toHaveCount(0);
});

test('Round Dice leave Normal dice unlabeled and identify special dice without D6', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const game = newRun('round-die-labels').state;
  game.diceInventory.instances[1].effects = [createDieEffect(1, 'golden')];
  syncActiveDiceProjection(game);
  game.dieRoundState = resetDieRoundState(rosterDice(game));
  await installRunState(page, game);
  await enterRun(page);

  const normal = page.getByTestId('flame-die-0');
  const golden = page.getByTestId('flame-die-1');
  await expect(normal.locator('.die-face-details')).toHaveCount(0);
  await expect(normal.locator('.die-details-placeholder')).toHaveCount(1);
  await expect(golden.locator('.die-face-details')).toHaveText('Golden');
  await expect(page.getByRole('main')).not.toContainText('Golden D6');
  await expect(page.getByTestId('special-dice-controls')).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('round-dice-labels-mobile.png'), fullPage: true });
  await golden.locator('.die-face-details').click();
  const details = page.getByRole('dialog', { name: 'GOLDEN' });
  await expect(details).toContainText('Each time this Die Scores, you earn 1 Gold');
  await expect(details).toContainText(/Gold earned this Round\s*0 \/ 3/);
  await expect(details).not.toContainText('D6');
  await expect(details).not.toContainText('PHYSICAL FACES');
  await expect(details.locator('.manage-face-tile')).toHaveCount(0);
});

test('five special dice do not add a persistent Round panel or change scorecard height', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const normal = newRun('round-five-normal-layout').state;
  await installRunState(page, normal);
  await enterRun(page);
  const settledDice = () => expect(page.locator('.dice-dock [data-rive-instance="ready"]')).toHaveCount(5);
  await settledDice();
  const normalHeight = await page.locator('.scorecard-panel').evaluate(element => element.getBoundingClientRect().height);
  await page.screenshot({ path: test.info().outputPath('round-zero-special-dice-mobile.png'), fullPage: true });

  const mixed = newRun('round-three-special-layout').state;
  const mixedTypes: SpecialDieType[] = ['doubleTime', 'workout', 'bonus'];
  rosterDice(mixed).slice(0, 3).forEach((die, index) => { die.effects = [createDieEffect(die.id, mixedTypes[index])]; });
  syncActiveDiceProjection(mixed);
  mixed.dieRoundState = resetDieRoundState(rosterDice(mixed));
  await installRunState(page, mixed);
  await page.reload();
  await enterRun(page);
  await settledDice();
  const mixedHeight = await page.locator('.scorecard-panel').evaluate(element => element.getBoundingClientRect().height);
  expect(Math.abs(mixedHeight - normalHeight)).toBeLessThanOrEqual(2);
  await page.screenshot({ path: test.info().outputPath('round-three-special-dice-mobile.png'), fullPage: true });

  const special = newRun('round-five-special-layout').state;
  const types: SpecialDieType[] = ['doubleTime', 'workout', 'bonus', 'magnetic', 'magic'];
  rosterDice(special).forEach((die, index) => { die.effects = [createDieEffect(die.id, types[index])]; });
  syncActiveDiceProjection(special);
  special.dieRoundState = resetDieRoundState(rosterDice(special));
  await installRunState(page, special);
  await page.reload();
  await enterRun(page);

  await expect(page.getByText('SPECIAL DICE', { exact: true })).toHaveCount(0);
  await expect(page.locator('.die-face-details.special')).toHaveText(['Double Time', 'Workout', 'Bonus', 'Magnetic', 'Magic']);
  await settledDice();
  const specialHeight = await page.locator('.scorecard-panel').evaluate(element => element.getBoundingClientRect().height);
  expect(Math.abs(specialHeight - normalHeight)).toBeLessThanOrEqual(2);
  await page.screenshot({ path: test.info().outputPath('round-five-special-dice-mobile.png'), fullPage: true });
});

for (const revision of [18,21] as const) test('whole-die details show live status and only contextual boss face mutations v'+revision, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const game = newRun('round-die-mutation-details',undefined,{rulesRevision:revision}).state;
  const dice = rosterDice(game);
  dice[0].effects = [createDieEffect(dice[0].id, 'workout')];
  dice[1].effects = [createDieEffect(dice[1].id, 'bonus')];
  activeFace(dice[0]).bossMutation = { kind: 'infected' };
  const originalRank = 4 as const;
  activeFace(dice[1]).bossMutation = { kind: 'snakeEyes', originalRank };
  activeFace(dice[1]).rank = 1;
  syncActiveDiceProjection(game);
  game.dieRoundState = resetDieRoundState(rosterDice(game));
  runtimeFor(dice[0], game.dieRoundState[dice[0].id], 'workout')!.temporaryPips = 6;
  await installRunState(page, game);
  await enterRun(page);

  const workout = page.getByTestId(`flame-die-${dice[0].id}`);
  await expect(workout).toHaveClass(/effect-suppressed/);
  await expect(workout.getByRole('button', { name: /View details for Workout/ })).toContainText('Workout');
  await workout.getByRole('button', { name: /View details for Workout/ }).click();
  let details = page.getByRole('dialog', { name: 'WORKOUT' });
  await expect(details).toContainText(/Current bonus this Round\s*\+6 PIPS/);
  await expect(details).toContainText('INFECTED FACE');
  await expect(details).toContainText("This die's effects are suppressed");
  await expect(details).not.toContainText('physical face');
  await page.screenshot({ path: test.info().outputPath('workout-infected-details-mobile.png'), fullPage: true });
  await details.getByRole('button', { name: 'Close' }).click();

  await page.getByTestId(`flame-die-${dice[1].id}`).getByRole('button', { name: 'View details for Bonus' }).click();
  details = page.getByRole('dialog', { name: 'BONUS' });
  await expect(details).toContainText(revision === 18 ? 'THE FIRST LEGION' : 'THE SNAKE EYES');
  await expect(details).toContainText(`changed from ${originalRank} to 1`);
  await expect(details).not.toContainText('INFECTED FACE');
  await details.getByRole('button', { name: 'Close' }).click();

  await expect(page.getByTestId(`flame-die-${dice[2].id}`).locator('.die-face-details')).toHaveCount(0);
});

test('mobile staged Shop keeps each section, navigation, and the compact Roster usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const game = await reachShop(page, findShopSeed());
  game.round = 2;
  game.gold = 100;
  await installRunState(page, game);
  await page.reload();
  await enterRun(page);
  // Preparation is optional. The current Camp stays visible across reload.
  await expect(page.getByTestId('boss-encounter-screen')).toHaveCount(0);
  await expect(page.locator('.top-hud')).toBeVisible();
  await page.getByTestId('shop-encounter-badge').click();
  const encounter = page.getByTestId('shop-encounter-modal').getByRole('dialog');
  await expect(encounter).toContainText('Treasury');
  await expect(encounter).toContainText('Round 3');
  await expect(encounter).toContainText('On completion · +15 Gold · +2 Temper');
  await expect(encounter.locator('h1')).toBeFocused();
  const close = encounter.getByRole('button', { name: 'Close', exact:true }).last();
  await expect(close).toBeInViewport();
  const bounds = await close.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
  await page.screenshot({ path: test.info().outputPath('boss-encounter-mobile.png'), fullPage: true });
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('boss-encounter-screen')).toHaveCount(0);
  await expect(encounter).toBeHidden();
  await expect(page.locator('.shop-screen')).toBeVisible();

  const stage = page.getByTestId('stat-round');
  await expect(stage).toHaveText('R2');
  await expect(stage.locator('.hud-stage-letter')).toHaveText(['R']);
  await expect(stage.locator('.hud-stat-icon')).toHaveCount(0);
  await expect(stage.locator('.hud-stat-label')).toHaveCount(0);
  const stageColors = await stage.evaluate(element => ({
    letters: [...element.querySelectorAll<HTMLElement>('.hud-stage-letter')].map(letter => getComputedStyle(letter).color),
    value: getComputedStyle(element.querySelector<HTMLElement>('.hud-stage-segment')!).color,
  }));
  expect(new Set(stageColors.letters).size).toBe(1);
  expect(stageColors.letters[0]).not.toBe(stageColors.value);

  await expect(page.locator('.shop-summary')).toHaveCount(0);
  await expect(page.getByTestId('boss-preview')).toHaveCount(0);
  const stageRow = page.getByTestId('shop-stage-indicator');
  await expect(stageRow).toBeVisible();
  const shopHeaderGeometry = async () => page.locator('.app-container').evaluate(container => {
    const header = container.querySelector<HTMLElement>('.top-hud')!.getBoundingClientRect();
    const main = container.querySelector<HTMLElement>('.main-content')!.getBoundingClientRect();
    const shopHeader = container.querySelector<HTMLElement>('[data-testid="shop-stage-indicator"]')!.getBoundingClientRect();
    return { universalBottom: header.bottom, mainTop: main.top, shopHeaderTop: shopHeader.top };
  });
  const initialShopHeader = await shopHeaderGeometry();
  expect(Math.abs(initialShopHeader.shopHeaderTop - initialShopHeader.mainTop)).toBeLessThan(2);
  expect(initialShopHeader.shopHeaderTop - initialShopHeader.universalBottom).toBeLessThanOrEqual(10);
  await page.locator('.main-content').evaluate(element => { element.scrollTop = 120; });
  await expect.poll(async () => (await shopHeaderGeometry()).shopHeaderTop).toBeCloseTo(initialShopHeader.mainTop, 0);
  await page.locator('.main-content').evaluate(element => { element.scrollTop = 0; });
  await expect(page.getByTestId('shop-encounter-badge')).toBeVisible();
  await expect(page.getByTestId('shop-encounter-badge')).toHaveAccessibleName(/View .* encounter details/);
  await expect(page.getByTestId('shop-encounter-badge')).toContainText('NEXT:');
  await page.getByTestId('shop-encounter-badge').click();
  const bossDetails = page.getByRole('dialog', { name: 'Round 3' });
  await expect(bossDetails).toBeVisible();
  await expect(bossDetails).toContainText('On completion · +15 Gold · +2 Temper');
  await bossDetails.getByTestId('encounter-details').getByRole('button', { name: 'Close' }).click();
  await expect(bossDetails).toBeHidden();
  await expect(page.getByTestId('shop-encounter-badge')).toBeFocused();
  const tabPresentation = await page.getByTestId('shop-stage-shop').evaluate(tab => ({
    height: tab.getBoundingClientRect().height,
    fontSize: Number.parseFloat(getComputedStyle(tab).fontSize),
  }));
  expect(tabPresentation.height).toBeGreaterThanOrEqual(40);
  expect(tabPresentation.fontSize).toBeGreaterThanOrEqual(11);
  await expect(page.getByTestId('training-shop')).toHaveCount(0);
  await expect(page.getByTestId('fire-keeping-shop')).toHaveCount(0);
  await expect(page.getByTestId('shop-stage-continue')).toBeInViewport();
  await expect(page.getByTestId('shop-stage-continue')).toContainText('CONTINUE TO TRAINING');
  await expect(page.getByRole('button', { name: /REROLL ALL DICE/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Refresh Dice offers/i })).toBeVisible();
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  await expect(page.getByTestId('shop-roster-dock')).toBeInViewport();
  await expect(page.getByTestId('shop-dice-controls')).toHaveCount(0);
  await expect(page.getByTestId('shop-roster-dock').locator('.collection-slot')).toHaveCount(5);

  await expect(page.getByTestId('dice-shop')).toBeVisible();
  await expect(page.locator('.dice-offer')).toHaveCount(3);
  const offerTops = await page.locator('.dice-offer').evaluateAll(cards => cards.map(card => Math.round(card.getBoundingClientRect().top)));
  expect(new Set(offerTops).size).toBe(1);
  await expect(page.locator('.dice-offer .collectible-die-visual')).toHaveCount(3);
  expect(await page.locator('.dice-offer').first().evaluate(element => {
    const header = element.querySelector('.dice-offer-header')!.getBoundingClientRect();
    const die = element.querySelector('.dice-offer-die-stage')!.getBoundingClientRect();
    const buy = element.querySelector('.dice-offer-buy')!.getBoundingClientRect();
    return header.bottom <= die.top + 1 && die.bottom <= buy.top + 1;
  })).toBe(true);
  await expect(page.locator('.dice-offer').first()).not.toContainText('D6');
  await page.locator('.dice-offer .dice-offer-info').first().click();
  const offerDetails = page.getByRole('dialog', { name: 'DIE DETAILS' });
  await expect(offerDetails).toBeVisible();
  await offerDetails.getByRole('button', { name: 'CLOSE', exact: true }).click();
  await expect(offerDetails).toBeHidden();
  await expect(page.locator('.roster-grid .collection-slot')).toHaveCount(5);
  await expect(page.locator('.storage-grid .collection-slot')).toHaveCount(5);
  expect(await page.getByTestId('storage-strip').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(5);
  await page.screenshot({ path: test.info().outputPath('dice-shop-mobile.png'), fullPage: true });
  const purchasedOffer = game.shop!.offers[0];
  await page.getByTestId(`dice-offer-${purchasedOffer.id}`).getByRole('button', { name: /buy/i }).click();
  await expect(page.getByTestId(`dice-offer-${purchasedOffer.id}`)).toContainText('PURCHASED');
  await expect(page.getByTestId('stat-gold')).toContainText(String(100 - purchasedOffer.price!));
  await goToShopStage(page, 'training');
  await expect(page.getByTestId('training-shop')).toBeInViewport();
  await expect(page.getByTestId('dice-shop')).toHaveCount(0);
  await expect(page.getByTestId('stat-gold')).toContainText(String(100 - purchasedOffer.price!));
  await goToShopStage(page, 'dice');
  await expect(page.getByTestId(`dice-offer-${purchasedOffer.id}`)).toContainText('PURCHASED');
  await expect(page.getByTestId('shop-stage-flames')).toHaveCount(0);
  await goToShopStage(page, 'training');
  await expect(page.getByRole('button', { name: 'NEXT ROUND', exact: true })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('shop-shell-mobile.png'), fullPage: true });

  await goToShopStage(page, 'dice');
  await page.getByTestId('collection-slot-roster-0').getByRole('button', { name: 'INFO' }).click();
  await expect(page.getByRole('dialog', { name: 'DIE DETAILS' })).toContainText('Normal');
  await expect(page.getByRole('dialog', { name: 'DIE DETAILS' })).not.toContainText('D6');
});

test('Boss encounter reveal fits desktop and 320px reduced-motion layouts', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const game = newRun('boss-encounter-responsive', undefined, {rulesRevision:12}).state;
  game.round = 2;
  new Resolver(game, { next: () => .2 }).openShop();
  await installRunState(page, game);
  await enterRun(page);

  const encounter = page.getByTestId('boss-encounter-screen');
  await expect(encounter).toBeVisible();
  await expect(page.getByTestId('boss-encounter-continue')).toBeInViewport();
  await page.waitForTimeout(700);
  await page.screenshot({ path: test.info().outputPath('boss-encounter-desktop.png'), fullPage: true });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(encounter).toBeVisible();
  await expect(page.getByTestId('boss-encounter-continue')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await encounter.evaluate(element => getComputedStyle(element, '::before').animationName)).toBe('none');
  await page.screenshot({ path: test.info().outputPath('boss-encounter-mobile-320-reduced-motion.png'), fullPage: true });
});

test('full seeded run: select/play, clear, buy a collectible die, next round, lose and export', async ({ page, context }) => {
  // Bad Dream can intentionally replay the second half of a Chapter before this full-run fixture loses.
  test.setTimeout(240_000);
  page.setDefaultTimeout(12000);
  const errors: string[] = [];
  let submittedFeedback: Record<string, unknown> | null = null;
  await page.route('**/api/account/session', route => route.fulfill({ json: {
    configured: true, welcomeDismissed: true, user: { id: 'browser-test-user', name: 'Browser Tester', email: 'tester@example.test' },
  } }));
  await page.route('**/api/saves/active', async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { save: null } });
      return;
    }
    await route.fulfill({ status: 413, json: { error: 'snapshot_too_large' } });
  });
  await page.route('**/api/playtest-notes', async route => {
    submittedFeedback = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({ status: 201, json: { note: { ...submittedFeedback,
      userId: 'browser-test-user', createdAt: Date.now() } } });
  });
  page.on('pageerror', error => errors.push(error.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const seed = findShopSeed('bonus');
  let game = await reachShop(page, seed);
  if (game.shop?.exitUnlocked === false) game = dispatch(game, { type: 'UNLOCK_SHOP_EXIT' }).state;
  await page.screenshot({ path: test.info().outputPath('shop-desktop.png'), fullPage: true });
  await expect(page.locator('.dice-offer')).toHaveCount(3);
  const offer = game.shop!.offers.find(item => item.dieType === 'bonus')!;
  if (game.gold < offer.price!) {
    game.gold = offer.price!;
    await installRunState(page, game);
    await enterRun(page);
  }
  await page.getByTestId(`dice-offer-${offer.id}`).getByRole('button', { name: /buy/i }).click();
  game = dispatch(game, { type: 'BUY_DIE', offerId: offer.id }).state;
  await expect(page.getByTestId('stat-gold').getByText(String(game.gold), { exact: true })).toBeVisible();
  await expect(page.getByTestId(`dice-offer-${offer.id}`).getByRole('button', { name: 'PURCHASED' })).toBeDisabled();
  const purchasedId = game.diceInventory.storage.find(id => id !== null)!;
  expect(game.diceInventory.instances[purchasedId]).toMatchObject({ effects: [{ type: 'bonus', level: 1 }] });
  await expect(page.getByRole('button', { name: /REROLL ALL DICE/ })).toHaveCount(0);
  // Keep this broad browser fixture bounded even when a new random ruleset produces a stronger run.
  game.lives = 1;
  await installRunState(page, game);
  await enterRun(page);
  await goToShopStage(page, 'flames');
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  game = unlockShopExit(game);
  game = dispatch(game, { type: 'NEXT_ROUND' }).state;
  await matchBoard(page, game);
  for (let step = 0; step < 220 && game.phase !== 'lost'; step++) {
    if (game.phase === 'round') game = await playBest(page, game);
    else if (game.phase === 'roundSummary') {
      await page.getByRole('button', { name: 'CONTINUE', exact: false }).click();
      game = dispatch(game, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
      await matchBoard(page, game);
    }
    else if (game.phase === 'shop') {
      if (!game.bust && game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged) {
        const persisted = await readRunState(page);
        if (persisted?.shop?.encounterIntro && !persisted.shop.encounterIntro.acknowledged) {
          await page.getByTestId('boss-encounter-continue').click();
          await expect(page.getByTestId('boss-encounter-screen')).toHaveCount(0);
        } else {
          // The independent model can reach the gate one render behind the committed browser session.
          await page.reload();
          await enterRun(page);
        }
        game = dispatch(game, { type: 'CONTINUE_BOSS_INTRO' }).state;
        await matchBoard(page, game);
        continue;
      }
      await goToShopStage(page, 'flames');
      game = unlockShopExit(game);
      const action = game.bust ? { type: 'RETRY_ROUND' as const }
        : game.shop?.kind === 'post_boss' ? { type: 'NEXT_CHAPTER' as const } : { type: 'NEXT_ROUND' as const };
      const progression = page.getByRole('button', { name: game.bust ? `RETRY ROUND ${((game.round - 1) % 6) + 1}`
        : game.shop?.kind === 'post_boss' ? 'NEXT CHAPTER' : 'NEXT ROUND' });
      await expect(progression).toBeEnabled();
      await progression.evaluate((element: HTMLButtonElement) => element.click());
      game = dispatch(game, action).state;
      if ((game.rulesRevision ?? 1) >= 18 && game.treasury && game.phase === 'round' && action.type === 'NEXT_ROUND') {
        await page.getByRole('button',{name:'Begin Round',exact:true}).click();
      }
      await matchBoard(page, game);
    } else if (game.phase === 'flameSelection') {
      if (game.flameSelection!.acquired) {
        game = dispatch(game, { type: 'CONTINUE_FLAME_SELECTION' }).state;
      } else {
        const offer = game.flameSelection!.offers[0];
        const full = game.flameSlots.every(slot => slot !== null);
        await page.getByTestId(`flame-offer-${offer.flame}`).getByRole('button', {
          name: full ? 'SELECT TO REPLACE' : 'SELECT FLAME',
        }).click();
        if (full) {
          await page.getByTestId('flame-replacement-picker').getByRole('button').first().click();
          await page.getByRole('dialog').getByRole('button', { name: 'REPLACE' }).click();
        }
        game = dispatch(game, {
          type: 'CHOOSE_FLAME',
          offerId: offer.id,
          ...(full ? { replaceSlot: 0 as const } : {}),
        }).state;
      }
      await matchBoard(page, game);
    } else if (game.phase === 'specialOffer') {
      game = await progressSpecialOffer(page, game);
    } else if (game.phase === 'infernoMeter') {
      const continueMeter = page.locator('.inferno-meter-continue').getByRole('button', { name: 'Continue' });
      if (await continueMeter.isVisible()) await continueMeter.click();
      game = dispatch(game, { type: 'CONTINUE_INFERNO_METER' }).state;
      if (game.phase === 'inferno') {
        await page.getByRole('button', { name: 'NOT YET' }).click();
        game = dispatch(game, { type: 'NOT_YET' }).state;
      }
      await matchBoard(page, game);
    } else throw new Error(`Unexpected phase: ${game.phase}`);
  }
  expect(game.phase).toBe('lost');
  await expect(page.getByRole('heading', { name: 'Run Over' })).toBeVisible();
  await expect(page.locator('.bust-state').getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Restart same seed', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start Free Play', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How was this run?' })).toBeVisible();
  await page.getByRole('button', { name: 'Confused' }).click();
  await expect(page.getByText('This message is about something confusing.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Note (optional)' }).fill('The last round was unclear.');
  await page.getByRole('button', { name: 'Save feedback' }).click();
  await expect(page.getByText('Feedback saved', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start Free Play', exact: true })).toBeVisible();
  expect(submittedFeedback).toMatchObject({ scope: 'overall', body: 'The last round was unclear.',
    reaction: 'confused', round: null, screen: null, latestActionId: null });
  await expect(page.getByTestId('bust-shop-banner')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^RETRY ROUND / })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('run-over.png'), fullPage: true });
  await openMenuItem(page, 'Run Info');
  const runInfo = page.getByRole('dialog', { name: 'Run Info' });
  await runInfo.getByRole('tab', { name: 'Debug' }).click();
  await runInfo.getByRole('button', { name: 'COPY RUN DATA' }).click();
  await expect(runInfo.getByRole('tabpanel', { name: 'Debug' }).getByText('Run data copied', { exact: true })).toBeVisible();
  const data = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(data.exportType).toBe('roll_call_run_history_v2');
  expect(data.identity.seed).toBe(seed);
  expect(data.summary.canonical.outcome).toBe('lost');
  expect(data.events).toContainEqual(expect.objectContaining({ kind: 'shop_transaction', transaction: expect.objectContaining({
    type: 'dice_purchased', dieId: purchasedId, dieType: 'bonus',
  }) }));
  expect(data.events.some((event: { kind: string }) => event.kind === 'hand_scored')).toBe(true);
  await runInfo.getByRole('button', { name: 'COPY DEBUG TRACE' }).click();
  await expect(runInfo.getByRole('tabpanel', { name: 'Debug' }).getByText('Debug trace copied', { exact: true })).toBeVisible();
  const debugData = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(debugData.exportType).toBe('roll_call_debug_trace');
  const withoutTimerUnlocks = (actions: Action[]) => actions.filter(action => action.type !== 'UNLOCK_SHOP_EXIT');
  expect(withoutTimerUnlocks(debugData.actionJournal)).toEqual(withoutTimerUnlocks(game.actionJournal));
  expect(debugData.actionJournal.filter((action: Action) => action.type === 'UNLOCK_SHOP_EXIT')).toHaveLength(
    game.actionJournal.filter(action => action.type === 'UNLOCK_SHOP_EXIT').length,
  );
  expect(debugData.trace).not.toHaveProperty('board');
  await runInfo.getByRole('button', { name: 'Restart same seed', exact: true }).click();
  await matchBoard(page, newRun(seed).state);
  expect(errors).toEqual([]);
});

test('native drag-and-drop moves collection dice and Dice-offer rerolls stay authoritative', async ({ page }) => {
  let game = await reachShop(page, findShopSeed('bonus'));
  expect(await page.locator('.dice-offer').first().evaluate(element => {
    const centers = ['.dice-offer-name', '.rarity-badge', '.dice-offer-info'].map(selector => {
      const rect = element.querySelector(selector)!.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    return Math.max(...centers) - Math.min(...centers) <= 2;
  })).toBe(true);
  const source = page.getByTestId('collection-slot-roster-0');
  const target = page.getByTestId('collection-slot-storage-0');
  // Wait for a stable, unobscured drag origin under the real pointer.
  await source.hover({ position: { x: 10, y: 10 } });
  const from = (await source.boundingBox())!;
  await page.mouse.down();
  // Start the real drag before scrolling the below-the-fold destination into view.
  await page.mouse.move(from.x + 30, from.y + 30, { steps: 5 });
  await expect(source).toHaveAttribute('data-dragging', 'true');
  await target.scrollIntoViewIfNeeded();
  // Chrome can continue native drag scrolling after scrollIntoViewIfNeeded.
  // dragenter leaves the card highlighted even if it scrolls past the pointer.
  await expect.poll(async () => {
    const bounds = (await target.boundingBox())!;
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.move(x + 1, y + 1);
    return target.evaluate(async (card, point) => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      return card.contains(document.elementFromPoint(point.x, point.y));
    }, { x: x + 1, y: y + 1 });
  }).toBe(true);
  await expect(target).toHaveAttribute('data-drop-target', 'true');
  // Release while the native drag still has the verified target. A full-page
  // capture can resize or scroll Chrome's viewport before the physical mouseup.
  await page.mouse.up();
  game = dispatch(game, { type: 'MOVE_DIE', source: { area: 'roster', index: 0 }, destination: { area: 'storage', index: 0 },
    expectedSourceDieId: 0, expectedDestinationDieId: null }).state;
  await expect(page.getByTestId('collection-slot-roster-0').getByRole('button', { name: /Roster 1, empty/ })).toBeVisible();
  await expect(page.getByTestId('collection-slot-storage-0')).toHaveAttribute('data-die-id', '0');
  await page.screenshot({ path: test.info().outputPath('collection-drag-result.png'), fullPage: true });
  const oldOfferIds = game.shop!.offers.map(offer => offer.id);
  await page.getByRole('button', { name: 'Refresh Dice offers for 3 Gold', exact: true }).click();
  game = dispatch(game, { type: 'REROLL_OFFERS' }).state;
  await expect(page.getByTestId('stat-gold').getByText(String(game.gold), { exact: true })).toBeVisible();
  await expect(page.locator('.dice-offer')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Refresh Dice offers for 6 Gold', exact: true })).toBeVisible();
  expect(game.shop!.offers.map(offer => offer.id)).not.toEqual(oldOfferIds);
});

test('Vintage collectible details expose its authoritative appreciation and sell value', async ({ page }) => {
  let game = await reachShop(page, findShopSeed('vintage'));
  game.gold = 100;
  await installRunState(page, game);
  await matchBoard(page, game);
  const offer = game.shop!.offers.find(item => item.dieType === 'vintage')!;
  const card = page.getByTestId(`dice-offer-${offer.id}`);
  await expect(card).toContainText('15G');
  await card.getByRole('button', { name: /buy/i }).click();
  game = dispatch(game, { type: 'BUY_DIE', offerId: offer.id }).state;
  const vintageId = game.diceInventory.storage[0]!;
  effectOf(game.diceInventory.instances[vintageId], 'vintage')!.persistent.vintageAppreciation = 7;
  await installRunState(page, game);
  await matchBoard(page, game);
  const slot = page.getByTestId('collection-slot-storage-0');
  await expect(slot).toContainText('Sell 12G');
  await slot.getByRole('button', { name: 'INFO' }).click();
  const details = page.getByRole('dialog', { name: 'DIE DETAILS' });
  await expect(details).toContainText(/Appreciation:\s*\+7G/);
  await expect(details).toContainText('Current sell value: 12G');
});

test('mobile Dice offers keep long names and Legendary rarity inside the card', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const game = await reachShop(page, findShopSeed('conjoined'));
  const offer = game.shop!.offers.find(item => item.dieType === 'conjoined')!;
  const card = page.getByTestId(`dice-offer-${offer.id}`);
  await expect(card.getByText('Conjoined', { exact: true })).toBeVisible();
  await expect(card).toContainText('Legendary');
  await expect(card).toContainText('40G');
  expect(await card.evaluate(element => {
    const cardRect = element.getBoundingClientRect();
    const identity = element.querySelector('.dice-offer-name')!.getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth
      && identity.left >= cardRect.left - 1 && identity.right <= cardRect.right + 1;
  })).toBe(true);
});

test('same-type collection interaction always swaps without implicit Fusion', async ({ page }) => {
  const game = await reachShop(page, findShopSeed());
  game.diceInventory.instances[0].effects = [createDieEffect(0, 'bonus', 2)];
  game.diceInventory.instances[1].effects = [createDieEffect(1, 'bonus', 1)];
  await installRunState(page, game);
  await enterRun(page);
  await expect(page.getByTestId('stat-gold').getByText(String(game.gold), { exact: true })).toBeVisible();

  const first = page.getByTestId('collection-slot-roster-0');
  const second = page.getByTestId('collection-slot-roster-1');
  await first.locator('.collection-slot-main').click();
  await second.locator('.collection-slot-main').click();
  await expect(page.getByRole('dialog', { name: /FUSE/i })).toHaveCount(0);
  await expect(first).toHaveAttribute('data-die-id', '1');
  await expect(second).toHaveAttribute('data-die-id', '0');
});

test('ambiguous physical dice can be changed and filtering never ends the run', async ({ page }) => {
  let seed = '';
  let game: GameState | undefined;
  for (let i = 0; i < 3000; i++) {
    const candidate = newRun(`subset-${i}`).state;
    if (handOptions(candidate.dice, []).find(option => option.id === 'threeKind')?.combinations.length === 4) { seed = candidate.seed; game = candidate; break; }
  }
  expect(game).toBeDefined();
  await page.goto(`/?seed=${seed}&speed=instant`);
  await ready(page);
  await page.screenshot({ path: test.info().outputPath('round-desktop.png'), fullPage: true });
  const option = handOptions(game!.dice, []).find(item => item.id === 'threeKind')!;
  await page.getByRole('button', { name: /^Three of a Kind / }).click();
  const removed = option.combinations[0][0];
  const replacement = option.combinations[3].find(id => !option.combinations[0].includes(id))!;
  await page.getByRole('button', { name: new RegExp(`^Die ${removed + 1},`) }).click();
  await expect(page.getByTestId('play-action')).toBeDisabled();
  await page.getByRole('button', { name: new RegExp(`^Die ${replacement + 1},`) }).click();
  await expect(page.getByTestId('play-action')).toBeDisabled();
  await page.getByRole('button', { name: /^Three of a Kind / }).click();
  await expect(page.getByTestId('play-action')).toBeEnabled();
  const dieIds = option.combinations[0].filter(id => id !== removed).concat(replacement);
  await clickSelectedPlay(page);
  game = dispatch(game!, { type: 'PLAY', hand: 'threeKind', dieIds }).state;
  await matchBoard(page, game);
  if (game.phase === 'round') {
    for (const die of game.dice) await page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},`) }).click();
    await expect(page.getByRole('heading', { name: 'Run Over' })).toHaveCount(0);
    for (const die of game.dice) {
      const button = page.getByRole('button', { name: new RegExp(`^${dieUiLabel(game.dice, die)},`) });
      if (await button.getAttribute('aria-pressed') === 'true') await button.click();
    }
  }
});

for (const direction of ['hand-first', 'dice-first'] as const) {
  test(`left subset ${direction}: reroll one duplicate and preserve the straight structure`, async ({ page }) => {
    const { game, matches: [preserved, played], next } = nearStraightRun();
    await page.goto(`/?seed=${game.seed}&speed=instant`);
    await matchBoard(page, game);
    const fours = page.getByRole('button', { name: /^Fours / });
    const preservedDie = page.getByRole('button', { name: new RegExp(`^Die ${preserved + 1},`) });
    const playedDie = page.getByRole('button', { name: new RegExp(`^Die ${played + 1},`) });
    if (direction === 'hand-first') {
      await fours.click();
      await expect(preservedDie).toHaveAttribute('aria-pressed', 'true');
      await expect(playedDie).toHaveAttribute('aria-pressed', 'true');
      await preservedDie.click();
    } else {
      await playedDie.click();
      await expect(fours).toBeEnabled();
    }
    await expect(preservedDie).toHaveAttribute('aria-pressed', 'false');
    await expect(playedDie).toHaveAttribute('aria-pressed', 'true');
    await expect(fours).toHaveAttribute('aria-pressed', 'true');
    await expect(fours).toHaveAccessibleName(/^Fours .*×1 Mult/);
    await expect(page.getByTestId('play-action').locator('.play-equation')).toHaveText('4 PIPS × 1 MULT = 4');
    await expect(page.getByTestId('play-action')).toBeEnabled();
    await matchBoard(page, game); // Selection alone never scores or rolls.
    await page.getByTestId('play-action').click();
    await matchBoard(page, next.state);
    expect(next.state.score).toBe(4n);
    expect(next.state.dice[preserved].value).toBe(4);
    expect(next.state.dice[played].value).toBe(3);
    expect(next.events.filter(event => event.type === 'DIE_ROLLED').map(event => event.dieIds)).toEqual([[played]]);
    await expect(fours).toBeDisabled();
    await expect(page.getByRole('button', { name: /^Small Straight / })).toBeEnabled();
    // Even under a one-die selection filter, the consumed category remains visible.
    await preservedDie.click();
    await expect(fours).toBeVisible();
    await expect(fours).toBeDisabled();
    await expect(page.getByTestId('play-action')).toBeDisabled();
  });
}

test('sequenced event playback and skipping produce the same outcome as instant playback', async ({ page }) => {
  const game = newRun('playback').state;
  await page.goto('/?seed=playback&speed=sequenced');
  await enterRun(page);
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await matchBoard(page, game);
  const choice = bestHand(game);
  const expected = dispatch(game, { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds });
  await page.getByRole('button', { name: new RegExp(`^${HANDS[choice.hand].name} `) }).click();
  await clickSelectedPlay(page);
  await expect(page.getByRole('button', { name: 'Skip playback' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip playback' }).click();
  const finalized = expected.events.find(event => event.type === 'HAND_SCORE_FINALIZED')!;
  await expect(page.getByTestId('hand-final-score')).toContainText(String(finalized.amount));
  await matchBoard(page, expected.state);
});

test('a seedless first visit generates a random seed and then resumes it', async ({ page }) => {
  await page.goto('/?speed=instant');
  await ready(page);
  const firstSeed = (await readRunState(page))!.seed;
  expect(firstSeed).toMatch(/^roll-[a-z0-9]+-[a-z0-9]+$/);
  expect(firstSeed).not.toBe('roll-call');

  await page.reload();
  await ready(page);
  const resumedSeed = (await readRunState(page))!.seed;
  expect(resumedSeed).toBe(firstSeed);
});

test('settled progress resumes across reloads and return visits with seed-aware precedence', async ({ page }) => {
  await page.addInitScript(()=>localStorage.setItem('roll-call:tips-enabled','false'));
  const seed = 'resume-browser';
  let game = newRun(seed, undefined, { rulesRevision: 30 }).state;
  await page.goto(`/?seed=${seed}&speed=sequenced`);
  await page.locator('main').waitFor();
  await enterRun(page);
  await page.getByTestId('play-action').waitFor({timeout:18000});
  const choice = bestHand(game);
  await page.getByRole('button', { name: new RegExp(`^${HANDS[choice.hand].name} `) }).click();
  await clickSelectedPlay(page);
  game = dispatch(game, { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds }).state;
  await expect(page.getByRole('button', { name: 'Skip playback' })).toBeVisible();
  await expect(page.getByTestId('round-score-progress')).toHaveText(`0 / ${game.target}`);

  await page.reload();
  await page.locator('main').waitFor();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0);
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  await matchBoard(page, game);

  await page.goto('about:blank');
  await page.goto('/?speed=instant');
  await matchBoard(page, game);

  await page.goto(`/?seed=${seed}&speed=instant`);
  await matchBoard(page, game);

  const different = newRun('different-browser-run', undefined, { rulesRevision: 30 }).state;
  await page.goto('/?seed=different-browser-run&speed=instant');
  await enterRun(page);
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0);
  await expect(page.getByTestId('stat-round')).toHaveText('R1');
  await page.reload();
  await page.locator('main').waitFor();
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  await matchBoard(page, different);

  await openMenuItem(page, 'Run Info');
  let runInfo = page.getByRole('dialog', { name: 'Run Info' });
  await runInfo.getByRole('tab', { name: 'Debug' }).click();
  await runInfo.getByRole('button', { name: 'New seed', exact: true }).click();
  const generatedSeed = new URL(page.url()).searchParams.get('seed');
  expect(generatedSeed).toMatch(/^roll-/);
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0);
  await expect(page.getByTestId('stat-round')).toHaveText('R1');
  await page.reload();
  await matchBoard(page, newRun(generatedSeed!, undefined, { rulesRevision: 30 }).state);

  const generated = newRun(generatedSeed!, undefined, { rulesRevision: 30 }).state;
  const generatedChoice = bestHand(generated);
  await page.getByRole('button', { name: new RegExp(`^${HANDS[generatedChoice.hand].name} `) }).click();
  await clickSelectedPlay(page);
  await matchBoard(page, dispatch(generated, { type: 'PLAY', hand: generatedChoice.hand, dieIds: generatedChoice.dieIds }).state);
  await openMenuItem(page, 'Run Info');
  runInfo = page.getByRole('dialog', { name: 'Run Info' });
  await runInfo.getByRole('tab', { name: 'Debug' }).click();
  await runInfo.getByRole('button', { name: 'Restart same seed', exact: true }).click();
  await page.reload();
  await matchBoard(page, generated);
});

test('Die Details is informational and Magic moves into the Manual Reroll flow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const game = newRun('shared-number-selector-browser').state;
  rosterDice(game)[0].effects = [
    createDieEffect(rosterDice(game)[0].id, 'weighted'),
    createDieEffect(rosterDice(game)[0].id, 'jumpingBean'),
    createDieEffect(rosterDice(game)[0].id, 'magic'),
  ];
  syncActiveDiceProjection(game);
  game.dieRoundState = resetDieRoundState(rosterDice(game));
  await installRunState(page, game);
  await matchBoard(page, game);
  const bean = page.getByTestId('flame-die-0');
  await bean.getByRole('button', { name: /View details for Weighted.*Jumping Bean.*Magic/ }).click();
  const details = page.getByTestId('die-details-modal');
  await expect(details.locator('.die-number-selector')).toHaveCount(0);
  await expect(details.locator('.die-details-actions')).toHaveCount(0);
  const faces = details.getByRole('group', { name: 'Die faces' });
  await expect(faces.getByRole('button')).toHaveCount(6);
  await faces.getByRole('button', { name: /Face 1, rank 1/ }).hover();
  const faceTip = page.getByRole('tooltip');
  await expect(faceTip).toContainText('Jumping Bean face');
  await expect(faceTip).toContainText('Weighted 10.0%');
  await faces.getByRole('button', { name: /Face 6, rank 6/ }).focus();
  await expect(faceTip).toContainText('Weighted 23.3%');
  await page.keyboard.press('Escape');
  await expect(faceTip).toHaveCount(0);
  await expect(details).toContainText('Automatic lowest rank');
  await expect(details).toContainText('Manual Reroll');
  expect(await details.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await details.getByRole('button', { name: 'Close', exact: true }).click();
  await bean.locator('.die').click();
  await page.getByTestId('manual-reroll').click();
  const magic = page.getByRole('dialog', { name: /Magic/ });
  await expect(magic).toBeVisible();
  await magic.getByRole('button', { name: 'Force die 1 to 5' }).click();
  await expect(magic.getByRole('button', { name: 'Force die 1 to 5' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: test.info().outputPath('magic-manual-reroll-mobile.png'), fullPage: true });
  await magic.getByRole('button', { name: 'ROLL DICE!', exact: true }).click();
  await expect(magic).toHaveCount(0);
});

test('active mobile gameplay stays inside the viewport with a two-column scorecard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?speed=instant');
  await ready(page);
  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 667 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    const measurements = await page.evaluate(() => {
      const left = document.querySelector<HTMLElement>('#scorecard-left')!.closest<HTMLElement>('.scorecard-section')!.getBoundingClientRect();
      const right = document.querySelector<HTMLElement>('#scorecard-right')!.closest<HTMLElement>('.scorecard-section')!.getBoundingClientRect();
      const rows = [...document.querySelectorAll<HTMLElement>('[data-testid^="scorecard-row-"]')].map(row => row.getBoundingClientRect());
      const dock = document.querySelector<HTMLElement>('[data-testid="dice-dock"]')!.getBoundingClientRect();
      const actionRow = document.querySelector<HTMLElement>('[data-testid="run-action-row"]')!.getBoundingClientRect();
      const reroll = document.querySelector<HTMLElement>('.reroll-action')!.getBoundingClientRect();
      const play = document.querySelector<HTMLElement>('.play-action')!.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        left: { x: left.x, width: left.width },
        right: { x: right.x, width: right.width },
        rowsInside: rows.every(row => row.left >= 0 && row.right <= window.innerWidth && row.top >= 0 && row.bottom <= window.innerHeight),
        dockBottom: dock.bottom,
        actionRow: { top: actionRow.top, right: actionRow.right, bottom: actionRow.bottom },
        actions: { rerollX: reroll.x, rerollWidth: reroll.width, playX: play.x, playWidth: play.width },
      };
    });
    expect(measurements.scrollWidth).toBeLessThanOrEqual(measurements.innerWidth);
    expect(measurements.scrollHeight).toBeLessThanOrEqual(measurements.innerHeight);
    expect(measurements.right.x).toBeGreaterThan(measurements.left.x + measurements.left.width - 1);
    expect(Math.abs(measurements.left.width - measurements.right.width)).toBeLessThan(1);
    expect(measurements.rowsInside).toBe(true);
    expect(measurements.dockBottom).toBeLessThanOrEqual(measurements.actionRow.top + 1);
    expect(measurements.actionRow.bottom).toBeLessThanOrEqual(measurements.innerHeight);
    expect(measurements.actions.rerollX).toBeLessThan(measurements.actions.playX);
    expect(measurements.actionRow.right - (measurements.actions.playX + measurements.actions.playWidth)).toBeLessThan(12);
    await expect(page.locator('.selection-preview')).toBeHidden();
    await expect(page.locator('[data-testid^="scorecard-row-"]')).toHaveCount(14);
    await expect(page.getByRole('button', { name: /^Die 5,/ })).toBeInViewport();
    await expect(page.getByTestId('play-action')).toBeInViewport();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: test.info().outputPath('round-narrow.png'), fullPage: true });
});
