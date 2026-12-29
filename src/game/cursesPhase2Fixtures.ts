import { createCollectibleDie, reconcileDieRankPool } from './dice';
import { newRun } from './engine';
import { Resolver } from './effects';
import { dieSellBreakdown } from './forge';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { createDieEffect, resetDieRoundState } from './specialDice';
import type { DieType, GameState, SpecialDieType } from './types';

const fixed = { next: () => .2 };

export type CursesPhase2Fixture = 'negative-removal' | 'zero-removal' | 'positive-cursed'
  | 'full-mixed-roster' | 'full-cursed-roster' | 'hollow-forge' | 'specialized-ranks'
  | 'cursed-consolidation' | 'over-cap-forge';

function replaceEffects(state: GameState, dieId: number, effects: Array<[SpecialDieType, number]>): void {
  state.diceInventory.instances[dieId].effects = effects.map(([type, level]) => createDieEffect(dieId, type, level));
  reconcileDieRankPool(state.diceInventory.instances[dieId]);
}

function addStorageDie(state: GameState, type: DieType = 'normal', level = 1): number {
  const die = createCollectibleDie(state.diceInventory.nextDieId++, type, level);
  state.diceInventory.instances[die.id] = die;
  const slot = state.diceInventory.storage.findIndex(id => id === null);
  if (slot < 0) throw new Error('Fixture Storage is full.');
  state.diceInventory.storage[slot] = die.id;
  return die.id;
}

function makeSignedValue(state: GameState, dieId: number, target: number): void {
  replaceEffects(state, dieId, [['jealous', 1], ['vintage', 1]]);
  const die = state.diceInventory.instances[dieId];
  const vintage = die.effects.find(effect => effect.type === 'vintage')!;
  vintage.persistent.greedyVintageInvestment += target - dieSellBreakdown(die).total;
}

/** Curated non-production states for Phase 2 UI and transaction verification. */
export function cursesPhase2Fixture(kind: CursesPhase2Fixture, seed = `phase-2-${kind}`): GameState {
  const state = newRun(seed, fixed, { rulesRevision: 23 }).state;
  state.gold = 100;
  state.temper = 100;
  new Resolver(state, fixed).openShop();
  state.shop!.exitUnlocked = true;
  state.forgeUnlocked = true;

  switch (kind) {
    case 'negative-removal':
      replaceEffects(state, 0, [['jealous', 1]]);
      state.gold = 100;
      break;
    case 'zero-removal':
      makeSignedValue(state, 0, 0);
      break;
    case 'positive-cursed':
      makeSignedValue(state, 0, 25);
      break;
    case 'full-mixed-roster':
      replaceEffects(state, 0, [['brittle', 1]]);
      addStorageDie(state, 'bonus');
      break;
    case 'full-cursed-roster':
      state.diceInventory.roster.forEach(id => { if (id !== null) replaceEffects(state, id, [['jealous', 1]]); });
      addStorageDie(state, 'bonus');
      break;
    case 'hollow-forge':
      replaceEffects(state, 0, [['hollow', 2], ['bonus', 1]]);
      replaceEffects(state, 1, [['hollow', 3], ['golden', 1]]);
      state.shop!.stage = 'forge';
      state.shop!.forgeSelection = { dieAId: 0, dieBId: 1 };
      break;
    case 'specialized-ranks':
      replaceEffects(state, 0, [['pandora', 3], ['diminished', 5]]);
      break;
    case 'cursed-consolidation':
      replaceEffects(state, 0, [['jealous', 2]]);
      replaceEffects(state, 1, [['brittle', 1]]);
      state.shop!.stage = 'forge';
      state.shop!.forgeSelection = { dieAId: 0, dieBId: 1 };
      break;
    case 'over-cap-forge': {
      replaceEffects(state, 0, [['pandora', 2]]);
      const storageId = addStorageDie(state, 'pandora', 2);
      state.shop!.stage = 'forge';
      state.shop!.forgeSelection = { dieAId: 0, dieBId: storageId };
      break;
    }
  }

  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  return state;
}
