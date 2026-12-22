import { it, expect } from 'vitest';
import { MemoryRunRepository } from './runRepository';
import { fixtureChunks } from '../dev/battleRecovery';
import { sessionForState } from './ledger';
import { scheduledConfig, teamFixture } from '../dev/teamFixtures';
import { participantLoadout } from '../dev/participantFixture';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { enterLesson, resumeLesson, saveLessonMove, automaticLaunch } from '../dev/alliedTrial';
import {
  questFixture,
  fixtureRegistry,
  lessonAction,
  readyTrial,
  type Fixture,
} from '../dev/characters/questFixtures';
import { dispatch } from './engine';
import { currentQuest, questCommand } from './quests';
import { acknowledgeBattle, checkBattleSave } from './battlePersistence';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { cloneGameState } from './ledger';
function camp(f: Fixture) {
  let s = dispatch(questFixture(f).state, { type: 'NEXT_CHAPTER' }, undefined, {
    questRegistry: fixtureRegistry(f),
  }).state;
  for (let i = 0; i < 100; i++) {
    if (readyTrial(s)) return s;
    const q = currentQuest(s)!;
    const a = q.lesson?.pending
      ? questCommand(q, 'ACK_LESSON')
      : q.stage === 'encounter'
        ? questCommand(q, 'SHOW_QUEST_OFFER')
        : q.stage === 'offer'
          ? questCommand(q, 'ACCEPT_QUEST')
          : lessonAction(s, f);
    if (!a) throw Error(s.phase);
    const r = dispatch(s, a, undefined, { questRegistry: fixtureRegistry(f) });
    if (r.error) throw Error(r.error);
    s = r.state;
  }
  throw Error('Camp not reached');
}
it('reserves a teacher outside the Trial and prioritizes him over voluntary help', () => {
  const run = camp('lesson');
  run.quests!.favor.hunter = 3;
  const { launch } = recoveryFixture('trial');
  launch.controller.profile = 'Police';
  launch.offer.opponentName = 'Police';
  const other = automaticLaunch(run, { ...launch, offer: { ...launch.offer, kind: 'additional' } });
  expect(other.offer.intervention?.eligible).toEqual({ Hunter: 20 });
  const trial = enterLesson(run).resolution.state;
  expect(trial.battleJournal!.flight!.offer.intervention).toEqual({
    source: 'quest', selected: 'Wanderer', volunteers: [], eligible: {},
  });
  expect(trial.npcProgression.volunteered).toBeUndefined();
});

it.each(['lesson', 'lessonRope', 'lessonPressure'] as const)('resolves real Trial %s', (f) => {
  const start = camp(f);
  let s = enterLesson(start, f === 'lessonPressure').resolution.state;
  for (let i = 0; i < 35 && s.battleJournal?.flight; i++) {
    const b = resumeLesson(s);
    if (!(b instanceof TeamBattle)) throw Error('missing team');
    if (b.active === 'human') {
      const board = b.inspect('human').board;
      const rope = board.itemInventory.slots.find((x) => x?.type === 'escapeRope');
      b.human(
        b.ticket(),
        rope
          ? { type: 'ACTIVATE_ITEM', itemId: rope.id }
          : f === 'lessonPressure'
            ? { type: 'MANUAL_REROLL', dieIds: [board.dice[0].id] }
            : battlePlays(board)[0],
      );
    } else b.step();
    s = saveLessonMove(s, b).state;
    checkBattleSave(s);
  }
  const j = s.battleJournal!,
    r = j.receipts.at(-1)!;
  expect(r.result.outcome).toBe(f === 'lesson' ? 'victory' : f === 'lessonRope' ? 'escape' : 'defeat');
  expect(s.lives).toBe(start.lives - (f === 'lessonPressure' ? 2 : 0));
  expect(s.npcProgression.education).toEqual(start.npcProgression.education);
  acknowledgeBattle(s, j.awaiting!);
  expect(() => acknowledgeBattle(s, r.result.id)).toThrow();
  if (f !== 'lesson') {
    expect(currentQuest(s)?.lesson?.assistance).toBe(f === 'lessonRope' ? 'guaranteed' : 'defeat');
    expect(!!j.retry?.team).toBe(f === 'lessonRope');
    expect(s.itemInventory.slots.some((i) => i?.type === 'escapeRope')).toBe(false);
    for (let i = 0; !readyTrial(s) && i < 10; i++)
      s = dispatch(s, lessonAction(s, f)!, undefined, { questRegistry: fixtureRegistry(f) }).state;
    const retry = enterLesson(s);
    expect(retry.resolution.state.battleJournal!.flight!.offer.intervention?.source)
      .toBe(f === 'lessonRope' ? 'quest' : 'solo');
    expect(retry.battle.configuration.opponent).toEqual(j.retry!.offer.opponent);
    expect(retry.battle instanceof TeamBattle).toBe(f === 'lessonRope');
    expect(retry.resolution.state.battleJournal?.pending?.attempt).toBe(2);
    checkBattleSave(retry.resolution.state);
  }
});

