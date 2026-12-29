import { SUSTAINED_RULESET as issuedRules } from './rulesRevision';
import { expect, it } from 'vitest';
import { dispatch, newRun } from './engine';
import { Resolver } from './effects';
import { grantItem, removeItem } from './items';
import { cloneGameState, sessionForState, chunkForResolution } from './ledger';
import { currentQuest, questCommand } from './quests';
import { lessonCamp, rewindCamp, reviewVisit } from '../dev/inferno/rewind';
import { fixtureRegistry, questFixture } from '../dev/characters/questFixtures';
import { hunterStart } from '../dev/characters/hunterFixtures';
import { selectIntervention } from './intervention';
import { caravanStart } from '../dev/characters/caravanStart';
import { campaignStep, makeCampaign } from '../dev/campaign';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { MemoryRunRepository } from './runRepository';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import { itemRewardScope } from './itemRewards';
import { appendClear, appendFlameHand } from '../dev/inferno/fixture';
import { evaluateEngulfmentOffering } from './engulfment';
import { restoreBattle } from './battlePersistence';
import type { GameState, Action } from './types';

const use = (itemId: number) => ({ type: 'ACTIVATE_ITEM', itemId }) as const;
function act(s: GameState, a: Action, teacher = false) {
  const r = dispatch(s, a, undefined, teacher ? { questRegistry: fixtureRegistry('lesson') } : undefined);
  expect(r.error).toBeFalsy();
  return r.state;
}
function reload(s: GameState) {
  let data = '';
  const storage = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(storage, s)).toBe(true);
  const copy = loadPersistedRun(storage, s.seed);
  expect(copy).toBeTruthy();
  return copy!;
}
it('repeats Chapter one, item consumption, local and Daily replay and defers the greeting', async () => {
  const camp = rewindCamp(),
    first = newRun(camp.seed, undefined, { rulesRevision: 23 }).state;
  const command = use(camp.itemInventory.slots[0]!.id);
  const repository = new MemoryRunRepository();
  await repository.commit('normal', sessionForState(camp), [chunkForResolution(camp, null, null, 0)]);
  const device = new MemoryRunRepository();
  await device.importSnapshot((await repository.exportSnapshot('normal'))!, { replaceExisting: false });
  const portable = (await device.load('normal'))!.session.state;
  const s = act(reload(portable), command);
  expect(s.dice).toEqual(first.dice);
  expect(s.randomState).toEqual(first.randomState);
  expect(s.gold).toBe(first.gold);
  expect(s.chapterPlans).toEqual(first.chapterPlans);
  expect(s.quests).toBeUndefined();
  expect(s.infernoVisit).toBeUndefined();
  expect(s.historyV2.filter((e) => e.kind === 'chapter_started')).toHaveLength(2);
  expect(
    classifyRunHistoryV2Timelines(s.historyV2)
      .canonicalEvents()
      .filter((e) => e.kind === 'chapter_started'),
  ).toHaveLength(1);
  const copy = reload(s);
  new Resolver(copy).openShop();
  expect(dispatch(copy, command).error).toBeTruthy();
  new Resolver(first).openShop();
  expect(copy.shop).toEqual(first.shop);
  const replay = replayDailyActions({ ...dailyChallengeAt(Date.now(), issuedRules), seed: camp.seed }, [command], () => {
    const state = cloneGameState(camp);
    return {
      state,
      session: sessionForState(state),
      events: [],
      ledgerChunk: chunkForResolution(state, null, null, 0),
    };
  });
  expect(replay.state.dice).toEqual(s.dice);
  expect(replay.state.chapterOpening).toEqual(s.chapterOpening);
  expect(reviewVisit(reload(s)).infernoVisit).toMatchObject({ timeTravelled: true, greeting: 'first' });
});
it('debits only the travelling instance even after replacement, movement and repeated reloads', () => {
  const start = questFixture('lesson').state;
  const a = grantItem(start, 'timeMachine'),
    b = grantItem(start, 'timeMachine');
  const open = act(start, { type: 'NEXT_CHAPTER' }, true);
  let s = open;
  for (const id of [0, a.id, b.id]) {
    s = act(s, questCommand(currentQuest(s)!, 'SHOW_QUEST_OFFER'), true);
    s = act(s, questCommand(currentQuest(s)!, 'DECLINE_QUEST'), true);
    new Resolver(s).openShop();
    s.itemInventory.slots.reverse();
    if (!id) removeItem(s, a.id);
    const item = id || grantItem(s, 'timeMachine').id;
    s = reload(act(s, use(item), true));
    expect(s.itemInventory.slots.filter(Boolean).map((i) => i!.id)).toEqual(
      !id ? [a.id, b.id] : id === a.id ? [b.id] : [],
    );
    expect(s.npcProgression).toEqual(open.npcProgression);
    expect(currentQuest(s)?.terms).toEqual(currentQuest(open)?.terms);
  }
  expect(s.chapterOpening?.rewinds).toBe(3);
});
it.each([false, true])('unlearns the current lesson only, graduation=%s', (graduate) => {
  const camp = lessonCamp(graduate);
  expect(camp.npcProgression.education?.pair).toBeTruthy();
  expect(currentQuest(camp)?.lesson?.assistance).toBe('guaranteed');
  const s = act(reload(camp), use(camp.itemInventory.slots.find((i) => i?.type === 'timeMachine')!.id), true);
  expect(s.npcProgression.education).toEqual(camp.npcProgression.opening.education);
  expect(s.npcProgression.characters).toEqual(camp.npcProgression.opening.characters);
  expect(s.quests?.excluded).not.toContain('pilgrim');
  expect(currentQuest(s)?.lesson?.hand).toBe('pair');
  expect(currentQuest(s)?.lesson?.assistance).not.toBe('guaranteed');
  expect(s.quests?.favor).toEqual(camp.npcProgression.opening.favor);
});
it('undoes Cargo and permits a different decision without accepting stale commands', () => {
  const start = caravanStart('caravanFirst', 18).state;
  const machine = grantItem(start, 'timeMachine');
  start.quests!.favor.hunter = 3;
  start.infernoRewards.competitivePowers = true;
  start.infernoRewards.claimedOfferIds = ['quicken', 'flurry'];
  const opening = act(start, { type: 'NEXT_CHAPTER' });
  const show = questCommand(currentQuest(opening)!, 'SHOW_QUEST_OFFER');
  let s = act(opening, show);
  s = act(s, questCommand(currentQuest(s)!, 'ACCEPT_QUEST'));
  s.npcProgression.characters.Hunter.rate++;
  s.npcProgression.volunteered = { Hunter: 'spent' };
  s.infernoRewards.claimedOfferIds.push('quicken2');
  new Resolver(s).openShop();
  s = act(s, use(machine.id));
  expect(s.infernoRewards).toEqual(opening.infernoRewards);
  expect(s.npcProgression).toEqual(opening.npcProgression);
  const volunteers = (w: GameState) => selectIntervention(w, 'repeat', 'Police', false, { hostile: true });
  expect(volunteers(s)).toEqual(volunteers(opening));
  expect(volunteers(s).eligible.Hunter).toBe(20);
  expect(s.diceInventory).toEqual(opening.diceInventory);
  expect(dispatch(s, show).error).toBeTruthy();
  s = act(s, questCommand(currentQuest(s)!, 'SHOW_QUEST_OFFER'));
  s = act(s, questCommand(currentQuest(s)!, 'DECLINE_QUEST'));
  expect(s.phase).toBe('round');
});
it('reissues the same interception with a fresh command identity', () => {
  let s = makeCampaign('interception').state;
  const item = grantItem(s, 'timeMachine');
  function enter() {
    s.infernoMultiplier = 10000n;
    for (let i = 0; i < 30 && !s.battleJournal?.pending; i++) s = campaignStep(s).state;
    return restoreBattle(s);
  }
  const first = enter();
  for (let i = 0; i < 60 && (!s.battleJournal?.receipts.length || s.phase !== 'shop'); i++)
    s = campaignStep(s).state;
  s = act(s, use(item.id));
  expect(s.battleJournal).toBeUndefined();
  const second = enter();
  expect(second.scope('human').encounterId).not.toBe(first.scope('human').encounterId);
  expect(second.inspect('opponent').board.dice).toEqual(first.inspect('opponent').board.dice);
  expect(second.submit(first.command({ type: 'MANUAL_REROLL', dieIds: [0] })).error).toBeTruthy();
  expect(restoreBattle(reload(s)).inspect('human').board.dice).toEqual(second.inspect('human').board.dice);
});

