import { equipReview } from './pressureReview';
import { cartelFixture } from './cartelFixture';
import { placeFlameInstance } from '../game/flames';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { createDieEffect } from '../game/specialDice';
import { newRun, dispatch } from '../game/engine';
import { Resolver } from '../game/effects';
import { KINGDOMS, kingdomForChapter, type KingdomId } from '../game/kingdoms';
import { ensureChapterPlan } from '../game/chapters';
import { initialProgression } from '../game/npcProgression';
import { emptyQuestJournal, currentQuest, questCommand } from '../game/quests';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { grantItem } from '../game/items';
import { guardianLaunch } from './king';
import type { Volunteer } from '../game/intervention';
import { lessonAction, readyTrial } from './characters/questFixtures';
import type { HandId } from '../game/types';

export function guardCamp(
  id: KingdomId,
  index = 0,
  ally?: Volunteer,
  chapter: number = KINGDOMS[id].chapter,
  exactSeed?: string,
  rulesRevision: 19 | 23 | 30 | 31 | 32 | 33 | 34 = 19,
) {
  for (let n = 0; n < (exactSeed ? 1 : 5000); n++) {
    const seed = exactSeed ?? ('guard-' + index + '-' + n);
    if (kingdomForChapter(seed, chapter) !== id) continue;
    const s = newRun(seed, undefined, { rulesRevision }).state;
    s.round = chapter * 6 - 1;
    ensureChapterPlan(s, chapter);
    s.quests = emptyQuestJournal();
    if (ally) s.quests.favor[ally === 'Hunter' ? 'hunter' : 'pilgrim'] = 3;
    s.npcProgression = initialProgression(chapter, s.quests.favor);
    new Resolver(s).openShop();
    unlockFixtureShop(s);
    if (s.shop?.encounterIntro) s.shop.encounterIntro.acknowledged = true;
    if (ally && guardianLaunch(s).offer.intervention?.selected !== ally) continue;
    return s;
  }
  throw Error('No matching Guardian fixture');
}
export function reviewCamp(p: URLSearchParams) {
  const street = p.get('street');
  if (street === 'police' || street === 'failed' || street === 'debt') {
    const state = cartelFixture(street);
    if (street === 'debt') return state;
    return dispatch(state, {type:'POLICE', choice:street==='failed'?'run':'attack',token:state.routing!.gate!.token}).state;
  }
  const key = p.get('kingdom') as KingdomId;
  const id = Object.hasOwn(KINGDOMS,key) ? key : 'clockwork';
  const chapter = Number(p.get('chapter'));
  const ch = Number.isInteger(chapter) && chapter >= KINGDOMS[id].chapter && chapter <= 250 ? chapter : KINGDOMS[id].chapter;
  const seed = p.get('seed');
  const index = Number(p.get('index')) || 0;
  const a = p.get('ally');
  const s = p.has('lesson')
    ? taughtCamp()
    : guardCamp(
        id, index, a === 'Hunter' || a === 'Wanderer' ? a : undefined, ch, seed || undefined,
      );
  if (p.has('signature') || p.has('build') || p.has('zone') || p.get('model') === 'G')
    equipReview(s, Math.ceil((s.round+1)/6), p.get('build') || 'starter');
  if (p.has('sustained') && !p.has('lesson')) {
    s.rulesRevision = 23;
    s.lives = p.has('healthy') ? 2 : 1;
    if (p.has('punch')) s.shop!.diePurchased = true;
    placeFlameInstance(s, p.has('punch') ? 'punchCard' : 'epinephrine', p.has('half') ? 50 : 100);
    unlockFixtureShop(s);
    if (p.has('free')) {
      const die = rosterDice(s)[0];
      die.effects = [createDieEffect(die.id, 'freePlay')];
      syncActiveDiceProjection(s);
    }
  }
  if (p.has('rope')) grantItem(s, 'escapeRope');
  if (p.has('silence')) s.specialOfferEffects.silence = true;
  if (p.has('silencer')) grantItem(s, 'silencer');
  return s;
}

// Short review route. Start at the preceding final Camp with a trained scorecard,
// then use the campaign registry, legal demonstrations and normal learning receipt.
export function taughtCamp() {
  let s = newRun('student-6', undefined, { rulesRevision: 19 }).state;
  s.round = 6;
  for (const h of Object.keys(s.handLevels) as HandId[]) s.handLevels[h] = 100;
  new Resolver(s).openShop();
  unlockFixtureShop(s);
  s = dispatch(s, { type: 'NEXT_CHAPTER' }).state;
  if (!currentQuest(s)?.lesson) throw Error('Teaching opportunity missing');
  for (let step = 0; step < 90; step++) {
    if (readyTrial(s)) return s;
    const q = currentQuest(s);
    const a =
      q?.stage === 'encounter'
        ? questCommand(q, 'SHOW_QUEST_OFFER')
        : q?.stage === 'offer'
          ? questCommand(q, 'ACCEPT_QUEST')
          : q?.lesson?.pending
            ? questCommand(q, 'ACK_LESSON')
            : lessonAction(s, 'lesson');
    if (!a) break;
    const r = dispatch(s, a);
    if (r.error) break;
    s = r.state;
  }
  throw Error('No completed teaching fixture');
}
