import { performance } from 'node:perf_hooks';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { grantItem, increaseItemCapacity, ITEMS } from '../src/game/items';
import { captureRollbackState } from '../src/game/rollback';
import { summarizeRunHistoryV2 } from '../src/game/runHistoryV2Summary';
import { stringifyExactJson } from '../src/game/scoreMath';

const baseline = newRun('phase-4-performance-baseline').state;
const baselineCheckpointBytes = stringifyExactJson(captureRollbackState(baseline)).length;
while (baseline.itemInventory.capacity < 5) increaseItemCapacity(baseline);
for (const type of ['emergencyPack', 'lifeInsurance', 'hotIron', 'growthHormone', 'cloneMachine'] as const)
  grantItem(baseline, type);
const fullInventoryCheckpointBytes = stringifyExactJson(captureRollbackState(baseline)).length;

const longRun = newRun('phase-4-performance-history').state;
const resolver = new Resolver(longRun, { next: () => .5 });
for (let index = 0; index < 500; index++) {
  const itemId = 10_000 + index;
  resolver.emitV2({ kind: 'item_lifecycle', itemId, itemType: 'emergencyPack', rarity: ITEMS.emergencyPack.rarity,
    transition: 'acquired', source: 'specialOffer', slot: index % 5 });
  resolver.emitV2({ kind: 'item_lifecycle', itemId, itemType: 'emergencyPack', rarity: ITEMS.emergencyPack.rarity,
    transition: 'activated', details: { granted: 5 } });
  resolver.emitV2({ kind: 'item_lifecycle', itemId, itemType: 'emergencyPack', rarity: ITEMS.emergencyPack.rarity,
    transition: 'resolved', details: { granted: 5 } });
}
const started = performance.now();
const summary = summarizeRunHistoryV2(longRun.historyV2, longRun);
const summaryMs = performance.now() - started;

console.log(JSON.stringify({
  baselineCheckpointBytes,
  fullInventoryCheckpointBytes,
  checkpointDeltaBytes: fullInventoryCheckpointBytes - baselineCheckpointBytes,
  historyEvents: longRun.historyV2.length,
  itemLifecycleEvents: 1_500,
  summaryMs: Number(summaryMs.toFixed(3)),
  summarizedActivations: summary.items.experienced.activationsByItem.emergencyPack,
}, null, 2));
