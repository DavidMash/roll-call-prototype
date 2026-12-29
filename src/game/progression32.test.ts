import { it, expect } from 'vitest';
import { newRun, dispatch, normalizeGameState } from './engine';
import { interestForGoldAtCap, roundReward } from './config';
import { snapshotRuleset, rulesRevision, CURRENT_RULES_REVISION } from './rulesRevision';
import { previewForge } from './forge';
import { rosterDice } from './inventory';
import { createCollectibleDie } from './dice';
import { overkillTemper } from './overkill';
import { progressionReview } from '../dev/progressionReview';
import { legalHandCombinations } from './selection';
import { collection } from '../components/resolutionLedger';
import { countedPowers, perceivedFlamePower, createInfernoEvaluation } from './engulfment';
import { infernoMeterPosition } from './infernoMeter';
import { placeFlameInstance } from './flames';
import { appendEvidenceRound } from '../dev/evidenceRound';
import { encodePortableJson, decodePortableJson } from './portableJson';
import type { GameState } from './types';
const restore = (s: GameState) =>
  normalizeGameState(decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState);
it('separates historical snapshots and the production default', () => {
  expect(CURRENT_RULES_REVISION).toBe(23);
  for (const r of [23, 31, 32]) expect(rulesRevision(snapshotRuleset(r))).toBe(r);
  expect(roundReward(1, 31)).toBe(5);
  expect(interestForGoldAtCap(50, 10, 1, 31)).toBe(10);
  expect(
    newRun('old', undefined, { rulesRevision: 31 }).state.infernoRewards.upgrades.overkillTemperCap,
  ).toBe(5);
});
it('checks all savings boundaries with Tax Evasion, ordinary and upgraded caps', () => {
  for (const cap of [10, 15, 25])
    for (const tax of [1, 2])
      for (let i = 1; i <= 26; i++)
        for (const delta of [-1, 0, 1])
          expect(interestForGoldAtCap(5 * 2 ** (i - 1) + delta, cap, tax, 32)).toBe(
            Math.min(cap, i - Number(delta < 0)) * tax,
          );
});
it('awards each fifth at extreme scales', () => {
  const g = 10n ** 400n;
  for (const cap of [10, 15, 20])
    for (let n = 0; n <= 22; n++)
      for (const d of [-1n, 0n, 1n])
        expect(overkillTemper(g + (g * BigInt(n)) / 5n + d, g, cap)).toBe(
          Math.max(0, Math.min(cap, n - Number(d < 0))),
        );
});
it.each(['early', 'held', 'cap', 'upgrade', 'tax'])('settles and restores %s', (key) => {
  const s = progressionReview(key);
  if (key === 'tax') s.specialOfferEffects.taxEvasionRounds = 1;
  const out = dispatch(s, { type: 'PLAY', hand: 'chance', dieIds: legalHandCombinations(s, 'chance')[0] });
  expect(out.error).toBeFalsy();
  const p = out.state.lastRoundPayout!;
  expect(p.heldGoldSnapshot).toBe(s.gold);
  expect(p.baseGold).toBe(10);
  expect(p.interestGold).toBe(key === 'cap' ? 10 : key === 'tax' ? 8 : key === 'early' ? 0 : 4);
  expect(out.state.gold).toBe(s.gold + p.totalRoundRewardGold);
  const ledger = collection(restore(out.state))!;
  expect(ledger.total.temper).toBe(key === 'upgrade' ? 20 : 10);
  expect(ledger.rows.find((x) => x.label === 'Interest')!.detail.includes('Next Interest')).toBe(
    key !== 'cap',
  );
});
it.each(['match', 'mixed'])('charges the quoted price once for %s', (key) => {
  let s = progressionReview(key);
  const [a, b] = rosterDice(s);
  const quote = previewForge(a, b, 32);
  expect(quote.cost).toBe(key === 'match' ? 10n : previewForge(a, b, 31).cost);
  s = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: a.id }).state;
  s = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: b.id }).state;
  const paid = dispatch(restore(s), { type: 'CONFIRM_FORGE' });
  expect(paid.error).toBeFalsy();
  expect(paid.state.temper).toBe(50 - Number(quote.cost));
  expect(dispatch(paid.state, { type: 'CONFIRM_FORGE' }).error).toBeTruthy();
});
it('doubles matching costs before Hollow and preserves levels', () => {
  for (const n of [1, 2, 3, 4, 5, 10]) {
    const a = createCollectibleDie(12, 'jackpot', n),
      b = createCollectibleDie(13, 'jackpot', n);
    expect(previewForge(a, b, 32).cost).toBe(BigInt(4 * n));
    expect(previewForge(a, b, 31).cost).toBe(BigInt(2 * n));
    expect(previewForge(a, b, 32).effects[0].level).toBe(2 * n);
  }
  expect(previewForge(createCollectibleDie(1, 'hollow'), createCollectibleDie(2, 'hollow'), 32).cost).toBe(
    1n,
  );
});
it('drops the first minimum only in complete windows', () => {
  const powers = [18, 18, 18, 18, 18, 1];
  expect(perceivedFlamePower(countedPowers(powers, 31))).toBeCloseTo(11.12, 1);
  expect(perceivedFlamePower(countedPowers(powers, 32))).toBeCloseTo(18);
  expect(countedPowers([2, 3, 2, 5, 6, 7], 32)).toEqual([3, 2, 5, 6, 7]);
  for (let i = 1; i < 6; i++) expect(countedPowers(powers.slice(-i), 32)).toHaveLength(i);
});
it('requires qualifying real power and a sufficient legal Die', () => {
  const s = newRun('quote', undefined, { rulesRevision: 32 }).state;
  const f = placeFlameInstance(s, 'ultimate', 100);
  for (let i = 1; i <= 3; i++) appendEvidenceRound(s, i, [{ instanceId: f.instanceId, factor: 12 }]);
  expect(createInfernoEvaluation(s)).toBeNull();
  const id = s.diceInventory.nextDieId++;
  s.diceInventory.storage[0] = id;
  for (const level of [8, 9, 30]) {
    s.diceInventory.instances[id] = createCollectibleDie(id, 'basic', level);
    expect(createInfernoEvaluation(s)?.tier).toBe(level === 8 ? undefined : level === 9 ? 1 : 2);
  }
  s.diceInventory.instances[id] = createCollectibleDie(id, 'greedy', 30);
  expect(createInfernoEvaluation(s)).toBeNull();
  s.diceInventory.instances[id] = createCollectibleDie(id, 'basic', 500);
  s.flameSlots.fill(null);
  placeFlameInstance(s, 'momentum', 100);
  expect(createInfernoEvaluation(s)).toBeNull();
});
it.each(['bridge', 'overflow'])('persists a finite meter, accepts or refuses %s', (key) => {
  const s = restore(progressionReview(key)),
    m = s.infernoMeter.current!;
  const q = s.infernoEvaluation!;
  expect(q.selectedEffectiveValue).toBe(key === 'bridge' ? 12 : 4);
  expect(q.flamesSnuffed).toHaveLength(key === 'bridge' ? 2 : 1);
  expect(q.flameInterest).toBeLessThan(0);
  expect(q.finalInterest).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(infernoMeterPosition(m.dieFinalPower!, m.checkpointCount, m.scaleMaxPower))).toBe(
    true,
  );
  const ready = dispatch(s, { type: 'CONTINUE_INFERNO_METER', infernoActionId: s.nextActionId }).state;
  const action = { type: 'ENGULF_NOW', infernoActionId: ready.nextActionId } as const;
  const yes = dispatch(restore(ready), action);
  expect(yes.error).toBeFalsy();
  expect(yes.state.infernoMultiplier).toBe(q.infernoMultiplierAfter);
  expect(yes.state.diceInventory.storage[0]).toBeNull();
  expect(dispatch(yes.state, action).error).toBeTruthy();
  const no = dispatch(ready, { type: 'NOT_YET', infernoActionId: ready.nextActionId });
  expect(no.error).toBeFalsy();
  expect(no.state.infernoMultiplier).toBe(1n);
  expect(no.state.infernoDealCooldownRounds).toBe(0);
  expect(no.state.diceInventory.storage[0]).toBe(q.requestedDieId);
});

