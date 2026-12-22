import { MemoryRunRepository } from './runRepository';
import { verifyFixture } from '../../worker/battleVerification';
import { dispatch } from './engine';
import { sessionForState } from './ledger';
import { fixtureChunks } from '../dev/battleRecovery';
import { it, expect } from 'vitest';
import { campaigns, makeCampaign, campaignStep } from '../dev/campaign';
it.each(campaigns)('%s', async (name) => {
  let s = makeCampaign(name).state;
  const repo = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(s), fixtureChunks(s));
  let peakActive = 0,
    peakSettled = 0,
    writes = 0,
    commits = 0;
  let largest = 0,
    slowest = 0;
  const destination = name === 'fresh' ? 7 : 13;
  for (let i = 0; i < 200 && s.round < destination; i++) {
    try {
      const g = s.routing?.gate;
      if (g) expect(dispatch(s, { type: 'RETURN_FROM_BATTLE', token: -1 }).error).toBeTruthy();
      const r = campaignStep(s);
      s = r.state;
      const start = performance.now();
      await repo.commit('normal', r.session, [r.ledgerChunk]);
      writes += performance.now() - start;
      commits++;
      if (s.routing?.gate || s.battleJournal?.awaiting || name === 'review') {
        const wire = JSON.stringify(await repo.exportSnapshot('normal'));
        if (s.battleJournal?.pending) peakActive = Math.max(peakActive, wire.length);
        if (s.battleJournal?.awaiting) peakSettled = Math.max(peakSettled, wire.length);
        const t = performance.now();
        const next = new MemoryRunRepository();
        await next.importSnapshot(JSON.parse(wire), { replaceExisting: false });
        const copy = (await next.load('normal'))!.session.state;
        largest = Math.max(largest, new TextEncoder().encode(wire).length);
        slowest = Math.max(slowest, performance.now() - t);
        expect(copy.routing).toEqual(s.routing);
        expect(copy.npcProgression).toEqual(s.npcProgression);
        expect(copy.battleJournal).toEqual(s.battleJournal);
        s = copy;
      }
    } catch (e) {
      throw Error(name + ' ' + s.round + ' ' + s.phase + ' ' + s.nextActionId + ' ' + String(e), {
        cause: e,
      });
    }
  }
  console.log(
    name,
    largest,
    slowest,
    s.battleJournal?.receipts.map((r) => r.source + '-' + r.result.outcome),
  );
  expect(s.round).toBe(destination);
  const before = performance.now();
  const replay = verifyFixture({ name, actions: s.actionJournal }).state;
  console.log('metrics', name, {
    peakActive,
    peakSettled,
    commits,
    writeMs: writes / commits,
    actionBytes: JSON.stringify(s.actionJournal).length,
    replayMs: performance.now() - before,
  });
  const results = (state: typeof s) => state.battleJournal?.receipts.map(({ runId, ...receipt }) => receipt);
  expect(results(replay)).toEqual(results(s));
  expect(replay.npcProgression).toEqual(s.npcProgression);
  expect(s.npcProgression.chapter).toBe(destination===7?2:3);
  if(name==='growth') expect(s.battleJournal?.receipts.at(-1)).toMatchObject({npcLevel:2,opponentName:'Hunter'});
  expect(replay.gold).toBe(s.gold);
  expect(replay.quests).toEqual(s.quests);
  expect(replay.diceInventory).toEqual(s.diceInventory);
  expect(
    s.battleJournal?.receipts.filter((r) => r.kind === 'finalTrial' && r.result.outcome === 'victory'),
  ).toHaveLength(destination === 7 ? 1 : 2);
  if (name === 'partial') expect(s.battleJournal?.receipts.at(-1)?.source).toBe('partial');
  if (name === 'trialRetry') expect(s.battleJournal?.receipts[0].result.outcome).toBe('defeat');
});
import { grantItem } from './items';
import { restoreBattle } from './battlePersistence';
import { normalizeGameState } from './engine';
import type { Action } from './types';

