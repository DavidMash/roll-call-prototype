import { guardCamp } from './guardianFixture';
import { createCollectibleDie } from '../game/dice';
import { syncActiveDiceProjection } from '../game/inventory';
import { createDieEffect } from '../game/specialDice';
import { grantItem } from '../game/items';

export function dungeonReview(count = 5, revision: 30 | 31 = 31, special = false) {
  const s = guardCamp('draconian', 0, undefined, 2, undefined, revision);
  delete s.shop!.arrival;
  const inventory = s.diceInventory;
  inventory.roster = [41, 9, 36, 18, 53, 27, 12].slice(0, count);
  while (inventory.roster.length < 5) inventory.roster.push(null);
  inventory.instances = {};
  for (const id of inventory.roster) if (id !== null) inventory.instances[id] = createCollectibleDie(id);
  inventory.nextDieId = 54;
  if (special) {
    inventory.instances[41].effects = [createDieEffect(41, 'clockwork'), createDieEffect(41, 'bonus', 2)];
    inventory.instances[9].effects = [createDieEffect(9, 'jealous')];
  }
  syncActiveDiceProjection(s);
  grantItem(s, 'emergencyPack');
  grantItem(s, 'littleInferno');
  return s;
}
