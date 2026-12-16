import { CURRENT_RULES_REVISION, type RulesRevision } from './rulesRevision';
import { dieSellBreakdown } from './forge';
import { isCollectibleCursed } from './specialDice';
import type { CollectibleDie } from './types';

export const CURSED_ROSTER_LOCK_REASON = 'Cursed Dice cannot be moved into Storage.';

export type DieDisposalKind = 'sell' | 'remove-free' | 'remove-paid';

export interface DieDisposalQuote {
  kind: DieDisposalKind;
  value: number;
  proceeds: number;
  cost: number;
  affordable: boolean;
  shortage: number;
  actionLabel: 'SELL' | 'REMOVE';
}

/** Player-facing projection of the authoritative signed disposal value. */
export function quoteDieDisposal(die: CollectibleDie, spendableGold: number, revision: RulesRevision = CURRENT_RULES_REVISION): DieDisposalQuote {
  const value = dieSellBreakdown(die, revision).total;
  const kind: DieDisposalKind = value > 0 ? 'sell' : value < 0 ? 'remove-paid' : 'remove-free';
  const cost = Math.max(0, -value);
  return {
    kind,
    value,
    proceeds: Math.max(0, value),
    cost,
    affordable: spendableGold >= cost,
    shortage: Math.max(0, cost - spendableGold),
    actionLabel: value > 0 ? 'SELL' : 'REMOVE',
  };
}

export const dieRosterLockReason = (die: CollectibleDie): string | null =>
  isCollectibleCursed(die) ? CURSED_ROSTER_LOCK_REASON : null;
