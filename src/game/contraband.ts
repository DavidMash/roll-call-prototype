import type { CollectibleDie, DiceInventory, DieEffectInstance, Die, DieRoundState, HandId } from './types';
import { contrabandTypes, createDieEffect, effectiveEffects, effectOf, runtimeFor, effectMaximumLevel, permanentEffectOf } from './specialDice';
import { reconcileDieRankPool, wholeDieEffectSuppressed } from './dice';
import { CONFIG } from './config';
import { planQualification } from './hands';
import type { QualificationPlan } from './resolution';

export function contrabandLevels(die: CollectibleDie) {
  const levels = { blackMarket: 0, bootleg: 0, kingpin: 0, total: 0 };
  for (const type of contrabandTypes) {
    levels[type] = permanentEffectOf(die, type)?.level ?? 0;
    levels.total += levels[type];
  }
  return levels;
}
export function hasPermanentContraband(die: CollectibleDie) {
  return contrabandTypes.some(type => permanentEffectOf(die, type) !== undefined);
}

export function collectionContraband(inventory: DiceInventory) {
  function count(slots: readonly (number | null)[]) {
    const levels = { blackMarket: 0, bootleg: 0, kingpin: 0, total: 0 };
    for (const id of slots) if (id !== null) {
      const die = contrabandLevels(inventory.instances[id]);
      for (const type of contrabandTypes) levels[type] += die[type];
      levels.total += die.total;
    }
    return levels;
  }
  return { roster: count(inventory.roster), storage: count(inventory.storage),
    collection: count([...inventory.roster, ...inventory.storage]) };
}

export function clearBootlegCopy(die: CollectibleDie) {
  if (!die.bootlegCopy) return;
  const { originalFaces } = die.bootlegCopy;
  delete die.bootlegCopy;
  if (originalFaces) {
    const current = new Map(die.faces.map((face, index) => [face.baseRank ?? index + 1, face]));
    const selected = die.faces[die.value - 1]?.baseRank ?? die.value;
    die.faces = originalFaces.map((face, index) => current.get(face.baseRank ?? index + 1) ?? face);
    const slot = die.faces.findIndex((face, index) => (face.baseRank ?? index + 1) === selected);
    die.value = (Math.max(0, slot) + 1) as CollectibleDie['value'];
    reconcileDieRankPool(die);
  }
}

export function clearBootlegCopies(inventory: DiceInventory) {
  for (const die of Object.values(inventory.instances)) clearBootlegCopy(die);
}

export function openingCopies(inventory: DiceInventory) {
  const resolved = new Map<number, DieEffectInstance[]>();
  const copies = new Map<number, NonNullable<CollectibleDie['bootlegCopy']>>();
  for (let slot = inventory.roster.length - 1; slot >= 0; slot--) {
    const id = inventory.roster[slot];
    if (id == null) continue;
    const die = inventory.instances[id];
    const bootleg = permanentEffectOf(die, 'bootleg');
    const neighbor = inventory.roster[slot + 1];
    const effects: DieEffectInstance[] = [];
    if (bootleg && neighbor != null) {
      for (const source of resolved.get(neighbor) ?? []) {
        if (source.type === 'bootleg') continue;
        const level = Math.min(bootleg.level * source.level, effectMaximumLevel(source.type) ?? Infinity);
        effects.push(createDieEffect(die.id, source.type, level));
      }
      if (effects.length) copies.set(id, {sourceId: neighbor, effects});
    }
    resolved.set(id, effectiveEffects({ ...die, bootlegCopy: copies.get(id) }));
  }
  return copies;
}

export function beginBootlegCopies(inventory: DiceInventory) {
  clearBootlegCopies(inventory);
  const copies = openingCopies(inventory);
  for (const [id, copy] of copies) {
    const die = inventory.instances[id];
    die.bootlegCopy = copy;
    if (copy.effects.some(effect => effect.type === 'pandora' || effect.type === 'diminished')) {
      copy.originalFaces = structuredClone(die.faces);
      reconcileDieRankPool(die);
    }
  }
  return copies;
}

export function appreciateBlackMarket(die: CollectibleDie, level: number) {
  const before = die.blackMarketAppreciation ?? 0;
  const cap = Math.min(Number.MAX_SAFE_INTEGER, 100 * level);
  const gain = Math.max(0, Math.min(10 * level, cap - before));
  if (gain) die.blackMarketAppreciation = before + gain;
  return gain;
}

// A Score is materialized in history. Reject oversized expansions before allocating their
// occurrence arrays. This bounds work, independently of how many digits one award contains.
export function exceedsContrabandScoreBudget(dice: Die[], roundState: DieRoundState, hand: HandId, selected: readonly number[],
  manual: boolean, qualification?: QualificationPlan): boolean {
  let work = 0;
  for (const die of dice) {
    if (die.owner !== 'player' || !(die.bootlegCopy || permanentEffectOf(die, 'kingpin'))) continue;
    const participates = selected.includes(die.id);
    const suppressed = wholeDieEffectSuppressed(die);
    if (!participates && (!manual || suppressed || !runtimeFor(die, roundState[die.id], 'hitchhiker')?.invocationsRemaining)) continue;
    const double = suppressed ? 0 : effectOf(die, 'doubleTime')?.level ?? 0;
    const solo = manual && participates && selected.length === 1 && !suppressed ? effectOf(die, 'loneWolf')?.level ?? 0 : 0;
    const jealous = effectOf(die, 'jealous')?.level ?? 0;
    let scores = 1;
    if (participates && effectOf(die, 'conjoined')) {
      qualification ??= planQualification(dice, hand, selected, {roundState});
      if (qualification.effects.some(effect => effect.effect === 'conjoined' && effect.dieId === die.id)) scores = 2;
    }
    work += scores * (1 + double) * (1 + solo) * (1 + jealous);
    if (work > CONFIG.resolutionEventCap) return true;
  }
  return false;
}
