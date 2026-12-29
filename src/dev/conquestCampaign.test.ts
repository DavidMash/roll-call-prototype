import { expect, it } from 'vitest';
import { journey } from './camp/journey';
import { income, conquered, chapterGold, greatestHand } from '../game/conquest';
import { acknowledgeBattle } from '../game/battlePersistence';
import { cloneGameState } from '../game/ledger';
import { dispatch, newRun } from '../game/engine';
import { victoryReview } from './victoryReview';
import { resumeLesson } from './alliedTrial';
import { LocalSaveChanged, MemoryRunRepository, validatePortableRunSnapshot } from '../game/runRepository';
import { awardSource } from '../../server/gameplayAchievementEvidence';
import { recapBadges } from '../achievements/recap';
import type { OwnerPlayerProfile } from '../../server/playerProfileStore';
import { Resolver } from '../game/effects';
import { chapterDamage } from '../game/engulfment';
import { fireTrail } from '../components/fireTrail';
import { departure } from './departure';

it('settles the first conquest before its existing durable acknowledgment', () => {
  const { run } = journey('clock-22', 30, 'balanced', 'won');
  const s = run.state;
  expect(chapterGold(s, 1)).toBe(71n);
  expect(greatestHand(s, 1)?.score.awarded).toBe(120n);
  const r = conquered(s)!;
  expect(r.chapter).toBe(1);
  expect(s.battleJournal!.awaiting).toBe(r.result.id);
  const after = acknowledgeBattle(cloneGameState(s), r.result.id).state;
  expect(after.gold).toBe(s.gold);
  expect(() => acknowledgeBattle(after, r.result.id)).toThrow();
  const next = dispatch(after, { type: 'CONTINUE_ROUND_SUMMARY' });
  expect(next.error).toBeFalsy();
  expect(next.state.phase).toBe('infernoVisit');
});
it.each(['first', 'ally', 'old', 'retry', 'police', 'enforcer', 'hexer', 'engulf', 'infernal', 'extreme'])(
  'restores pre-victory %s',
  (key) => {
    const { run } = victoryReview(key);
    const b = resumeLesson(run.state);
    expect(!!run.state.battleJournal?.flight?.team).toBe(['ally', 'retry', 'extreme'].includes(key));
    expect(b.result).toBeFalsy();
  },
);
it('links a verified new award across portable restore without consulting pending notifications', async () => {
  const { run, chunks } = journey('clock-22', 30, 'balanced', 'won');
  const repo = new MemoryRunRepository();
  await repo.commit('normal', run.session, chunks);
  const payload = validatePortableRunSnapshot(await repo.exportSnapshot('normal'));
  const key = 'chapter-1';
  const origin = awardSource(payload, key);
  expect(origin).toBeTruthy();
  const profile = {
    achievements: [{ key, origin, earnedAt: 1 }],
    earnedBadgeKeys: [key],
    pendingNotifications: [],
  } as unknown as OwnerPlayerProfile;
  const s = run.state;
  expect(recapBadges(s, profile).map((b) => b.key)).toEqual([key]);
  expect(recapBadges(s, null)).toEqual([]);
  expect(recapBadges(s, { ...profile, earnedBadgeKeys: [] })).toEqual([]);
  expect(awardSource({ ...payload, slot: 'daily' }, key)).toBeNull();
  expect(
    recapBadges(s, {
      ...profile,
      achievements: profile.achievements.map((b) => ({ ...b, origin: 'another run' })),
    }),
  ).toEqual([]);
});
it('ignores other participants, reversals, sales and wallet-only restitution', () => {
  const s = journey('clock-22', 30, 'balanced', 'won').run.state;
  const best = greatestHand(s, 1)!;
  const copy = {
    ...best,
    seq: s.nextHistorySeq++,
    scorePackageId: 'other',
    score: { ...best.score, awarded: 10n ** 64n },
  };
  s.historyV2.push({ ...copy, participant: { ...copy.participant!, participantId: 'opponent' } });
  expect(greatestHand(s, 1)).toBe(best);
  s.historyV2.push({ ...copy, seq: s.nextHistorySeq++ });
  expect(greatestHand(s, 1)?.score.awarded).toBe(10n ** 64n);
  s.historyV2.push({
    ...copy,
    seq: s.nextHistorySeq++,
    kind: 'score_package_removed',
    packageId: 'other',
  } as unknown as typeof best);
  expect(greatestHand(s, 1)).toBe(best);
  s.stats.goldBySource.itemSale = 300;
  s.stats.goldBySource.diceSale = 300;
  s.gold += 605;
  expect(chapterGold(s, 1)).toBe(71n);
});

