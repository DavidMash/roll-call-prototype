import { describe, expect, it } from 'vitest';
import { activeEncounterDice, requiredEncounterDieIds } from './bosses';
import { CONFIG } from './config';
import { activeFace, availableRanks, createCollectibleDie, distinctDieOutcomes, highestAvailableRank,
  lowestAvailableRank, reconcileDieRankPool, rollPhysicalDie } from './dice';
import { dispatch, newRun, validateAction } from './engine';
import { infernoDieEligible } from './engulfment';
import { Resolver } from './effects';
import { hollowDiscountedCost, cursedValueLiability, dieSellBreakdown, forgeCompatibilityError, mergedEffects, previewForge } from './forge';
import { placeFlameInstance, recalculateMaxCharge } from './flames';
import { encounterHandIds } from './hands';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { canonicalPlayPreview } from './playPreview';
import { completeDieEffectDescription, CURSED_ROSTER_RESTRICTION_SENTENCE, plainDescription,
  specialDieVerboseDescription } from './effectDescriptions';
import {
  CURSED_EFFECT_TYPES, createDieEffect, effectOf, effectRuntime, isCollectibleCursed,
  resetDieRoundState, SHOP_SPECIAL_DIE_TYPES, SPECIAL_DICE,
} from './specialDice';
import type { GameState, RandomSource, SpecialDieType } from './types';

const constant = (value = .01): RandomSource => ({ next: () => value });

function game(seed = 'curses-phase-one'): GameState {
  const state = newRun(seed, constant(), { rulesRevision: 23 }).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  state.consumed = [];
  state.scorecardCycleConsumed = [];
  return state;
}

function equip(state: GameState, dieId: number, effects: Array<[SpecialDieType, number]>) {
  const die = state.diceInventory.instances[dieId];
  die.effects = effects.map(([type, level]) => createDieEffect(die.id, type, level));
  reconcileDieRankPool(die);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  syncActiveDiceProjection(state);
  return die;
}

