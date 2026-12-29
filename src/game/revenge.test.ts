import { ParticipantEncounter } from './participants';
import { createDieEffect } from './specialDice';
import { participantFixture, participantLoadout } from '../dev/participantFixture';
import { cards } from '../dev/hexLab/catalog';
import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../../server/dailyRunVerifier';
import { POWER_RULESET, REVENGE_RULESET } from './rulesRevision';
import { attachLedger, ledgerForState } from './ledger';
import { grantItem } from './items';
import { captureChapter, rewindChapter } from './chapterRewind';
import { assignmentReview } from '../dev/assignmentReview';
import { expect, test } from 'vitest';
import { streetLaunch, resumeLesson } from '../dev/alliedTrial';
import { newRun, dispatch, normalizeGameState } from './engine';
import { currentQuest, questCommand, type QuestAction } from './quests';
import { acceptedBattleCommand, acknowledgeBattle, openEncounter } from './battlePersistence';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { observeBattle } from './npcObservation';
import { planNpc } from './npcController';
import type { Action, GameState } from './types';
import type { BattleAction } from './battle';
import { encodePortableJson, decodePortableJson } from './portableJson';
import { guardianLaunch } from '../dev/king';
import { curses, revengeReview } from '../dev/revengeReview';
import { greedyFunding } from './participantScope';
function move(s: GameState, a: Action) {
  const r = dispatch(s, a);
  expect(r.error).toBeFalsy();
  expect(r.state.phase).not.toBe('error');
  return r.state;
}
function decide(s: GameState, type: QuestAction['type'], dieId?: number) {
  return move(s, { ...questCommand(currentQuest(s)!, type), dieId });
}
function portable(s: GameState) {
  const roundtrip = <T>(v: T) => decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(v)))) as T;
  const n = normalizeGameState(roundtrip(s));
  attachLedger(n, roundtrip(ledgerForState(s)));
  return n;
}
function encounter(s: GameState, rope = false, guardian = false) {
  const launch = guardian ? guardianLaunch(s) : streetLaunch(s);
  const b = openEncounter(s, launch).battle;
  if (!guardian) expect(b.inspect('human').board.boss).toBeFalsy();
  expect(resumeLesson(s).active).toBe(b.active);
  for (let n = 0; n < 48 && !b.result; n++) {
    if (b.active === 'human') {
      const h = b.inspect('human').board;
      const a: BattleAction =
        rope && b.inspect('opponent').board.participant?.hexer?.stolen
          ? { type: 'ACTIVATE_ITEM', itemId: s.itemInventory.slots.find((i) => i?.type === 'escapeRope')!.id }
          : b.status('human').stage === 'recovery'
            ? { type: 'DECLINE_RECOVERY' }
            : (battlePlays(h).sort(
                (a, c) => Number(c.hand === 'chance') - Number(a.hand === 'chance'),
              )[0] ?? {
                type: 'MANUAL_REROLL',
                dieIds: [h.dice[0].id],
              });
      if (b instanceof TeamBattle) b.human(b.ticket(), a);
      else expect(b.submit(b.command(a)).error).toBeFalsy();
    } else if (b instanceof TeamBattle) b.step();
    else expect(b.submit(b.command(planNpc(observeBattle(b), launch.controller).action)).error).toBeFalsy();
    acceptedBattleCommand(s, b, b.lastCommand!);
    if (!b.result && b.inspect('opponent').board.participant?.hexer?.stolen)
      expect(resumeLesson(portable(s)).inspect('human').board.gold).toBe(b.inspect('human').board.gold);
  }
  expect(b.result).toBeTruthy();
  const token = s.battleJournal!.awaiting!;
  const restored = portable(s);
  expect(restored.battleJournal!.receipts.at(-1)).toEqual(s.battleJournal!.receipts.at(-1));
  expect(() => acceptedBattleCommand(s, b, b.lastCommand!)).toThrow();
  acknowledgeBattle(s, token);
  expect(() => acknowledgeBattle(s, token)).toThrow();
  expect(s.gold).toBe(restored.gold);
  return portable(s);
}