it('repeats Item offers but rejects stale selections and discards earlier Flame evidence', () => {
  let s = newRun('repeat-rewards', undefined, { rulesRevision: 23 }).state;
  const machine = grantItem(s, 'timeMachine');
  const reward = () =>
    new Resolver(s).openItemReward({
      source: 'quest',
      heading: 'QUEST REWARDS',
      allowance: 1,
      continuation: 'openShop',
    });
  appendFlameHand(s, 1, 1, 15);
  appendClear(s, 1);
  expect(evaluateEngulfmentOffering(s, []).evidenceRounds).toHaveLength(1);
  reward();
  const original = s.specialOffer!;
  const skip = { type: 'SKIP_SPECIAL_OFFER', scope: itemRewardScope(original) } as const;
  s = act(s, skip);
  s = act(s, use(machine.id));
  expect(evaluateEngulfmentOffering(s, []).evidenceRounds).toEqual([]);
  reward();
  expect(s.specialOffer!.offers).toEqual(original.offers);
  s = reload(s);
  expect(dispatch(s, skip).error).toBeTruthy();
  expect(act(s, { ...skip, scope: itemRewardScope(s.specialOffer!) }).phase).toBe('shop');
});

it('reverses four delivered Pelts, their Growth and the claimed reward', () => {
  let s = hunterStart('huntFour').state;
  s = act(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  expect(s.npcProgression.characters.Hunter.rate).toBe(5);
  const screen = s.specialOffer!;
  s = act(s, { type: 'CHOOSE_SPECIAL_OFFER', offerId: screen.offers[0].id, scope: itemRewardScope(screen) });
  if (s.specialOffer) s = act(s, { type: 'SKIP_SPECIAL_OFFER', scope: itemRewardScope(s.specialOffer) });
  const machine = grantItem(s, 'timeMachine');
  s = act(s, use(machine.id));
  expect(currentQuest(s)?.stage).toBe('encounter');
  expect(currentQuest(s)?.hunt?.captures).toEqual({});
  expect(s.npcProgression.characters.Hunter.rate).toBe(4);
  expect(s.quests?.favor.hunter).toBe(0);
  expect(s.itemInventory.slots.filter(Boolean)).toHaveLength(0);
});

it('rejects a mismatched checkpoint without consuming the machine or leaking a partial restore', () => {
  const s = rewindCamp();
  s.chapterOpening!.payload = newRun('other', undefined, { rulesRevision: 23 }).state.chapterOpening!.payload;
  const result = dispatch(s, use(s.itemInventory.slots[0]!.id));
  expect(result.error).toMatch(/checkpoint/i);
  expect(result.state).toBe(s);
  expect(result.events).toEqual([]);
  expect(s.itemInventory.slots[0]?.type).toBe('timeMachine');
});
