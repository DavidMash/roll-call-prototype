import { treasuryForChapter } from '../src/game/treasuries';
import { Resolver } from '../src/game/effects';
import { questRandom } from '../src/game/quests';
import { hexerChapterStart } from '../src/dev/characters/hexerChapterFixtures';
import { emptyQuestJournal } from '../src/game/quests';
import { merchantPrice } from '../src/game/merchant';
import { CARTEL_RULESET, SUSTAINED_RULESET, IMMEDIATE_TREASURY_RULESET, rulesRevision, MERCHANT_RULESET, KINGDOM_RULESET, HEXER_RULESET, HUNTER_RULESET, ITEM_SALES_RULESET, COLLECTOR_CHAPTER_TWO_RULESET, COLLECTOR_RULESET, CARGO_ECONOMY_RULESET, CARAVAN_RULESET, ITEM_OFFERS_RULESET, REWARD_SESSIONS_RULESET } from '../src/game/rulesRevision';
import { standardDailySetup } from './dailyRunVerifier';
import { grantItem } from '../src/game/items';
import { itemRewardScope } from '../src/game/itemRewards';
import { describe, expect, it } from 'vitest';
import { activeEncounterDice, unavailableEncounterHands } from '../src/game/bosses';
import { availableShopStages, dispatch, newRun } from '../src/game/engine';
import { handOptions } from '../src/game/hands';
import { handScore } from '../src/game/scoring';
import { placeFlameInstance } from '../src/game/flames';
import { MemoryRunRepository, RUN_SNAPSHOT_RULESET } from '../src/game/runRepository';
import { sessionForState } from '../src/game/ledger';
import type { Action, GameState } from '../src/game/types';
import {
  DAILY_RUN_FORMAT_VERSION, DailyRunPrototype, dailyChallengeAt, dailyResetForLocalDate,
  measureDailyReplay, rankDailyResults, replayDailyActions, type DailyChallenge, type DailySetupFactory,
} from './dailyRunVerifier';

it('verifies the Chapter-end gift, stoke and transition under the issued Inferno ruleset',()=>{
  const daily=challenge({ruleset:SUSTAINED_RULESET});
  const setup=fixedSetup(s=>{
    s.round=6;s.gold=100;
    const r=new Resolver(s);r.startRound();s.score=s.target;r.evaluate();r.continueRoundSummary();
    s.shop!.stage=availableShopStages(s).at(-1)!;s.shop!.exitUnlocked=true;
  });
  let s=setup(daily).state;const actions:Action[]=[];
  function act(a:Action){
    const command=s.infernoVisit?{...a,infernoActionId:s.nextActionId}:a;
    const next=dispatch(s,command);expect(next.error).toBeUndefined();actions.push(command);s=next.state;
  }
  act({type:'NEXT_CHAPTER'});act({type:'ADVANCE_INFERNO_VISIT',chapter:1,stage:'intro'});
  act({type:'CHOOSE_FLAME',offerId:s.flameSelection!.offers[0].id});
  act({type:'STOKE_FLAME',amount:100,flameInstanceId:s.infernoVisit!.flameInstanceId!});
  act({type:'ADVANCE_INFERNO_VISIT',chapter:1,stage:'closing'});
  const replay=replayDailyActions(daily,actions,setup).state;
  expect(replay.flameSlots).toEqual(s.flameSlots);expect(replay.round).toBe(7);expect(replay.temper).toBe(s.temper);
});

