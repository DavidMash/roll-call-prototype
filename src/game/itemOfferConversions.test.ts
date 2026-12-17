import { sessionForState, chunkForResolution } from './ledger';
import { describe, expect, it } from 'vitest';
import { availableShopStages, dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { activeEncounterDice, unavailableEncounterHands } from './bosses';
import { availableHandIds, HANDS, rankedBenchWarmerHands } from './hands';
import { activeItems, eligibleItemTypes, grantItem, ITEMS, itemById, itemDescription, whistleHands } from './items';
import frozenLegacyScreen from '../../tests/fixtures/item-offers/legacy-pending.json';
import { stringifyExactJson } from './scoreMath';
import { ITEM_OFFERS_RULESET } from './rulesRevision';
import { MemoryRunRepository } from './runRepository';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { interestForGoldAtCap } from './config';
import { canonicalPlayPreview } from './playPreview';
import { activeFace } from './dice';
import { placeFlameInstance } from './flames';
import type { Action, GameState, SpecialOffer } from './types';
import type { RulesRevision } from './rulesRevision';

const seed = 'converted-items';
const fixed = { next: () => .37 };

function game(revision: RulesRevision = 3) {
  return newRun(seed, fixed, { rulesRevision: revision }).state;
}
function act(state: GameState, action: Action) {
  const result = dispatch(state, action, fixed);
  expect(result.error ?? result.state.stats.resolutionError).toBeFalsy();
  return result.state;
}
function reload(state: GameState) {
  const memory = new Map<string, string>();
  const storage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => { memory.set(k, v); } };
  expect(savePersistedRun(storage, state)).toBe(true);
  const loaded = loadPersistedRun(storage, state.seed);
  expect(loaded).toBeTruthy();
  return loaded!;
}
function offer(state: GameState, reward: SpecialOffer) {
  state.phase = 'specialOffer';
  state.round = 3;
  state.shop = null;
  state.specialOffer = { offers: [reward], pendingItemOfferId: null, acquired: false };
  return state;
}
const use = (itemId: number): Action => ({ type: 'ACTIVATE_ITEM', itemId });

