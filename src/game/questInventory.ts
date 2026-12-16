import { createCollectibleDie } from './dice';
import { syncActiveDiceProjection } from './inventory';
import type { GameState } from './types';

export function surrenderOwnedDice(state: GameState, dice: readonly { id: number; slot: 'roster' | 'storage'; index: number }[]) {
  const inventory = state.diceInventory;
  for (const {id,slot,index} of dice) {
    inventory[slot][index] = null;
    delete inventory.instances[id];
    delete state.dieRoundState[id];
  }
  if (!inventory.roster.some(id => id !== null)) {
    const spare = inventory.storage.findIndex(id => id !== null);
    if (spare >= 0) {
      inventory.roster[0] = inventory.storage[spare];
      inventory.storage[spare] = null;
    } else {
      const die = createCollectibleDie(inventory.nextDieId++, 'basic', 1);
      inventory.instances[die.id] = die;
      inventory.roster[0] = die.id;
    }
  }
  syncActiveDiceProjection(state);
}
