import { expect, it } from 'vitest';
import { newRun, normalizeGameState } from './engine';
import {
  acquireItem,
  acquireItemsIntoEmptySlots,
  increaseItemCapacity,
  inventoryVisible,
  removeItem,
} from './items';
import { captureChapter, rewindChapter } from './chapterRewind';
import { encodePortableJson, decodePortableJson } from './portableJson';
import type { GameState } from './types';

const fresh = () => newRun('new-pockets', undefined, { rulesRevision: 29 }).state;
const restore = (s: GameState) =>
  normalizeGameState(decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState);

it('requires installation, survives depletion and stays isolated', () => {
  const s = fresh();
  s.itemInventory.nextItemId++;
  increaseItemCapacity(s);
  acquireItemsIntoEmptySlots(s, []);
  expect(() => acquireItem(s, 'pelt', 44)).toThrow();
  expect(inventoryVisible(restore(s))).toBe(false);
  const a = acquireItem(s, 'pelt');
  expect(s.roundCheckpoint?.board.itemInventory.discovered).toBe(true);
  removeItem(s, a.item.id);
  expect(inventoryVisible(restore(s))).toBe(true);
  expect(inventoryVisible(fresh())).toBe(false);
});
it('recognizes bulk grants and populated saves without a flag', () => {
  const s = fresh();
  acquireItemsIntoEmptySlots(s, ['timeMachine', 'pelt']);
  expect(s.itemInventory.discovered).toBe(true);
  delete s.itemInventory.discovered;
  expect(restore(s).itemInventory.discovered).toBe(true);
});
it.each([false, true])('rewinds discovery to the surviving checkpoint (prior discovery %s)', (prior) => {
  const s = fresh();
  if (prior) {
    removeItem(s, acquireItem(s, 'pelt').item.id);
    delete s.chapterOpening;
    captureChapter(s, 1);
  }
  const machine = acquireItem(s, 'timeMachine').item;
  s.nextHistorySeq++;
  rewindChapter(s, machine.id);
  expect(inventoryVisible(restore(s))).toBe(prior);
  expect(s.itemInventory.nextItemId).toBeGreaterThan(machine.id);
});
it.each([23, 27, 28] as const)('leaves historical revision %i inventory unchanged', (rulesRevision) => {
  const s = newRun('legacy', undefined, { rulesRevision }).state;
  expect(inventoryVisible(s)).toBe(true);
  acquireItem(s, 'pelt');
  expect(s.itemInventory.discovered).toBeUndefined();
});

import { SCENARIOS } from './scenarios';
import { MemoryRunRepository } from './runRepository';
import { sessionForState, chunkForResolution } from './ledger';
it('keeps the authored Scenario inventory presentation and production default', () => {
  const old = newRun('old').state;
  expect(old.rulesRevision).toBe(23);
  for (const scenario of SCENARIOS) {
    const s = newRun('scenario', { next: () => 0.5 }, { scenario }).state;
    expect(inventoryVisible(s)).toBe(true);
    expect(s.itemInventory.discovered).toBeUndefined();
  }
});
it('imports depleted storage on a separate repository without local preferences', async () => {
  const s = fresh();
  removeItem(s, acquireItem(s, 'pelt').item.id);
  const source = new MemoryRunRepository(),
    target = new MemoryRunRepository();
  await source.commit('normal', sessionForState(s), [chunkForResolution(s, null, null, 0)]);
  await target.importSnapshot((await source.exportSnapshot('normal'))!, { replaceExisting: false });
  const restored = (await target.load('normal'))!.session.state;
  expect(restored.itemInventory.slots.every((i) => !i)).toBe(true);
  expect(inventoryVisible(restored)).toBe(true);
});