describe('Cursed Effect registry and rank pools', () => {
  it('registers six forge-only curses with authored caps and derived Cursed status', () => {
    expect(CURSED_EFFECT_TYPES).toEqual(['jealous', 'brittle', 'greedy', 'hollow', 'pandora', 'diminished']);
    expect(CURSED_EFFECT_TYPES.every(type => SPECIAL_DICE[type].cursed)).toBe(true);
    expect(CURSED_EFFECT_TYPES.every(type => !SHOP_SPECIAL_DIE_TYPES.includes(type))).toBe(true);
    expect(() => createDieEffect(1, 'pandora', 4)).toThrow(/level 3/);
    expect(() => createDieEffect(1, 'diminished', 6)).toThrow(/level 5/);
    expect(createDieEffect(1, 'jealous', 10_000).level).toBe(10_000);
    expect(isCollectibleCursed(createCollectibleDie(1, 'greedy'))).toBe(true);
  });

  it('matches all 24 Pandora/Diminished base rank combinations', () => {
    for (let pandora = 0; pandora <= 3; pandora++) for (let diminished = 0; diminished <= 5; diminished++) {
      const die = createCollectibleDie(1);
      die.effects = [
        ...(pandora ? [createDieEffect(1, 'pandora', pandora)] : []),
        ...(diminished ? [createDieEffect(1, 'diminished', diminished)] : []),
      ];
      const upper = 6 + pandora;
      const count = diminished ? 6 - diminished : upper;
      const start = diminished && pandora ? upper - count + 1 : 1;
      expect(availableRanks(die), `P${pandora} D${diminished}`)
        .toEqual(Array.from({ length: count }, (_, index) => start + index));
    }
  });

  it('keeps Diminished V deterministic and applies Chameleon rewrites after the base pool', () => {
    const one = createCollectibleDie(1, 'diminished', 5);
    expect(rollPhysicalDie(one, constant(.99)).value).toBe(1);
    const mixed = createCollectibleDie(2);
    mixed.effects = [createDieEffect(2, 'pandora', 1), createDieEffect(2, 'diminished', 1), createDieEffect(2, 'chameleon')];
    reconcileDieRankPool(mixed);
    expect(availableRanks(mixed)).toEqual([3, 4, 5, 6, 7]);
    mixed.faces[0].rank = 9;
    expect(availableRanks(mixed)).toEqual([9, 4, 5, 6, 7]);
    expect(rollPhysicalDie(one, constant(.5), 1).value).toBe(1);
  });

  it('appends the whole-die Roster restriction exactly once', () => {
    const effects = [createDieEffect(1, 'jealous'), createDieEffect(1, 'hollow', 2)];
    const copy = plainDescription(completeDieEffectDescription(effects));
    expect(copy.endsWith(CURSED_ROSTER_RESTRICTION_SENTENCE)).toBe(true);
    expect(copy.split(CURSED_ROSTER_RESTRICTION_SENTENCE)).toHaveLength(2);
  });

  it('uses the authored level-I descriptions and level-aware higher-level copy', () => {
    const copy = (type: SpecialDieType, level = 1) => plainDescription(specialDieVerboseDescription(type, level));
    expect(copy('jealous')).toBe('While available, must be included in every player-selected Hand. Automatic single-die Free Plays are exempt. Scores twice.');
    expect(copy('brittle')).toBe('Breaks after being played once, rendering it unusable until the end of the Round. Doubles its bonus scoring pips.');
    expect(copy('greedy')).toBe('Consumes 1 Gold whenever played, if available. This Gold feeds Grease the Engine, Furnace, deliberately pending Bribery, and other relevant Gold-based effects, as well as Vintage Sell Value.');
    expect(copy('hollow')).toBe('Contributes no natural scoring pips. Halves the Temper cost of any Forge operation involving this Die, to a minimum of 1 Temper.');
    expect(copy('pandora')).toBe("Expands the available rank pool to include ranks 1 through 7. When combined with Diminished, the highest available ranks are retained.");
    expect(copy('diminished')).toBe("Keeps the lowest five ranks. When combined with Pandora's, retains the highest available ranks.");
    expect(copy('jealous', 4)).toContain('Scores 5 times');
    expect(copy('greedy', 4)).toContain('up to 4 Gold');
    expect(copy('hollow', 4)).toContain('by 16');
  });

  it('drives expanded pools through Magic, Lightning Strike, Weighted, and non-contiguous Clockwork', () => {
    let magicState = game('expanded-magic');
    const magic = equip(magicState, 0, [['pandora', 3], ['diminished', 3], ['magic', 1]]);
    expect(availableRanks(magic)).toEqual([7, 8, 9]);
    expect(distinctDieOutcomes(magic).map(outcome => outcome.rank)).toEqual([7, 8, 9]);
    expect([lowestAvailableRank(magic), highestAvailableRank(magic)]).toEqual([7, 9]);
    magicState = dispatch(magicState, { type: 'MANUAL_REROLL', dieIds: [magic.id],
      magicChoices: [{ dieId: magic.id, outcome: { kind: 'rank', rank: 9 } }] }, constant()).state;
    expect(activeFace(magicState.diceInventory.instances[magic.id]).rank).toBe(9);

    let clockState = game('expanded-clockwork');
    const clock = equip(clockState, 0, [['pandora', 1], ['diminished', 1], ['chameleon', 1], ['clockwork', 1]]);
    clock.faces[0].rank = 9;
    clock.value = 4; // rank 6 in [9, 4, 5, 6, 7]
    clockState = dispatch(clockState, { type: 'MANUAL_REROLL', dieIds: [clock.id] }, constant()).state;
    expect(activeFace(clockState.diceInventory.instances[clock.id]).rank).toBe(7);
    clockState = dispatch(clockState, { type: 'MANUAL_REROLL', dieIds: [clock.id] }, constant()).state;
    expect(activeFace(clockState.diceInventory.instances[clock.id]).rank).toBe(9);
    clockState = dispatch(clockState, { type: 'MANUAL_REROLL', dieIds: [clock.id] }, constant()).state;
    expect(activeFace(clockState.diceInventory.instances[clock.id]).rank).toBe(4);

    const weightedState = game('expanded-weighted');
    const weighted = equip(weightedState, 0, [['pandora', 3], ['diminished', 3], ['weighted', 2]]);
    const weightedBatch = new Resolver(weightedState, constant(.6)).rollBatch([weighted.id], 'Expanded weighted Roll', 'gameplay');
    expect(weightedBatch?.results[0]).toMatchObject({ afterFace: 9, weighted: { destinationWeight: 3 } });

    const lightningState = game('expanded-lightning');
    const lightning = equip(lightningState, 0, [['pandora', 3]]);
    placeFlameInstance(lightningState, 'lightningStrike', 100);
    recalculateMaxCharge(lightningState);
    const lightningResult = dispatch(lightningState, { type: 'ACTIVATE_LIGHTNING_STRIKE',
      predictions: [{ dieId: lightning.id, outcome: { kind: 'rank', rank: 9 } }] }, constant(.99));
    expect(lightningResult.error).toBeUndefined();
    expect(activeFace(lightningResult.state.diceInventory.instances[lightning.id]).rank).toBe(9);
    expect(lightningResult.state.chargeXMult).toBeGreaterThan(1);
  });

  it('recognizes ranks seven through nine in matching Hands and Straights', () => {
    const pairState = game('expanded-pair');
    const first = equip(pairState, 0, [['pandora', 3]]);
    const second = equip(pairState, 1, [['pandora', 3]]);
    first.value = 9; second.value = 9;
    syncActiveDiceProjection(pairState);
    expect(validateAction(pairState, { type: 'PLAY', hand: 'pair', dieIds: [first.id, second.id] })).toBeNull();

    const straightState = game('expanded-straight');
    for (let index = 0; index < 5; index++) {
      const die = equip(straightState, index, [['pandora', 3]]);
      die.value = (index + 5) as 5 | 6 | 7 | 8 | 9;
    }
    syncActiveDiceProjection(straightState);
    expect(validateAction(straightState, { type: 'PLAY', hand: 'largeStraight', dieIds: [0, 1, 2, 3, 4] })).toBeNull();
  });
});

