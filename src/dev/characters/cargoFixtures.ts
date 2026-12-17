import { ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { cargoInventory } from '../../game/cargo';
import { createCollectibleDie } from '../../game/dice';
import { Resolver } from '../../game/effects';
import { newRun } from '../../game/engine';
import { grantItem } from '../../game/items';
import { chunkForResolution } from '../../game/ledger';
import { emptyQuestJournal } from '../../game/quests';
import { addressedRng } from '../../game/rng';
import { createDieEffect } from '../../game/specialDice';

export const cargoFixtures = { cargoSurvival: 'Cargo · survival', cargoBreak: 'Cargo · guaranteed break', cargoShop: 'Cargo · inventory and sale' } as const;
export type CargoFixture = keyof typeof cargoFixtures;

export function cargoFixture(preset: CargoFixture) {
  const round = ROUNDS_PER_CHAPTER + 1;
  let seed = 'cargo-delivery';
  while (addressedRng(seed, 'die.fragileCargo.break', round, 1, 2, 0).next() < .05) seed += '-1';
  const result = newRun(seed, undefined, { rulesRevision: 4 });
  const s = result.state;
  s.round = round;
  s.gold = 150;
  s.temper = 500;
  s.forgeUnlocked = true;
  // Keep the Cargo test Hands low, with a reliable clear for the lab's Chapter fast-forward.
  s.handLevels.chance = 10_000;
  const inv = s.diceInventory;
  inv.instances[0] = createCollectibleDie(0, 'liveCargo');
  inv.instances[1] = createCollectibleDie(1, 'heavyCargo', 2);
  inv.instances[2] = createCollectibleDie(2, 'fragileCargo', preset === 'cargoBreak' ? 20 : 1);
  inv.instances[2].effects.push(createDieEffect(2, 'clockwork'));
  inv.instances[3] = createCollectibleDie(3, 'heavyCargo');
  inv.instances[3].effects.push(createDieEffect(3, 'hollow'));
  const spare = createCollectibleDie(inv.nextDieId++, 'liveCargo');
  inv.instances[spare.id] = spare;
  inv.storage[0] = spare.id;
  grantItem(s, 'cloneMachine');
  s.quests = emptyQuestJournal();
  s.quests.opportunities.push(2);
  s.quests.contracts.push({ id: seed + '/2/caravan', character: 'caravan', chapter: 2, stage: 'active',
    allowance: 1, progress: cargoInventory(inv).levels,
    terms: { objective: 'Deliver the requested Cargo by Chapter’s end.', expectedGold: 35, highRisk: false,
      requirements: [{ id: 'live', label: 'Live Cargo', required: 1 }, { id: 'heavy', label: 'Heavy Cargo', required: 3 },
        { id: 'fragile', label: 'Fragile Cargo', required: 1 }], settlementMode: 'confirm',
      failureConditions: ['Breaking Fragile Cargo or selling required Cargo fails the delivery.'] } });
  const resolver = new Resolver(s);
  resolver.startRound();
  for (const die of s.dice) die.value = 2;
  s.target = 1000n;
  s.manualRerollsRemaining = 12;
  if (preset === 'cargoShop') {
    resolver.openShop();
    s.shop!.stage = 'shop';
    // This workbench starts at an open Camp. A delayed unlock can race its IndexedDB writes.
    s.shop!.exitUnlocked = true;
  }
  return { ...result, events: [], ledgerChunk: chunkForResolution(s, null, null, 0) };
}