describe('Items-only Special Offers', () => {
  it('includes exactly six additional Item families in Special Offers and keeps the Stockpile pool', () => {
    const state = game();
    const extras = eligibleItemTypes(state, true).filter(type => !eligibleItemTypes(state).includes(type));
    expect(extras).toEqual(['playbook', 'whistle', 'fairyInABottle', 'taxEvasion', 'silencer', 'timeMachine']);
    expect(extras.map(type => ITEMS[type].rarity)).toEqual(['rare', 'uncommon', 'uncommon', 'uncommon', 'rare', 'legendary']);
  });

  it('freezes three distinct Items even when every slot is active, and permits Skip', () => {
    const state = game();
    for (let slot = 0; slot < 3; slot++) {
      const item = grantItem(state, 'playbook');
      item.state = 'active'; item.active = { kind: 'playbook' };
    }
    state.round = 3;
    new Resolver(state, fixed).openSpecialOffer();
    const choices = state.specialOffer!.offers;
    expect(choices.every(choice => choice.type === 'item')).toBe(true);
    expect(new Set(choices.map(choice => choice.type === 'item' && choice.itemType)).size).toBe(3);
    expect(dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: choices[0].id }).error).toMatch(/active/i);
    expect(reload(state).specialOffer!.offers).toEqual(choices);
    expect(act(state, { type: 'SKIP_SPECIAL_OFFER' }).phase).toBe('shop');
  });

  it('settles a frozen legacy offer once, then remembers its converted family on the next screen', () => {
    const legacy = Object.assign(game(2), frozenLegacyScreen.board);
    legacy.specialOfferEffects.carePackageRerolls = 2;
    legacy.specialOfferEffects.onTheHouse = true;
    const raw = stringifyExactJson({ version: frozenLegacyScreen.version, state: legacy });
    const pending = loadPersistedRun({ getItem: () => raw, setItem: () => {} }, seed)!;
    expect(pending.specialOffer).toEqual(frozenLegacyScreen.board.specialOffer);
    const next = act(pending, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 701, adoptItemOffers: true });
    expect(next.handLevels.ones).toBe(legacy.handLevels.ones + 1);
    expect(next.actionJournal.at(-1)?.adoptItemOffers).toBe(true);
    expect(next.specialOfferEffects.carePackageRerolls).toBe(2);
    expect(next.shop?.freeDicePurchaseAvailable).toBe(true);
    expect(next.shop?.trainingSession?.freeTrainingAvailable).toBe(true);
    expect(dispatch(next, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 701 }).error).toBeTruthy();
    next.round = 9;
    new Resolver(next, fixed).openSpecialOffer();
    expect(next.specialOffer!.offers.every(card => card.type === 'item' && card.itemType !== 'whistle')).toBe(true);
    expect(next.specialOfferRepetition.recentAccepted.some(entry => entry.identity === 'item:whistle')).toBe(true);
  });

  it('round-trips a migrated run and an armed Item through the cloud snapshot format', async () => {
    const initial = newRun(seed, fixed, { rulesRevision: 2 });
    const repository = new MemoryRunRepository();
    const book = grantItem(initial.state, 'playbook');
    await repository.commit('normal', initial.session, [initial.ledgerChunk]);
    const result = dispatch(initial.state, { type: 'ACTIVATE_ITEM', itemId: book.id, adoptItemOffers: true }, fixed);
    await repository.commit('normal', result.session, [result.ledgerChunk]);
    const snapshot = (await repository.exportSnapshot('normal'))!;
    expect(snapshot.ruleset).toBe(ITEM_OFFERS_RULESET);
    const restored = new MemoryRunRepository();
    await restored.importSnapshot(snapshot, { replaceExisting: false });
    const { state } = (await restored.load('normal'))!.session;
    expect(state.adoptedItemOffers).toBe(true);
    expect(activeItems(state, 'playbook')).toHaveLength(1);
    expect(state.historyV2.find(event => event.kind === 'run_started')).toMatchObject({ rulesRevision: 2 });
    expect(state.actionJournal.at(-1)).toEqual({ type: 'ACTIVATE_ITEM', itemId: book.id, adoptItemOffers: true });
  });

  it.each([1, 3])('takes a bottle with %i Lives, reloads held, then heals only on explicit legal use', lives => {
    let state = offer(game(), { type: 'item', itemType: 'fairyInABottle', id: 702 });
    state.lives = lives;
    state = reload(act(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 702 }));
    const bottle = state.itemInventory.slots[0]!;
    expect(bottle.state).toBe('held');
    expect(state.lives).toBe(lives);
    const gold = state.gold;
    if (lives === 3) {
      expect(dispatch(state, use(bottle.id)).error).toMatch(/full/i);
      expect(itemById(state, bottle.id)).toEqual(bottle);
    } else {
      state = act(state, use(bottle.id));
      expect(state.lives).toBe(3);
      expect(itemById(state, bottle.id)).toBeNull();
      expect(dispatch(state, use(bottle.id)).error).toBeTruthy();
    }
    expect(state.gold).toBe(gold);
  });

  it('shows the current six Bench Warmer recipients, selects once, and preserves gains on retreat', () => {
    let state = game();
    const item = grantItem(state, 'whistle');
    const original = whistleHands(state);
    state.handLevels[original[0]] += 3;
    const candidates = availableHandIds(state);
    const expected = rankedBenchWarmerHands(state.handLevels, candidates, 3).slice(0, 6);
    expect(expected).not.toEqual(original);
    for (const hand of expected) expect(itemDescription('whistle', state)).toContain(HANDS[hand].name);
    const before = structuredClone(state.handLevels);
    state = act(state, use(item.id));
    for (const hand of candidates) expect(state.handLevels[hand] - before[hand]).toBe(expected.includes(hand) ? 1 : 0);
    state = act(state, use(grantItem(state, 'escapeRope').id));
    for (const hand of expected) expect(state.handLevels[hand]).toBe(2);
    expect(itemById(state, item.id)).toBeNull();
  });

  it('arms Playbooks across reload and Free Plays, then levels the manual Hand before it scores', () => {
    let state = game();
    state.target = 1000000n;
    const first = grantItem(state, 'playbook'), second = grantItem(state, 'playbook');
    state = reload(act(act(state, use(first.id)), use(second.id)));
    const die = state.dice[0];
    const rank = activeFace(die).rank;
    const hand = availableHandIds(state).find(id => HANDS[id].rank === rank)!;
    const before = state.handLevels[hand];
    expect(dispatch(state, { type: 'PLAY', hand, dieIds: [] }).error).toBeTruthy();
    new Resolver(state, fixed).play(hand, [die.id], 'freePlay');
    expect(activeItems(state, 'playbook')).toHaveLength(2);
    expect(state.handLevels[hand]).toBe(before);
    const expected = canonicalPlayPreview(state, hand, [die.id]);
    const previousScore = state.score;
    state = act(state, { type: 'PLAY', hand, dieIds: [die.id] });
    expect(state.score - previousScore).toBe(expected.score);
    expect(state.handLevels[hand]).toBe(before + 6);
    expect([...state.historyV2].reverse().find(event => event.kind === 'hand_scored')).toMatchObject({ hand, level: before + 6 });
    expect(activeItems(state, 'playbook')).toHaveLength(0);
    expect(state.historyV2.filter(event => event.kind === 'item_lifecycle' && event.transition === 'resolved'
      && event.itemType === 'playbook')).toHaveLength(2);
    expect(reload(act(state, use(grantItem(state, 'escapeRope').id))).handLevels[hand]).toBe(before + 6);
  });

  it.each([0, 50])('doubles exactly two Interest settlements starting with %i Gold', initialGold => {
    let state = game();
    const first = grantItem(state, 'taxEvasion'), spare = grantItem(state, 'taxEvasion');
    expect(dispatch(state, use(first.id)).error).toMatch(/Camp/i);
    new Resolver(state, fixed).openShop();
    state = act(state, use(first.id));
    expect(dispatch(state, use(spare.id)).error).toMatch(/already active/i);
    for (let payout = 0; payout < 3; payout++) {
      state.round++;
      new Resolver(state, fixed).startRound();
      state.gold = payout ? 50 : initialGold;
      const normal = interestForGoldAtCap(state.gold, state.infernoRewards.upgrades.interestCap);
      state.score = state.target;
      new Resolver(state, fixed).evaluate();
      expect(state.lastRoundPayout?.interestGold).toBe(normal * (payout < 2 ? 2 : 1));
      state = reload(state);
      new Resolver(state, fixed).evaluate();
      expect(itemById(state, first.id)?.active).toEqual(payout === 0 ? { kind: 'taxEvasion', roundsRemaining: 1 } : undefined);
      expect(itemById(state, spare.id)?.state).toBe('held');
      new Resolver(state, fixed).openShop();
    }
  });

  it.each([10,15,20,25])('doubles the rounded Interest rate and the %iG cap across four settlements', cap => {
    let state = game(16);
    state.round = 4;
    state.infernoRewards.upgrades.interestCap = cap;
    const first = grantItem(state,'taxEvasion'), spare = grantItem(state,'taxEvasion');
    new Resolver(state,fixed).openShop();
    state = act(state,use(first.id));
    for (const [index,wallet] of [0,9,5*cap,5*cap+20,5*cap+20].entries()) {
      state.round++;
      new Resolver(state,fixed).startRound();
      state.gold = wallet;
      state.score = state.target;
      const resolver = new Resolver(state,fixed);
      resolver.evaluate();
      const expected = Math.min(cap,Math.floor(wallet/5)) * (index<4 ? 2 : 1);
      expect(state.lastRoundPayout?.interestGold).toBe(expected);
      const paid = state.gold;
      state = reload(state);
      new Resolver(state,fixed).evaluate();
      expect(state.gold).toBe(paid);
      expect(itemById(state,first.id)?.active).toEqual(index<3 ? {kind:'taxEvasion',roundsRemaining:3-index} : undefined);
      new Resolver(state,fixed).openShop();
      if (index<3) expect(dispatch(state,use(spare.id)).error).toMatch(/already active/i);
    }
  });
  it('retains committed Interest and the spent use across portable restore, Time Machine and retreat', async () => {
    let state = game(16);
    state.round = 4;
    const policy = grantItem(state,'taxEvasion'), rewind = grantItem(state,'timeMachine');
    new Resolver(state,fixed).openShop();
    state.gold = 100;
    state.infernoMultiplier = 10000n;
    state.shop!.stage = availableShopStages(state).at(-1)!;
    state.shop!.exitUnlocked = true;
    const repo = new MemoryRunRepository();
    await repo.commit('normal',sessionForState(state),[chunkForResolution(state,null,null,0)]);
    async function commit(action: Action) {
      const result = dispatch(state,action,fixed);
      expect(result.error).toBeUndefined();
      state = result.state;
      await repo.commit('normal',result.session,[result.ledgerChunk]);
    }
    await commit(use(policy.id));
    await commit({type:'NEXT_ROUND'});
    await commit({type:'PLAY',hand:'chance',dieIds:state.dice.map(die=>die.id)});
    expect(state.phase).toBe('roundSummary');
    const paid = state.gold;
    const device = new MemoryRunRepository();
    await device.importSnapshot((await repo.exportSnapshot('normal'))!,{replaceExisting:false});
    state = (await device.load('normal'))!.session.state;
    new Resolver(state,fixed).openShop();
    state = act(state,use(rewind.id));
    expect([state.round,state.gold]).toEqual([1,paid]);
    expect(itemById(state,policy.id)?.active).toEqual({kind:'taxEvasion',roundsRemaining:3});
    state = act(state,use(grantItem(state,'escapeRope').id));
    expect(state.gold).toBe(paid);
    expect(itemById(state,policy.id)?.active).toEqual({kind:'taxEvasion',roundsRemaining:3});
  });

  it('releases current Boss restrictions and preserves the goal, identity and next Boss', () => {
    let state = game();
    state.round = 6;
    state.bossSchedule[6] = 'marathon';
    new Resolver(state, fixed).startRound();
    if (state.boss?.type !== 'marathon') throw Error('Expected Marathon');
    state.boss.cooldowns.ones = 3;
    const goal = state.target;
    expect(unavailableEncounterHands(state)).toContain('ones');
    state = reload(act(state, use(grantItem(state, 'silencer').id)));
    expect(state.boss?.type).toBe('marathon');
    expect(state.target).toBe(goal);
    expect(unavailableEncounterHands(state)).not.toContain('ones');
    expect(activeEncounterDice(state)).toHaveLength(5);
    state = act(state, use(grantItem(state, 'escapeRope').id));
    expect(state.bossSilenced).toBe(false);
    new Resolver(state, fixed).startRound(true);
    expect(state.bossSilenced).toBe(false);
    expect(state.boss?.type).toBe('marathon');
  });

  it.each(['warden', 'neglected', 'magician', 'infected', 'caller', 'pendulum', 'quickdraw',
    'juggler', 'capitalReturn', 'crawler', 'fly', 'snakeEyes'] as const)('suppresses the active %s encounter without changing its payout or opening resources', boss => {
    let state = game();
    state.round = 9;
    state.bossSchedule[9] = boss;
    new Resolver(state, fixed).startRound();
    const { target, manualRerollsRemaining, gold, lives } = state;
    const locked = state.boss?.type === 'neglected' ? [...state.boss.neglectedHands] : [];
    if (boss === 'infected') state.dice[0].faces[0].bossMutation = { kind: 'infected' };
    const silencer = grantItem(state, 'silencer');
    state = act(state, use(silencer.id));
    expect(state).toMatchObject({ target, manualRerollsRemaining, gold, lives, bossSilenced: true, boss: { type: boss } });
    expect(activeEncounterDice(state)).toHaveLength(5);
    expect(locked.some(hand => unavailableEncounterHands(state).includes(hand))).toBe(false);
    if (boss === 'infected') expect(state.dice[0].faces[0].bossMutation).toBeUndefined();
    expect(dispatch(state, use(grantItem(state, 'silencer').id)).error).toMatch(/suppressible/);
    state.score = state.target;
    new Resolver(state, fixed).evaluate();
    expect(state.roundSummary).toMatchObject({ encounterType: 'boss', bossType: boss });
    expect(state.roundSummary!.sources.bossRewardGold).toBeGreaterThan(0);
    expect(state.bossSilenced).toBe(false);
  });

  it('honors the experienced-screen cooldowns with three Items per screen', () => {
    let state = game();
    const accepted: string[] = [];
    let previous: string[] = [];
    for (let chapter = 0; chapter < 7; chapter++) {
      state.round = chapter * 6 + 3;
      new Resolver(state, fixed).openSpecialOffer();
      const choices = state.specialOffer!.offers;
      const ids = choices.map(card => card.type === 'item' ? card.itemType : card.type);
      expect(ids).toHaveLength(3);
      for (const blocked of [...previous, ...accepted.slice(-3)]) expect(ids).not.toContain(blocked);
      state = act(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: choices[0].id });
      if (state.specialOffer?.pendingItemOfferId) state = act(state, { type: 'CONFIRM_ITEM_REPLACEMENT',
        offerId: choices[0].id, replacedItemId: state.itemInventory.slots[0]!.id });
      previous = ids;
      accepted.push(ids[0]);
    }
  });

  it('leaves already settled penalties intact and rejects a spent Boss Effect', () => {
    let state = game();
    const silencer = grantItem(state, 'silencer');
    expect(dispatch(state, use(silencer.id)).error).toMatch(/Boss/);
    state.boss = { type: 'mugger', hiddenHand: 'pair', revealedHand: 'pair', spent: true };
    expect(dispatch(state, use(silencer.id)).error).toMatch(/Boss/);
    state.boss = { type: 'snakeEyes', mutatedFaces: [] };
    const face = state.dice[0].faces[3];
    face.bossMutation = { kind: 'snakeEyes', originalRank: 4 };
    face.rank = 1;
    state = act(state, use(silencer.id));
    expect(state.dice[0].faces[3]).toMatchObject({ rank: 1, bossMutation: { kind: 'snakeEyes' } });
  });

  it.each([11, 12])('rewinds from the Shop after Round %i using the current Chapter and build', round => {
    let state = game();
    state.round = round;
    state.chapterLifecycle[2] = { specialOfferConsumed: true };
    const machine = grantItem(state, 'timeMachine');
    expect(dispatch(state, use(machine.id)).error).toMatch(/Camp/i);
    new Resolver(state, fixed).openShop();
    state.gold = 61; state.temper = 17; state.lives = 2; state.handLevels.ones = 8;
    const companion = grantItem(state, 'playbook');
    const ember = placeFlameInstance(state, 'benchWarmer', 37);
    state.infernoRewards.claimedOfferIds.push('extraReroll');
    state.infernoRewards.upgrades.manualRerolls = 4;
    state.infernoProgress.declinedAtEvidenceRoundId = '9:1';
    state.specialOfferRepetition = { screenOrdinal: 2, lastPresented: { screenOrdinal: 2,
      identities: ['item:playbook', 'item:whistle', 'item:timeMachine'] },
      recentAccepted: [{ identity: 'item:timeMachine', screenOrdinal: 2 }] };
    const claims = structuredClone(state.infernoRewards);
    const memory = structuredClone(state.specialOfferRepetition);
    state = act(state, use(machine.id));
    expect(state).toMatchObject({ phase: 'round', round: 7, gold: 61, temper: 17, lives: 2, handLevels: { ones: 8 } });
    expect(state.chapterLifecycle[2]?.specialOfferConsumed).toBe(true);
    if (round === 12) expect(state.chapterLifecycle[2]?.flameRewardConsumed).toBe(true);
    expect(state.specialOfferRepetition).toEqual(memory);
    expect(state.flameSlots).toContainEqual(ember);
    expect(state.infernoRewards).toEqual(claims);
    expect(state.infernoProgress.declinedAtEvidenceRoundId).toBe('9:1');
    expect(itemById(state, companion.id)).toEqual(companion);
    expect(itemById(state, machine.id)).toBeNull();
    expect(reload(state).roundCheckpoint!.board.itemInventory.slots).toEqual(state.itemInventory.slots);
  });
});