it('replays a revision 23 premium specialty at its committed discount', () => {
  const definition = challenge({ ruleset: SUSTAINED_RULESET });
  const setup = fixedSetup(s => {
    s.round = s.chapterPlans[1]!.merchantRound!;
    s.gold = 50;
    s.quests = emptyQuestJournal();
    s.quests.favor.merchant = 3;
    new Resolver(s).openScheduledMerchant();
  });
  const state = setup(definition).state;
  const offer = state.merchant!.offers.find(o => o.discount)!;
  const price = merchantPrice(offer, state.rulesRevision);
  expect([28, 40]).toContain(price);
  const action: Action = {
    type: 'MERCHANT', chapter: 1, generation: 0, expectedActionId: state.nextActionId,
    decision: { kind: 'buy', offerId: offer.id },
  };
  const replay = replayDailyActions(definition, [action], setup).state;
  expect(replay.gold).toBe(50 - price);
  expect(replay.stats.goldSpentBySource.merchantPurchase).toBe(price);
  expect(replay.merchant!.offers[offer.id].sold).toBe(true);
});

it('replays paid Merchant transactions and departure under revision 14', () => {
  const definition=challenge({ruleset:MERCHANT_RULESET});
  const setup=fixedSetup(s=>{
    s.round=s.chapterPlans[1]!.merchantRound!;
    s.gold=200;
    new Resolver(s).openScheduledMerchant();
  });
  let state=setup(definition).state;
  const actions:Action[]=[];
  for(const decision of [{kind:'buy',offerId:0},{kind:'refresh'},{kind:'leave'}] as const) {
    const action:Action={type:'MERCHANT',chapter:1,generation:state.merchant!.generation,expectedActionId:state.nextActionId,decision};
    actions.push(action);
    const result=dispatch(state,action);
    expect(result.error).toBeUndefined();
    state=result.state;
  }
  const restored=replayDailyActions(definition,actions,setup).state;
  expect(restored.merchant).toEqual(state.merchant);
  expect(restored.itemInventory).toEqual(state.itemInventory);
  expect(restored.gold).toBe(state.gold);
  expect(restored.phase).toBe('shop');
});

function finalShop(round: number): DailySetupFactory {
  return daily => {
    const initial = standardDailySetup(daily);
    const state = initial.state;
    state.round = round;
    new Resolver(state).openShop();
    state.shop!.stage = availableShopStages(state).at(-1)!;
    state.shop!.exitUnlocked = true;
    return initial;
  };
}

function challenge(overrides: Partial<DailyChallenge> = {}): DailyChallenge {
  return {
    formatVersion: DAILY_RUN_FORMAT_VERSION, date: '2027-01-15', id: '2027-01-15@v2', seed: 'daily-verifier-test',
    ruleset: RUN_SNAPSHOT_RULESET, gameVersion: 'test', startingSetup: 'standard-v2',
    startsAt: 1_000, cutoffAt: 2_000, ...overrides,
  };
}

function fixedSetup(mutate: (state: GameState) => void): DailySetupFactory {
  return definition => {
    const initial = newRun(definition.seed, undefined, {rulesRevision:rulesRevision(definition.ruleset)});
    mutate(initial.state);
    return { ...initial, session: sessionForState(initial.state) };
  };
}

function bestRoundAction(game: GameState): Action {
  if (game.boss?.type === 'warden' && game.boss.startingDieId === null) {
    const activeDieIds = game.boss.activeDieIds;
    const die = game.dice.find(item => item.owner === 'player' && !activeDieIds.includes(item.id))!;
    return { type: 'UNLOCK_WARDEN_DIE', dieId: die.id };
  }
  const dice = activeEncounterDice(game);
  const caller = game.boss?.type === 'caller' && !game.boss.satisfied ? game.boss.calledHand : null;
  const choice = handOptions(dice, unavailableEncounterHands(game)).filter(option => !option.consumed)
    .flatMap(option => option.combinations.map(dieIds => ({ hand: option.id, dieIds,
      score: handScore(dice, option.id, dieIds, game.handLevels[option.id]).score })))
    .sort((left, right) => (caller ? Number(right.hand === caller) - Number(left.hand === caller) : 0)
      || (right.score > left.score ? 1 : right.score < left.score ? -1 : 0))[0];
  if (choice) return { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds };
  return { type: 'MANUAL_REROLL', dieIds: [dice[0].id] };
}