import { journey } from '../dev/camp/journey';
import { Resolver } from './effects';
import { infernoRewardEligible } from './infernoRewards';
import { infernoDiePowerRange, infernoMeterScaleMax } from './infernoMeter';
import {
  INFERNO_TIER_POWER_THRESHOLDS,
  infernoPowerForInterest,
  flameInterest,
  evaluateEngulfmentOffering,
  ownedEngulfmentAssets,
} from './engulfment';
it.each([31, 32, 33, 34] as const)('replays a real first clear at revision %i', (rev) => {
  const { chunks, run } = journey('clock-22', rev, 'train', 'receipt');
  let s = newRun('clock-22', undefined, { rulesRevision: rev }).state;
  for (const chunk of chunks.slice(1)) {
    const r = dispatch(s, chunk.action!);
    expect(r.error).toBeFalsy();
    expect(r.ledgerChunk.events).toEqual(chunk.events);
    s = r.state;
  }
  expect(s.gold).toEqual(run.state.gold);
  expect(s.lastRoundPayout!.baseGold).toBe(rev >= 32 ? 10 : 5);
  expect(restore(s).gold).toBe(s.gold);
});
it.each([31, 32] as const)('keeps the second upgrade useful and caps at 20 on %i', (rev) => {
  let s = newRun('capacity', undefined, { rulesRevision: rev }).state;
  for (const id of ['temperCapacity', 'temperCapacity2'] as const) {
    expect(infernoRewardEligible(s, id)).toBe(true);
    s.phase = 'infernoReward';
    s.infernoRewards.pending = {
      screenNumber: ++s.infernoRewards.screenCount,
      offers: [id],
      recycledOfferIds: [],
      makeRoomOfferId: null,
      claimCount: 1,
      claimedOnScreen: [],
    };
    const out = dispatch(s, { type: 'CHOOSE_INFERNO_REWARD', offerId: id });
    expect(out.error).toBeFalsy();
    s = out.state;
    expect(s.infernoRewards.upgrades.overkillTemperCap).toBe(
      id === 'temperCapacity2' ? 20 : rev === 32 ? 15 : 10,
    );
    expect(infernoRewardEligible(s, id)).toBe(false);
  }
});
it('preserves Jackpot payout only for participating Dice', () => {
  const s = progressionReview('match');
  const [a, b] = rosterDice(s);
  const resolver = new Resolver(s);
  expect(resolver.resolveJackpot([])).toBe(0);
  expect(resolver.resolveJackpot([a.id])).toBe(6);
  expect(resolver.resolveJackpot([b.id])).toBe(9);
});
it('uses a separate minimum per offering and excludes abandoned and roadside evidence', () => {
  const s = newRun('window', undefined, { rulesRevision: 32 }).state;
  const f = placeFlameInstance(s, 'oneShort', 100),
    g = placeFlameInstance(s, 'heavyHitters', 100);
  for (let i = 1; i <= 6; i++)
    appendEvidenceRound(s, i, [
      { instanceId: f.instanceId, factor: i === 1 ? 1 : 6 },
      { instanceId: g.instanceId, factor: i === 2 ? 1 : 3 },
    ]);
  const first = s.nextHistorySeq;
  appendEvidenceRound(s, 7, [{ instanceId: f.instanceId, factor: 100 }]);
  s.historyV2.push({
    kind: 'checkpoint_restored',
    seq: s.nextHistorySeq++,
    actionId: s.nextActionId++,
    reason: 'time_travel',
    preservedState: 'chapter_opening',
    abandonedFromSeq: first,
    abandonedThroughSeq: s.nextHistorySeq - 2,
  } as unknown as GameState['historyV2'][number]);
  const n = s.historyV2.length;
  appendEvidenceRound(s, 8, [{ instanceId: f.instanceId, factor: 100 }]);
  for (const e of s.historyV2.slice(n)) e.nonQualifyingBattle = true;
  const assets = ownedEngulfmentAssets(s);
  const power = (ix: number) => evaluateEngulfmentOffering(s, [assets[ix]]).offeringMultiplier;
  expect(power(0)).toBeCloseTo(6);
  expect(power(1)).toBeCloseTo(3);
  expect(evaluateEngulfmentOffering(s, assets).offeringMultiplier).toBeCloseTo((6 * 18 ** 4) ** 0.2);
});
it('preserves meter checkpoint boundaries and signed interest', () => {
  const q = progressionReview('bridge').infernoEvaluation!;
  expect(flameInterest(15, 32)).toBe(0);
  expect(flameInterest(12, 32)).toBeCloseTo(-6.6943, 3);
  for (const t of INFERNO_TIER_POWER_THRESHOLDS)
    for (const delta of [-1e-6, 0, 1e-6]) {
      const finalInterest = flameInterest(t + delta, 32);
      const p = infernoDiePowerRange({ ...q, finalInterest })!;
      expect(p.final).toBe(infernoPowerForInterest(finalInterest));
      expect(Number.isFinite(infernoMeterPosition(p.final, 6, infernoMeterScaleMax(6, p.final)))).toBe(true);
    }
});

