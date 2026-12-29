import { describe, expect, it } from 'vitest';
import { captureRollbackState } from './rollback';
import { createRunHistoryTextV2, renderRunSummaryV2 } from './runHistoryV2Export';
import { renderGroupedRunHistoryV2, renderRunHistoryV2Event } from './runHistoryV2Renderer';
import { summarizeRunHistoryV2 } from './runHistoryV2Summary';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import type { RunHistoryV2Event } from './runHistoryV2';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { activateHexer, hexerDrawbackDescription, processHexerRound } from './hexer';
import { createDieEffect, effectOf, isCollectibleCursed, resetDieRoundState } from './specialDice';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { HAND_IDS } from './hands';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import { createCollectibleDie } from './dice';
import type { FlameSlotIndex, GameState, HexerEventRecord, RandomSource } from './types';

const constant = (value = 0): RandomSource => ({ next: () => value });

function saleEvent(proceeds: number, cursedLiability: number): RunHistoryV2Event {
  return { kind: 'shop_transaction', seq: 1, round: 7, attempt: 1, actionId: 1, timelineId: 0,
    transaction: { type: 'dice_sold', dieId: 57, effects: [createDieEffect(57, 'hollow')],
      source: { area: 'roster', index: 0 }, componentSalvage: proceeds > 0 ? 10 : 0,
      complexityPremium: proceeds > 0 ? 13 : 0, vintageAppreciation: proceeds > 0 ? 42 : 0,
      cursedLiability, proceeds } };
}

function openForge(state: GameState): void {
  new Resolver(state, constant(.2)).openShop();
  state.shop!.exitUnlocked = true;
  state.shop!.stage = 'forge';
  state.forgeUnlocked = true;
}