function automaticAction(game: GameState): Action | null {
  if (game.phase === 'round') return bestRoundAction(game);
  if (game.phase === 'roundSummary') return { type: 'CONTINUE_ROUND_SUMMARY' };
  if (game.phase === 'infernoMeter') return { type: 'CONTINUE_INFERNO_METER' };
  if (game.phase === 'inferno') return { type: 'CONTINUE_INFERNO_EVALUATION' };
  if (game.phase === 'shop') {
    if (!game.bust && game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged)
      return { type: 'CONTINUE_BOSS_INTRO' };
    if (game.shop?.stage === 'shop') return { type: 'SET_SHOP_STAGE', stage: 'train' };
    if (game.shop?.stage === 'train' && game.flameSlots.some(Boolean))
      return { type: 'SET_SHOP_STAGE', stage: 'flames' };
    if (game.shop?.exitUnlocked === false) return { type: 'UNLOCK_SHOP_EXIT' };
    if (game.bust) return { type: 'RETRY_ROUND' };
    return game.shop?.kind === 'post_boss' ? { type: 'NEXT_CHAPTER' } : { type: 'NEXT_ROUND' };
  }
  if (game.phase === 'specialOffer') {
    if (game.specialOffer!.acquired) return { type: 'CONTINUE_SPECIAL_OFFER' };
    const offer = game.specialOffer!.offers.find(item => item.type !== 'timeTravel') ?? game.specialOffer!.offers[0];
    return { type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, scope: itemRewardScope(game.specialOffer!) };
  }
  if (game.phase === 'flameSelection') {
    if (game.flameSelection!.acquired) return { type: 'CONTINUE_FLAME_SELECTION' };
    return { type: 'CHOOSE_FLAME', offerId: game.flameSelection!.offers[0].id,
      ...(game.flameSlots.every(Boolean) ? { replaceSlot: 0 as const } : {}) };
  }
  return null;
}

function automaticStream(seed: string, limit: number): Action[] {
  let state = newRun(seed, undefined, { rulesRevision: 23 }).state;
  const actions: Action[] = [];
  while (actions.length < limit) {
    const action = automaticAction(state);
    if (!action) break;
    const next = dispatch(state, action);
    if (next.error) throw new Error(next.error);
    actions.push(action);
    state = next.state;
  }
  return actions;
}

describe('Daily Run challenge boundary', () => {
  it('uses the first valid local time after the missing spring 02:00 hour', () => {
    expect(new Date(dailyResetForLocalDate('2027-03-14')).toISOString()).toBe('2027-03-14T07:00:00.000Z');
    expect(new Date(dailyResetForLocalDate('2027-11-07')).toISOString()).toBe('2027-11-07T07:00:00.000Z');
    expect(dailyChallengeAt(Date.parse('2027-03-14T06:59:59Z')).id).toBe('2027-03-13@v2');
    expect(dailyChallengeAt(Date.parse('2027-03-14T07:00:00Z')).id).toBe('2027-03-14@v2');
    expect(dailyChallengeAt(Date.parse('2027-03-14T07:00:00Z')).date).toBe('2027-03-14');
  });
});

