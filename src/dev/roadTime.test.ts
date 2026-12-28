import { it, expect } from 'vitest';
import { frame } from './roadTime';
it('pauses at a fixed point and charges only the remaining movement', () => {
  for (const t of [0.4, 0.5, 0.6]) {
    const m = 1200 * t;
    expect(frame(m - 1, t, 460, true, false).waiting).toBe(false);
    expect(frame(m + 230, t, 460, true, false)).toMatchObject({ t, pulse: 1, decision: false });
    expect(frame(4000, t, 460, true, false)).toMatchObject({ t, decision: true });
    expect(frame(m, t, 460, false, false)).toMatchObject({ t, waiting: false });
    expect(frame(1200, t, 460, false, false).t).toBe(1);
    expect(frame(m + 150, t, 460, true, true)).toMatchObject({ t, pulse: 0 });
  }
});
