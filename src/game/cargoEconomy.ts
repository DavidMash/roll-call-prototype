import { roundQuestPayment } from './questPayment';
import type { RulesRevision } from './rulesRevision';

export const cargoGoldPerLevel = { sale: 5, failedDelivery: 10, successfulDelivery: 20 } as const;
export const historicalCargoSalePerLevel = 15;

export function caravanPayment(permanentLevels: number, success: boolean, revision: RulesRevision): number {
  const levels = BigInt(permanentLevels);
  // Earlier contracts paid a percentage of combined Cargo salvage, rounded upward once.
  const gold = revision < 6
    ? (levels * BigInt(historicalCargoSalePerLevel) * (success ? 200n : 125n) + 99n) / 100n
    : levels * BigInt(success ? cargoGoldPerLevel.successfulDelivery : cargoGoldPerLevel.failedDelivery);
  if (revision >= 7) return roundQuestPayment(gold);
  return Number(gold > BigInt(Number.MAX_SAFE_INTEGER) ? BigInt(Number.MAX_SAFE_INTEGER) : gold);
}
