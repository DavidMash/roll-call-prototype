import { bossTypeForRound } from './bosses';
import { expect, it } from 'vitest';
import { battleTerms, goalOrigin } from './battleTerms';
import { allCampaigns, campaignLaunch, campaignStep, makeCampaign, reviewStop, type Campaign } from '../dev/campaign';
import { openBattle, restoreBattle } from './battlePersistence';
import { verifyFixture } from '../../worker/battleVerification';
import { targetForRound } from './goals';
import { cases, recoveryCases, recoveryFixture } from '../dev/integratedFixtures';
import { isRoundOpeningRoll } from './openingThrow';

it.each([
  ['opening', 7, 7],
  ['character', 7, 7],
  ['map', 8, 8],
  ['between', 7, 8],
  ['between', 8, 10],
  ['map', 9, 10],
  ['between', 9, 10],
  ['between', 10, 11],
  ['between', 11, 12],
  ['review', 12, 12],
  ['rewards', 12, 12],
  ['conquest', 12, 12],
  ['ending', 12, 12],
] as const)('routes %s at global %i to %i', (at, n, goal) => {
  expect(goalOrigin(n, at, 'additional').goalRound).toBe(goal);
});

function parked(name: Campaign) {
  let s = makeCampaign(name).state;
  const target = reviewStop(name)?.source ?? name;
  for (let i = 0; i < 160 && s.routing?.gate?.stop.source !== target; i++) s = campaignStep(s).state;
  expect(s.routing?.gate?.stop.source).toBe(target);
  return s;
}
it.each([
  ['friendly', 1, 'human'],
  ['attack', 1, 'human'],
  ['failedRun', 1, 'opponent'],
  ['challenge', 1, 'human'],
  ['ambush', 1, 'opponent'],
  ['debt', 1, 'opponent'],
  ['guardian', 6, 'human'],
  ['routeIntercept', 2, 'human'],
  ['treasury', 4, 'human'],
  ['settle', 12, 'human'],
  ['closing', 6, 'human'],
] as const)('freezes %s on both boards and replays the authorized policy', (name, n, first) => {
  const s = parked(name),
    launch = campaignLaunch(s)!;
  const before = structuredClone(s);
  const terms = battleTerms(s, s.routing!.gate!.stop.round, launch.offer, s.routing!.gate!.stop);
  expect(s).toEqual(before);
  expect(terms).toMatchObject({ goalRound: n, first, policy: reviewStop(name)!.initiative });
  const goal = targetForRound(n, s.bossSchedule[n], (i) => s.bossSchedule[i], 100n, 17);
  const { battle: b } = openBattle(s, launch);
  expect(b.endZone).toBe(goal);
  expect(b.active).toBe(first);
  for (const id of ['human', 'opponent'] as const) {
    expect(b.inspect(id).board.participant?.referenceGoal).toBe(goal);
    expect(
      b.events
        .filter((e) => e.participantId === id)
        .flatMap((e) => e.events)
        .filter(isRoundOpeningRoll),
    ).toHaveLength(1);
  }
  expect(restoreBattle(s).serialize()).toEqual(b.serialize());
  const replay = verifyFixture({ name, actions: s.actionJournal }).state;
  expect(replay.battleJournal?.pending?.terms).toEqual(terms);
  expect(s.battleJournal?.pending?.terms).toEqual(terms);
  s.bossSchedule[n] = 'marathon';
  expect(restoreBattle(s).endZone).toBe(goal);
  s.battleJournal!.pending!.terms!.first = first === 'human' ? 'opponent' : 'human';
  expect(() => restoreBattle(s)).toThrow();
});
it('changes only initiative across Police decisions', () => {
  const boards = (name: 'attack' | 'failedRun') => {
    const s = parked(name),
      b = openBattle(s, campaignLaunch(s)!).battle;
    return (['human', 'opponent'] as const).map((id) => b.inspect(id).board.dice);
  };
  expect(boards('attack')).toEqual(boards('failedRun'));
});
it('retains separate explicit diagnostics and exact hundreds of digits', () => {
  const { run, launch } = recoveryFixture('trial');
  const t = battleTerms(run, 6000, launch.offer);
  expect(t.referenceGoal.toString().length).toBeGreaterThan(300);
  expect(t.endZone).toBe(1n);
  expect(t.policy).toBe('override');
  delete launch.offer.first;
  delete launch.offer.endZone;
  expect(battleTerms(run, 6000, launch.offer)).toMatchObject({
    policy: 'guardian',
    first: 'human',
    endZone: t.referenceGoal,
  });
});
it('retains frozen terms across mandatory retry', () => {
  let s = parked('trialRetry');
  for (let i = 0; i < 15 && !s.battleJournal?.retry; i++) s = campaignStep(s).state;
  const receipt = s.battleJournal!.receipts[0];
  expect(receipt.terms).toBeDefined();
  expect(s.battleJournal!.retry!.terms).toEqual(receipt.terms);
  s.bossSchedule[6] = 'marathon';
  for (let i = 0; i < 30 && !s.battleJournal?.pending; i++) s = campaignStep(s).state;
  expect(s.battleJournal?.pending?.terms).toEqual(receipt.terms);
  expect(s.battleJournal?.pending?.attempt).toBe(2);
});

it('replays pre-policy flights using their original Round', () => {
  const s = parked('preCamp'),
    launch = campaignLaunch(s)!;
  const initial = openBattle(s, launch).battle.serialize();
  delete s.battleJournal!.pending!.terms;
  delete s.battleJournal!.flight!.terms;
  expect(restoreBattle(s).serialize()).toEqual(initial);
});
it('resolves late Trial modifiers and silence without changing the schedule', () => {
  const { run, launch } = recoveryFixture('trial');
  const before = structuredClone(run.bossSchedule);
  const n = Array.from({ length: 100 }, (_, i) => 66 + 6 * i).find(
    (r) => bossTypeForRound(run.seed, r, 17) === 'marathon',
  )!;
  expect(n).toBeDefined();
  const lookup = (r: number) => bossTypeForRound(run.seed, r, 17);
  const terms = battleTerms(run, n, launch.offer);
  expect(terms.referenceGoal).toBe(targetForRound(n, 'marathon', lookup, 100n, 17));
  run.specialOfferEffects.silence = true;
  const neutral = battleTerms(run, n, launch.offer);
  expect(neutral.referenceGoal).toBe(targetForRound(n, null, undefined, 100n, 17));
  expect(terms.referenceGoal).toBeGreaterThan(neutral.referenceGoal);
  expect(run.bossSchedule).toEqual(before);
});

it('keeps every local Daily challenge and IndexedDB fixture name distinct', () => {
  const names = [...cases, ...recoveryCases, ...allCampaigns];
  expect(new Set(names).size).toBe(names.length);
});