it('uses one delta per income source and reverses provisional Gold on a real retreat', () => {
  const s = newRun('reconcile-bust', undefined, { rulesRevision: 30 }).state;
  const r = new Resolver(s);
  expect(chapterGold(s, 1)).toBe(0n);
  r.addGold(5, 'provisional', 'golden');
  expect(chapterGold(s, 1)).toBe(5n);
  r.retreat();
  expect(s.gold).toBe(s.roundCheckpoint!.board.gold);
  expect(chapterGold(s, 1)).toBe(0n);
  for (const [source, yes] of Object.entries(income)) {
    const before = chapterGold(s, 1)!;
    r.addGold(2, 'controlled', source as keyof typeof income);
    expect(chapterGold(s, 1)).toBe(before + (yes ? 2n : 0n));
  }
});
it('keeps the first tied failed Hand, removes a rewound branch and never revives a burned package', () => {
  const s = journey('clock-22', 30, 'balanced', 'won').run.state;
  const best = greatestHand(s, 1)!;
  const a = {
    ...best,
    seq: s.nextHistorySeq++,
    attempt: best.attempt + 1,
    scorePackageId: 'attempt',
    nonQualifyingBattle: true as const,
    score: { ...best.score, awarded: 501n },
  };
  s.historyV2.push(a, { ...a, seq: s.nextHistorySeq++, scorePackageId: 'tie', playSource: 'freePlay' });
  const restore = {
    ...a,
    kind: 'checkpoint_restored' as const,
    seq: s.nextHistorySeq++,
    reason: 'bust' as const,
    fromTimelineId: 0,
    toTimelineId: 1,
    abandonedFromSeq: a.seq,
    abandonedThroughSeq: a.seq + 1,
    canonicalRound: 6,
    canonicalAttempt: 2,
  };
  s.historyV2.push(restore);
  expect(greatestHand(s, 1)).toBe(a);
  s.historyV2.push({
    ...restore,
    seq: s.nextHistorySeq++,
    reason: 'time_travel',
    preservedState: 'chapter_opening',
  });
  expect(greatestHand(s, 1)).toBe(best);
  s.historyV2.push({ ...a, seq: s.nextHistorySeq++, scorePackageId: 'burnable' }, {
    ...a,
    seq: s.nextHistorySeq++,
    kind: 'flame_action',
    action: { type: 'burn_it_down' },
  } as unknown as typeof a);
  expect(greatestHand(s, 1)).toBe(best);
});
it('resolves the same six severe sites only once', () => {
  const s = victoryReview('infernal').run.state;
  const geography = departure(s.seed, 5, s.chapterPlans[5]!.kingdom!);
  const bands = [0, ...chapterDamage(s, 5, true)];
  expect(bands.slice(1, 6)).toEqual([3, 3, 3, 3, 3]);
  bands[6] = 3;
  const final = () => fireTrail(geography.map, bands, 6, 'B', true);
  expect(final().infernal).toBe(true);
  expect(final()).toEqual(final());
});
it('preserves the winning receipt through a failed acknowledgment write and rejects stale imports afterwards', async () => {
  const { run, chunks } = journey('clock-22', 30, 'balanced', 'won');
  const local = new MemoryRunRepository();
  await local.commit('normal', run.session, chunks);
  const before = (await local.exportSnapshot('normal'))!;
  const restored = new MemoryRunRepository();
  await restored.importSnapshot(before, { replaceExisting: false });
  const s = (await restored.load('normal'))!.session.state;
  const id = conquered(s)!.result.id;
  expect(chapterGold(s, 1)).toBe(71n);
  const ack = acknowledgeBattle(cloneGameState(s), id);
  const write = () => restored.commit('normal', ack.session, [ack.ledgerChunk]);
  restored.failCommits = true;
  await expect(write()).rejects.toThrow(/Persistence failed/);
  expect((await restored.load('normal'))!.session.state.battleJournal!.awaiting).toBe(id);
  restored.failCommits = false;
  await write();
  await expect(
    restored.importSnapshot(before, { replaceExisting: true, expectedLocal: before }),
  ).rejects.toBeInstanceOf(LocalSaveChanged);
  const other = new MemoryRunRepository();
  await other.importSnapshot(await restored.exportSnapshot('normal'), { replaceExisting: false });
  const committed = (await other.load('normal'))!.session.state;
  expect(committed.battleJournal?.awaiting).toBeFalsy();
  expect(committed.actionJournal.at(-1)).toMatchObject({ type: 'BATTLE', op: 'ack', id });
  expect(committed.gold).toBe(s.gold);
  expect(dispatch(committed, { type: 'CONTINUE_ROUND_SUMMARY' }).state.phase).toBe('infernoVisit');
});
