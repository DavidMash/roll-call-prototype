import { it, expect } from 'vitest';
import { assignmentReview } from './assignmentReview';
import { assignWindow, contractGold } from '../game/assignment';
import { currentQuest } from '../game/quests';
import { normalizeGameState } from '../game/engine';

it.each([1, 2, 3])('preserves earlier quotes and pays 15 per requested level on approach %i', (leg) => {
  for (const revision of [28, 29] as const) {
    const s = normalizeGameState(assignmentReview('cartel', leg, 'full', revision));
    const q = currentQuest(s)!;
    const rate = revision === 29 ? 15 : 7 * (6 - leg);
    expect(q.terms.expectedGold).toBe(rate * q.cartel!.shipment.length);
    for (const required of [2, 3, 4]) {
      q.terms.requirements = [{ id: 'test', label: 'test', required }];
      assignWindow(q, s.round - 5 + leg, revision);
      expect(q.terms.expectedGold).toBe(rate * required);
      expect(contractGold(q, { test: 1 }, false)).toBe(Math.round(rate / 2));
      expect(contractGold(q, { test: 99 }, true)).toBe(rate * required);
    }
    const cargo = currentQuest(assignmentReview('caravan', leg, 'offer', revision))!;
    expect(cargo.terms.expectedGold).toBe(
      5 * (6 - leg) * cargo.terms.requirements.reduce((sum, row) => sum + row.required, 0),
    );
  }
});