describe('Jealous and Brittle authoritative play behavior', () => {
  it('requires every available Jealous die and multiplies existing score multiplicity', () => {
    let state = game('jealous-multiplicity');
    const die = equip(state, 0, [['jealous', 1], ['doubleTime', 1]]);
    die.value = 1;
    expect(requiredEncounterDieIds(state)).toEqual([die.id]);
    expect(validateAction(state, { type: 'PLAY', hand: 'ones', dieIds: [1] })).toContain('required');
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant()).state;
    const resolved = state.historyV2.filter(event => event.kind === 'hand_scored').at(-1);
    expect(resolved?.kind === 'hand_scored' ? resolved.scoreOccurrences : []).toHaveLength(4);
    expect(state.score).toBe(4n);
    expect(state.roundPlayCount).toBe(1);
  });

  it('requires multiple Jealous dice together', () => {
    const state = game('multiple-jealous');
    const first = equip(state, 0, [['jealous', 1]]);
    const second = equip(state, 1, [['jealous', 2]]);
    first.value = 2; second.value = 2;
    syncActiveDiceProjection(state);
    expect(requiredEncounterDieIds(state)).toEqual([first.id, second.id]);
    expect(validateAction(state, { type: 'PLAY', hand: 'twos', dieIds: [first.id] })).toContain('required');
    expect(validateAction(state, { type: 'PLAY', hand: 'pair', dieIds: [first.id, second.id] })).toBeNull();

    expect(requiredEncounterDieIds(state)).toEqual([first.id, second.id]);
  });

  it('resolves all bonus pips, then breaks once and suspends Jealous while unavailable', () => {
    let state = game('brittle-complete');
    const die = equip(state, 0, [['jealous', 1], ['brittle', 3], ['bonus', 1], ['workout', 1], ['tank', 1]]);
    die.value = 6;
    effectRuntime(state.dieRoundState[die.id], effectOf(die, 'workout'))!.temporaryPips = 15;
    effectRuntime(state.dieRoundState[die.id], effectOf(die, 'tank'))!.tankDeployed = true;
    const preview = canonicalPlayPreview(state, 'sixes', [die.id]);
    const result = dispatch(state, { type: 'PLAY', hand: 'sixes', dieIds: [die.id] }, constant());
    state = result.state;
    const pips = state.historyV2.filter(event => event.kind === 'hand_scored').at(-1);
    const expectedFirst = 6 + (CONFIG.bonusPips + 15 + CONFIG.tankScoringPips) * 4;
    const expectedRepeat = 6 + (CONFIG.bonusPips + 15 + CONFIG.workoutPipsPerScore) * 4;
    expect(preview.pips).toBe(expectedFirst + expectedRepeat);
    expect(preview.score).toBe(BigInt(expectedFirst + expectedRepeat));
    expect(pips?.kind === 'hand_scored' ? pips.score.finalPips : 0).toBe(expectedFirst + expectedRepeat);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))!.brittleBroken).toBe(true);
    expect(activeEncounterDice(state).some(item => item.id === die.id)).toBe(false);
    expect(requiredEncounterDieIds(state)).not.toContain(die.id);
    expect(validateAction(state, { type: 'MANUAL_REROLL', dieIds: [die.id] })).toContain('unlocked dice');
    expect(result.events.filter(event => event.type === 'BRITTLE_BROKEN' && event.dieIds?.includes(die.id))).toHaveLength(1);
  });

  it('repairs every broken Brittle die on the dedicated Round-end beat', () => {
    let state = game('brittle-repair');
    const die = equip(state, 0, [['brittle', 1]]);
    die.value = 1;
    state.target = 1n;
    state.stats.rounds.at(-1)!.target = 1n;
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant());
    state = result.state;
    expect(state.phase).toBe('roundSummary');
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))!.brittleBroken).toBe(false);
    expect(result.events.some(event => event.type === 'BRITTLE_REPAIRED' && event.dieIds?.includes(die.id))).toBe(true);
  });

  it('emits the repair beat before a nonterminal failed Round returns to its checkpoint', () => {
    let state = game('brittle-failed-round');
    const die = equip(state, 0, [['brittle', 1]]);
    die.value = 1;
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant()).state;
    state.consumed = encounterHandIds(state);
    const failed = dispatch(state, { type: 'RETREAT' }, constant());
    expect(failed.error).toBeUndefined();
    expect(failed.events.some(event => event.type === 'BRITTLE_REPAIRED' && event.dieIds?.includes(die.id))).toBe(true);
    expect(failed.state.lives).toBe(2);
  });

  it('persists a mid-Round broken state without repairing on refresh', () => {
    let state = game('brittle-persistence');
    const die = equip(state, 0, [['brittle', 1]]);
    die.value = 1;
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant()).state;
    const data = new Map<string, string>();
    const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
    expect(savePersistedRun(storage, state)).toBe(true);
    const loaded = loadPersistedRun(storage, state.seed)!;
    const loadedDie = loaded.diceInventory.instances[die.id];
    expect(effectRuntime(loaded.dieRoundState[die.id], effectOf(loadedDie, 'brittle'))?.brittleBroken).toBe(true);
  });

  it('keeps permanent curse mechanics active while Infected suppresses ordinary effects', () => {
    let state = game('curse-infected-contract');
    const die = equip(state, 0, [['hollow', 1], ['brittle', 1], ['bonus', 2]]);
    die.value = 6;
    activeFace(die).bossMutation = { kind: 'infected' };
    syncActiveDiceProjection(state);
    state = dispatch(state, { type: 'PLAY', hand: 'sixes', dieIds: [die.id] }, constant()).state;
    expect(state.stats.handScores.at(-1)?.pips).toBe(0);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'brittle'))?.brittleBroken).toBe(true);
  });
});