it('holds the outbound map before initialization and retains paid Camp changes after escape', () => {
  let s = makeCampaign('mapEscape').state;
  s.gold = 500;
  const use = (a: Action) => {
    const r = dispatch(s, a);
    expect(r.error).toBeFalsy();
    s = r.state;
  };
  while (s.phase !== 'shop') s = campaignStep(s).state;
  use({ type: 'REROLL_OFFERS' });
  use({ type: 'BUY_DIE', offerId: s.shop!.offers.find((o) => o.dieType)!.id });
  use({ type: 'SET_SHOP_STAGE', stage: 'train' });
  use({ type: 'TRAIN_HAND', hand: 'chance' });
  const camp = structuredClone(s.shop),
    wallet = s.gold,
    level = s.handLevels.chance,
    rounds = s.stats.rounds.length;
  while (!s.routing?.gate) s = campaignStep(s).state;
  expect(s.stats.rounds.length).toBe(rounds);
  const malformed = structuredClone(s);
  malformed.routing!.gate!.parent = 'quest';
  expect(() => normalizeGameState(malformed)).toThrow();
  for (let i = 0; i < 3; i++) s = campaignStep(s).state;
  expect(s.shop).toEqual({ ...camp, exitUnlocked: true });
  expect(s.gold).toBe(wallet);
  expect(s.handLevels.chance).toBe(level);
  expect(s.itemInventory.slots.some((o) => o?.type === 'escapeRope')).toBe(false);
  use({ type: 'NEXT_ROUND' });
  expect(s.round).toBe(2);
  // One intercepted attempt and exactly one ordinary board.
  expect(s.stats.rounds.slice(rounds).map((r) => [r.round, r.attempt])).toEqual([
    [2, 1],
    [2, 2],
  ]);
  expect(s.routing?.gate).toBeUndefined();
});

it('preserves the opponent and admits a changed build after Trial escape', () => {
  let s = makeCampaign('trialRope').state;
  while (!s.battleJournal?.retry || s.battleJournal.awaiting) s = campaignStep(s).state;
  const pinned = structuredClone(s.battleJournal.retry.offer.opponent);
  const old = s.handLevels.chance;
  if (s.shop!.stage !== 'train') s = dispatch(s, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;
  s = dispatch(s, { type: 'TRAIN_HAND', hand: 'chance' }).state;
  expect(s.handLevels.chance).toBeGreaterThan(old);
  while (!s.battleJournal?.pending) s = campaignStep(s).state;
  expect(restoreBattle(s).inspect('human').board.handLevels.chance).toBe(s.handLevels.chance);
  expect(s.battleJournal.retry?.offer.opponent).toEqual(pinned);
  expect(s.battleJournal.pending.attempt).toBe(2);
});

it('does not reissue an intercepted opportunity after Time Machine', () => {
  let s = makeCampaign('interception',17).state;
  const item = grantItem(s, 'timeMachine');
  while (!s.battleJournal?.receipts.length || s.phase !== 'shop') s = campaignStep(s).state;
  const back = dispatch(s, { type: 'ACTIVATE_ITEM', itemId: item.id });
  expect(back.error).toBeFalsy();
  s = back.state;
  while (s.round < 2) s = campaignStep(s).state;
  expect(s.battleJournal?.receipts).toHaveLength(1);
  expect(s.phase).toBe('round');
});

it('a terminal defeat during review cannot reopen or pay the Quest', () => {
  let s = makeCampaign('reviewLoss').state;
  for (let i = 0; i < 140 && s.routing?.gate?.stop.at !== 'review'; i++) s = campaignStep(s).state;
  expect(s.phase).toBe('quest');
  s.lives = 1;
  for (let i = 0; i < 20 && s.phase !== 'lost'; i++) s = campaignStep(s).state;
  expect(s.phase).toBe('lost');
  s = campaignStep(s).state;
  expect(normalizeGameState(s).phase).toBe('lost');
  expect(s.routing?.gate).toBeUndefined();
  expect(dispatch(s, { type: 'RETURN_FROM_BATTLE', token: s.nextActionId }).error).toBeTruthy();
});
