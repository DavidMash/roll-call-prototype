import type { RulesRevision } from './rulesRevision';
import { createCollectibleDie } from './dice';
import { randomIndex } from './rng';
import { SHOP_SPECIAL_DIE_TYPES, SPECIAL_DICE } from './specialDice';
import type { CollectibleDie, DiceInventory, DiceOffer, DiceRarity, DiceSlotRef, DieId, RandomSource, SpecialDieType } from './types';
export type { SpecialDieType } from './types';
import { plainDescription, specialDieVerboseDescription } from './effectDescriptions';
import { doubleTimeScores, CONFIG } from './config';
export { dieSellBreakdown } from './forge';

export const DICE_OFFER_COUNT = 3;
export const DICE_RARITY_WEIGHTS: Readonly<Record<DiceRarity, number>> = {
  common: 55,
  uncommon: 30,
  rare: 13,
  legendary: 2,
};
export const DICE_RARITY_ORDER: readonly DiceRarity[] = ['common', 'uncommon', 'rare', 'legendary'];
export function specialDieRarity(type: SpecialDieType): DiceRarity {
  return SPECIAL_DICE[type].rarity;
}

export function diePurchasePrice(type: SpecialDieType): number {
  return SPECIAL_DICE[type].purchasePrice;
}

function chooseRarity(rng: RandomSource): DiceRarity {
  const total = DICE_RARITY_ORDER.reduce((sum, rarity) => sum + DICE_RARITY_WEIGHTS[rarity], 0);
  const roll = rng.next();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) throw new Error('RNG must return a number in [0, 1).');
  let cursor = roll * total;
  for (const rarity of DICE_RARITY_ORDER) {
    cursor -= DICE_RARITY_WEIGHTS[rarity];
    if (cursor < 0) return rarity;
  }
  return 'legendary';
}

export const shopDiceByRarity = Object.fromEntries(DICE_RARITY_ORDER.map(rarity => [rarity,
    SHOP_SPECIAL_DIE_TYPES.filter(type => SPECIAL_DICE[type].rarity === rarity)])) as Record<DiceRarity, SpecialDieType[]>;

/** Rarity-first, with replacement. Duplicate die types are deliberately possible. */
export function generateDiceOfferTypes(rng: RandomSource, count = DICE_OFFER_COUNT): SpecialDieType[] {
  return Array.from({ length: count }, () => {
    const rarity = chooseRarity(rng);
    return shopDiceByRarity[rarity][randomIndex(rng, shopDiceByRarity[rarity].length)];
  });
}

export function createDiceOffers(rng: RandomSource, allocateId: () => number): DiceOffer[] {
  return generateDiceOfferTypes(rng).map(dieType => ({
    id: allocateId(), dieType, rarity: specialDieRarity(dieType), price: diePurchasePrice(dieType), purchased: false,
  }));
}

export function slotValue(inventory: DiceInventory, slot: DiceSlotRef): DieId | null | undefined {
  return slot.area === 'roster' ? inventory.roster[slot.index] : inventory.storage[slot.index];
}

export function slotExists(inventory: DiceInventory, slot: DiceSlotRef): boolean {
  return Number.isInteger(slot.index) && slot.index >= 0
    && slot.index < (slot.area === 'roster' ? inventory.roster.length : inventory.storage.length);
}

export function setSlotValue(inventory: DiceInventory, slot: DiceSlotRef, value: DieId | null): void {
  if (!slotExists(inventory, slot)) throw new Error(`Unknown ${slot.area} slot ${slot.index}.`);
  if (slot.area === 'roster') inventory.roster[slot.index] = value;
  else inventory.storage[slot.index] = value;
}

export function firstPurchaseSlot(inventory: DiceInventory): DiceSlotRef | null {
  const roster = inventory.roster.findIndex(id => id === null);
  if (roster >= 0) return { area: 'roster', index: roster };
  const storage = inventory.storage.findIndex(id => id === null);
  return storage < 0 ? null : { area: 'storage', index: storage };
}