describe('Greedy, Hollow, valuation, and disposal', () => {
  it('spends once per Hand and shares the actual spend with Grease, Furnace, Vintage, and pending Bribery', () => {
    let state = game('greedy-routing');
    const die = equip(state, 0, [['greedy', 2], ['jealous', 2], ['furnace', 1], ['vintage', 1]]);
    die.value = 1;
    state.gold = 10;
    placeFlameInstance(state, 'bribery', 40);
    placeFlameInstance(state, 'greaseTheEngine', 40);
    state = dispatch(state, { type: 'ACTIVATE_BRIBERY' }, constant()).state;
    const before = state.gold;
    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant()).state;
    const resolvedDie = state.diceInventory.instances[die.id];
    expect(state.gold).toBe(before - 2);
    expect(state.stats.goldSpentBySource.greedy).toBe(2);
    expect(effectRuntime(state.dieRoundState[die.id], effectOf(die, 'furnace'))!.furnaceGoldFed).toBe(2);
    expect(effectOf(resolvedDie, 'vintage')!.persistent.greedyVintageInvestment).toBe(2);
    expect(state.interactiveFlames.greaseTheEngineGoldSpentThisRound).toBe(2);
    expect(state.chargeXMult).toBe(1.4);
    expect(state.stats.handScores.at(-1)!.xMultFactors.find(factor => factor.source === 'bribery')?.input).toBe(3);
    expect(state.historyV2).toContainEqual(expect.objectContaining({ kind: 'flame_action', flame: 'greaseTheEngine',
      action: expect.objectContaining({ type: 'grease_invested', amount: 2, source: 'greedy_shared_spend' }) }));
  });

  it('previews and scores Greedy-fed Grease in the same Play when Charge is armed', () => {
    let state = game('greedy-grease-armed');
    const die = equip(state, 0, [['greedy', 2]]);
    die.value = 1;
    state.gold = 10;
    placeFlameInstance(state, 'greaseTheEngine', 100);
    recalculateMaxCharge(state);
    state = dispatch(state, { type: 'ACTIVATE_GREASE_THE_ENGINE' }, constant()).state;
    state = dispatch(state, { type: 'TOGGLE_CHARGE', hand: 'ones', dieIds: [die.id] }, constant()).state;

    const preview = canonicalPlayPreview(state, 'ones', [die.id]);
    expect(preview.xMultFactors.find(factor => factor.source === 'charge')?.value).toBe(2.5);

    state = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant()).state;
    expect(state.stats.handScores.at(-1)!.xMultFactors.find(factor => factor.source === 'charge')?.value).toBe(2.5);
    expect(state.interactiveFlames.greaseTheEngineGoldSpentThisRound).toBe(3);
    expect(state.stats.goldSpentBySource).toMatchObject({ greaseTheEngine: 1, greedy: 2 });
    expect(state.chargeXMult).toBe(1);
  });

  it('feeds Grease from automatic Plays only until Charge is full without limiting other sinks', () => {
    const state = game('greedy-grease-free-play');
    const die = equip(state, 0, [['greedy', 10], ['vintage', 1]]);
    die.value = 1;
    state.gold = 10;
    placeFlameInstance(state, 'greaseTheEngine', 100);
    recalculateMaxCharge(state);

    new Resolver(state, constant()).play('ones', [die.id], 'freePlay');

    expect(state.gold).toBe(0);
    expect(state.chargeXMult).toBe(5);
    expect(state.interactiveFlames.greaseTheEngineGoldSpentThisRound).toBe(8);
    expect(effectOf(state.diceInventory.instances[die.id], 'vintage')!.persistent.greedyVintageInvestment).toBe(10);
    expect(state.historyV2).toContainEqual(expect.objectContaining({ kind: 'flame_action', flame: 'greaseTheEngine',
      action: expect.objectContaining({ type: 'grease_invested', amount: 8, source: 'greedy_shared_spend' }) }));
  });

  it('caps Greedy at available Gold and resolves multiple dice once in deterministic encounter order', () => {
    let state = game('greedy-order');
    const first = equip(state, 0, [['greedy', 2], ['vintage', 1]]);
    const second = equip(state, 1, [['greedy', 4], ['vintage', 1]]);
    first.value = 1; second.value = 1; state.gold = 3;
    syncActiveDiceProjection(state);
    const result = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [first.id, second.id] }, constant());
    expect(result.error).toBeUndefined();
    state = result.state;
    expect(state.gold).toBe(0);
    expect(state.stats.goldSpentBySource.greedy).toBe(3);
    expect(effectOf(state.diceInventory.instances[first.id], 'vintage')!.persistent.greedyVintageInvestment).toBe(2);
    expect(effectOf(state.diceInventory.instances[second.id], 'vintage')!.persistent.greedyVintageInvestment).toBe(1);
    const activations = result.events.filter(event => event.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'greedy');
    expect(activations.map(event => event.amount)).toEqual([2, 1]);
  });

  it('allows Greedy to play at zero Gold and never commits a charge for an invalid Play', () => {
    const state = game('greedy-zero-invalid');
    const die = equip(state, 0, [['greedy', 5]]);
    die.value = 1; state.gold = 0;
    const played = dispatch(state, { type: 'PLAY', hand: 'ones', dieIds: [die.id] }, constant());
    expect(played.error).toBeUndefined();
    expect(played.state.stats.goldSpentBySource.greedy).toBe(0);

    const invalid = game('greedy-invalid');
    const invalidDie = equip(invalid, 0, [['greedy', 5]]);
    invalid.gold = 10;
    const rejected = dispatch(invalid, { type: 'PLAY', hand: 'sixes', dieIds: [invalidDie.id] }, constant());
    expect(rejected.error).toBeTruthy();
    expect(rejected.state.gold).toBe(10);
    expect(rejected.state.stats.goldSpentBySource.greedy).toBe(0);
  });

  it('suppresses only Hollow natural pips while preserving rank and bonus pips', () => {
    let state = game('hollow-pips');
    const die = equip(state, 0, [['hollow', 3], ['bonus', 2]]);
    die.value = 6;
    state = dispatch(state, { type: 'PLAY', hand: 'sixes', dieIds: [die.id] }, constant()).state;
    expect(state.stats.handScores.at(-1)?.pips).toBe(CONFIG.bonusPips * 2);
    expect(die.value).toBe(6);
  });

  it('rounds Hollow Forge discounts upward and safely bottoms out at one Temper', () => {
    expect([1, 2, 3, 4, 5, 10].map(level => hollowDiscountedCost(20n, level))).toEqual([10n, 5n, 3n, 2n, 1n, 1n]);
    expect(hollowDiscountedCost(10n ** 100n, 100_000)).toBe(1n);
    const a = createCollectibleDie(1, 'hollow', 1), b = createCollectibleDie(2, 'hollow', 1);
    expect(previewForge(a, b).cost).toBe(1n);
  });

  it('calculates signed curse liability and enforces paid removal affordability', () => {
    let state = game('signed-removal');
    const die = equip(state, 0, [['greedy', 1], ['hollow', 2]]);
    expect(cursedValueLiability(die)).toBe(120);
    expect(dieSellBreakdown(die).total).toBeLessThan(0);
    state.phase = 'shop';
    state.shop = { stage: 'shop', navigationHistory: ['shop'], offers: [], offerRerolls: 0, lifeRestores: 0 };
    state.gold = 1;
    const action = { type: 'SELL_DIE', slot: { area: 'roster', index: 0 }, expectedDieId: die.id } as const;
    expect(validateAction(state, action)).toContain('Not enough Gold');
    state.gold = 200;
    const value = dieSellBreakdown(die).total;
    const result = dispatch(state, action, constant());
    expect(result.error).toBeUndefined();
    expect(result.state.gold).toBe(200 + value);
    expect(result.state.diceInventory.instances[die.id]).toBeUndefined();
  });

  it('supports free removal, positive sale, and persistent Vintage offsets', () => {
    const prepare = (seed: string, investment: number) => {
      const state = game(seed);
      const die = equip(state, 0, [['greedy', 1], ['vintage', 1]]);
      effectOf(die, 'vintage')!.persistent.greedyVintageInvestment = investment;
      state.phase = 'shop';
      state.shop = { stage: 'shop', navigationHistory: ['shop'], offers: [], offerRerolls: 0, lifeRestores: 0 };
      return { state, die };
    };
    const base = prepare('signed-zero', 0);
    const offset = -dieSellBreakdown(base.die).total;
    effectOf(base.die, 'vintage')!.persistent.greedyVintageInvestment = offset;
    expect(dieSellBreakdown(base.die).total).toBe(0);
    const removed = dispatch(base.state, { type: 'SELL_DIE', slot: { area: 'roster', index: 0 }, expectedDieId: base.die.id }, constant());
    expect(removed.error).toBeUndefined();
    expect(removed.state.gold).toBe(base.state.gold);

    const positive = prepare('signed-positive', offset + 7);
    const value = dieSellBreakdown(positive.die).total;
    expect(value).toBe(7);
    const sold = dispatch(positive.state, { type: 'SELL_DIE', slot: { area: 'roster', index: 0 }, expectedDieId: positive.die.id }, constant());
    expect(sold.error).toBeUndefined();
    expect(sold.state.gold).toBe(positive.state.gold + value);
    expect(sold.state.stats.goldBySource.diceSale).toBe(value);
  });
});

