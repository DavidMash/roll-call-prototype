import { addressedRng, randomIndex } from './rng';
import { RESERVE, STEP, type TreasuryState } from './treasuries';
import type { HandId } from './types';

export const potLimit = (t: TreasuryState) => t.id === 'archive' ? t.eligible.length * STEP : RESERVE;

export function bankGold(score: bigint, goal: bigint) {
  if (goal <= 0n || score <= 0n) return 0;
  return score >= goal ? RESERVE : Number(BigInt(RESERVE) * score / goal);
}

export function archiveTargets(seed: string, chapter: number, hands: HandId[], history: HandId[]) {
  return hands.map(hand => ({ hand, uses: history.filter(id => id === hand).length,
    tie: addressedRng(seed, 'treasury.archive', chapter, hand).next() }))
    .sort((a,b) => a.uses - b.uses || a.tie - b.tie).slice(0,4).map(row => row.hand);
}

export function mintTarget(t: TreasuryState, seed: string, round: number, ids: number[], hit = false) {
  if (t.id !== 'mint' || !t.pot) return;
  if (t.bonus >= RESERVE || !ids.length) { delete t.targetId; return; }
  if (!hit && t.targetId !== undefined && ids.includes(t.targetId)) return;
  const pool = ids.filter(id => ids.length === 1 || id !== t.targetId).sort((a,b) => a-b);
  t.targetId = pool[randomIndex(addressedRng(seed, 'treasury.mint', round, t.progress), pool.length)];
}

// One call per resolved Hand, outside the individual Die/component trigger loop.
export function potHand(t: TreasuryState, hand: HandId, manual: boolean, right: boolean,
  ids: number[], score: bigint, packageId: string) {
  const unique = [...new Set(ids)];
  if (t.settledPreviously) return [];
  if (t.id === 'mint' && t.targetId !== undefined && unique.includes(t.targetId)) {
    t.progress++;
    t.bonus = Math.min(RESERVE, t.bonus + STEP);
    return [t.targetId];
  }
  if (t.id === 'mine') {
    const paid = unique.slice(0, RESERVE - t.bonus);
    t.bonus += paid.length;
    return paid;
  }
  if (manual) {
    if (t.id === 'archive' && t.eligible.includes(hand) && !t.rewarded.includes(hand)) {
      t.bonus += STEP;
      t.rewarded.push(hand);
    }
    if (right && t.id === 'tax') t.bonus = Math.max(0, t.bonus - STEP);
    if (right && t.id === 'bank' && !t.bankPackage) {
      t.bankPackage = packageId;
      t.bankScore = score;
    }
  }
  return [];
}
