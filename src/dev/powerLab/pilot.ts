import type {BattleAction, CompetitiveBattle} from '../../game/battle';
import type {TeamBattle} from '../../game/teamBattle';
import { battlePlays, recoveryRoll } from '../../game/battleAvailability';
import { canonicalPlayPreview } from '../../game/playPreview';
export function pilot(b: CompetitiveBattle | TeamBattle): BattleAction {
  const board = b.inspect('human').board;
  if (board.boss?.type === 'warden' && board.boss.startingDieId === null)
    return { type: 'UNLOCK_WARDEN_DIE', dieId: board.boss.encounterDieIds[0] };
  if (b.status('human').stage === 'recovery') return { type: 'DECLINE_RECOVERY' };
  let best: BattleAction | undefined,
    value = -1n;
  for (const p of battlePlays(board)) {
    const v = canonicalPlayPreview(board, p.hand, p.dieIds, 0, p.qualificationClaims).score;
    if (v > value) {
      value = v;
      best = p;
    }
  }
  const ids: number[] = [];
  if (!best) recoveryRoll(board, (i) => ids.push(i));
  return best ?? { type: 'MANUAL_REROLL', dieIds: ids };
}