function advance(b: TeamBattle) {
  if (b.active === 'human') b.human(b.ticket(), battlePlays(b.inspect('human').board)[0]);
  else b.step();
}
it('uses a single stand entitlement even after recovery, and delays pressure until the ally acts', () => {
  const c = scheduledConfig('Human recovery');
  c.human.upgrades = { quicken: 2, flurry: false };
  c.allyAP = 2;
  const b = new TeamBattle(c);
  b.step();
  expect(b.entitled).toEqual(['human', 'ally']);
  expect(b.ap('human').remaining).toBe(6);
  expect(b.ap('ally').remaining).toBe(4);
  advance(b);
  expect(b.required).toBe(0n);
  advance(b);
  expect(b.active).toBe('ally');
  expect(b.ap('ally').remaining).toBe(4);
  const restored = TeamBattle.restore(b.serialize());
  expect(restored.entitled).toEqual(b.entitled);
  expect(restored.request().observation.acted).toEqual(['human']);
  expect(restored.request().observation.required).toBe(0n);
  expect(restored.request().request).not.toBe(b.request().request);
});
it.each([
  'Combined',
  'Failure',
  'Counter',
  'Solo ally',
  'Solo human',
  'Tie',
  'Hollow',
  'Ally recovery',
  'Grace',
] as const)('finishes %s after portable interruption', (name) => {
  let b = new TeamBattle(scheduledConfig(name));
  const actors = [];
  for (let i = 0; !b.result && i < 18; i++) {
    actors.push(b.active);
    advance(b);
    const r = TeamBattle.restore(JSON.parse(JSON.stringify(b.serialize())));
    expect(r.result).toEqual(b.result);
    expect(r.active).toBe(b.active);
    expect(r.position('home')).toEqual(b.position('home'));
    b = r;
  }
  expect(b.result?.outcome).toBe(name === 'Failure' || name === 'Hollow' ? 'defeat' : 'victory');
  if (name === 'Combined' || name === 'Failure')
    expect(actors.slice(0, 5)).toEqual(['opponent', 'human', 'human', 'ally', 'ally']);
  if (name === 'Failure') expect(b.result?.reason).toBe('knockout');
  if (name === 'Tie') expect(b.result?.reason).toBe('comparison');
  if (name === 'Hollow') expect(b.result?.reason).toBe('stalemate');
});
it('waits for the last teammate before transferring a threat', () => {
  const c = scheduledConfig('Counter');
  c.first = 'human';
  c.opponent.initialScore = 0n;
  const b = new TeamBattle(c);
  advance(b);
  expect(b.position('home').threat).toBe(true);
  expect(b.active).toBe('ally');
  expect(b.lastStand).toBe(false);
  b.step();
  expect(b.active).toBe('opponent');
  expect(b.lastStand).toBe(true);
});
it('does not mistake a positive pursuit or a variable teammate for a proof', () => {
  const c = teamFixture('Police');
  c.scheduled = true;
  c.human = { ...participantLoadout([[['hollow', 1]]]), hands: ['chance'], rerolls: 0 };
  c.ally = { ...participantLoadout([[]], [6]), hands: ['chance'], rerolls: 0 };
  c.opponent = { ...participantLoadout([[]], [1]), hands: ['sixes'], initialScore: 1000n, rerolls: 0 };
  const b = new TeamBattle(c);
  for (let i = 0; i < 18; i++) advance(b);
  expect(b.result).toBeUndefined();
  expect(b.inspect('human').board.temper).toBe(c.human.temper + 18);
});
it('preserves a wager across the ally and never spends allied points', () => {
  const c = scheduledConfig('Wager');
  const b = new TeamBattle(c);
  b.step();
  b.human(b.ticket(), { type: 'PLAY', hand: 'sixes', dieIds: [0] });
  expect(b.wagerDecision).toMatchObject({ danger: true, blocked: false });
  b.human(b.ticket(), { type: 'ACCEPT_DOUBLE_OR_NOTHING' });
  expect(b.score('home')).toBe(0n);
});
it('saves an allied Trial through the local and portable repository boundaries', async () => {
  const state = camp('lesson');
  const repo = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(state), fixtureChunks(state));
  const entry = enterLesson(state).resolution;
  await repo.commit('normal', entry.session, [entry.ledgerChunk]);
  const b = resumeLesson(entry.state) as TeamBattle;
  advance(b);
  const move = saveLessonMove(entry.state, b);
  await repo.commit('normal', move.session, [move.ledgerChunk]);
  const remote = new MemoryRunRepository();
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  let data = '';
  const store = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(store, move.state)).toBe(true);
  for (const copy of [loadPersistedRun(store, state.seed)!, (await remote.load('normal'))!.session.state]) {
    expect(resumeLesson(copy).active).toBe('ally');
    expect(() => saveLessonMove(cloneGameState(copy), b)).toThrow();
  }
});

