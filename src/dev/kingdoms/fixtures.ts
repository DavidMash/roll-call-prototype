import { availableShopStages, dispatch, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { ensureChapterPlan } from '../../game/chapters';
import { grantItem } from '../../game/items';
import { KINGDOMS, kingdomForChapter, type KingdomId } from '../../game/kingdoms';
import { liveQuestRegistry, selectChapterCharacter } from '../../game/quests';
import { placeFlameInstance } from '../../game/flames';
import type { GameState, HandId } from '../../game/types';

export type KingdomScene = 'chapter' | 'map' | 'preparation' | 'trial' | 'conquest' | 'quest' | 'hexer' | 'quiet' | 'rewind';

export function kingdomFixture(id: KingdomId, scene: KingdomScene, developed: boolean) {
  const characterScene = ['quest','hexer','quiet'].includes(scene);
  const chapter = Math.max(KINGDOMS[id].chapter, characterScene ? 2 : 1);
  const probe = newRun('kingdom-preview').state;
  let seed = '';
  for (let n = 0; n < 10000; n++) {
    const candidate = 'kingdom-preview-' + n;
    if (kingdomForChapter(candidate, chapter) !== id) continue;
    if (characterScene) {
      const test = { ...probe, seed: candidate, quests: undefined, round: (chapter-1)*6+1 };
      const character = selectChapterCharacter(test, chapter, liveQuestRegistry(test.rulesRevision));
      if (character !== (scene === 'quest' ? 'caravan' : scene === 'hexer' ? 'hexer' : undefined)) continue;
    }
    seed = candidate; break;
  }
  if (!seed) throw new Error('No matching kingdom fixture seed.');
  const initial = newRun(seed);
  const state = initial.state;
  if (developed || scene === 'conquest') {
    for (const hand of Object.keys(state.handLevels) as HandId[]) state.handLevels[hand] = developed ? 40 : 10;
    state.infernoMultiplier = scene === 'conquest' ? 10000n : 16n;
    if (developed) placeFlameInstance(state, 'sixPack', 60);
  }
  if (scene === 'chapter' && chapter === 1) return initial;
  if (characterScene) {
    state.round = (chapter-1)*6;
    new Resolver(state).openShop();
    unlockFixtureShop(state);
    return dispatch(state, {type:'NEXT_CHAPTER'});
  }
  state.round = (chapter-1)*6 + (scene==='trial' || scene==='conquest' ? 6 : scene==='preparation' || scene==='rewind' ? 5 : 1);
  const engine = new Resolver(state);
  if (scene==='preparation' || scene==='rewind') {
    ensureChapterPlan(state, chapter);
    engine.openShop();
    if (scene==='rewind') grantItem(state, 'timeMachine');
    return {state,events:engine.events};
  }
  if (scene==='chapter') state.presentedChapters = state.presentedChapters.filter(c=>c!==chapter);
  engine.startRound();
  return {state,events:engine.events};
}
export function unlockFixtureShop(state: GameState) {
  if (!state.shop) return;
  state.shop.stage = availableShopStages(state).at(-1)!;
  state.shop.exitUnlocked = true;
}
