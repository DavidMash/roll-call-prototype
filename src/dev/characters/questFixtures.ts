import { activeEncounterDice, unavailableEncounterHands } from '../../game/bosses';
import { ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { execute, availableShopStages, dispatch, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { chunkForResolution } from '../../game/ledger';
import { handOptions } from '../../game/hands';
import { itemRewardScope } from '../../game/itemRewards';
import { currentQuest, emptyQuestJournal, encounterChance, questRandom, type QuestBehavior, type QuestRegistry } from '../../game/quests';
import { handScore } from '../../game/scoring';
import type { Action, GameState, HandId } from '../../game/types';

import { isItemSaleFixture, itemSaleFixtures, itemSaleStart } from './itemSaleFixtures';
import { hunterFixtures, hunterStart, isHunterFixture, hunterPlay } from './hunterFixtures';
import { collectorFixtures, collectorStart, isCollectorFixture } from './collectorStart';
import { liveQuestRegistry } from '../../game/quests';
import { caravanFixtures, caravanStart, isCaravanFixture } from './caravanStart';
import { caravanBehavior } from '../../game/caravan';
import { cargoFixture, cargoFixtures, type CargoFixture } from './cargoFixtures';
import { hexerChapters, hexerChapterStart, isHexerChapter } from './hexerChapterFixtures';
import {grantItem} from '../../game/items';
import {teacher} from '../../game/teaching';
import {initialProgression} from '../../game/npcProgression';
import {FINAL_RIGHT_HAND_ORDER} from '../../game/hands';
import {legalHandCombinations} from '../../game/selection';
export const fixtures = {
  lessonRope:'Wanderer · Escape Rope',lessonPressure:'Wanderer · Police pressure',lessonActive:'Wanderer · Active Round',lesson:'Wanderer · Pair',lessonLate:'Wanderer · Last Camp',lessonFail:'Wanderer · Missed lesson',lessonGraduate:'Wanderer · Graduation',lessonNext:'Wanderer · Returning student',lessonAbsent:'Wanderer · No lesson',
  ...hexerChapters,
  ...hunterFixtures, ...cargoFixtures, ...caravanFixtures, ...collectorFixtures, ...itemSaleFixtures,
  standard: 'Standard delivery', highRisk: 'High Risk delivery', favored: 'Favored delivery',
  favoredRisk: 'Favored High Risk delivery', incomplete: 'Incomplete delivery', failed: 'Failed objective',
  mandatory: 'Mandatory encounter', automatic: 'Automatic settlement',
} as const;
export type Fixture = keyof typeof fixtures;
export function fixtureRegistry(fixture: Fixture): QuestRegistry {
  if(fixture.startsWith('lesson'))return {pilgrim:teacher};
  if (isHexerChapter(fixture) || isHunterFixture(fixture) || isCollectorFixture(fixture)) return liveQuestRegistry(11);
  if (isCaravanFixture(fixture)) return {caravan:caravanBehavior};
  const mandatory = fixture === 'mandatory';
  const inventoryBacked = Object.hasOwn(cargoFixtures, fixture);
  const behavior: QuestBehavior = {
    // Older lab contracts deliberately simulate their objectives without physical Cargo.
    measure: inventoryBacked ? undefined : (_state, q) => q.progress,
    generate: (_state, rng) => {
      const count = 1 + Math.floor(rng.parameters.next() * 2);
      return { terms: { objective: mandatory ? 'Complete a contract inspection.' : 'Deliver the requested Cargo by Chapter’s end.',
        requirements: mandatory ? [{ id: 'inspection', label: 'Inspection', required: 1 }] : [
          { id: 'live', label: 'Live Cargo', required: count }, { id: 'heavy', label: 'Heavy Cargo', required: 2 },
          { id: 'fragile', label: 'Fragile Cargo', required: 1 }],
        expectedGold: 35, highRisk: fixture === 'highRisk' || fixture === 'favoredRisk' || fixture === 'failed',
        failureConditions: ['Meet every requirement by Chapter’s end.'], settlementMode: fixture === 'automatic' ? 'automatic' : 'confirm',
        settlementDialogue: mandatory ? ['The inspection is over.'] : ['We meet again, traveler.', 'Shall we settle our delivery?'], }, progress: mandatory ? { inspection: 0 } as Record<string, number> : { live: count, heavy: 1, fragile: 1 } };
    },
    observe: (_state, q, event) => {
      if (inventoryBacked || event !== 'roundCleared') return;
      if (fixture === 'failed') q.failure = 'The sample inspection failed.';
      else if (fixture !== 'incomplete') for (const r of q.terms.requirements) q.progress[r.id] = r.required;
    },
    compensation: (_state, _q, success) => success ? 35 : 12,
  };
  return mandatory ? { cartel: behavior } : { caravan: behavior };
}

// A reproducible late-Shop starting snapshot. All operations after this setup are ordinary journaled commands.
export function questFixture(fixture: Fixture) {
  if (isHexerChapter(fixture)) return hexerChapterStart(fixture);
  if (isHunterFixture(fixture)) return hunterStart(fixture);
  if (isItemSaleFixture(fixture)) return itemSaleStart(fixture);
  if (isCollectorFixture(fixture)) return collectorStart(fixture);
  if (isCaravanFixture(fixture)) return caravanStart(fixture);
  if (Object.hasOwn(cargoFixtures, fixture)) return cargoFixture(fixture as CargoFixture);
  const teaching=fixture.startsWith('lesson');
  const chapter=fixture==='lessonNext'?20:fixture==='lessonGraduate'?70:fixture === 'mandatory' ? 5 : 2;
  let n = 0;
  const hits = (seed: string, ch: number) => questRandom(seed, ch, 'opportunity').next() < encounterChance(ch);
  if(teaching)n=chapter===70?1:chapter===20?0:7;
  else while (![chapter, chapter + 1, chapter + 2].every(ch => hits('quest-study-' + n, ch))) n++;
  const initial = teaching?newRun('teaching-'+n, undefined, { rulesRevision: 18 }):newRun('quest-study-' + n, undefined, { rulesRevision: 4 });
  const s = initial.state;
  s.round = (chapter - 1) * ROUNDS_PER_CHAPTER;
  for (const hand of Object.keys(s.handLevels) as HandId[]) s.handLevels[hand] = 10000;
  if(teaching){
    s.npcProgression=initialProgression(chapter-1);
    if(fixture==='lessonGraduate'||fixture==='lessonNext'||fixture==='lessonAbsent'){
      const known=fixture==='lessonGraduate'?FINAL_RIGHT_HAND_ORDER.filter(h=>h!=='pair'):['pair'];
      s.npcProgression.education=Object.fromEntries(known.map(h=>[h,{level:Math.floor(s.npcProgression.characters.Wanderer.quarters/4),baseline:3,chapter:chapter-1}]));
    }
    s.infernoMultiplier=fixture==='lessonActive'?1n:10n**60n;
    s.handLevels.pair=9;
    if(fixture==='lessonRope')grantItem(s,'escapeRope');
  }
  if (fixture === 'favored' || fixture === 'favoredRisk') {
    s.quests = emptyQuestJournal();
    s.quests.favor.caravan = 2;
  }
  new Resolver(s).openShop();
  s.shop!.stage = availableShopStages(s).at(-1)!;
  s.shop!.exitUnlocked = true;
  return { ...initial, ledgerChunk: chunkForResolution(s, null, null, 0) };
}

export function fixtureAction(s: GameState): Action | undefined {
  const hunt = currentQuest(s);
  if (hunt?.hunt?.pendingRound !== undefined) return;
  switch (s.phase) {
    case 'infernoVisit': {
      const visit=s.infernoVisit!;
      if (visit.stage==='intro'||visit.stage==='invest'||visit.stage==='closing') return {type:'ADVANCE_INFERNO_VISIT',chapter:visit.chapter,stage:visit.stage,infernoActionId:s.nextActionId};
      return;
    }
    case 'merchant': return { type:'MERCHANT', chapter:s.merchant!.chapter, generation:s.merchant!.generation,
      expectedActionId:s.nextActionId, decision:{kind:'leave'} };
    case 'round': {
      if (s.boss?.type === 'warden' && s.boss.startingDieId === null)
        return { type: 'UNLOCK_WARDEN_DIE', dieId: s.dice.find(d => d.owner === 'player')!.id };
      if (hunt?.hunt && s.prey && !s.prey.captured) {
        const capture = hunterPlay(s);
        if (capture) return capture;
      }
      const dice = activeEncounterDice(s);
      const caller = s.boss?.type === 'caller' && !s.boss.satisfied ? s.boss.calledHand : null;
      const options = handOptions(dice, unavailableEncounterHands(s)).filter(h => !h.consumed)
        .flatMap(h => h.combinations.map(dieIds => ({ hand: h.id, dieIds, score: handScore(dice, h.id, dieIds, s.handLevels[h.id]).score })));
      options.sort((a,b) => Number(b.hand === caller) - Number(a.hand === caller) || (a.score > b.score ? -1 : a.score < b.score ? 1 : 0));
      return options[0] ? { type: 'PLAY', hand: options[0].hand, dieIds: options[0].dieIds } : { type: 'MANUAL_REROLL', dieIds: [dice[0].id] };
    }
    case 'roundSummary': return { type: 'CONTINUE_ROUND_SUMMARY' };
    case 'infernoMeter': return { type: 'CONTINUE_INFERNO_METER' };
    case 'inferno': return s.infernoEvaluation?.success && !s.infernoEvaluation.engulfed ? { type: 'NOT_YET' } : { type: 'CONTINUE_INFERNO_EVALUATION' };
    case 'hexer': return { type: 'CONTINUE_HEXER_ENCOUNTER', encounterId: s.hexer.pendingEncounter?.id };
    case 'flameSelection': return { type: 'SKIP_FLAME_SELECTION' };
    case 'specialOffer': return { type: 'SKIP_SPECIAL_OFFER', scope: itemRewardScope(s.specialOffer!) };
    case 'shop': {
      if (s.shop?.encounterIntro && !s.shop.encounterIntro.acknowledged) return { type: 'CONTINUE_BOSS_INTRO' };
      if (s.shop?.exitUnlocked === false) return { type: 'UNLOCK_SHOP_EXIT' };
      const stage = availableShopStages(s).at(-1)!;
      if (s.shop?.stage !== stage) return { type: 'SET_SHOP_STAGE', stage };
      return { type: s.bust ? 'RETRY_ROUND' : s.shop?.kind === 'post_boss' ? 'NEXT_CHAPTER' : 'NEXT_ROUND' };
    }
  }
}

export function advanceFixture(initial: GameState, fixture: Fixture, destination: 'shop' | 'settlement' | 'chapter') {
  const steps = [];
  let s = initial;
  for (let i = 0; i < 240; i++) {
    const action = fixture.startsWith('lesson')?lessonAction(s,fixture):fixtureAction(s);
    if (!action) throw new Error('No fixture action available from ' + s.phase);
    const step = dispatch(s, s.infernoVisit ? {...action, infernoActionId:s.nextActionId} : action, undefined, { questRegistry: fixtureRegistry(fixture) });
    if (step.error || step.state.phase === 'error') throw new Error(step.error ?? step.state.stats.resolutionError ?? 'Fixture failed');
    steps.push(step);
    s = step.state;
    if(fixture.startsWith('lesson')&&readyTrial(s))return steps;
    if (fixture.startsWith('lesson') && s.round%6===0 && s.phase==='round')return steps;
    if (currentQuest(s)?.hunt?.pendingRound !== undefined || s.phase === 'quest' || (destination === 'shop' && s.phase === 'shop')
      || (destination === 'chapter' && Math.ceil(s.round / ROUNDS_PER_CHAPTER) > Math.ceil(initial.round / ROUNDS_PER_CHAPTER))
      || (destination === 'settlement' && currentQuest(s)?.stage === 'rewards')) return steps;
  }
  throw new Error('Fixture exceeded the Chapter action budget.');
}

/** A real settlement ledger for transfer between devices, stopped after its first acquisition. */
export function partialQuestRewardFixture() {
  const preset = 'highRisk';
  const steps = [questFixture(preset)];
  function act(action: Action) {
    const result = dispatch(steps.at(-1)!.state, action, undefined, {questRegistry:fixtureRegistry(preset)});
    if (result.error) throw new Error(result.error);
    steps.push(result);
  }
  act({type:'NEXT_CHAPTER'});
  const questId = currentQuest(steps.at(-1)!.state)!.id;
  act({type:'SHOW_QUEST_OFFER', questId});
  act({type:'ACCEPT_QUEST', questId});
  steps.push(...advanceFixture(steps.at(-1)!.state, preset, 'settlement'));
  act({type:'SETTLE_QUEST', questId});
  const selection = steps.at(-1)!.state.specialOffer!;
  act({type:'CHOOSE_SPECIAL_OFFER', offerId:selection.offers[0].id, scope:itemRewardScope(selection)});
  return steps;
}

export function readyTrial(s:GameState){
 return s.phase==='shop' && !!currentQuest(s)?.lesson && (currentQuest(s)?.lesson?.assistance==='guaranteed'||!!s.battleJournal?.retry)
 && (s.round+Number(!s.bust))%6===0 && ['NEXT_ROUND','RETRY_ROUND'].includes(fixtureAction(s)?.type??'');
}
export function lessonAction(s:GameState,fixture:Fixture):Action|undefined{
 const q=currentQuest(s);
 if(q?.lesson&&s.phase==='round'&&s.round%6){
  const hand=q.lesson.hand;
  const target=fixture!=='lessonFail'&&(fixture!=='lessonLate'||s.round%6!==1);
  if(target&&!s.consumed.includes(hand)&&legalHandCombinations(s,hand)[0])return {type:'PLAY',hand,dieIds:legalHandCombinations(s,hand)[0]};
  if(target&&s.manualRerollsRemaining>0&&!s.consumed.includes(hand))return {type:'MANUAL_REROLL',dieIds:[activeEncounterDice(s)[0].id]};
  for(const h of ['chance','ones','twos','threes','fours','fives','sixes'] as const){
    const ids=legalHandCombinations(s,h)[0];if(ids)return {type:'PLAY',hand:h,dieIds:ids};
  }
 }
 return fixtureAction(s);
}

export function reviewAction(s:GameState,kind:'free'){
 const l=currentQuest(s)?.lesson;
 if(!l||s.phase!=='round')throw Error('No active lesson');
 return execute(s,r=>{
  if(kind==='free'){
    const ids=legalHandCombinations(s,l.hand)[0];
    if(!ids||s.round%6===0)throw Error('No legal demonstration');
    r.play(l.hand,ids,'freePlay');
    r.evaluate();
  }
 },undefined,{questRegistry:{pilgrim:teacher}});
}
