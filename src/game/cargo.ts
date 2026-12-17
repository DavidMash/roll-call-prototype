import { CURRENT_RULES_REVISION, type RulesRevision } from './rulesRevision';
import { wholeDieEffectSuppressed } from './dice';
import { cargoValue } from './forge';
import { ownedDice } from './inventory';
import { createDieEffect, permanentEffectOf, isCargoType, runtimeFor } from './specialDice';
import type { Board, CollectibleDie, DiceInventory } from './types';
import type { Quest } from './quests';

export function heavyRestraints(board: Pick<Board, 'dieRoundState'>, die: CollectibleDie): number {
  return wholeDieEffectSuppressed(die) ? 0 : runtimeFor(die, board.dieRoundState[die.id], 'heavyCargo')?.invocationsRemaining ?? 0;
}

export { cargoValue };

export function cargoInventory(inventory: DiceInventory, omitDieId?: number, revision: RulesRevision = CURRENT_RULES_REVISION) {
  const levels = { live: 0, heavy: 0, fragile: 0 };
  let physicalDice = 0, value = 0;
  for (const die of ownedDice({ diceInventory: inventory })) {
    if (die.id === omitDieId || !die.effects.some(e => isCargoType(e.type))) continue;
    physicalDice++;
    value = Math.min(Number.MAX_SAFE_INTEGER, value + cargoValue(die, revision));
    levels.live += permanentEffectOf(die, 'liveCargo')?.level ?? 0;
    levels.heavy += permanentEffectOf(die, 'heavyCargo')?.level ?? 0;
    levels.fragile += permanentEffectOf(die, 'fragileCargo')?.level ?? 0;
  }
  return { levels, totalLevels: levels.live + levels.heavy + levels.fragile, physicalDice, value };
}

export function saleFailsDelivery(inventory: DiceInventory, dieId: number, quest?: Quest): boolean {
  if (quest?.stage !== 'active' || quest.character !== 'caravan') return false;
  const before = cargoInventory(inventory).levels;
  const after = cargoInventory(inventory, dieId).levels;
  return quest.terms.requirements.some(({ id, required }) => {
    if (id !== 'live' && id !== 'heavy' && id !== 'fragile') return false;
    return before[id] >= required && after[id] < required;
  });
}

/** Converts a physical die in place, preserving its other component identities and their ordering. */
export function breakFragileCargo(die: CollectibleDie) {
  const copy = die.bootlegCopy?.effects.find(effect => effect.type === 'fragileCargo');
  if (copy && die.bootlegCopy) {
    const basic = die.bootlegCopy.effects.find(effect => effect.type === 'basic');
    die.bootlegCopy.effects = die.bootlegCopy.effects.filter(effect => effect !== copy);
    if (basic) basic.level += copy.level;
    else die.bootlegCopy.effects.push(createDieEffect(die.id, 'basic', copy.level));
  }
  const fragile = permanentEffectOf(die, 'fragileCargo');
  if (!fragile) return;
  const basic = permanentEffectOf(die, 'basic');
  if (basic) {
    basic.level += fragile.level;
    die.effects.splice(die.effects.indexOf(fragile), 1);
  } else die.effects[die.effects.indexOf(fragile)] = createDieEffect(die.id, 'basic', fragile.level);
}
