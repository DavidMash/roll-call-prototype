import { it, expect } from 'vitest';
import { collection } from './resolutionLedger';
import { overkillReview } from '../dev/overkillReview';
import { kingdomFixture } from '../dev/kingdoms/fixtures';
import { dispatch } from '../game/engine';
import { Resolver } from '../game/effects';
import { grantItem } from '../game/items';
import { legalHandCombinations } from '../game/selection';
import { projectHandPlayback } from '../game/handPlayback';
import { POT_IDS } from '../game/treasuries';
import { isPresentationSilentEvent } from '../game/playback';
import type { GameState } from '../game/types';

function clear(s: GameState) {
  const r = dispatch(s, { type: 'PLAY', hand: 'chance', dieIds: legalHandCombinations(s, 'chance')[0] });
  expect(r.error).toBeUndefined();
  const ledger = collection(r.state)!;
  expect(ledger).toBeTruthy();
  const { total } = ledger;
  expect(total.gold).toBe(r.state.gold - r.state.lastRoundPayout!.heldGoldSnapshot);
  expect(total.temper).toBe(r.state.roundSummary!.temper.total);
  const rng = r.state.rngState;
  const events = structuredClone(r.events);
  for (const speed of ['instant', 'sequenced', 'accelerated'] as const) {
    const frames = projectHandPlayback(r, true, speed).events;
    expect(
      frames.some(
        (e) => e.rollReason === 'winning_settle' || e.scoreAward?.roll?.rollReason === 'winning_settle',
      ),
    ).toBe(false);
    const shown = frames.find((e) => e.type === 'ROUND_SUMMARY_SHOWN')!;
    expect(shown.board.dice.map((d) => d.value)).toEqual(s.dice.map((d) => d.value));
    expect(frames.filter((e) => e.treasuryCredit && !isPresentationSilentEvent(e))).toHaveLength(0);
  }
  expect(r.state.rngState).toEqual(rng);
  expect(r.events).toEqual(events);
  expect(collection(r.state)).toEqual(ledger);
  return ledger;
}
it.each(POT_IDS)('holds %s in exactly one collection', (id) => {
  const s = kingdomFixture('clockwork', 'treasury-payout', false, id, 'fresh', true, true, true).state;
  const l = clear(s);
  expect(l.rows.filter((r) => r.label === 'Treasury pot')).toHaveLength(1);
});
it.each(['exact', 'narrow', 'strong', 'terminal', 'rich', 'partial'])('reconciles %s', (key) => {
  const s = overkillReview(key),
    l = clear(s);
  const row = (label: string) => l.rows.find((r) => r.label === label)!;
  expect(row('Overkill').value).toBe(['rich', 'partial'].includes(key) ? 15 : key === 'strong' ? 5 : 0);
  expect(row('Unused rerolls')).toMatchObject({ value: key === 'partial' ? 2 : 3, cap: 3 });
  expect(row('Interest').value).toBe(['rich', 'partial'].includes(key) ? 10 : key === 'terminal' ? 1 : 0);
  if (key === 'terminal') expect(l.delivered).toBe('Golden +1G · Jackpot +6G');
});
it('includes banked refresh, winning Hot Iron and expiring Tax Evasion', () => {
  const s = overkillReview('rich');
  new Resolver(s).addTemper(2, 'boardRefresh', 'Refresh');
  for (const type of ['taxEvasion', 'hotIron'] as const) {
    const item = grantItem(s, type);
    item.state = 'active';
    item.active = type === 'taxEvasion' ? { kind: type, roundsRemaining: 1 } : { kind: type };
  }
  const l = clear(s);
  expect(l.total.temper).toBe(42);
  expect(l.rows.find((r) => r.label === 'Interest')).toMatchObject({ value: 20, cap: 20 });
});
it('excludes previous revisions, provisional and mismatched receipts', () => {
  const s = overkillReview('strong');
  expect(collection(s)).toBeNull();
  const win = dispatch(s, {
    type: 'PLAY',
    hand: 'chance',
    dieIds: legalHandCombinations(s, 'chance')[0],
  }).state;
  win.rulesRevision = 29;
  expect(collection(win)).toBeNull();
  win.rulesRevision = 30;
  win.gold--;
  expect(collection(win)).toBeNull();
});
