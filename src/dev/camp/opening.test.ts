import { it, expect } from 'vitest';
import { suggested } from '../campaign';
import { journey } from './journey';
import { dispatch, newRun } from '../../game/engine';
import { grantItem } from '../../game/items';
import { MemoryRunRepository } from '../../game/runRepository';
it('keeps initial physical dice and RNG', () => {
  const fresh = ([23, 24, 25, 26] as const).map((r) => newRun('clock-22', undefined, { rulesRevision: r }));
  expect(fresh[3].events.slice(0, 3).map((e) => e.type)).toEqual([
    'CHAPTER_STARTED',
    'MAP_TRANSITION',
    'ROUND_STARTED',
  ]);
  expect(fresh[3].state.dice).toEqual(fresh[2].state.dice);
  expect(fresh[3].state.randomState).toEqual(fresh[2].state.randomState);
});
it.each(['inferno', 'gift', 'invest', 'opening', 'full', 'third'])('restores %s', async (stop) => {
  const { run, chunks } = journey(
    stop === 'third' ? 'castle-44' : 'clock-22',
    26,
    ['full', 'third'].includes(stop) ? 'right' : 'balanced',
    stop,
  );
  const s = run.state;
  if (stop === 'full') expect(s.quests?.opportunities).toContain(2);
  expect(s.phase).not.toBe('lost');
  const a = new MemoryRunRepository(),
    b = new MemoryRunRepository();
  await a.commit('normal', run.session, chunks);
  await b.importSnapshot(await a.exportSnapshot('normal'), { replaceExisting: false });
  const copy = (await b.load('normal'))!.session.state;
  expect(copy.chapterOpening).toEqual(s.chapterOpening);
  if (stop === 'third') {
    expect(s.round).toBe(12);
    let state = copy;
    for (let i = 0; i < 24 && state.phase !== 'shop'; i++) {
      const a = suggested(state, false);
      const r = dispatch(state, state.infernoVisit ? { ...a, infernoActionId: state.nextActionId } : a);
      expect(r.error).toBeFalsy();
      state = r.state;
    }
    expect(state.phase).toBe('shop');
    expect(state.chapterOpening?.chapter).toBe(3);
    expect(state.campLevel).toBe(4);
    expect(state.shop?.arrival).toBeUndefined();
    return;
  }
  expect(s.chapterOpening?.chapter).toBe(2);
  if (stop === 'full' || stop === 'opening') {
    expect(s.shop?.arrival).toBeUndefined();
    const item = grantItem(copy, 'timeMachine');
    const r = dispatch(copy, { type: 'ACTIVATE_ITEM', itemId: item.id });
    expect(r.error).toBeFalsy();
    expect(r.state.infernoVisit?.stage).toBe('intro');
    expect(r.state.campLevel).toBe(2);
    expect(r.state.itemInventory.slots.some((x) => x?.id === item.id)).toBe(false);
    expect(r.state.gold).toBe(
      journey('clock-22', 26, stop === 'full' ? 'right' : 'balanced', 'inferno').run.state.gold,
    );
  }
});
