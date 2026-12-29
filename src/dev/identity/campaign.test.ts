import { it, expect } from 'vitest';
import { checkpoint } from './campaign';
import { journey } from '../camp/journey';
import { fireIdentity, hues } from '../../components/infernoPalette';
import { dispatch } from '../../game/engine';

it.each(hues)('renders %s from committed level independently of payment and authored commands', (h) => {
  const i = hues.indexOf(h);
  const s = checkpoint('meter', i).run.state;
  const ready = dispatch(s, { type: 'CONTINUE_INFERNO_METER', infernoActionId: s.nextActionId }).state;
  const accepted = { type: 'ENGULF_NOW', infernoActionId: ready.nextActionId } as const;
  const control = dispatch(ready, accepted);
  expect(control.error).toBeFalsy();
  expect(fireIdentity(ready.engulfmentLevel)['data-hue']).toBe(h);
  const actual = dispatch(ready, accepted);
  expect(actual.state).toEqual(control.state);
  expect(actual.state.engulfmentLevel).toBe(i + 1);
  expect(actual.state.infernoMultiplier).toBe(ready.infernoEvaluation!.infernoMultiplierAfter);
  expect(fireIdentity(actual.state.engulfmentLevel)['data-hue']).toBe(hues[(i + 1) % 6]);
  expect(dispatch(actual.state, accepted).error).toBeTruthy();
  const declined = dispatch(ready, { type: 'NOT_YET', infernoActionId: ready.nextActionId });
  expect(declined.error).toBeFalsy();
  expect(declined.state.engulfmentLevel).toBe(i);
  expect(declined.state.infernoMultiplier).toBe(s.infernoMultiplier);
});
it.runIf(process.env.IDENTITY_SEARCH)(
  'bounded natural Deal search',
  () => {
    for (const seed of ['clock-22', 'castle-44', 'castle-87', 'dispatch-147', 'roll-1ulvv9w-1gxjgop']) {
      const {
        run: { state: s },
        metrics,
      } = journey(seed, 30, 'right', 'leg-19', 'buy');
      console.log(
        seed,
        metrics.clears,
        s.phase,
        s.engulfmentLevel,
        s.historyV2
          .filter((e) => e.kind === 'chapter_inferno' && e.step === 'evaluated')
          .map((e) => ('tier' in e ? e.tier : 0)),
      );
      expect(metrics.clears).toBeGreaterThanOrEqual(6);
    }
  },
  45000,
);