test.each(['first', 'friendly', 'safe', 'risk', 'old', 'collision', 'guaranteed'])(
  'decision %s',
  (scenario) => {
    const s = revengeReview('greedy', scenario);
    const cmd = questCommand(currentQuest(s)!, 'SETTLE_QUEST');
    const n = portable(move(s, cmd));
    expect(dispatch(n, cmd).error).toBeTruthy();
    expect(n.routing?.stops.at(0)?.source).toBe(
      ['risk', 'guaranteed'].includes(scenario)
        ? 'hexer-revenge'
        : scenario === 'collision'
          ? 'cartel-debt'
          : undefined,
    );
  },
);
function departure(curse: string, gold = 80, build = '', scenario = '', revision: 30 | 34 = 30) {
  let s = portable(decide(revengeReview(curse, scenario, false, gold, build, revision), 'SETTLE_QUEST'));
  if (s.shop!.arrival) s = move(s, { type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  if (s.shop!.encounterIntro && !s.shop!.encounterIntro.acknowledged)
    s = move(s, { type: 'CONTINUE_BOSS_INTRO' });
  if (!s.shop!.exitUnlocked) s = move(s, { type: 'UNLOCK_SHOP_EXIT' });
  s = portable(move(s, { type: 'NEXT_ROUND' }));

  expect(s.routing?.gate?.stop.source).toBe('hexer-revenge');
  return s;
}
test.each(curses)(
  'extra encounter %s',
  (curse) => {
    const s = departure(curse);
    const next = encounter(s);
    const r = next.battleJournal!.receipts.at(-1)!;
    expect(r.payout).toBeNull();
    expect(next.quests!.favor.hexer).toBe(r.result.outcome === 'victory' ? -2 : -3);
    expect(r.hexerGold!.stolen).toBeLessThanOrEqual(5);
    expect(r.hexerGold!.refund).toBe(r.result.outcome === 'defeat' ? 0 : r.hexerGold!.stolen);
    expect(next.routing).toBeUndefined();
    openEncounter(next, guardianLaunch(next));
    expect(next.battleJournal?.pending?.kind).toBe('finalTrial');
  },
  30000,
);
test('gross funding split', () => {
  for (const [wallet, reserve, used, player, npc] of [
    [0, 0, 0, 0, 0],
    [1, 10, 0, 1, 1],
    [5, 20, 4, 1, 1],
    [90, 20, 5, 0, 2],
    [100, 1, 0, 2, 0],
    [0, 1, 2, 0, 1],
    [99, 0, 4, 1, 0],
  ])
    expect(greedyFunding(2, wallet, reserve, used)).toEqual({ fromHuman: player, reserve: npc });
});

test.each([0, 1, 5, 500])(
  'seed 68 loss preserves net theft from %i',
  (wallet) => {
    const s = departure('greedy', wallet, '', 'seed68');
    const next = encounter(s);
    const r = next.battleJournal!.receipts.at(-1)!;
    expect(r.result.outcome).toBe('defeat');
    expect(r.hexerGold).toMatchObject({ stolen: Math.min(wallet, 5), refund: 0 });
    expect(r.hexerGold!.charges.reduce((n, c) => n + c.reserve + c.fromHuman, 0)).toBe(6);
    expect(next.gold).toBe(Math.max(0, wallet - 5));
    expect(next.lives).toBe(r.result.livesAfter);
    expect(r.result.livesBefore - r.result.livesAfter).toBe(1);
    expect(next.quests!.favor.hexer).toBe(-3);
    expect(next.battleJournal!.retry).toBeUndefined();
  },
  30000,
);
test('an escape after theft restores funds without awarding Favor', () => {
  const s = departure('greedy', 80, '', 'seed68');
  grantItem(s, 'escapeRope');
  const n = encounter(s, true);
  const r = n.battleJournal!.receipts.at(-1)!;
  expect(r.result.outcome).toBe('escape');
  expect(r.hexerGold!.stolen).toBeGreaterThan(0);
  expect(r.hexerGold!.refund).toBe(r.hexerGold!.stolen);
  expect(n.gold).toBe(80);
  expect(n.quests!.favor.hexer).toBe(-3);
  expect(n.itemInventory.slots.some((i) => i?.type === 'escapeRope')).toBe(false);
});
test('winning refunds gross losses and the original Guardian still owns conquest', () => {
  const next = encounter(departure('greedy', 80, 'strong', 'seed68'));
  expect(next.gold).toBe(80);
  expect(next.battleJournal!.receipts[0].hexerGold).toMatchObject({ stolen: 5, refund: 5 });
  expect(next.quests!.favor.hexer).toBe(-2);
  const n = encounter(next, false, true);
  expect(n.battleJournal!.receipts.map((r) => r.kind)).toEqual(['additional', 'finalTrial']);
  expect(n.battleJournal!.receipts[1].result.outcome).toBe('victory');
  expect(n.battleJournal!.receipts[1].hexerGold).toBeUndefined();
}, 30000);
test('success at low Favor never schedules', () => {
  const s = assignmentReview('hexer', 2, 'full', 30, false, -3);
  const n = decide(s, 'SETTLE_QUEST');
  expect(n.routing?.stops.some((o) => o.source === 'hexer-revenge')).toBeFalsy();
});
test('abandoning the current timeline removes its retaliation stop', () => {
  const s = revengeReview('greedy');
  const earlier = newRun(s.seed, undefined, { rulesRevision: 30 }).state;
  earlier.round = 24;
  const item = grantItem(earlier, 'timeMachine');
  captureChapter(earlier, 5);
  const n = decide(s, 'SETTLE_QUEST');
  n.chapterOpening = earlier.chapterOpening;
  expect(n.routing?.stops).toHaveLength(1);
  rewindChapter(n, item.id);
  expect(n.routing).toBeUndefined();
  expect(n.quests?.contracts ?? []).toHaveLength(0);
});

test('four simultaneous Greedy charges spend 5 player and 3 reserve without duplicate credit', () => {
  const state = departure('greedy');
  const f = participantFixture(
    { ...participantLoadout(), origin: { runId: 'controlled', additional: true, state } },
    participantLoadout(
      Array.from({ length: 4 }, () => cards.kiln.parts),
      [4, 4, 4, 4],
    ),
    state.seed,
    30,
  );
  expect(f.act('opponent', { type: 'FEED_FURNACE', amount: 4, dieId: 0 }).error).toBeUndefined();
  expect(f.inspect('human').board.gold).toBe(80);
  const a = { type: 'PLAY' as const, hand: 'chance' as const, dieIds: [0, 1, 2, 3] };
  const result = f.act('opponent', a);
  expect(result.error).toBeUndefined();
  expect(
    f.inspect('opponent').board.participant!.hexer!.charges.map((c) => [c.fromHuman, c.reserve]),
  ).toEqual([
    [2, 0],
    [2, 0],
    [1, 1],
    [0, 2],
  ]);
  expect(f.inspect('human').board.gold).toBe(75);
  expect(f.inspect('opponent').board.gold).toBe(13);
  expect(result.events.filter((e) => e.effectCause === 'greedy_shared_spend').map((e) => e.amount)).toEqual([
    1, 2, 2, 2,
  ]);
  f.encounter.close(0, true);
  f.encounter.close(0, true);
  expect(f.inspect('human').board.gold).toBe(80);
});
test.each([30, 34] as const)('trusted command reconstruction preserves the additional settlement at revision %i', (rulesRevision) => {
  const start = departure('greedy', 80, 'strong', 'seed52', rulesRevision);
  const setup: DailySetupFactory = () => ({
    ...newRun(start.seed, undefined, { rulesRevision }),
    state: portable(start),
  });
  setup.encounter = (_, s) => (s.routing?.gate?.stop.initiative ? streetLaunch(s) : undefined);
  const live = encounter(portable(start));
  const replay = replayDailyActions(
    { ...dailyChallengeAt(Date.now(), rulesRevision === 34 ? POWER_RULESET : REVENGE_RULESET), seed: start.seed },
    JSON.parse(JSON.stringify(live.actionJournal.slice(start.actionJournal.length))),
    setup,
  ).state;
  expect(replay.battleJournal).toEqual(live.battleJournal);
  expect(replay.battleJournal?.receipts[0].power?.opponent).toBe(rulesRevision === 34 ? '212.5' : undefined);
  expect(replay.gold).toBe(live.gold);
  expect(replay.quests).toEqual(live.quests);
});

test('a Golden payout is available to Greedy without touching allied Gold', () => {
  const state = departure('greedy', 0);
  delete state.routing; // enterRunBattle parks the route outside the working participant copy.
  const id = state.diceInventory.roster[0]!;
  state.diceInventory.instances[id].effects = [createDieEffect(id, 'golden', 1)];
  const human = { ...participantLoadout(), origin: { runId: 'earned', state, additional: true } };
  const b = new ParticipantEncounter(
    'income',
    state.seed,
    human,
    participantLoadout([cards.kiln.parts], [4]),
    30,
    100000n,
    participantLoadout(),
  );
  const scope = (participantId: 'human' | 'opponent' | 'ally') => ({ participantId, encounterId: b.id });
  const play = (side: 'human' | 'opponent', dieId: number) =>
    b.submit(scope(side), {
      ...scope(side),
      expectedSequence: b.nextSequence,
      action: battlePlays(b.inspect(scope(side)).board).find(
        (p) => p.hand === 'chance' && p.dieIds.includes(dieId),
      )!,
    });
  expect(play('human', id).error).toBeUndefined();
  expect(b.inspect(scope('human')).board.gold).toBe(1);
  expect(play('opponent', 0).error).toBeUndefined();
  expect(b.inspect(scope('human')).board.gold).toBe(0);
  expect(b.inspect(scope('opponent')).board.gold).toBe(19);
  expect(b.inspect(scope('ally')).board.gold).toBe(20);
  b.close(0, true);
  expect(b.inspect(scope('human')).board.gold).toBe(1);
});
