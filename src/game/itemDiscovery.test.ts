import { expect, it } from 'vitest';
import { newRun, normalizeGameState } from './engine';
import { acquireItem, acquireItemsIntoEmptySlots, increaseItemCapacity, inventoryVisible, removeItem } from './items';
import { captureChapter, rewindChapter } from './chapterRewind';
import { encodePortableJson, decodePortableJson } from './portableJson';
import type { GameState } from './types';

const fresh = () => newRun('new-pockets', undefined, {rulesRevision: 29}).state;
const restore = (s: GameState) => normalizeGameState(decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState);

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
  acquireItemsIntoEmptySlots(s, ['timeMachine','pelt']);
  expect(s.itemInventory.discovered).toBe(true);
  delete s.itemInventory.discovered;
  expect(restore(s).itemInventory.discovered).toBe(true);
});
it.each([false,true])('rewinds discovery to the surviving checkpoint (prior discovery %s)', prior => {
  const s = fresh();
  if(prior){
    removeItem(s,acquireItem(s,'pelt').item.id);
    delete s.chapterOpening;
    captureChapter(s,1);
  }
  const machine = acquireItem(s,'timeMachine').item;
  s.nextHistorySeq++;
  rewindChapter(s,machine.id);
  expect(inventoryVisible(s)).toBe(prior);
  expect(s.itemInventory.nextItemId).toBeGreaterThan(machine.id);
});
it.each([23,27,28] as const)('leaves historical revision %i inventory unchanged',rulesRevision=>{
  const s = newRun('legacy',undefined,{rulesRevision}).state;
  expect(inventoryVisible(s)).toBe(true);
  acquireItem(s,'pelt');
  expect(s.itemInventory.discovered).toBeUndefined();
});