it('explains the next threshold and correct ceiling at every savings boundary', () => {
  for (const multiplier of [1, 2]) {
    const start = progressionReview('held');
    // Carry the final active charge into the Round checkpoint, as on real entry.
    start.specialOfferEffects.taxEvasionRounds = multiplier - 1;
    start.roundCheckpoint!.board.specialOfferEffects.taxEvasionRounds = multiplier - 1;
    const dieIds = legalHandCombinations(start, 'chance')[0];
    for (const cap of [10, 15, 25]) {
      start.infernoRewards.upgrades.interestCap = cap;
      for (let n = 1; n <= cap + 1; n++) {
        for (const delta of [-1, 0, 1]) {
          const held = 5 * 2 ** (n - 1) + delta;
          start.gold = held;
          const s = dispatch(start, { type: 'PLAY', hand: 'chance', dieIds }).state;
          const row = collection(s)!.rows.find((r) => r.label === 'Interest')!;
          expect(row.cap).toBe(cap * multiplier);
          expect(row.detail).toContain('Gold held ' + held + 'G.');
          const level = n - Number(delta < 0);
          if (level >= cap) expect(row.detail).not.toContain('Next Interest');
          else {
            const next = 5 * 2 ** level;
            expect(row.detail).toContain('Next Interest at ' + next + 'G (' + (next - held) + 'G more).');
          }
        }
      }
    }
  }
});

it('restores a cancelled Forging selection without spending or combining', () => {
  let s = progressionReview('match');
  const original = rosterDice(s);
  for (const [i, socket] of (['A', 'B'] as const).entries())
    s = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket, dieId: original[i].id }).state;
  const cancel = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: null });
  expect(cancel.error).toBeFalsy();
  const restored = restore(cancel.state);
  expect(dispatch(restored, { type: 'CONFIRM_FORGE' }).error).toBeTruthy();
  expect(restored.temper).toBe(50);
  expect(rosterDice(restored)).toEqual(original);
});
