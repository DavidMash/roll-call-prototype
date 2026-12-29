import { it, expect } from 'vitest';
import { dispatch } from '../game/engine';
import { MemoryRunRepository } from '../game/runRepository';
import { currentQuest, questCommand } from '../game/quests';
import type { Action } from '../game/types';
import { suggested } from './campaign';
import { journey } from './camp/journey';

it('reconstructs the seeded settlement suffix across devices with exactly one receipt and one Item', async () => {
  const { run, chunks } = journey('castle-87', 29, 'right', 'leg-19', 'pass', 'settlement');
  const origin = new MemoryRunRepository(),
    device = new MemoryRunRepository();
  await origin.commit('normal', run.session, chunks);
  const start = (await origin.exportSnapshot('normal'))!;
  await device.importSnapshot(start, { replaceExisting: false });
  let s = (await device.load('normal'))!.session.state;
  const balance = s.gold;
  expect(s.round).toBe(17);
  const accepted: Action[] = [];
  async function act(a: Action) {
    const r = dispatch(s, a);
    expect(r.error, a.type).toBeFalsy();
    accepted.push(r.ledgerChunk.action!);
    await device.commit('normal', r.session, [r.ledgerChunk]);
    s = (await device.load('normal'))!.session.state;
  }
  await act({ type: 'CONTINUE_ROUND_SUMMARY' });
  for (const type of ['REVIEW_HANDOVER', 'SETTLE_QUEST'] as const)
    await act(questCommand(currentQuest(s)!, type));
  expect(s.gold).toBe(balance + 75);
  expect(dispatch(s, accepted[2]).error).toBeTruthy();
  await act(suggested(s, false));
  await act({ type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  expect(s.itemInventory.slots.filter(Boolean)).toHaveLength(1);
  expect(s.quests?.contracts.at(-1)?.stage).toBe('completed');
  let replay = (await origin.load('normal'))!.session.state;
  for (const a of accepted) {
    const r = dispatch(replay, a);
    expect(r.error).toBeFalsy();
    replay = r.state;
  }
  expect(replay.gold).toBe(s.gold);
  expect(replay.quests).toEqual(s.quests);
  expect(replay.itemInventory).toEqual(s.itemInventory);
  expect(replay.nextHistorySeq).toBe(s.nextHistorySeq);
  expect(replay.shop?.arrival).toBeUndefined();
}, 15000);
