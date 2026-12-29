import { dispatch, newRun, availableShopStages } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { grantItem } from '../../game/items';
import { currentQuest, questCommand } from '../../game/quests';
import type { GameState, Action } from '../../game/types';
import { fixtureRegistry, questFixture, lessonAction, readyTrial } from '../characters/questFixtures';

export function lessonCamp(graduate = false) {
  const f = graduate ? 'lessonGraduate' : 'lesson';
  const s = questFixture(f).state;
  grantItem(s, 'timeMachine');
  let state = s;
  let action: Action | undefined = { type: 'NEXT_CHAPTER' };
  for (let n = 0; n < 100 && action; n++) {
    const r = dispatch(state, action, undefined, { questRegistry: fixtureRegistry(f) });
    if (r.error) throw Error(r.error);
    state = r.state;
    if (readyTrial(state)) return state;
    const q = currentQuest(state)!;
    action = q.lesson?.pending
      ? questCommand(q, 'ACK_LESSON')
      : q.stage === 'encounter'
        ? questCommand(q, 'SHOW_QUEST_OFFER')
        : q.stage === 'offer'
          ? questCommand(q, 'ACCEPT_QUEST')
          : lessonAction(state, f);
  }
  throw Error('Lesson did not reach Camp');
}

export function rewindCamp() {
  const s = newRun('chapter-rewind', undefined, { rulesRevision: 23 }).state;
  s.gold += 100;
  grantItem(s, 'timeMachine');
  new Resolver(s).openShop();
  return s;
}

// Fast-forward the Trial only in the review lab. Use the normal visit gate.
export function reviewVisit(s: GameState) {
  s.round = 6;
  const r = new Resolver(s);
  r.startRound();
  if (s.boss?.type === 'warden' && s.boss.startingDieId === null) r.unlockWardenDie(s.dice.find((d) => d.owner === 'player')!.id);
  s.score = s.target;
  r.evaluate();
  r.continueRoundSummary();
  s.shop!.stage = availableShopStages(s).at(-1)!;
  s.shop!.exitUnlocked = true;
  return dispatch(s, { type: 'NEXT_CHAPTER' }).state;
}
