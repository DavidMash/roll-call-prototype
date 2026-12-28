import { questRandom, type Quest } from '../game/quests';
import { adjustedFavor } from '../game/relationships';

// Deliberately absent from campaign routing. Input is the frozen settlement,
// never a fresh live balance after victory or a second failure adjustment.
export function retaliationChance(resulting: number, previous = false) {
  return (resulting <= -3 ? 1 : resulting === -2 ? 0.5 : 0) * (previous ? 0.5 : 1);
}
export function revengeRoll(seed: string, chapter: number) {
  return questRandom(seed, chapter, 'revenge').next();
}
export function retaliation(seed: string, q: Quest, resulting: number) {
  if (
    q.character !== 'hexer' ||
    !q.arrival ||
    !q.curse ||
    !q.failure ||
    q.progress.curse !== 0 ||
    q.settlement?.outcome !== 'unsuccessful' ||
    q.stage !== 'unsuccessful' ||
    q.continuation !== 'postRound'
  )
    return;
  const probability = retaliationChance(resulting);
  if (revengeRoll(seed, q.chapter) >= probability) return;
  return {
    key: q.settlement.id,
    chapter: q.chapter,
    round: q.chapter * 6,
    curse: q.curse.type,
    resulting,
    probability,
  };
}
export function resolveRevenge(ticket: NonNullable<ReturnType<typeof retaliation>>, won: boolean) {
  return { key: ticket.key, favor: adjustedFavor(ticket.resulting, Number(won)) };
}
const priority = ['enforcer', 'hexer', 'police', 'quest', 'traveler', 'merchant'] as const;
export function interruption(eligible: readonly (typeof priority)[number][]) {
  const ordered = priority.filter((x) => eligible.includes(x));
  return { next: ordered[0], carry: ordered.slice(1).filter((x) => x === 'hexer' || x === 'enforcer') };
}
