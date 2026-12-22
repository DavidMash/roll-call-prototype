import { it, expect } from 'vitest';
import { MemoryRunRepository } from './runRepository';
import { fixtureChunks } from '../dev/battleRecovery';
import { selectIntervention } from './intervention';
import { advanceProgression, initialProgression, openingWorld } from './npcProgression';
import { emptyQuestJournal } from './quests';
import { interventionFixture } from '../dev/interventionFixtures';
import { automaticLaunch, saveLessonMove } from '../dev/alliedTrial';
import { integrationFixture } from '../dev/integratedFixtures';
import { unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { openEncounter, restoreTeam, acknowledgeBattle, interventionLaunch } from './battlePersistence';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { savePersistedRun, loadPersistedRun } from './persistence';
import { cloneGameState, sessionForState, chunkForResolution } from './ledger';
import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../../server/dailyRunVerifier';
const hostile = { hostile: true };
function world(favor: number, lives = 3) {
  const quests = emptyQuestJournal();
  quests.favor = { pilgrim: favor, hunter: favor };
  return { npcProgression: initialProgression(3), quests, lives, seed: 'volunteer' };
}
it('uses exact Favor and final Heart thresholds', () => {
  for (const [i, w] of [0, 0, 0, 0, 10, 25, 40].entries())
    for (const lives of [1, 2, 3]) {
      const { eligible } = selectIntervention(world(i - 3, lives), 'a', 'Police', false, hostile);
      expect(eligible.Wanderer ?? 0).toBe(w * (lives === 1 ? 2 : 1));
      expect(eligible.Hunter ?? 0).toBe([0, 0, 0, 0, 0, 10, 20][i] * (lives === 1 ? 2 : 1));
    }
  const { run, launch } = interventionFixture('graduate');
  expect(launch.offer.intervention).toMatchObject({ eligible: { Wanderer: 100 }, selected: 'Wanderer' });
  run.lives = 2;
  expect(selectIntervention(run, 'a', 'Hunter', false, hostile).eligible).toEqual({ Wanderer: 60 });
});
it('excludes friendly, solo, same character and organization', () => {
  const w = world(3);
  expect(
    selectIntervention(w, 'a', 'Hunter', false, { ...hostile, organization: 'Wanderer' }).eligible,
  ).toEqual({});
  expect(selectIntervention(w, 'a', 'Police', false, { ...hostile, solo: true }).eligible).toEqual({});
  const { run, launch } = interventionFixture('both');
  for (const initiative of ['friendly', 'challenge'] as const) {
    const l = interventionLaunch(run, { ...launch, offer: { ...launch.offer, initiative } }, hostile, () => {
      throw Error();
    });
    expect(l.team).toBeUndefined();
    expect(l.offer.intervention?.eligible).toEqual({});
  }
});
it('records only the weighted winner at entry, persists through reload and clears next Chapter', () => {
  const { run, launch } = interventionFixture('both');
  expect(launch.offer.intervention).toMatchObject({ volunteers: ['Wanderer', 'Hunter'], selected: 'Hunter' });
  expect(automaticLaunch(run, launch)).toEqual(launch);
  const b = openEncounter(run, launch).battle;
  expect(b.active).toBe('opponent');
  expect(run.npcProgression.volunteered).toEqual({ Hunter: run.battleJournal!.pending!.opportunity });
  expect(selectIntervention(run, 'debt', 'Enforcer', false, hostile).eligible).toEqual({ Wanderer: 40 });
  expect(openingWorld(run).npcProgression.volunteered).toBeUndefined();
  expect(advanceProgression(run.npcProgression, 10).volunteered).toBeUndefined();
  let data = '';
  const storage = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(storage, run)).toBe(true);
  const copy = loadPersistedRun(storage, run.seed)!;
  expect(restoreTeam(copy).configuration.ally).toEqual(launch.team!.ally);
  expect(copy.npcProgression.volunteered).toEqual(run.npcProgression.volunteered);
  expect(copy.battleJournal!.flight!.offer.intervention).toEqual(launch.offer.intervention);
});
it('restores a voluntary team from a portable snapshot and rejects inconsistent usage', async () => {
  const { run, launch } = interventionFixture('graduate');
  const repo = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(run), fixtureChunks(run));
  const { resolution } = openEncounter(run, launch);
  await repo.commit('normal', resolution.session, [resolution.ledgerChunk]);
  const remote = new MemoryRunRepository();
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  const copy = (await remote.load('normal'))!.session.state;
  expect(restoreTeam(copy).configuration.ally).toEqual(launch.team!.ally);
  delete copy.npcProgression.volunteered;
  expect(() => restoreTeam(copy)).toThrow('Inconsistent intervention ownership');
});
it.each(['rope', 'defeat'])('retains voluntary equipment on %s without a second charge', (mode) => {
  const demo = interventionFixture('rope');
  let run = demo.run;
  const { launch } = demo;
  if (mode === 'defeat') launch.offer.opponent.initialScore = 10n ** 40n;
  const lives = run.lives;
  const b = openEncounter(run, launch).battle;
  if (!(b instanceof TeamBattle)) throw Error('Expected team');
  expect(b.active).toBe('human');
  expect(b.configuration.assistanceSource).toBe('voluntary');
  for (let i = 0; i < 16 && !b.result; i++) {
    if (b.active !== 'human') b.step();
    else {
      const board = b.inspect('human').board;
      b.human(
        b.ticket(),
        mode === 'rope'
          ? {
              type: 'ACTIVATE_ITEM',
              itemId: board.itemInventory.slots.find((s) => s?.type === 'escapeRope')!.id,
            }
          : battlePlays(board)[0],
      );
    }
    run = saveLessonMove(run, b).state;
  }
  expect(b.result?.outcome).toBe(mode === 'rope' ? 'escape' : 'defeat');
  expect(run.lives).toBe(lives - Number(mode === 'defeat'));
  expect(run.npcProgression.volunteered).toEqual({ Wanderer: run.battleJournal!.receipts[0].opportunity });
  expect(run.battleJournal?.receipts[0].intervention?.source).toBe('voluntary');
  const used = structuredClone(run.npcProgression.volunteered);
  acknowledgeBattle(run, run.battleJournal!.awaiting!);
  unlockFixtureShop(run);
  run.quests!.favor.pilgrim = -3;
  const retry = automaticLaunch(run, launch);
  expect(retry.team).toEqual(launch.team);
  openEncounter(run, retry);
  expect(restoreTeam(run).configuration.ally).toEqual(b.configuration.ally);
  expect(run.npcProgression.volunteered).toEqual(used);
});
it.each(['police', 'ambush', 'debt'] as const)('charges a single opportunity at hostile %s entry', (name) => {
  const { run, launch } = interventionFixture(name);
  const before = cloneGameState(run);
  const selected = launch.offer.intervention!.selected!;
  expect(selected).toBe(name === 'police' ? 'Hunter' : 'Wanderer');
  const battle = openEncounter(run, launch).battle;
  expect(battle.active).toBe('opponent');
  expect(run.npcProgression.volunteered).toEqual({ [selected]: run.battleJournal!.pending!.opportunity });
  expect(() => openEncounter(run, launch)).toThrow();
  const setup: DailySetupFactory = () => {
    const state = cloneGameState(before);
    return {
      state,
      session: sessionForState(state),
      ledgerChunk: chunkForResolution(state, null, null, 0),
      events: [],
    };
  };
  setup.encounter = (_, state) => automaticLaunch(state, launch);
  const restored = replayDailyActions(
    { ...dailyChallengeAt(), seed: run.seed },
    JSON.parse(JSON.stringify(run.actionJournal)),
    setup,
  ).state;
  expect(restored.battleJournal).toEqual(run.battleJournal);
  expect(restored.npcProgression).toEqual(run.npcProgression);
});
it('retains solo retry even when Favor rises', () => {
  const { run, offer } = integrationFixture('retry');
  const l = automaticLaunch(run, { offer, controller: { profile: 'Hunter', tier: 1 }, version: 3 });
  expect(l.team).toBeUndefined();
  const copy = cloneGameState(run);
  copy.battleJournal = { receipts: [], retry: { offer: l.offer, round: 6 } };
  copy.quests = world(3).quests;
  expect(automaticLaunch(copy, l).team).toBeUndefined();
});
it('checks bounded addressed sampling against independent rates and weighted shares', () => {
  const w = world(3);
  let a = 0,
    b = 0,
    both = 0,
    win = 0;
  for (let i = 0; i < 5000; i++) {
    const event = selectIntervention(w, String(i), 'Police', false, hostile);
    a += Number(event.volunteers.includes('Wanderer'));
    b += Number(event.volunteers.includes('Hunter'));
    both += Number(event.volunteers.length === 2);
    win += Number(event.selected === 'Wanderer');
  }
  const hunter = a + b - both - win;
  console.log('5000 opportunities', { a, b, both, win, hunter });
  for (const [n, p] of [
    [a, 0.4],
    [b, 0.2],
    [both, 0.08],
    [win, 0.32 + (0.08 * 2) / 3],
    [hunter, 0.12 + 0.08 / 3],
  ])
    expect(Math.abs(n / 5000 - p)).toBeLessThan(0.025);
});
