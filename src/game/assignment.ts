import type { Quest } from './quests';
import { SPECIAL_DICE } from './specialDice';

export function contractGold(q: Quest, levels: Quest['progress'], success: boolean) {
  const units = q.terms.requirements.reduce((n, r) => n + Math.min(r.required, levels[r.id] ?? 0), 0);
  if (success) return q.terms.expectedGold;
  if (!q.cartel) return Math.round((units * 5 * (6 - q.arrival!)) / 2);
  // Use the accepted quote even when restoring an earlier pricing schedule.
  const requested = q.terms.requirements.reduce((n, row) => n + row.required, 0);
  return Math.round((units * q.terms.expectedGold) / (2 * requested));
}

export function assignWindow(q: Quest, round: number, revision = 28) {
  const leg = ((round - 1) % 6) + 1;
  if (leg > 3) throw Error('Quest window closed');
  q.arrival = leg;
  q.allowance = 1;
  const t = q.terms,
    r = t.requirements[0];
  if (q.delivery || q.cartel) {
    const n = t.requirements.reduce((sum, row) => sum + row.required, 0);
    t.expectedGold = n * (q.cartel && revision >= 29 ? 15 : (q.cartel ? 7 : 5) * (6 - leg));
    t.objective = `Deliver ${n} ${q.cartel ? 'Contraband' : 'Cargo'} Dice to the final Camp.`;
  } else if (q.collection) {
    const price = (q.collection.unitPrice = SPECIAL_DICE[q.collection.type].purchasePrice);
    t.expectedGold = Math.round(price * r.required * 1.5);
    t.objective = `Deliver ${r.required} ${r.label} level${r.required === 1 ? '' : 's'} to the final Camp.`;
  } else if (q.hunt) {
    const required = leg === 1 ? 3 : 2;
    t.requirements = [{ id: 'pelts', label: 'Pelts', required }];
    t.objective = `Deliver at least ${required} Pelts to the final Camp.`;
  } else if (q.lesson) {
    r.required = lessonTarget(r.required, leg);
    t.failureConditions = ['Finish teaching by the final Camp.'];
  }
}
export function lessonTarget(tier: number, leg = 1) {
  return tier === 4 && leg > 1 ? 3 : tier === 3 && leg === 3 ? 2 : tier;
}
