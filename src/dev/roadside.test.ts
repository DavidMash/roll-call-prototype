import { ledgerForState } from '../game/ledger';
import { it, expect } from 'vitest';
import { journey } from './camp/journey';
import { dispatch } from '../game/engine';
import { merchantChance, merchantRoll } from '../game/roadside';
import { addressedRng, randomIndex } from '../game/rng';
it('reaches the third Camp before an offer', () => {
  const { run } = journey('castle-44', 27, 'right', 'later');

  const s = run.state;
  expect(s.round).toBe(12);
  expect(s.shop?.kind).toBe('post_boss');
  expect(s.merchant).toBeFalsy();
  expect(s.quests?.contracts.length ?? 0).toBe(0);
  const next = dispatch(s, { type: 'NEXT_CHAPTER' });

  expect(next.state.phase).toBe('hexer');
}, 30000);
it('compares matched departure addresses', () => {
  const wallets: Record<string, number[]> = {};
  for (const g of [0, 39, 40, 60, 80, 100, 250]) wallets[g] = Array(5).fill(g);
  Object.assign(wallets, {
    save: [20, 40, 60, 80, 100],
    spent: [60, 30, 20, 30, 20],
    late: [20, 25, 35, 40, 45],
    temporary: [30, 60, 39, 39, 39],
    blocked5: [40, 40, 40, 0, 40],
    blocked6: [40, 40, 40, 40, 0],
    police: [0, 40, 40, 40, 40],
  });
  const old = Array(5).fill(0);
  for (let i = 0; i < 20000; i++)
    old[1 + randomIndex(addressedRng('road-' + i, 'merchant-location', 3 + (i % 10)), 3)]++;
  console.log('OLD', old);
  for (const [id, w] of Object.entries(wallets)) {
    const counts = Array(5).fill(0);
    let miss = 0,
      total = 0;
    for (let i = 0; i < 20000; i++) {
      const j = w.findIndex((g, j) => merchantRoll('road-' + i, 3 + (i % 10), j + 2, g));
      if (j === -1) miss++;
      else {
        counts[j]++;
        total += j + 2;
      }
    }
    const expected = 1 - w.reduce((p, g, i) => p * (1 - merchantChance(g, i + 2) / 100), 1);
    expect(Math.abs(expected - (1 - miss / 20000))).toBeLessThan(0.012);
    console.log(
      'STUDY',
      id,
      counts.join('/'),
      miss,
      (total / (20000 - miss)).toFixed(3),
      expected.toFixed(5),
    );
  }
}, 30000);
import { roadReview, stops } from './roadReview';
import { roadside } from '../game/roadside';
import { normalizeGameState } from '../game/engine';
import { questCommand, currentQuest } from '../game/quests';
import { MemoryRunRepository } from '../game/runRepository';
import { streetLaunch, resumeLesson } from './alliedTrial';
import { openEncounter } from '../game/battlePersistence';
import { merchantPrice } from '../game/merchant';
import { cloneGameState } from '../game/ledger';
import type { GameState, Action } from '../game/types';
function act(s: GameState, a: Action) {
  const r = dispatch(s, a);
  expect(r.error).toBeFalsy();
  expect(r.state.phase).not.toBe('error');
  return normalizeGameState(r.state);
}
it.each(stops)(
  'restores %s at the departure boundary',
  async (example) => {
    const { run, chunks } = roadReview(example);
    const local = new MemoryRunRepository(),
      other = new MemoryRunRepository();
    await local.commit('normal', run.session, chunks);
    await other.importSnapshot(await local.exportSnapshot('normal'), { replaceExisting: false });
    const s = (await other.load('normal'))!.session.state;
    expect(roadside(s)).toBe(roadside(run.state));
    if (example === 'rewind') {
      const id = s.itemInventory.slots.find((x) => x?.type === 'timeMachine')!.id;
      expect(act(s, { type: 'ACTIVATE_ITEM', itemId: id }).chapterOpening?.rewinds).toBe(1);
      return;
    }
    if (example === 'absent') {
      expect(roadside(s)).toBeUndefined();
      expect(s.merchant).toBeFalsy();
      return;
    }
    const a = { type: s.round === 12 ? 'NEXT_CHAPTER' : 'NEXT_ROUND' } as const;
    const next = act(s, a);
    if (example === 'quest') {
      expect(next.phase).toBe('quest');
      const offer = act(next, questCommand(currentQuest(next)!, 'SHOW_QUEST_OFFER'));
      for (const choice of ['ACCEPT_QUEST', 'DECLINE_QUEST'] as const) {
        const play = act(offer, questCommand(currentQuest(offer)!, choice));
        expect(play.phase).toBe('round');
        expect(play.round).toBe(13);
      }
    } else if (['floor', 'early', 'castle'].includes(example)) {
      expect(next.phase).toBe('merchant');
      const poor = cloneGameState(s);
      poor.gold = 39;
      expect(roadside(poor)).toBeUndefined();
      poor.gold = 250;
      expect(act(poor, a).merchant?.offers).toEqual(next.merchant?.offers);
      const cmd = {
        type: 'MERCHANT',
        chapter: 3,
        generation: 0,
        expectedActionId: next.nextActionId,
      } as const;
      const offer = next.merchant!.offers.find((o) => merchantPrice(o, 27) <= s.gold)!;
      const buy = { ...cmd, decision: { kind: 'buy', offerId: offer.id } } as const;
      const paid = act(next, buy);
      expect(paid.gold).toBe(s.gold - merchantPrice(offer, 27));
      expect(dispatch(paid, buy).error).toBeTruthy();
      for (const before of [next, paid]) {
        const left = act(before, {
          ...cmd,
          expectedActionId: before.nextActionId,
          decision: { kind: 'leave' },
        });
        expect(left.merchant?.complete).toBe(true);
        expect(roadside(left)).toBeUndefined();
        if (s.round !== 17) expect(act(left, a).round).toBe(s.round + 1);
      }
    } else {
      const debt = ['debt', 'collision'].includes(example);
      expect(next.routing?.gate?.stop.source).toBe(debt ? 'cartel-debt' : 'police');
      expect(dispatch(next, a).error).toBeTruthy();
      if (!debt) {
        const token = next.routing!.gate!.token;
        const safe = act(next, { type: 'POLICE', token, choice: 'surrender' });
        expect(safe.routing).toBeUndefined();
        if (example === 'defer') expect(act(safe, a).phase).toBe('round');
        const attempt = act(next, { type: 'POLICE', token, choice: 'run' });
        expect(!!attempt.routing).toBe(example === 'failed');
        if (example !== 'failed') return;
        Object.assign(next, attempt);
      }
      const b = openEncounter(next, streetLaunch(next)).battle;
      expect(resumeLesson(next).active).toBe(b.active);
      expect(next.battleJournal?.pending?.round).toBe(18);
      expect(b.inspect('human').board.boss).toBeFalsy();
    }
  },
  15000,
);

