import { historicalCargoSalePerLevel } from './cargoEconomy';
import { CURRENT_RULES_REVISION, type RulesRevision } from './rulesRevision';
import { reconcileDieRankPool } from './dice';
import type { CollectibleDie, DiceInventory, DieEffectInstance, SpecialDieType } from './types';
import { SPECIAL_DICE, createDieEffect, effectMaximumLevel, permanentEffectOf, isContrabandType, isCargoType, isCursedEffect } from './specialDice';

export type ForgeOperationKind = 'fusion' | 'forge';
export interface ForgePreview {
  kind: ForgeOperationKind;
  effects: DieEffectInstance[];
  result: CollectibleDie;
  rating: bigint;
  normalCost: bigint;
  cost: bigint;
  combinedHollowLevel: number;
  sellValue: number;
}

export function forgeCompatibilityError(a: CollectibleDie, b: CollectibleDie): string | null {
  for (const type of ['pandora', 'diminished'] as const) {
    const combined = (permanentEffectOf(a, type)?.level ?? 0) + (permanentEffectOf(b, type)?.level ?? 0);
    const maximum = effectMaximumLevel(type)!;
    if (combined > maximum) return `${SPECIAL_DICE[type].name} cannot be forged above level ${maximum}.`;
  }
  return null;
}

export const forgeRevealEligible = (inventory: DiceInventory, temper: number): boolean => temper > 0
  && Object.values(inventory.instances).filter(die => die.effects.length > 0).length >= 2;

export function effectForgeWeight(effect: DieEffectInstance): bigint {
  return BigInt(SPECIAL_DICE[effect.type].forgeBaseWeight + effect.level - 1);
}

export function dieForgeRatingFromEffects(effects: readonly DieEffectInstance[]): bigint {
  return effects.reduce((rating, effect) => rating * effectForgeWeight(effect), 1n);
}

export function dieForgeRating(die: CollectibleDie): bigint {
  return dieForgeRatingFromEffects(die.effects);
}

/** An untouched Normal die contributes one explicit Basic level only once it is forged. */
function forgeEffects(die: CollectibleDie): DieEffectInstance[] {
  if (die.effects.length) return die.effects;
  return [createDieEffect(die.id, 'basic')];
}

const contained = (left: readonly DieEffectInstance[], right: readonly DieEffectInstance[]): boolean => {
  const rightTypes = new Set(right.map(effect => effect.type));
  return left.every(effect => rightTypes.has(effect.type));
};

export function classifyForge(a: CollectibleDie, b: CollectibleDie): ForgeOperationKind {
  const aEffects = forgeEffects(a), bEffects = forgeEffects(b);
  return contained(aEffects, bEffects) || contained(bEffects, aEffects) ? 'fusion' : 'forge';
}

/** Ingredient order is player-facing irrelevant; the lower stable die ID supplies deterministic presentation/configuration. */
export function mergedEffects(a: CollectibleDie, b: CollectibleDie): DieEffectInstance[] {
  const incompatible = forgeCompatibilityError(a, b);
  if (incompatible) throw new Error(incompatible);
  const [destination, source] = a.id <= b.id ? [a, b] : [b, a];
  const result = forgeEffects(destination).map(effect => structuredClone(effect));
  for (const incoming of forgeEffects(source)) {
    const existing = result.find(effect => effect.type === incoming.type);
    if (!existing) {
      result.push(structuredClone(incoming));
      continue;
    }
    existing.level += incoming.level;
    if (existing.type === 'vintage') {
      existing.persistent.vintageAppreciation = Math.min(90 * existing.level,
        existing.persistent.vintageAppreciation + incoming.persistent.vintageAppreciation);
      existing.persistent.greedyVintageInvestment += incoming.persistent.greedyVintageInvestment;
    }
    // The lower stable die ID supplies any matching effect configuration.
  }
  return result;
}

export function fusionCost(effects: readonly DieEffectInstance[], revision: RulesRevision = CURRENT_RULES_REVISION): bigint {
  return (revision >= 32 ? 2n : 1n) * effects.reduce((sum, effect) => sum + BigInt(effect.level), 0n);
}

export function trueForgeCost(a: CollectibleDie, b: CollectibleDie): bigint {
  return dieForgeRating(a) * dieForgeRating(b);
}

export function hollowDiscountedCost(normalCost: bigint, combinedHollowLevel: number): bigint {
  if (normalCost <= 1n || combinedHollowLevel <= 0) return normalCost < 1n ? 1n : normalCost;
  const bitLength = normalCost.toString(2).length;
  if (combinedHollowLevel >= bitLength) return 1n;
  const divisor = 1n << BigInt(combinedHollowLevel);
  return (normalCost + divisor - 1n) / divisor;
}

export function forgeCost(a: CollectibleDie, b: CollectibleDie, kind = classifyForge(a, b), revision: RulesRevision = CURRENT_RULES_REVISION): bigint {
  const normalCost = kind === 'fusion' ? fusionCost(mergedEffects(a, b), revision) : trueForgeCost(a, b);
  const hollowLevel = (permanentEffectOf(a, 'hollow')?.level ?? 0) + (permanentEffectOf(b, 'hollow')?.level ?? 0);
  return hollowDiscountedCost(normalCost, hollowLevel);
}

function integerSqrt(value: bigint): bigint {
  if (value < 0n) throw new Error('Cannot take the square root of a negative Forge Rating.');
  if (value < 2n) return value;
  let x = 1n << (BigInt(value.toString(2).length) + 1n) / 2n;
  let y = (x + value / x) / 2n;
  while (y < x) { x = y; y = (x + value / x) / 2n; }
  return x;
}