import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../../server/dailyRunVerifier';
import { recoveryFixture } from '../dev/integratedFixtures';
import { openTeam } from './battlePersistence';
import { chunkForResolution } from './ledger';
it('accepts only setup-owned team commands in a local Daily replay', () => {
  const { run, launch } = recoveryFixture('trial');
  const c = teamFixture('Police');
  const team = {
    ally: c.ally,
    allyAP: c.allyAP,
    controllers: { ...c.controllers, opponent: launch.controller },
  };
  const setup: DailySetupFactory = () => {
    const state = cloneGameState(run);
    return {
      state,
      session: sessionForState(state),
      ledgerChunk: chunkForResolution(state, null, null, 0),
      events: [],
    };
  };
  setup.encounter = () => ({ ...launch, team });
  const challenge = { ...dailyChallengeAt(), seed: run.seed };
  const { battle: b, resolution } = openTeam(cloneGameState(run), launch, team);
  let s = resolution.state;
  for (let i = 0; !b.result && i < 12; i++) {
    advance(b);
    s = saveLessonMove(s, b).state;
  }
  const actions = JSON.parse(JSON.stringify(s.actionJournal));
  expect(replayDailyActions(challenge, actions, setup).state.battleJournal).toEqual(s.battleJournal);
  const npc = actions.find((a: any) => a.command?.participantId === 'ally');
  npc.command.action = { type: 'MANUAL_REROLL', dieIds: [999] };
  expect(() => replayDailyActions(challenge, actions, setup)).toThrow();
});