describe('Curses and economy Run History audit', () => {
  it('exports the complete Hexer lifecycle without exposing probability in ordinary drawback copy', () => {
    const state = newRun('hexer-history-audit', constant(.2), {rulesRevision:10}).state;
    const resolver = new Resolver(state, constant(0));
    const record = (event: HexerEventRecord) =>
      resolver.emitV2({ kind: 'hexer_lifecycle', event });
    activateHexer(state, constant(.2), record);
    for (let round = 2; round <= 7; round++) {
      state.round = round; state.roundAttemptNumber = 1; state.roundPlayCount = 5;
      processHexerRound(state, constant(0), false, record);
    }
    state.round = 8; state.roundPlayCount = 4;
    expect(processHexerRound(state, constant(0), true, record).reason).toBe('inferno_deferred');
    state.round = 9;
    const encounter = processHexerRound(state, constant(0), false, record).encounter!;
    for (let slot = 0; slot < state.diceInventory.storage.length; slot++) if (state.diceInventory.storage[slot] === null) {
      const stored = createCollectibleDie(state.diceInventory.nextDieId++);
      state.diceInventory.instances[stored.id] = stored; state.diceInventory.storage[slot] = stored.id;
    }
    state.round = 10; state.hexer.cooldownRemaining = 0; state.hexer.curseBag = ['hollow', 'greedy'];
    const affliction = processHexerRound(state, constant(0), false, record).encounter!;
    const events = state.historyV2.filter(event => event.kind === 'hexer_lifecycle');
    expect(events.map(event => event.event.kind)).toEqual([
      'activated', 'cooldown_advanced', 'cooldown_advanced', 'cooldown_advanced',
      'cooldown_advanced', 'cooldown_advanced', 'cooldown_advanced', 'deferred', 'check', 'manifestation',
      'check', 'affliction',
    ]);
    expect(events.at(-4)).toMatchObject({ event: { kind: 'check', baseChanceBps: 0,
      performanceBonusBps: 500, committedHandPlayCount: 4, finalChanceBps: 500,
      rngOutcome: 0, success: true } });
    expect(events.at(-3)).toMatchObject({ event: { kind: 'manifestation', dieId: encounter.dieId,
      displacedDieId: expect.any(Number), displacedDestination: { area: 'storage', index: 0 },
      previousLevel: 0, resultingLevel: 1, cooldownBefore: 0, cooldownAfter: 6,
      bagBefore: expect.any(Array), bagAfter: expect.any(Array) } });
    expect(events.at(-1)).toMatchObject({ event: { kind: 'affliction', dieId: affliction.dieId,
      curse: 'hollow', previousLevel: 0, resultingLevel: 1 } });
    const text = createRunHistoryTextV2(state);
    expect(text).toContain('HEXER · ACTIVATED');
    expect(text).toContain('HEXER · COOLDOWN');
    expect(text).toContain('HEXER · DEFERRED · Inferno Deal');
    expect(text).toContain('HEXER · ELIGIBLE CHECK · base 0% + performance 5% (4 committed Plays) = 5% · RNG 0% · HIT');
    expect(text).toContain('HEXER · MANIFESTATION');
    expect(text).toContain('HEXER · AFFLICTION');
    expect(text).toContain('Hexer canonical: activated 1 · cooldown advances 6 · eligible checks 2 (2 hits / 0 misses) · deferred inferno_deal 1 · Manifestations 1 · Afflictions 1');
    expect(hexerDrawbackDescription(state.diceInventory.instances[encounter.dieId]))
      .not.toMatch(/chance|probability|cooldown|RNG/i);
  });

  it('renders every signed sale and paid-removal contribution so the displayed equation reconciles', () => {
    const positive = renderRunHistoryV2Event(saleEvent(25, 40));
    expect(positive).toContain('received 25G');
    expect(positive).toContain('+10 components +13 complexity +42 Vintage −40 Cursed liability = +25G');

    const removal = renderRunHistoryV2Event(saleEvent(-40, 40));
    expect(removal).toContain('DICE REMOVAL');
    expect(removal).toContain('paid 40G');
    expect(removal).toContain('+0 components +0 complexity +0 Vintage −40 Cursed liability = −40G');
  });

  it('records ordinary Hollow Forge cost, rating, divisor, ceiling, and actual Temper spend', () => {
    let state = newRun('hollow-forge-history', constant(.2), { rulesRevision: 23 }).state;
    state.diceInventory.instances[0].effects = [createDieEffect(0, 'hollow')];
    state.diceInventory.instances[1].effects = [createDieEffect(1, 'jackpot')];
    syncActiveDiceProjection(state);
    openForge(state); state.temper = 10;
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: 0 }).state;
    state = dispatch(state, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: 1 }).state;
    state = dispatch(state, { type: 'CONFIRM_FORGE' }).state;
    const event = state.historyV2.find(item => item.kind === 'shop_transaction'
      && item.transaction.type === 'dice_fused');
    expect(event && event.kind === 'shop_transaction' && event.transaction.type === 'dice_fused'
      ? event.transaction : null).toMatchObject({ normalCost: '9', combinedHollowLevel: 1,
        discountDivisor: '2', temperCost: '5', rounding: { mode: 'ceiling', numerator: '9',
          denominator: '2', roundedCost: '5', adjustmentNumerator: '1' } });
    expect(event && renderRunHistoryV2Event(event)).toContain(
      'ordinary cost 9T · Hollow 1 discount ÷2 · ceiling(9/2)=5T · actual spend 5T');
  });

  it('itemizes Golden and Jackpot in canonical earnings and reconciles both wallets', () => {
    const state = newRun('canonical-economy-audit', constant(.99), { rulesRevision: 23 }).state;
    state.target = 1n; state.stats.rounds[0].target = 1n;
    rosterDice(state)[0].effects = [createDieEffect(0, 'golden')];
    rosterDice(state)[1].effects = [createDieEffect(1, 'jackpot')];
    syncActiveDiceProjection(state);
    state.dieRoundState = resetDieRoundState(rosterDice(state));
    state.dice.forEach(die => { die.value = 6; });
    const cleared = dispatch(state, { type: 'PLAY', hand: 'sixes', dieIds: [0, 1] }, constant(.99)).state;
    const summary = summarizeRunHistoryV2(cleared.historyV2, cleared);
    expect(summary.canonical.goldEarnedBySource).toMatchObject({ golden: 1, jackpot: 3,
      roundBase: 5, unusedRerolls: 3 });
    expect(summary.economy).toMatchObject({ startingGold: 0, startingTemper: 0, finalGold: 12,
      expectedFinalGold: 12, goldReconciles: true, temperReconciles: true,
      canonical: { goldEarnedTotal: 12, goldSpentTotal: 0 } });
    const text = renderRunSummaryV2(cleared);
    expect(text).toContain('Gold earned: 12G');
    expect(text).toContain('golden 1');
    expect(text).toContain('jackpot 3');
    expect(text).toContain('Gold reconciliation: 0 + 12 canonical + 0 deferred − 0 canonical − 0 deferred = 12G · actual 12G · PASS');
  });

  it('rolls back Greedy spend, Golden earnings, Vintage growth, and wallet state on Bust', () => {
    const state = newRun('bust-cursed-economy-audit', constant(0), { rulesRevision: 23 }).state;
    state.gold = 10; state.lives = 2; state.target = 1_000_000n;
    state.stats.rounds[0].target = state.target;
    const die = rosterDice(state)[0];
    die.effects = [createDieEffect(die.id, 'greedy'), createDieEffect(die.id, 'golden'),
      createDieEffect(die.id, 'vintage')];
    syncActiveDiceProjection(state); state.dieRoundState = resetDieRoundState(rosterDice(state));
    state.dice.forEach((item, index) => { item.value = index === 0 ? 1 : 6; });
    state.consumed = HAND_IDS.filter(hand => hand !== 'ones'); state.manualRerollsRemaining = 0;
    state.roundCheckpoint = captureRollbackState(state);
    const busted = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant(0)).state;
    expect(busted.gold).toBe(10);
    expect(effectOf(busted.diceInventory.instances[die.id], 'vintage')!.persistent.vintageAppreciation).toBe(0);
    const summary = summarizeRunHistoryV2(busted.historyV2, busted);
    expect(summary.economy.canonical.goldEarnedTotal).toBe(0);
    expect(summary.economy.canonical.goldSpentTotal).toBe(0);
    expect(summary.economy.rolledBack.goldEarnedBySource.golden).toBe(1);
    expect(summary.economy.rolledBack.goldSpentBySource.greedy).toBe(1);
    const hand = busted.historyV2.find(event => event.kind === 'hand_scored')!;
    expect(hand.kind === 'hand_scored' ? hand.sideEffects : []).toContainEqual(
      expect.objectContaining({ type: 'gold_spent', source: 'greedy', amount: 1 }));
    expect(classifyRunHistoryV2Timelines(busted.historyV2, busted.historyV2Coverage).status(hand)).toBe('abandoned');
  });

  it('marks persistent Hexer/economy events retained through Time Travel while gameplay events roll back', () => {
    const state = newRun('time-travel-cursed-audit', constant(.2), {rulesRevision:10}).state;
    const resolver = new Resolver(state, constant(0));
    const record = (event: HexerEventRecord) => resolver.emitV2({ kind: 'hexer_lifecycle', event });
    activateHexer(state, constant(.2), record);
    state.round = 2; state.hexer.cooldownRemaining = 0; state.roundPlayCount = 4;
    const encounter = processHexerRound(state, constant(0), false, record).encounter!;
    state.hexer.pendingEncounter = null;
    const vintage = rosterDice(state)[0];
    vintage.effects.push(createDieEffect(vintage.id, 'vintage'));
    effectOf(vintage, 'vintage')!.persistent.vintageAppreciation = 9;
    resolver.addGold(12, 'Audit earning', 'specialOffer');
    resolver.addTemper(4, 'boardRefresh', 'Audit Temper');
    const flame = placeFlameInstance(state, 'momentum', 10);
    const flameSlot = state.flameSlots.findIndex(item => item?.instanceId === flame.instanceId) as FlameSlotIndex;
    const transientActivation = resolver.emitV2({ kind: 'flame_changed', change: { type: 'activated',
      flame: 'momentum', instanceId: flame.instanceId, slot: flameSlot, origin: 'ember', factor: 1.1 } });
    const persistentStoke = resolver.emitV2({ kind: 'flame_changed', change: { type: 'stoked', flame: 'momentum',
      instanceId: flame.instanceId, slot: flameSlot, amount: 10, from: 0, to: 10 } });
    const before = structuredClone({ hexer: state.hexer, gold: state.gold, temper: state.temper,
      vintage: effectOf(vintage, 'vintage')!.persistent.vintageAppreciation });
    state.phase = 'specialOffer'; state.round = 3; state.shop = null; state.flameSelection = null;
    state.specialOffer = { offers: [{ id: 100, type: 'timeTravel' }], acquired: false };
    const traveled = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 100 }, constant(.2)).state;
    expect(traveled).toMatchObject({ round: 1, gold: before.gold, temper: before.temper,
      hexer: { activated: true, cooldownRemaining: before.hexer.cooldownRemaining,
        accumulatedBaseChanceBps: before.hexer.accumulatedBaseChanceBps,
        curseBag: before.hexer.curseBag } });
    expect(traveled.diceInventory.instances[encounter.dieId]).toSatisfy(isCollectibleCursed);
    expect(effectOf(traveled.diceInventory.instances[vintage.id], 'vintage')!.persistent.vintageAppreciation)
      .toBe(before.vintage);
    const timelines = classifyRunHistoryV2Timelines(traveled.historyV2, traveled.historyV2Coverage);
    const hexerEvents = traveled.historyV2.filter(event => event.kind === 'hexer_lifecycle');
    expect(hexerEvents.every(event => timelines.status(event) === 'retained')).toBe(true);
    const retainedTemper = traveled.historyV2.find(event => event.kind === 'temper_changed' && event.amount === 4)!;
    expect(timelines.status(retainedTemper)).toBe('retained');
    expect(timelines.status(transientActivation)).toBe('abandoned');
    expect(timelines.status(persistentStoke)).toBe('retained');
    expect(renderGroupedRunHistoryV2(traveled.historyV2, traveled.historyV2Coverage))
      .toContain('[PRESERVED THROUGH Time Travel');
    const summary = summarizeRunHistoryV2(traveled.historyV2, traveled);
    expect(summary.canonical.hexer).toMatchObject({ activations: 1, eligibleChecks: 1, manifestations: 1 });
    expect(summary.economy).toMatchObject({ goldReconciles: true, temperReconciles: true,
      canonical: { goldEarnedTotal: 12, temperEarnedTotal: 4 }, rolledBack: { goldEarnedTotal: 0 } });
  });

  it('labels Grease spend, activation multiplier, accumulated Charge, armed state, and consumption separately', () => {
    const state = newRun('grease-history-audit', constant(.8), { rulesRevision: 23 }).state;
    placeFlameInstance(state, 'greaseTheEngine', 100); recalculateMaxCharge(state); state.gold = 5;
    const activated = dispatch(state, { type: 'ACTIVATE_GREASE_THE_ENGINE' }, constant(.8)).state;
    const event = activated.historyV2.find(item => item.kind === 'flame_action'
      && item.action.type === 'grease_invested')!;
    const line = renderRunHistoryV2Event(event);
    expect(line).toMatch(/Gold spent 1G .* activation multiplier ×[\d.]+ .* Charge ×1 → ×[\d.]+ .* not armed/);
    const consumed = { kind: 'charge_changed', seq: 99, round: 1, attempt: 1, actionId: 99, timelineId: 0,
      operation: 'consume_reset', before: 7.5, after: 1, dieIds: [] } satisfies RunHistoryV2Event;
    expect(renderRunHistoryV2Event(consumed)).toBe('CHARGE · consume_reset · ×7.5→×1');
  });
});
