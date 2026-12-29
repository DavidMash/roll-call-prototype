import { POT_RULESET, CAMP_RULESET, DEPARTURE_RULESET, ROAD_RULESET, CONTRACT_RULESET, DISCOVERY_RULESET, REVENGE_RULESET, DUNGEON_RULESET, PROGRESSION_RULESET, INTEREST_RULESET, POWER_RULESET, SUSTAINED_RULESET, IMMEDIATE_TREASURY_RULESET, CARTEL_RULESET, GUARDIAN_RULESET, WORLD_RULESET, BALANCE_16_RULESET, CHAPTER_INFERNO_RULESET, TREASURY_RULESET, MERCHANT_RULESET } from './rulesRevision';
import { CONTRABAND_RULESET, KINGDOM_RULESET, HEXER_RULESET, HUNTER_RULESET, ITEM_SALES_RULESET, COLLECTOR_CHAPTER_TWO_RULESET, BALANCE_RULESET, COLLECTOR_RULESET, CARGO_ECONOMY_RULESET, CARAVAN_RULESET, REWARD_SESSIONS_RULESET, CURRENT_RULESET, REWIND_RULESET, ITEM_OFFERS_RULESET, LEGACY_RULESET } from './rulesRevision';
import { describe, expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { compactRuntimeLedger, ledgerForState, sessionForState } from './ledger';
import { MemoryRunRepository, RUN_SNAPSHOT_FORMAT_VERSION, type PortableRunSnapshot } from './runRepository';
import { appendDebugTrace, createDebugTrace, DEBUG_TRACE_FULL_MAX_BYTES } from './debugTrace';
import { evaluateEngulfmentOffering, ownedEngulfmentAssets } from './engulfment';
import { placeFlameInstance } from './flames';
import type { RunHistoryV2Event } from './runHistoryV2';
import type { RunLedgerChunk } from './types';

describe('run ledger repository', () => {
  it('keeps exported ledger events detached from the committed snapshot', async () => {
    const repository = new MemoryRunRepository();
    const run = newRun('isolated-export', undefined, { rulesRevision: 21 });
    await repository.commit('normal', run.session, [run.ledgerChunk]);
    const snapshot = (await repository.exportSnapshot('normal'))!;
    const original = structuredClone(snapshot);
    expect(snapshot.chunks[0].events.length).toBeGreaterThan(0);
    Object.assign(snapshot.chunks[0].events[0] as object, { kind: 'mutated' });
    expect(await repository.exportSnapshot('normal')).toEqual(original);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34] as const)('round-trips revision %i and rejects relabeling an existing run', async revision => {
    const repository = new MemoryRunRepository();
    const initial = newRun('rules-compatibility', undefined, { rulesRevision: revision });
    await repository.commit('normal', initial.session, [initial.ledgerChunk]);
    const snapshot = (await repository.exportSnapshot('normal'))!;
    expect(snapshot.ruleset).toBe([LEGACY_RULESET, BALANCE_RULESET, ITEM_OFFERS_RULESET, REWARD_SESSIONS_RULESET,
      CARAVAN_RULESET, CARGO_ECONOMY_RULESET, COLLECTOR_RULESET, COLLECTOR_CHAPTER_TWO_RULESET, ITEM_SALES_RULESET, HUNTER_RULESET, HEXER_RULESET, KINGDOM_RULESET, TREASURY_RULESET, MERCHANT_RULESET, CHAPTER_INFERNO_RULESET, BALANCE_16_RULESET, CONTRABAND_RULESET, REWIND_RULESET, GUARDIAN_RULESET, WORLD_RULESET, CARTEL_RULESET, IMMEDIATE_TREASURY_RULESET, SUSTAINED_RULESET, POT_RULESET, CAMP_RULESET, DEPARTURE_RULESET, ROAD_RULESET, CONTRACT_RULESET, DISCOVERY_RULESET, REVENGE_RULESET, DUNGEON_RULESET, PROGRESSION_RULESET, INTEREST_RULESET, POWER_RULESET][revision - 1]);
    const restored = new MemoryRunRepository();
    await restored.importSnapshot(snapshot, { replaceExisting: false });
    const state = (await restored.load('normal'))!.session.state;
    expect(state.rulesRevision ?? 1).toBe(revision);
    await expect(restored.importSnapshot({ ...snapshot, ruleset: revision === 1 ? CURRENT_RULESET : LEGACY_RULESET },
      { replaceExisting: true })).rejects.toThrow(/rules revision/);
  });

  it('commits immutable ordered chunks separately from compact game state', async () => {
    const repository = new MemoryRunRepository();
    const initial = newRun('ledger-atomic', { next: () => 0 });
    await repository.commit('normal', initial.session, [initial.ledgerChunk]);
    const next = dispatch(initial.state, { type: 'MANUAL_REROLL', dieIds: [0] }, { next: () => .5 });
    await repository.commit('normal', next.session, [next.ledgerChunk]);

    expect(next.state.nextActionId).toBe(1);
    expect(next.state.nextHistorySeq).toBeGreaterThan(initial.state.nextHistorySeq);
    expect(Object.isFrozen(next.ledgerChunk)).toBe(true);
    expect(Object.isFrozen(next.ledgerChunk.events)).toBe(true);
    const archive = await repository.readLedger(next.session.ledger.runId);
    expect(archive.actions).toEqual([{ type: 'MANUAL_REROLL', dieIds: [0] }]);
    expect(archive.events.map(event => event.seq)).toEqual(
      [...archive.events.map(event => event.seq)].sort((a, b) => a - b));
  });

  it('keeps failed commits queued by leaving committed counters unchanged', async () => {
    const repository = new MemoryRunRepository();
    const initial = newRun('ledger-failure');
    repository.failCommits = true;
    await expect(repository.commit('normal', initial.session, [initial.ledgerChunk])).rejects.toThrow('Persistence failed');
    expect(initial.session.ledger.committedActionId).toBe(0);
    expect(initial.session.ledger.committedHistorySeq).toBe(0);
    expect(await repository.load('normal')).toBeNull();
  });

  it('bounds runtime actions without removing committed archive chunks', async () => {
    const initial = newRun('ledger-bounded');
    const ledger = ledgerForState(initial.state);
    const action = { type: 'TOGGLE_CHARGE' as const };
    ledger.actions = Array.from({ length: 500 }, () => action);
    compactRuntimeLedger(initial.state);
    expect(ledger.actions).toHaveLength(200);
  });

  it('caps explicit full debug traces at 16 MiB and retains the newest records', () => {
    const trace = createDebugTrace('full');
    for (let index = 0; index < 20; index++) appendDebugTrace(trace,
      { round: 1, attempt: 1, actionId: index },
      { kind: 'scoring_step', hand: 'ones', stage: 'pips', before: index, after: index + 1,
        source: `${index}:${'x'.repeat(1024 * 1024)}` });
    expect(trace.bufferBytes).toBeLessThanOrEqual(DEBUG_TRACE_FULL_MAX_BYTES);
    expect(trace.droppedRecords).toBeGreaterThan(0);
    expect(trace.records.at(-1)?.actionId).toBe(19);
  });

  it('round-trips a committed run as JSON with exact bigint and deterministic RNG state', async () => {
    const source = new MemoryRunRepository();
    const initial = newRun('portable-mid-round');
    initial.state.target = 2n ** 200n + 123n;
    await source.commit('normal', initial.session, [initial.ledgerChunk]);
    const committed = dispatch(initial.state, { type: 'MANUAL_REROLL', dieIds: [0, 1] });
    await source.commit('normal', committed.session, [committed.ledgerChunk]);

    const exported = await source.exportSnapshot('normal');
    const wire = JSON.stringify(exported);
    expect(wire).toContain('$rollCallBigInt');
    const destination = new MemoryRunRepository();
    await destination.importSnapshot(JSON.parse(wire), { replaceExisting: false });
    const restored = (await destination.load('normal'))!.session.state;

    expect(restored.target).toBe(2n ** 200n + 123n);
    expect(restored.dice.map(die => die.value)).toEqual(committed.state.dice.map(die => die.value));
    expect(restored.score).toBe(committed.state.score);
    expect(restored.gold).toBe(committed.state.gold);
    expect(restored.temper).toBe(committed.state.temper);
    expect(restored.manualRerollsRemaining).toBe(committed.state.manualRerollsRemaining);
    const originalNext = dispatch(committed.state, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
    const restoredNext = dispatch(restored, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
    expect(restoredNext.rngState).toBe(originalNext.rngState);
    expect(restoredNext.dice.map(die => die.value)).toEqual(originalNext.dice.map(die => die.value));
  });

  it('restores a pending Special Offer and applies it exactly once', async () => {
    const source = new MemoryRunRepository();
    const initial = newRun('portable-offer', { next: () => .25 });
    initial.state.round = 3;
    initial.state.phase = 'specialOffer';
    initial.state.shop = null;
    initial.state.roundSummary = null;
    initial.state.flameSelection = null;
    initial.state.specialOffer = { offers: [{ id: 901, type: 'carePackage' }], acquired: false };
    await source.commit('normal', initial.session, [initial.ledgerChunk]);
    const snapshot = await source.exportSnapshot('normal');
    const destination = new MemoryRunRepository();
    await destination.importSnapshot(JSON.parse(JSON.stringify(snapshot)), { replaceExisting: false });
    const restored = (await destination.load('normal'))!.session.state;

    expect(restored.specialOffer?.offers).toEqual(initial.state.specialOffer.offers);
    const accepted = dispatch(restored, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 901 });
    expect(accepted.error).toBeUndefined();
    expect(accepted.state.specialOfferEffects.carePackageRerolls).toBe(3);
    expect(accepted.state.actionJournal.filter(action => action.type === 'CHOOSE_SPECIAL_OFFER')).toHaveLength(1);
    expect(accepted.state.nextActionId).toBe(restored.nextActionId + 1);
  });

  it('restores the archived ledger used by an Inferno calculation', async () => {
    const source = new MemoryRunRepository();
    const initial = newRun('portable-inferno', { next: () => .5 });
    const state = initial.state;
    const flame = placeFlameInstance(state, 'ultimate', 100);
    const ledger = ledgerForState(state);
    const chunks: RunLedgerChunk[] = [initial.ledgerChunk];
    for (let round = 1; round <= 3; round++) {
      const action = { type: 'TOGGLE_CHARGE' as const };
      const actionId = ++state.nextActionId;
      const hand = {
        kind: 'hand_scored', seq: state.nextHistorySeq++, round, attempt: 1, actionId,
        timelineId: state.historyV2TimelineId, scorePackageId: `portable:${round}`,
        rootPlayId: `portable:${round}`, parentPlayId: null, hand: 'ones', level: 1,
        playSource: 'manual', selectedDice: [0], scoringDice: [],
        scoreOccurrences: [{ id: `portable:${round}:0`, rootId: `portable:${round}:0`, dieId: 0,
          cause: 'play_selection', originallySelected: true, playerSelected: true, additional: false,
          suppressedEffects: [] }], consumed: true,
        score: { infernoMultiplier: 1n, finalPips: 100, handMult: 1, finalMult: 1, finalXMult: 20,
          bossFactor: 1, raw: '2000', awarded: 2_000n, rounding: { mode: 'nearest_integer', delta: '0' } },
        roundScore: { before: 0n, afterAward: 2_000n, after: 2_000n },
        pipsContributions: [], resolvedDicePips: [], multContributions: [],
        xMultContributions: [{ sourceId: 'ultimate', origin: 'bonfire', factor: 20,
          sourceInstanceId: flame.instanceId }], sideEffects: [],
      } as unknown as RunHistoryV2Event;
      const finished = { kind: 'round_attempt_finished', seq: state.nextHistorySeq++, round, attempt: 1,
        actionId, timelineId: state.historyV2TimelineId, outcome: 'cleared', score: 2_000n, target: 1n,
        boss: null, livesBefore: 3, livesAfter: 3 } as RunHistoryV2Event;
      ledger.actions.push(action);
      ledger.events.push(hand, finished);
      chunks.push({ runId: ledger.runId, ordinal: actionId, actionId, action, events: [hand, finished] });
    }
    await source.commit('normal', sessionForState(state), chunks);
    const before = evaluateEngulfmentOffering(state, ownedEngulfmentAssets(state));

    const destination = new MemoryRunRepository();
    const snapshot = await source.exportSnapshot('normal');
    await destination.importSnapshot(JSON.parse(JSON.stringify(snapshot)), { replaceExisting: false });
    const restored = (await destination.load('normal'))!.session.state;
    const after = evaluateEngulfmentOffering(restored, ownedEngulfmentAssets(restored));
    const restoredHand = restored.historyV2.find(event => event.kind === 'hand_scored');

    expect(before.evidenceRounds).toHaveLength(3);
    expect(after).toEqual(before);
    expect(restoredHand?.kind === 'hand_scored' && restoredHand.score.awarded).toBe(2_000n);
  });

  it('rejects malformed, incompatible, incomplete, and unauthorized replacement imports without mutation', async () => {
    const source = new MemoryRunRepository();
    const transferable = newRun('portable-source');
    await source.commit('normal', transferable.session, [transferable.ledgerChunk]);
    const valid = (await source.exportSnapshot('normal'))!;

    const destination = new MemoryRunRepository();
    const existing = newRun('portable-destination');
    await destination.commit('normal', existing.session, [existing.ledgerChunk]);
    const assertPreserved = async () => {
      const loaded = await destination.load('normal');
      expect(loaded?.session.ledger.runId).toBe(existing.session.ledger.runId);
      expect(loaded?.session.state.seed).toBe('portable-destination');
    };

    await expect(destination.importSnapshot(valid, { replaceExisting: false })).rejects.toThrow('replacement was not authorized');
    await assertPreserved();
    await expect(destination.importSnapshot(null, { replaceExisting: true })).rejects.toThrow('root must be an object');
    await assertPreserved();
    const incompatible = structuredClone(valid) as PortableRunSnapshot;
    (incompatible as { formatVersion: number }).formatVersion = RUN_SNAPSHOT_FORMAT_VERSION + 1;
    await expect(destination.importSnapshot(incompatible, { replaceExisting: true })).rejects.toThrow('transport format is incompatible');
    await assertPreserved();
    const incomplete = structuredClone(valid);
    incomplete.chunks.pop();
    await expect(destination.importSnapshot(incomplete, { replaceExisting: true })).rejects.toThrow('chunk set is incomplete');
    await assertPreserved();

    await destination.importSnapshot(valid, { replaceExisting: true });
    expect((await destination.load('normal'))?.session.ledger.runId).toBe(transferable.session.ledger.runId);
  });
});
