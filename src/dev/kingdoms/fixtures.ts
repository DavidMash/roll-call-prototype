import { RESERVE, STEP, treasuryForChapter, type TreasuryId } from '../../game/treasuries';
import { availableHandIds, handIsStructurallyImpossible } from '../../game/hands';
import { availableShopStages, dispatch, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { ensureChapterPlan } from '../../game/chapters';
import { grantItem } from '../../game/items';
import { KINGDOMS, kingdomForChapter, type KingdomId } from '../../game/kingdoms';
import { currentQuest, liveQuestRegistry, selectChapterCharacter } from '../../game/quests';
import { placeFlameInstance } from '../../game/flames';
import type { GameState, HandId } from '../../game/types';

export type KingdomScene = 'chapter' | 'map' | 'preparation' | 'trial' | 'conquest' | 'quest' | 'hexer' | 'quiet' | 'rewind' | 'treasury' | 'treasury-preparation' | 'treasury-payout' | 'treasury-hunt';

export type TreasuryPreset = 'fresh' | 'low' | 'maximum' | 'retry';

function stageTreasury(state: GameState, preset: TreasuryPreset) {
  const t = state.treasury;
  if (!t || preset === 'fresh') return;
  if (preset === 'retry') {
    state.consumed = availableHandIds(state);
    return;
  }
  const maximum = preset === 'maximum';
  t.bonus = maximum ? RESERVE : 0;
  switch (t.id) {
    case 'vault':
      t.progress = (RESERVE - t.bonus) / STEP;
      state.manualRerollsRemaining += t.progress;
      break;
    case 'tax': t.progress = (RESERVE - t.bonus) / STEP; break;
    case 'bank':
      t.bankPackage = 'lab-previous-play';
      t.bankScore = maximum ? state.target : 1n;
      if (state.boss?.type === 'quickdraw') state.boss.rightShotUsed = true;
      break;
    case 'mine': t.progress = maximum ? 10 : 0; break;
    case 'archive': t.rewarded = maximum ? t.eligible.slice(0, RESERVE / STEP) : []; t.bonus = t.rewarded.length * STEP; break;
    case 'foundry':
      t.rewarded = maximum ? availableHandIds(state).filter(hand => !handIsStructurallyImpossible(hand,state.dice.length)) : [];
      t.bonus = t.rewarded.length;
      break;
  }
}

export function kingdomFixture(id: KingdomId, scene: KingdomScene, developed: boolean, treasury?: TreasuryId,
  preset: TreasuryPreset = 'fresh', immediate = false, pot = false, resolution = false) {
  pot = pot && treasury !== 'foundry' && scene.startsWith('treasury') && scene !== 'treasury-hunt';
  const characterScene = ['quest','hexer','quiet'].includes(scene);
  const chapter = Math.max(KINGDOMS[id].chapter, characterScene || scene === 'treasury-hunt' ? 2 : 1);
  const probe = newRun('kingdom-preview', undefined, { rulesRevision: 18 }).state;
  let seed = '';
  for (let n = 0; n < 10000; n++) {
    const candidate = 'kingdom-preview-' + n;
    if (kingdomForChapter(candidate, chapter) !== id) continue;
    if (treasury && treasuryForChapter(candidate, chapter, pot ? 24 : 23) !== treasury) continue;
    if (characterScene || scene === 'treasury-hunt') {
      const test = { ...probe, seed: candidate, quests: undefined, round: (chapter-1)*6+1 };
      const character = selectChapterCharacter(test, chapter, liveQuestRegistry(test.rulesRevision));
      if (character !== (scene === 'treasury-hunt' ? 'hunter' : scene === 'quest' ? 'caravan' : scene === 'hexer' ? 'hexer' : undefined)) continue;
    }
    seed = candidate; break;
  }
  if (!seed) throw new Error('No matching kingdom fixture seed.');
  // Transition fixtures reproduce revision 13. Balance previews use the current rules.
  const liveBalance = id === 'feudal' && ['trial','preparation','conquest'].includes(scene) || treasury === 'mint' && scene.startsWith('treasury') && scene !== 'treasury-hunt';
  const initial = newRun(seed,undefined,{rulesRevision:resolution ? 30 : pot ? 24 : immediate && scene.startsWith('treasury') ? 22 : liveBalance ? 18 : 13});
  let state = initial.state;
  if (scene === 'treasury-hunt') {
    state.round = (chapter-1)*6;
    new Resolver(state).openShop();
    unlockFixtureShop(state);
    state = dispatch(state, {type:'NEXT_CHAPTER'}).state;
    const questId = currentQuest(state)!.id;
    state = dispatch(state, {type:'SHOW_QUEST_OFFER', questId}).state;
    state = dispatch(state, {type:'ACCEPT_QUEST', questId}).state;
  }
  if (developed || scene === 'conquest' || scene === 'treasury-payout') {
    for (const hand of Object.keys(state.handLevels) as HandId[]) state.handLevels[hand] = developed ? 40 : 10;
    state.infernoMultiplier = (scene === 'conquest' || scene === 'treasury-payout') ? 10000n : 16n;
    if (developed) placeFlameInstance(state, 'sixPack', 60);
  }
  if (scene === 'chapter' && chapter === 1) return initial;
  if (characterScene) {
    state.round = (chapter-1)*6;
    new Resolver(state).openShop();
    unlockFixtureShop(state);
    return dispatch(state, {type:'NEXT_CHAPTER'});
  }
  state.round = (chapter-1)*6 + (scene==='treasury' || scene==='treasury-hunt' || scene==='treasury-payout' ? 3 : scene==='treasury-preparation' ? 2 : scene==='trial' || scene==='conquest' ? 6 : scene==='preparation' || scene==='rewind' ? 5 : 1);
  const engine = new Resolver(state);
  if (scene==='treasury-preparation' || scene==='preparation' || scene==='rewind') {
    ensureChapterPlan(state, chapter);
    engine.openShop();
    if (immediate && state.shop?.encounterIntro && !state.shop.encounterIntro.acknowledged)
      return dispatch(state,{type:'CONTINUE_BOSS_INTRO'});
    if (scene==='rewind') grantItem(state, 'timeMachine');
    return {state,events:engine.events};
  }
  if (scene==='chapter') state.presentedChapters = state.presentedChapters.filter(c=>c!==chapter);
  if (scene === 'treasury' || scene === 'treasury-hunt' || scene === 'treasury-payout') {
    if (developed) { state.infernoRewards.unlockedHands.push('twoPair'); state.handLevels.twoPair = 5; }
    grantItem(state, 'timeMachine');
    state.chapterLifecycle[chapter] = { specialOfferConsumed: false, precedingHands: { [(chapter-1)*6+1]: ['ones','pair'] } };
    grantItem(state, 'silencer');
  }
  engine.startRound();
  if (pot && state.treasury) {
    const t = state.treasury;
    if (preset === 'maximum' || preset === 'low') {
      t.bonus = preset === 'maximum' ? t.id === 'archive' ? 20 : 25 : 10;
      if (t.id === 'archive') t.rewarded = t.eligible.slice(0,t.bonus/5);
      if (t.id === 'mint' && t.bonus === 25) delete t.targetId;
      if (t.id === 'bank') t.bankPackage = 'fixture';
    }
    if (preset === 'retry') {
      state.manualRerollsRemaining = 0;
      state.consumed = availableHandIds(state);
      state.target = 1000000n;
    }
  } else stageTreasury(state,preset);
  return {state,events:engine.events};
}
export function unlockFixtureShop(state: GameState) {
  if (!state.shop) return;
  state.shop.stage = availableShopStages(state).at(-1)!;
  state.shop.exitUnlocked = true;
}
