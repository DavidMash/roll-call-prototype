import { it, expect } from 'vitest';
import { visitors, chooseSide, pathAt, dialogue, reaction } from './visitor';
import { assignmentReview } from '../assignmentReview';
import { currentQuest } from '../../game/quests';

it('prefers open ground and breaks equal density ties deterministically', () => {
  expect(chooseSide('a', 'houses', 'grass')).toBe('Right');
  expect(chooseSide('a', 'water', 'wall')).toBe('Left');
  expect(chooseSide('a', 'pine', 'wall')).toBe(chooseSide('a', 'pine', 'wall'));
  expect(chooseSide('a', 'pine', 'wall')).not.toBe(chooseSide('b', 'pine', 'wall'));
});
it.each(visitors)('prepares read-only %s examples without submitting the outcome', (id) => {
  for (const sample of ['full', 'partial', 'fail']) {
    const q = currentQuest(assignmentReview(id, 2, sample, 29))!;
    expect(q.stage).toBe('settlement');
    expect(q.character).toBe(id);
    expect(q.settlement).toBeUndefined();
    if (id !== 'hexer') expect(q.terms.settlementDialogue?.length).toBeGreaterThan(0);
  }
});
it('holds identity before dialogue and keeps the entrance mirrored', () => {
  expect([0, 1, 3, 2].map((i) => reaction[i][0])).toEqual([600, 800, 955, 1120]);
  for (const aspect of [0.45, 0.75, 1, 1.78, 2.18]) {
    for (let t = 0; t <= dialogue; t += 25) {
      const p = pathAt(t, 1, 2, aspect, false);
      expect(p.x + pathAt(t, -1, 2, aspect, false).x).toBeCloseTo(1);
      if (p.name) expect(p.camp).toBe(0);
      if (p.line) expect(p.name).toBe(1);
      if (t >= 2100) expect(p.opacity).toBe(1);
      expect(pathAt(t, 1, 2, aspect, true)).toMatchObject({ x: 0.5, y: 0.325, scale: 1 });
    }
  }
});
