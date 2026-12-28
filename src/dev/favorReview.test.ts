import { expect, it } from 'vitest';
import { assignmentReview, issuers } from './assignmentReview';
import { assignmentLines, meeting, presenterLine } from '../game/assignmentLines';
import { currentQuest, questCommand } from '../game/quests';
import { dispatch, normalizeGameState } from '../game/engine';
import { interruption, resolveRevenge, retaliation, retaliationChance } from './retaliation';

it.each(issuers)('reads %s dialogue without mutating the contract or consuming rolls', (id) => {
  for (const value of [-3, -2, -1, 0, 1, 2, 3]) {
    const s = assignmentReview(id, 2, 'offer', 29, false, value);
    const q = currentQuest(s)!;
    const before = structuredClone(s);
    expect(presenterLine(s, q, true)).toBe(assignmentLines[id][meeting(value, 0)][0]);
    expect(s).toEqual(before);
    expect(presenterLine({ ...s, rulesRevision: 28 }, q, true)).toBeUndefined();
  }
  for (const scene of ['full', 'fail']) {
    const s = assignmentReview(id, 2, scene, 29);
    const q = currentQuest(s)!;
    const restored = normalizeGameState(structuredClone(s));
    const text = presenterLine(s, q);
    expect(text).toBeTruthy();
    expect(presenterLine(restored, currentQuest(restored)!)).toBe(text);
  }
});
it.each(['seized', 'sold', 'surrendered', 'partial', 'fail', 'full'])(
  'distinguishes Cartel evidence %s',
  (scene) => {
    const s = assignmentReview('cartel', 2, scene, 29);
    const key = scene === 'seized' ? 'confiscated' : scene === 'fail' ? 'missing' : scene;
    expect(presenterLine(s, currentQuest(s)!)).toBe(
      assignmentLines.cartel[key as keyof typeof assignmentLines.cartel][0],
    );
  },
);
it('reacts to betrayal before the penalty', () => {
  const s = assignmentReview('cartel', 2, 'full', 29, false, 2);
  const next = dispatch(s, questCommand(currentQuest(s)!, 'REVIEW_REFUSAL')).state;
  expect(presenterLine(next, currentQuest(next)!)).toBe(assignmentLines.cartel.surprise[0]);
});
it('isolates a single deterministic post-failure ticket and bounded victory credit', () => {
  expect([-3, -2, -1, 0, 1, 2, 3].map((f) => retaliationChance(f))).toEqual([1, 0.5, 0, 0, 0, 0, 0]);
  for (const value of [0, -1, -2, -3]) {
    const s = assignmentReview('hexer', 2, 'fail', 29, false, value);
    const q = currentQuest(s)!;
    expect(retaliation(s.seed, q, -3)).toBeUndefined();
    const result = dispatch(s, questCommand(q, 'SETTLE_QUEST'));
    expect(result.error).toBeFalsy();
    const t = result.state.quests!;
    const f = t.favor.hexer!;
    expect(f).toBe(Math.max(-3, value - 1));
    const settled = t.contracts.at(-1)!;
    const seen = new Set<boolean>();
    for (let i = 0; i < 40; i++) {
      const seed = 'probe-' + i;
      const ticket = retaliation(seed, settled, f);
      seen.add(!!ticket);
      expect(retaliation(seed, structuredClone(settled), f)).toEqual(ticket);
      if (ticket) {
        expect(ticket.round).toBe(30);
        expect(resolveRevenge(ticket, true).favor).toBe(f + 1);
        expect(resolveRevenge(ticket, false).favor).toBe(f);
      }
    }
    expect(seen).toEqual(new Set(f === -3 ? [true] : f === -2 ? [false, true] : [false]));
    expect(result.state.routing?.stops.length ?? 0).toBe(0);
  }
  const s = assignmentReview('hexer', 2, 'full', 29);
  const next = dispatch(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST')).state;
  expect(retaliation(s.seed, next.quests!.contracts.at(-1)!, -3)).toBeUndefined();
  expect(interruption(['merchant', 'police', 'traveler', 'hexer', 'quest', 'enforcer'])).toEqual({
    next: 'enforcer',
    carry: ['hexer'],
  });
  expect(interruption(['police', 'hexer']).next).toBe('hexer');
});