import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { snapshotRuleset, CURRENT_RULES_REVISION } from '../game/rulesRevision';
it.each([26, 27, 28, 29, 30, 31] as const)(
  'authoritatively reconstructs revision %i across two castles',
  (revision) => {
    const seed = 'castle-87';
    const s = journey(seed, revision, 'right', 'leg-13').run.state;
    const opening = act(s, { type: 'NEXT_CHAPTER' });
    const challenge = { ...dailyChallengeAt(Date.now(), snapshotRuleset(revision)), seed };
    const replay = replayDailyActions(challenge, opening.actionJournal).state;
    expect(replay.quests).toEqual(opening.quests);
    expect(replay.round).toBe(13);
    expect(replay.merchant).toEqual(opening.merchant);
    expect(replay.gold).toBe(opening.gold);
    expect(replay.rngState).toEqual(opening.rngState);
    // Fresh replay allocates a different ledger UUID. Compare every field after
    // substituting only that one identity throughout the reconstructed journal.
    const normalized = (s: typeof opening) =>
      JSON.parse(
        JSON.stringify(s.battleJournal, (_key, value) =>
          typeof value === 'bigint' ? value + 'n' : value,
        ).replaceAll(ledgerForState(s).runId, '<ledger>'),
      );
    expect(normalized(replay)).toEqual(normalized(opening));
    expect(CURRENT_RULES_REVISION).toBe(23);
  },
  20000,
);
it('keeps a displaced delivery feasible on leg two without a second interruption', () => {
  const s = roadReview('early').run.state;
  const ch = s.chapterPlans[3]!;
  ch.displacedOpening = true;
  s.quests!.opportunities = s.quests!.opportunities.filter((n) => n !== 3);
  s.quests!.contracts = s.quests!.contracts.filter((q) => q.chapter !== 3);
  expect(roadside(s)).toEqual('deferred');
  const offered = act(s, { type: 'NEXT_ROUND' });
  expect(currentQuest(offered)?.character).toBe('caravan');
  expect(offered.merchant).toBeUndefined();
  const choice = act(offered, questCommand(currentQuest(offered)!, 'SHOW_QUEST_OFFER'));
  const started = act(choice, questCommand(currentQuest(choice)!, 'ACCEPT_QUEST'));
  expect(started.round).toBe(14);
  expect(started.phase).toBe('round');
}, 15000);
