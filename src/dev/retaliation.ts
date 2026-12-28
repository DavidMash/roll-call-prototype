export * from '../game/retaliation';
const priority = ['enforcer', 'hexer', 'police', 'quest', 'traveler', 'merchant'] as const;
export function interruption(eligible: readonly (typeof priority)[number][]) {
  const ordered = priority.filter((x) => eligible.includes(x));
  return { next: ordered[0], carry: ordered.slice(1).filter((x) => x === 'hexer' || x === 'enforcer') };
}
