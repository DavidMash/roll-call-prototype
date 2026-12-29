import { assignmentReview } from './assignmentReview';
import { currentQuest, questCommand } from '../game/quests';
import { dispatch, normalizeGameState } from '../game/engine';
import type { Action, GameState } from '../game/types';
import { suggested } from './campaign';
import { guardianLaunch } from './king';
import { openEncounter, acknowledgeBattle } from '../game/battlePersistence';
import { TeamBattle } from '../game/teamBattle';
import { battlePlays } from '../game/battleAvailability';
import { saveLessonMove } from './alliedTrial';

export function playTeachingLoss(s: GameState, launch: ReturnType<typeof guardianLaunch>, park=false) {
  const { resolution, battle: b } = openEncounter(s, launch);
  if (!(b instanceof TeamBattle)) throw Error('missing teaching ally');
  s = resolution.state;
  for (let i = 0; i < 120 && !b.result; i++) {
    if (b.active === 'human') {
      const board = b.inspect('human').board;
      const play = battlePlays(board)[0];
      b.human(
        b.ticket(),
        b.status('human').stage === 'recovery'
          ? { type: 'DECLINE_RECOVERY' }
          : (play ?? { type: 'MANUAL_REROLL', dieIds: [board.dice[0].id] }),
      );
    } else b.step();
    if(park && b.result)return {s,b};
    s = saveLessonMove(s, b).state;
  }

  return { s, b };
}

export function visitorRetry(revision:29|30=29, showResult=false, park=false) {
  let s = assignmentReview('pilgrim', 3, 'full', revision);
  function act(a: Action) {
    const result = dispatch(s, a);
    if (result.error) throw Error(result.error);
    s = normalizeGameState(result.state);
  }
  act(questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  act(suggested(s, false));
  act({ type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  if (s.shop!.encounterIntro && !s.shop!.encounterIntro.acknowledged) act({ type: 'CONTINUE_BOSS_INTRO' });
  if (!s.shop!.exitUnlocked) act({ type: 'UNLOCK_SHOP_EXIT' });
  s.quests!.favor.hunter = 3;
  s = playTeachingLoss(s, guardianLaunch(s),park).s;
  if(park)return s;
  if (!s.battleJournal?.retry) throw Error('Expected a retry');
  if (showResult) return s;
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  return normalizeGameState(s);
}