describe('Daily Run authoritative replay', () => {
  it('restores in a fresh repository and consumes the next RNG action identically', async () => {
    const now = 1_100;
    const definition = challenge();
    const verifier = new DailyRunPrototype(undefined, () => now);
    verifier.start('alice', definition);
    const initial = newRun(definition.seed);
    const first: Action = { type: 'MANUAL_REROLL', dieIds: [initial.state.dice[0].id] };
    const accepted = verifier.submit('alice', definition,
      { batchId: 'first', firstActionOrdinal: 0, actions: [first] });
    expect(accepted.status).toBe('accepted');
    const original = dispatch(initial.state, first).state;
    const snapshot = await verifier.resumeSnapshot('alice', definition.id);
    const fresh = new MemoryRunRepository();
    await fresh.importSnapshot(snapshot, { replaceExisting: false });
    const restored = (await fresh.load('normal'))!.session.state;
    expect(restored.dice.map(die => die.value)).toEqual(original.dice.map(die => die.value));
    const next: Action = { type: 'MANUAL_REROLL', dieIds: [restored.dice[1].id] };
    expect(dispatch(restored, next).state.dice.map(die => die.value))
      .toEqual(dispatch(original, next).state.dice.map(die => die.value));
  });

  it('replays a Special Offer choice and Time Travel without trusting resulting browser state', () => {
    const definition = challenge({ startingSetup: 'time-travel-fixture-v1' });
    const setup = fixedSetup(state => {
      state.round = 9;
      state.phase = 'specialOffer';
      state.shop = null;
      state.roundSummary = null;
      state.flameSelection = null;
      state.specialOffer = { offers: [{ id: 77, type: 'timeTravel' }], acquired: false };
      state.handLevels.ones = 8;
    });
    const action: Action = { type: 'CHOOSE_SPECIAL_OFFER', offerId: 77 };
    const browser = dispatch(setup(definition).state, action);
    const worker = replayDailyActions(definition, [action], setup);
    expect(worker.state.round).toBe(7);
    expect(worker.state.phase).toBe('round');
    expect(worker.state.handLevels.ones).toBe(8);
    expect(worker.state.chapterLifecycle).toEqual(browser.state.chapterLifecycle);
    expect(worker.highestScore).toBe(browser.state.score.toString());
  });

  it('keeps exact score maxima above Number.MAX_SAFE_INTEGER and ranks ties equally', () => {
    const huge = 10n ** 180n + 987_654_321n;
    const definition = challenge({ startingSetup: 'huge-score-fixture-v1' });
    const setup = fixedSetup(state => {
      state.score = huge;
      state.target = huge * 2n;
      state.stats.roundReached = 12;
    });
    const browserInitial = setup(definition);
    const action = bestRoundAction(browserInitial.state);
    const browser = dispatch(browserInitial.state, action);
    const result = replayDailyActions(definition, [action], setup);
    expect(result.highestScore).toBe(browser.state.score.toString());
    expect(BigInt(result.highestScore!)).toBeGreaterThan(huge);
    const verifiedScore = result.highestScore!;
    const ranked = rankDailyResults([
      { attemptId: 'a', highestScore: verifiedScore, furthestRoundReached: 12 },
      { attemptId: 'b', highestScore: verifiedScore, furthestRoundReached: 12 },
      { attemptId: 'c', highestScore: (BigInt(verifiedScore) - 1n).toString(), furthestRoundReached: 99 },
    ]);
    expect(ranked.map(item => [item.attemptId, item.rank])).toEqual([['a', 1], ['b', 1], ['c', 3]]);
  });

  it('replays the ledgered Speed Demon duration while exposing it as client-supplied evidence', () => {
    const definition = challenge({ startingSetup: 'speed-demon-fixture-v1' });
    const setup = fixedSetup(state => { placeFlameInstance(state, 'speedDemon', 100); });
    const initial = setup(definition);
    const base = bestRoundAction(initial.state);
    expect(base.type).toBe('PLAY');
    const fast = { ...base, decisionMs: 500 } as Action;
    const slow = { ...base, decisionMs: 5_000 } as Action;
    const fastReplay = replayDailyActions(definition, [fast], setup);
    const slowReplay = replayDailyActions(definition, [slow], setup);
    expect(fastReplay.chunks[1].action).toMatchObject({ type: 'PLAY', decisionMs: 500 });
    expect(BigInt(fastReplay.highestScore!)).toBeGreaterThan(BigInt(slowReplay.highestScore!));
  });

  it('uses server receipt time at cutoff and makes a received batch retry idempotent', () => {
    let now = 1_100;
    const definition = challenge();
    const verifier = new DailyRunPrototype(undefined, () => now);
    verifier.start('alice', definition);
    const dieId = newRun(definition.seed).state.dice[0].id;
    const batch = { batchId: 'before-cutoff', firstActionOrdinal: 0,
      actions: [{ type: 'MANUAL_REROLL', dieIds: [dieId] } satisfies Action] };
    const before = verifier.submit('alice', definition, batch);
    now = definition.cutoffAt + 1;
    expect(verifier.submit('alice', definition, batch)).toEqual(before);
    const after = verifier.submit('alice', definition, { batchId: 'after-cutoff', firstActionOrdinal: 1,
      actions: [{ type: 'MANUAL_REROLL', dieIds: [dieId] }] });
    expect(after).toMatchObject({ status: 'after_cutoff', acceptedActionCount: 1 });
  });

  it('measures whole replay and continuation from the last verified checkpoint', () => {
    const definition = challenge({ seed: 'daily-performance-stream', ruleset: SUSTAINED_RULESET });
    const actions = automaticStream(definition.seed, 250);
    expect(actions.length).toBeGreaterThan(30);
    const early = measureDailyReplay(definition, actions.slice(0, 12), 10);
    const long = measureDailyReplay(definition, actions, Math.max(0, actions.length - 10));
    const earlyReplay = replayDailyActions(definition, actions.slice(0, 12));
    expect(early.result).toEqual({ highestScore: earlyReplay.highestScore,
      furthestRoundReached: earlyReplay.furthestRoundReached });
    expect(long.result.highestScore).toBe(replayDailyActions(definition, actions).highestScore);
    console.info('DAILY_REPLAY_MEASUREMENTS', JSON.stringify({ early, long }));
  });

  it('replays issued Daily Chapter openings with the original Caravan availability and prices', () => {
    const seed = Array.from({length:100},(_,i) => 'daily-caravan-' + i).find(s => questRandom(s,2,'opportunity').next() < .4)!;
    const setup = finalShop(6);
    const next: Action = {type:'NEXT_CHAPTER'};
    const old = replayDailyActions(challenge({seed,ruleset:REWARD_SESSIONS_RULESET}),[next],setup).state;
    expect(old.phase).toBe('round'); expect(old.rulesRevision).toBe(4); expect(old.quests).toBeUndefined();
    const live = replayDailyActions(challenge({seed, ruleset:CARGO_ECONOMY_RULESET}),[next],setup).state;
    expect(live.phase).toBe('quest'); expect(live.rulesRevision).toBe(6);
    const current = live.quests!.contracts[0];
    const previous = replayDailyActions(challenge({seed, ruleset: CARAVAN_RULESET}), [next], setup).state.quests!.contracts[0];
    const shipment = current.delivery!.shipment;
    expect(previous.delivery!.shipment).toEqual(shipment);
    expect(previous.allowance).toBe(current.allowance);
    expect(previous.terms.expectedGold).toBe(shipment.length * 30);
    expect(current.terms.expectedGold).toBe(shipment.length * 20);
  });

  it('keeps an issued revision-six Daily Caravan while revision seven can select the Collector', () => {
    const seed = Array.from({length:500}, (_,i) => 'collector-daily-'+i).find(seed =>
      questRandom(seed,3,'opportunity').next() < .4 && questRandom(seed,3,'character').next() >= 50/82)!;
    const setup = finalShop(12);
    const actions:Action[]=[{type:'NEXT_CHAPTER'}];
    const old=replayDailyActions(challenge({seed,ruleset:CARGO_ECONOMY_RULESET}),actions,setup).state;
    expect(old.quests!.contracts[0].character).toBe('caravan');
    const daily=challenge({seed,ruleset:COLLECTOR_RULESET});
    const current=replayDailyActions(daily,actions,setup).state;
    const q=current.quests!.contracts[0];
    expect(current.rulesRevision).toBe(7); expect(q.character).toBe('collector');
    actions.push({type:'SHOW_QUEST_OFFER',questId:q.id},{type:'ACCEPT_QUEST',questId:q.id});
    const accepted=replayDailyActions(daily,actions,setup).state;
    expect(accepted.quests!.contracts[0].collection).toEqual(q.collection);
    expect(accepted.quests!.contracts[0].stage).toBe('active');
  });

  it.each([
    ['chapter-two-0', 'caravan', 'caravan'],
    ['chapter-two-3', 'caravan', 'collector'],
    ['chapter-two-1', undefined, undefined],
  ] as const)('replays the Chapter 2 encounter for each issued Daily ruleset on seed %s', (seed, previous, current) => {
    for (const [ruleset, expected, revision] of [
      [COLLECTOR_RULESET, previous, 7], [COLLECTOR_CHAPTER_TWO_RULESET, current, 8], [ITEM_SALES_RULESET, current, 9],
    ] as const) {
      const state = replayDailyActions(challenge({ seed, ruleset }), [{ type: 'NEXT_CHAPTER' }], finalShop(6)).state;
      expect(state.rulesRevision).toBe(revision);
      expect(state.quests?.contracts[0]?.character).toBe(expected);
      expect(state.phase).toBe(expected ? 'quest' : 'round');
    }
  });

  it.each([HEXER_RULESET, KINGDOM_RULESET, SUSTAINED_RULESET])('replays Chapter plans under the issued ruleset %s', ruleset => {
    const daily = challenge({ruleset});
    const actions: Action[] = [{type:'NEXT_CHAPTER'}];
    const replay = () => replayDailyActions(daily, actions, finalShop(6)).state;
    const first = replay();
    expect(first.chapterPlans[2]).toBeDefined();
    expect(Boolean(first.chapterPlans[2]?.kingdom)).toBe(ruleset !== HEXER_RULESET);
    expect(Boolean(first.chapterPlans[2]?.treasury)).toBe(ruleset === SUSTAINED_RULESET);
    expect(replay().chapterPlans).toEqual(first.chapterPlans);
    expect(replay().bossSchedule).toEqual(first.bossSchedule);
    expect(replay().dice).toEqual(first.dice);
  });

  it('replays a Chapter Hexer reveal and its opening roll under the issued rules', () => {
    const seed = hexerChapterStart('hexerChapter').state.seed;
    const daily = challenge({seed, ruleset:SUSTAINED_RULESET}), setup = finalShop(6);
    const pending = replayDailyActions(daily,[{type:'NEXT_CHAPTER'}],setup).state;
    const encounter = pending.hexer.pendingEncounter!;
    expect(encounter.chapter).toBe(2);
    const actions: Action[] = [{type:'NEXT_CHAPTER'}, {type:'START_HEXER_PRESENTATION',encounterId:encounter.id},
      {type:'CONTINUE_HEXER_ENCOUNTER',encounterId:encounter.id}];
    const opened = replayDailyActions(daily,actions,setup).state;
    expect(opened.diceInventory.instances[encounter.dieId].effects).toContainEqual(expect.objectContaining({type:encounter.curse}));
    expect(opened.hexer.encounterCount).toBe(1);
    expect(replayDailyActions(daily,actions,setup).state.dice).toEqual(opened.dice);
    expect(replayDailyActions(challenge({seed,ruleset:HUNTER_RULESET}),actions.slice(0,1),setup).state.hexer.encounterCount).toBe(0);
  });

  it('replays Hunter placement, roll movement and one capture under the issued Daily ruleset', () => {
    const seed = 'hunter-trail-14', daily = challenge({seed,ruleset:HUNTER_RULESET}), setup = finalShop(6);
    const questId = seed + '/2/hunter';
    const actions: Action[] = [{type:'NEXT_CHAPTER'}, {type:'SHOW_QUEST_OFFER',questId}, {type:'ACCEPT_QUEST',questId}];
    const start = replayDailyActions(daily,actions,setup).state;
    expect(start.prey).toMatchObject({hand:'threes',step:0});
    actions.push({type:'MANUAL_REROLL',dieIds:[start.dice[0].id]});
    const moved = replayDailyActions(daily,actions,setup).state;
    expect(moved.prey).toMatchObject({hand:'fours',step:1});
    const play = handOptions(activeEncounterDice(moved), unavailableEncounterHands(moved)).find(o => o.id === 'fours')!;
    actions.push({type:'PLAY',hand:'fours',dieIds:play.combinations[0]});
    const saved = replayDailyActions(daily,actions,setup).state;
    expect(saved.prey?.captured).toBe(true);
    expect(saved.itemInventory.slots.filter(i => i?.type === 'pelt')).toHaveLength(1);
    expect(replayDailyActions(daily,actions,setup).state.itemInventory).toEqual(saved.itemInventory);
    expect(replayDailyActions(challenge({seed,ruleset:ITEM_SALES_RULESET}),actions.slice(0,1),setup).state.quests?.contracts[0]?.character).not.toBe('hunter');
  });

  it('verifies an Item sale once on a new Daily and rejects it on an issued revision-eight Daily', () => {
    const setup: DailySetupFactory = daily => {
      const initial = standardDailySetup(daily);
      grantItem(initial.state, 'timeMachine');
      return initial;
    };
    const daily = challenge();
    const before = setup(daily).state;
    const action: Action = { type: 'SELL_ITEM', itemId: before.itemInventory.slots[0]!.id, expectedActionId: before.nextActionId };
    const result = replayDailyActions(daily, [action], setup).state;
    expect(result.gold).toBe(before.gold + 20);
    expect(result.itemInventory.slots[0]).toBeNull();
    expect(() => replayDailyActions(daily, [action, action], setup)).toThrow(/rejected/i);
    expect(() => replayDailyActions(challenge({ruleset: COLLECTOR_CHAPTER_TWO_RULESET}), [action], setup)).toThrow(/rejected/i);
  });

  it.each([ITEM_OFFERS_RULESET, REWARD_SESSIONS_RULESET, RUN_SNAPSHOT_RULESET])('replays a Mini-Boss reward under the issued Daily ruleset %s', ruleset => {
    const daily = challenge({ ruleset });
    const setup: DailySetupFactory = definition => {
      const initial = standardDailySetup(definition);
      initial.state.round = 3;
      new Resolver(initial.state).openSpecialOffer();
      return initial;
    };
    const pending = setup(daily).state;
    const screen = pending.specialOffer!;
    const command: Action = { type: 'CHOOSE_SPECIAL_OFFER', offerId: screen.offers[1].id,
      ...(screen.reward && { scope: itemRewardScope(screen) }) };
    expect(!!screen.reward).toBe(ruleset !== ITEM_OFFERS_RULESET);
    const result = replayDailyActions(daily, [command], setup);
    expect(result.state.itemInventory).toEqual(dispatch(pending, command).state.itemInventory);
    expect(result.state.phase).toBe('shop');
    expect(() => replayDailyActions(daily, [command, command], setup)).toThrow(/rejected/i);
  });
});

it('pins immediate Treasury earnings to the issued Daily ruleset', () => {
  for (const ruleset of [CARTEL_RULESET, IMMEDIATE_TREASURY_RULESET, SUSTAINED_RULESET]) {
    const seed = Array.from({length:128},(_,i) => 'daily-mine-'+i).find(key => treasuryForChapter(key,1)==='mine')!;
    const daily = challenge({ruleset,seed});
    const setup = fixedSetup(s => {
      s.round = 3;
      new Resolver(s).startRound();
      s.dice.forEach((d,i) => { d.value = i < 2 ? 6 : 1; });
    });
    const opened = setup(daily).state;
    const replay = replayDailyActions(daily, [{type:'PLAY',hand:'sixes',dieIds:[0,1]}],setup);
    expect(replay.state.treasury?.bonus).toBe(5);
    expect(replay.state.gold - opened.gold).toBe(rulesRevision(ruleset) >= 22 ? 5 : 0);
  }
});