const safeNumber = (value: bigint): number => value > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER
  : value < BigInt(Number.MIN_SAFE_INTEGER) ? Number.MIN_SAFE_INTEGER : Number(value);
const cursedValueLiabilityBigInt = (die: Pick<CollectibleDie, 'effects'>): bigint =>
  die.effects.filter(effect => isCursedEffect(effect.type)).reduce((sum, effect) => sum + 40n * BigInt(effect.level), 0n);

function componentValue(effects: readonly DieEffectInstance[], revision: RulesRevision): bigint {
  return effects.reduce((sum, effect) => {
    const unitValue = revision < 6 && isCargoType(effect.type) ? historicalCargoSalePerLevel : SPECIAL_DICE[effect.type].componentSalvage;
    return sum + BigInt(unitValue) * BigInt(effect.level);
  }, 0n);
}

export function contrabandComponentValue(die: Pick<CollectibleDie, 'effects'>): number {
  return safeNumber(componentValue(die.effects.filter(effect => isContrabandType(effect.type)), CURRENT_RULES_REVISION));
}

export function cargoValue(die: Pick<CollectibleDie, 'effects'>, revision: RulesRevision = CURRENT_RULES_REVISION): number {
  return safeNumber(componentValue(die.effects.filter(effect => isCargoType(effect.type)), revision));
}

export function dieValuationBreakdown(die: CollectibleDie, revision: RulesRevision = CURRENT_RULES_REVISION): {
  componentSalvage: number;
  complexityPremium: number;
  vintageAppreciation: number;
  blackMarketAppreciation?: number;
  cursedLiability: number;
  total: number;
} {
  if (!die.effects.length) return { componentSalvage: 1, complexityPremium: 0, vintageAppreciation: 0,
    cursedLiability: 0, total: 1 };
  const component = componentValue(die.effects, revision);
  // floor(4 * sqrt(rating)) is exactly floor(sqrt(16 * rating)); computing it
  // this way avoids losing the fractional portion before multiplication.
  const premium = die.effects.length < 2 ? 0n : integerSqrt(16n * dieForgeRating(die));
  const vintageEffect = permanentEffectOf(die, 'vintage');
  const vintage = BigInt((vintageEffect?.persistent.vintageAppreciation ?? 0)
    + (vintageEffect?.persistent.greedyVintageInvestment ?? 0) + (die.copiedVintageAppreciation ?? 0) + (die.copiedVintageInvestment ?? 0));
  const cursedLiability = cursedValueLiabilityBigInt(die);
  return {
    componentSalvage: safeNumber(component),
    complexityPremium: safeNumber(premium),
    vintageAppreciation: safeNumber(vintage),
    cursedLiability: safeNumber(cursedLiability),
    ...(die.blackMarketAppreciation && { blackMarketAppreciation: die.blackMarketAppreciation }),
    total: safeNumber(component + premium + vintage + BigInt(die.blackMarketAppreciation ?? 0) - cursedLiability),
  };
}

export function dieSellBreakdown(die: CollectibleDie, revision: RulesRevision = CURRENT_RULES_REVISION): {
  componentSalvage: number;
  complexityPremium: number;
  vintageAppreciation: number;
  blackMarketAppreciation?: number;
  total: number;
} {
  const { cursedLiability: _cursedLiability, ...sale } = dieValuationBreakdown(die, revision);
  return sale;
}

export const cursedValueLiability = (die: Pick<CollectibleDie, 'effects'>): number =>
  safeNumber(cursedValueLiabilityBigInt(die));

export function previewForge(a: CollectibleDie, b: CollectibleDie, revision: RulesRevision = CURRENT_RULES_REVISION): ForgePreview {
  const effects = mergedEffects(a, b);
  const kind = classifyForge(a, b);
  const normalCost = kind === 'fusion' ? fusionCost(effects, revision) : trueForgeCost(a, b);
  const hollowLevel = (permanentEffectOf(a, 'hollow')?.level ?? 0) + (permanentEffectOf(b, 'hollow')?.level ?? 0);
  const cost = hollowDiscountedCost(normalCost, hollowLevel);
  const result = { ...structuredClone(a.id <= b.id ? a : b), effects };
  delete result.bootlegCopy;
  const appreciation = safeNumber(BigInt(a.blackMarketAppreciation ?? 0) + BigInt(b.blackMarketAppreciation ?? 0));
  if (appreciation) result.blackMarketAppreciation = appreciation;
  for (const key of ['copiedVintageAppreciation', 'copiedVintageInvestment'] as const) {
    const earned = safeNumber(BigInt(a[key] ?? 0) + BigInt(b[key] ?? 0));
    if (earned) result[key] = earned;
  }
  reconcileDieRankPool(result);
  return { kind, effects, result, rating: dieForgeRatingFromEffects(effects), normalCost, cost,
    combinedHollowLevel: hollowLevel, sellValue: dieSellBreakdown(result, revision).total };
}

export function hollowDiscountLabel(combinedHollowLevel: number): string {
  if (combinedHollowLevel <= 0) return '0%';
  if (combinedHollowLevel >= 11) return '>99.9%';
  const percentage = (1 - 2 ** -combinedHollowLevel) * 100;
  return `${Number.isInteger(percentage) ? percentage.toFixed(0) : percentage.toFixed(1)}%`;
}

export const formatForgeValue = (value: bigint): string => value.toLocaleString('en-US');

export function effectSet(die: CollectibleDie): Set<SpecialDieType> {
  return new Set(die.effects.map(effect => effect.type));
}
