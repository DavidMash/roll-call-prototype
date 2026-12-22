import { actionCost, type BattleResult, type CompetitiveBattle } from '../game/battle';
import { observationDue } from '../game/encounterDialogue';
import type { GameEvent } from '../game/types';
import { formatExactScore } from '../game/copy';

export const impactMs = 320;
export const reactionLines = {
  Hunter: ['Well played.', 'Too slow.'],
  Police: ["We'll remember this.", 'End of the road.'],
  Wanderer: ["I've still got a lot to learn.", 'Did I really win?'],
  Enforcer: ['...', 'Enough.'],
};
export type Rival = keyof typeof reactionLines;
export function remark(seed: string, name: Rival, r: BattleResult, choice: string | null = null) {
  if (r.outcome === 'escape' || choice === 'off') return null;
  return choice === 'on' || observationDue(seed, 'battle/' + name + '/' + r.outcome, r.turn)
    ? reactionLines[name][r.outcome === 'victory' ? 0 : 1]
    : null;
}
export function zoneImpact(event: GameEvent | undefined, peer: bigint, zone: bigint) {
  // Direct Item awards have no Hand tally or score flight.
  if (event?.type === 'SCORE_ADDED' && event.source === 'cherryBomb' && typeof event.amount === 'bigint') {
    const lead = event.board.score - peer;
    return lead - event.amount < zone && lead >= zone;
  }
  const a = event?.scoreAward;
  return !!a && a.before - peer < zone && a.after - peer >= zone;
}
export function compact(n: bigint) {
  const digits = String(n);
  return digits.length > 9
    ? digits[0] + '.' + digits.slice(1, 4) + 'e' + (digits.length - 1)
    : formatExactScore(n);
}
export function resultCopy(r: BattleResult) {
  if (r.stalemate) return r.stalemate.explanation;
  if (r.outcome === 'escape') return 'Escape Rope used';
  const delta = r.humanScore + (r.allyScore ?? 0n) - r.opponentScore;
  if (delta === 0n) return 'Tied scores favor you.';
  const margin = delta < 0n ? -delta : delta;
  return (
    (r.outcome === 'victory' ? 'Won' : 'Lost') +
    ' by ' +
    compact(margin) +
    (margin === 1n ? ' point' : ' points')
  );
}
export function battleDetails(
  b: CompetitiveBattle | import('../game/teamBattle').TeamBattle,
  allied = false,
) {
  const receipts = b.events;
  return (allied ? ['opponent', 'human', 'ally'] : ['opponent', 'human']).map((id) => {
    const own = receipts.filter((x) => x.participantId === id);
    const events = own.flatMap((x) => x.events);
    const awards = events.filter((e) => e.type === 'HAND_SCORE_FINALIZED');
    return {
      'Hands played': awards.length,
      'Manual rerolls': own.filter(
        (x) => x.action?.type === 'MANUAL_REROLL' || x.action?.type === 'ACTIVATE_LIGHTNING_STRIKE',
      ).length,
      'AP spent': own.reduce((n, x) => n + (x.action ? actionCost(x.action) : 0), 0),
      'Highest Hand': formatExactScore(
        awards.reduce((v, e) => (typeof e.amount === 'bigint' && e.amount > v ? e.amount : v), 0n),
      ),
      'Scorecard refreshes': events.filter((e) => e.type === 'SCORECARD_REFRESHED').length,
    };
  });
}
