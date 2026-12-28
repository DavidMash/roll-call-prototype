import { it, expect } from 'vitest';
import { journey } from './journey';
it.each(['clock-22', 'castle-87', 'castle-44', 'dispatch-147', 'roll-1ch0wml-yoi6c9'])(
  'Right Hand progression reaches global Round 9 on %s',
  (seed) => {
    for (const v of [24, 25] as const) {
      const { metrics: m, run } = journey(seed, v, 'right');
      expect(m.clears).toBe(9);
      expect(m.hearts).toBeGreaterThan(0);
      expect(run.state.shop?.arrival).toBe(v === 25 ? 'Smith' : undefined);
      expect(m.smith).toBe(run.state.temper);
      if (seed === 'clock-22') expect(m.pairs).toEqual(expect.arrayContaining(['fusion', 'forge']));
    }
  },
);