describe('Cursed Forge and Roster restrictions', () => {
  it('rejects capped-curse overflow instead of discarding liability', () => {
    const a = createCollectibleDie(1, 'pandora', 2), b = createCollectibleDie(2, 'pandora', 2);
    expect(forgeCompatibilityError(a, b)).toContain('level 3');
    expect(() => previewForge(a, b)).toThrow(/level 3/);
  });

  it('prevents Storage displacement but allows Roster reordering', () => {
    const state = game('cursed-roster');
    const cursed = equip(state, 0, [['jealous', 1]]);
    state.phase = 'shop';
    state.shop = { stage: 'shop', navigationHistory: ['shop'], offers: [], offerRerolls: 0, lifeRestores: 0 };
    expect(validateAction(state, { type: 'MOVE_DIE', source: { area: 'roster', index: 0 }, destination: { area: 'storage', index: 0 },
      expectedSourceDieId: cursed.id, expectedDestinationDieId: null })).toContain('Cursed');
    expect(validateAction(state, { type: 'MOVE_DIE', source: { area: 'roster', index: 0 }, destination: { area: 'roster', index: 1 },
      expectedSourceDieId: cursed.id, expectedDestinationDieId: 1 })).toBeNull();
    const stored = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[stored.id] = stored;
    state.diceInventory.storage[0] = stored.id;
    expect(validateAction(state, { type: 'MOVE_DIE', source: { area: 'storage', index: 0 }, destination: { area: 'roster', index: 0 },
      expectedSourceDieId: stored.id, expectedDestinationDieId: cursed.id })).toContain('Cursed');
    expect(infernoDieEligible(cursed)).toBe(false);
  });

  it('forges a Cursed Roster die with a normal Storage die back into the Roster', () => {
    let state = game('cursed-forge-placement');
    const cursed = equip(state, 0, [['hollow', 1], ['jealous', 1]]);
    const stored = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[stored.id] = stored;
    state.diceInventory.storage[0] = stored.id;
    state.phase = 'shop';
    state.forgeUnlocked = true;
    state.temper = 1_000;
    state.shop = { stage: 'forge', navigationHistory: ['forge'], offers: [], offerRerolls: 0, lifeRestores: 0,
      forgeSelection: { dieAId: cursed.id, dieBId: stored.id } };
    const resultId = state.diceInventory.nextDieId;
    const result = dispatch(state, { type: 'CONFIRM_FORGE' }, constant());
    expect(result.error).toBeUndefined();
    state = result.state;
    expect(state.diceInventory.roster).toContain(resultId);
    expect(state.diceInventory.storage).not.toContain(resultId);
    expect(isCollectibleCursed(state.diceInventory.instances[resultId])).toBe(true);
    expect(state.diceInventory.instances[resultId].effects.map(effect => effect.type)).toEqual(['hollow', 'jealous', 'basic']);
  });

  it('keeps Forge preview order-independent and preserves curse levels and Vintage investment', () => {
    const cursed = createCollectibleDie(3);
    cursed.effects = [createDieEffect(cursed.id, 'greedy', 2), createDieEffect(cursed.id, 'vintage', 1)];
    effectOf(cursed, 'vintage')!.persistent.greedyVintageInvestment = 17;
    const normal = createCollectibleDie(8, 'bonus', 2);
    const forward = previewForge(cursed, normal), reverse = previewForge(normal, cursed);
    expect(forward).toEqual(reverse);
    expect(forward.effects.map(effect => [effect.type, effect.level])).toEqual([
      ['greedy', 2], ['vintage', 1], ['bonus', 2],
    ]);
    expect(effectOf({ ...cursed, effects: forward.effects }, 'vintage')!.persistent.greedyVintageInvestment).toBe(17);
    expect(forward.sellValue).toBe(dieSellBreakdown({ ...cursed, effects: mergedEffects(normal, cursed) }).total);
  });

  it('consolidates two Cursed Roster dice, frees a slot, and rejects a Storage destination', () => {
    let state = game('cursed-consolidation');
    const first = equip(state, 0, [['hollow', 1], ['jealous', 1]]);
    const second = equip(state, 1, [['hollow', 2], ['brittle', 1]]);
    state.phase = 'shop'; state.forgeUnlocked = true; state.temper = 1_000;
    state.shop = { stage: 'forge', navigationHistory: ['forge'], offers: [], offerRerolls: 0, lifeRestores: 0,
      forgeSelection: { dieAId: first.id, dieBId: second.id } };
    expect(validateAction(state, { type: 'CONFIRM_FORGE', destination: { area: 'storage', index: 0 } })).toContain('Roster');
    const beforeCount = rosterDice(state).length;
    const resultId = state.diceInventory.nextDieId;
    const forged = dispatch(state, { type: 'CONFIRM_FORGE', destination: { area: 'roster', index: 0 } }, constant());
    expect(forged.error).toBeUndefined();
    state = forged.state;
    expect(rosterDice(state)).toHaveLength(beforeCount - 1);
    expect(state.diceInventory.roster[1]).toBeNull();
    expect(state.diceInventory.instances[resultId].effects.map(effect => [effect.type, effect.level])).toEqual([
      ['hollow', 3], ['jealous', 1], ['brittle', 1],
    ]);
    expect(cursedValueLiability(state.diceInventory.instances[resultId])).toBe(200);
  });
});