export function purchaseDie(inventory: DiceInventory, type: SpecialDieType): { die: CollectibleDie; slot: DiceSlotRef } {
  const slot = firstPurchaseSlot(inventory);
  if (!slot) throw new Error('Collection is full.');
  const die = createCollectibleDie(inventory.nextDieId++, type, 1);
  inventory.instances[die.id] = die;
  setSlotValue(inventory, slot, die.id);
  return { die, slot };
}

export function fusionEffectSummary(type: SpecialDieType, fromLevel: number, toLevel: number, revision: RulesRevision = 2): { label: string; before: string; after: string } {
  const numeric = (level: number): string => {
    switch (type) {
      case 'basic': return `×${level} raw face PIPS`;
      case 'bonus': return `+${CONFIG.bonusPips * level} PIPS`;
      case 'workout': return `+${CONFIG.workoutPipsPerScore * level} PIPS per Score`;
      case 'blackMarket': return `+${10 * level} Gold per Hand, max +${100 * level}`;
      case 'bootleg': return `×${level} copied levels`;
      case 'kingpin': return level===1?'Adds your current PIPS':`Adds ${level} times your current PIPS`;
      case 'vintage': return `+${level} Gold per Score, max +${90 * level}`;
      case 'golden': return `${3 * level} Gold/Round`;
      case 'clockwork': return `${3 * level} controlled Rerolls`;
      case 'jackpot': return `+${3 * level} Gold`;
      case 'teamPlayer': return `×${level + 1}`;
      case 'loneWolf': return `${level + 1} Scores`;
      case 'tank': return `Cannon finish level ${level}`;
      case 'freePlay': return `×${level} Die PIPS`;
      case 'jumpingBean': return `${level * 3} Uses per Round`;
      case 'doubleTime': {
        const { guaranteed, chance } = doubleTimeScores(level, revision);
        const base = guaranteed ? `Always Scores ${guaranteed + 1} times` : `${chance * 100}% chance to Score twice`;
        return guaranteed && chance ? `${base} + ${chance * 100}% chance to Score ${guaranteed + 2} times` : base;
      }
      case 'furnace': return `+${CONFIG.furnacePipsPerGoldPerLevel * level} PIPS/Gold, max +${CONFIG.furnaceMaxGoldPerRound * CONFIG.furnacePipsPerGoldPerLevel * level}`;
      case 'jealous': return `${level + 1} Scores`;
      case 'brittle': return `×${level + 1} bonus PIPS`;
      case 'greedy': return `Up to ${level} Gold/Hand`;
      case 'hollow': return level < 53 ? `Forge cost ÷${2 ** level}` : `Forge cost ÷2^${level}`;
      case 'pandora': return `Ranks 1–${6 + level}`;
      case 'liveCargo': return `${3 * level} automatic rolls/Round`;
      case 'heavyCargo': return `${level} restraint${level === 1 ? '' : 's'}/Round`;
      case 'fragileCargo': return `${Math.min(100, 5 * level)}% break chance`;
      case 'diminished': return `${6 - level} available ranks`;
      default: return `${level} Use${level === 1 ? '' : 's'} per Round`;
    }
  };
  const labels: Partial<Record<SpecialDieType, string>> = {
    blackMarket: 'Appreciation', bootleg: 'Copied levels', kingpin: 'Running PIPS bonus',
    liveCargo: 'Automatic rolls', heavyCargo: 'Restraints', fragileCargo: 'Left Hand break chance',
    bonus: 'Scoring bonus', workout: 'Workout growth', vintage: 'Appreciation', golden: 'Gold cap per Round',
    clockwork: 'Clockwork Rolls', jackpot: 'Winning payout', teamPlayer: 'Other-die multiplier', loneWolf: 'Solo Scores',
    tank: 'Cannon finish', freePlay: 'Curtain Call multiplier', doubleTime: 'Additional Scores', furnace: 'Furnace power',
  };
  return { label: labels[type] ?? 'Uses per Round', before: numeric(fromLevel), after: numeric(toLevel) };
}

export function dieEffectDescription(type: SpecialDieType, level: number, revision: RulesRevision = 2): string {
  return plainDescription(specialDieVerboseDescription(type, level, revision));
}