it.each([12n, 100n])('certifies a renewable team only with equal, fixed complete turns at %s', (zone) => {
  const c = scheduledConfig('Human recovery');
  c.first = 'human';
  c.endZone = zone;
  c.opponent.initialScore = 0n;
  c.baseAP = { human: 1, opponent: 2 };
  for (const id of ['human', 'ally', 'opponent'] as const) c[id].hands = ['sixes', 'chance'];
  const b = new TeamBattle(c);
  for (let i = 0; i < 20 && !b.result; i++) advance(b);
  expect(b.result).toMatchObject({
    reason: 'stalemate',
    outcome: 'defeat',
    stalemate: { classification: zone === 12n ? 'counterattack-cycle' : 'matched-turns' },
  });
  expect(TeamBattle.restore(b.serialize()).result).toEqual(b.result);
});
it('a failed All In package stays removed when the ally later scores', () => {
  const b = new TeamBattle(scheduledConfig('All In'));
  b.human(b.ticket(), { type: 'TOGGLE_ALL_IN' });
  b.human(b.ticket(), { type: 'PLAY', hand: 'sixes', dieIds: [0] });
  expect(b.score('home')).toBe(77n);
  b.step();
  expect(b.inspect('human').board.score).toBe(0n);
  expect(b.inspect('ally').board.score).toBeGreaterThan(77n);
});
it('keeps Flurry local and spends the Hunter allocation independently', () => {
  const c = scheduledConfig('Hunter');
  c.human.upgrades = { flurry: true, quicken: 0 };
  const b = new TeamBattle(c);
  advance(b);
  expect(b.ap('human')).toMatchObject({ earned: 1, remaining: 1 });
  advance(b);
  expect(b.active).toBe('ally');
  expect(b.ap('ally').remaining).toBe(2);
  const r = b.request();
  b.step();
  const copy = TeamBattle.restore(b.serialize());
  expect(copy.ap('ally')).toEqual(b.ap('ally'));
  expect(copy.ap('human').remaining).toBe(0);
  expect(copy.request().request).not.toBe(r.request);
});
it('settles terminal Quest defeat once and leaves the lesson in the run', () => {
  const origin = camp('lessonPressure');
  origin.lives = 2;
  const { battle, resolution } = enterLesson(origin, true);
  if (!(battle instanceof TeamBattle)) throw Error('missing team');
  let run = resolution.state;
  for (let i = 0; !battle.result && i < 20; i++) {
    if (battle.active === 'human') battle.human(battle.ticket(), { type: 'MANUAL_REROLL', dieIds: [0] });
    else battle.step();
    run = saveLessonMove(run, battle).state;
  }
  expect(run.phase).toBe('lost');
  expect(run.lives).toBe(0);
  expect(run.battleJournal?.receipts).toHaveLength(1);
  expect(run.npcProgression.education).toEqual(origin.npcProgression.education);
  expect(() => saveLessonMove(run, battle)).toThrow();
});

it.each([true, false])('last AP wager considers an outstanding ally opportunity (%s)', (available) => {
  const c = scheduledConfig('Wager');
  c.opponent.initialScore = 100n;
  if (!available) c.ally.hands = ['ones'];
  const b = new TeamBattle(c);
  b.step();
  b.human(b.ticket(), { type: 'PLAY', hand: 'sixes', dieIds: [0] });
  b.human(b.ticket(), { type: 'DECLINE_DOUBLE_OR_NOTHING', reason: 'ignored' });
  b.human(b.ticket(), { type: 'PLAY', hand: 'ones', dieIds: [1] });
  const restored = TeamBattle.restore(b.serialize());
  expect(restored.wagerDecision).toMatchObject({ danger: true, blocked: !available });
  const accept = () => restored.human(restored.ticket(), { type: 'ACCEPT_DOUBLE_OR_NOTHING' });
  if (!available) expect(accept).toThrow();
  else {
    accept();
    expect(restored.active).toBe('ally');
    expect(restored.required).toBe(1n);
    restored.step();
    expect(restored.required).toBe(0n);
  }
});
