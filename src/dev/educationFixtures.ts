import { FINAL_RIGHT_HAND_ORDER, HANDS } from '../game/hands';
import type { Education } from '../game/combatProfiles';

// Diagnostic snapshots only. A lower-level gear override hides physically impossible Hands.
export function reviewEducation(name: string | null, count: number): Education | undefined {
  if (name !== 'Graduate' && name !== 'Taught') return;
  const hands = FINAL_RIGHT_HAND_ORDER.filter(
    (h) => (name === 'Graduate' || h === 'pair') && HANDS[h].size! <= count,
  );
  return Object.fromEntries(
    hands.map((h, i) => [
      h,
      { baseline: 5, level: h === 'pair' ? 1 : 50, chapter: h === 'pair' ? 2 : 66 + i },
    ]),
  );
}
