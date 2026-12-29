import { test, expect } from 'vitest';
import { dispatch, newRun } from './engine';
import { fixtureAction } from '../dev/characters/questFixtures';
import { participantLoadout } from '../dev/participantFixture';
import { teamFixture } from '../dev/teamFixtures';
import { cloneGameState } from './ledger';
import {
  openBattle,
  openTeam,
  acceptedBattleCommand,
  restoreBattle,
  acknowledgeBattle,
} from './battlePersistence';
import { clockworkLaunch } from '../dev/king';
import { battlePlays } from './battleAvailability';
import { observeBattle } from './npcObservation';
import { planNpc } from './npcController';
import { rightHand } from './hands';
import { rosterDice } from './inventory';
import { grantItem } from './items';
import { createDieEffect } from './specialDice';
function camp(s: ReturnType<typeof newRun>['state']) {
  for (let i = 0; i < 115; i++) {
    const a = fixtureAction(s);
    if (s.round === 5 && a?.type === 'NEXT_ROUND') return s;
    if (!a) throw Error(s.phase);
    const r = dispatch(s, a);
    if (r.error) throw Error(s.round + ' ' + s.phase + ' ' + !!s.bust + ' ' + r.error);
    s = r.state;
  }
  throw Error('Did not reach the last Camp of Chapter 1');
}
// Drive the ordinary Chapter with legal choices, including the seeded Treasury.
const start = camp(newRun('clock-22', undefined, { rulesRevision: 21 }).state);
const right = { type: 'pendulum', requestedSection: 'right', switches: 0 };
const left = { type: 'pendulum', requestedSection: 'left', switches: 1 };
test('seeded Free Play to Chapter 1 Trial, human-only scoring, King turn, settlement and rewind', () => {
  let s = cloneGameState(start);
  const machine = grantItem(s, 'timeMachine');
  const launch = clockworkLaunch(s);
  const { battle: b } = openBattle(s, launch);
  const pending = s.battleJournal!.pending!;
  const human = () => b.inspect('human').board;
  const opening = human();
  const opponent = b.inspect('opponent').board;
  expect(opponent.boss).toBeFalsy();
  expect(opening.boss).toEqual(right);
  expect(b.configuration.referenceGoal).toBe(400n);
  expect(b.endZone).toBe(400n);
  for (let j = 0; j < 25 && !b.result; j++) {
    const p =
      b.active === 'opponent'
        ? planNpc(observeBattle(b), s.battleJournal!.flight!.controller).action
        : (battlePlays(human()).find((p) => (j === 0 ? p.hand === 'sixes' : rightHand(p.hand))) ??
          battlePlays(human())[0]);
    if (j < 3) {
      if (p.type !== 'PLAY') throw Error('Expected a Play');
      expect(p.hand).toBe(['sixes', 'sixes', 'pair'][j]);
      expect(b.preview(b.active, p.hand, p.dieIds).score).toBe([3n, 6n, 4n][j]);
      expect(human().boss).toEqual(right);
    }
    const cmd = b.command(p);
    expect(b.submit(cmd).error).toBeFalsy();
    acceptedBattleCommand(s, b, cmd);
    if (j < 3) {
      expect(human().score).toBe(j === 2 ? 7n : 3n);
      expect(b.inspect('opponent').board.score).toBe(j === 0 ? 0n : 6n);
      expect(human().boss).toEqual(j === 2 ? left : right);
      expect(restoreBattle(s).inspect('human').board.boss).toEqual(human().boss);
    }
  }
  expect(b.result).toMatchObject({ outcome: 'victory', humanScore: 49n, opponentScore: 18n });
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  expect(s.phase).toBe('roundSummary');
  for (let i = 0; i < 20 && s.phase !== 'shop'; i++) s = dispatch(s, fixtureAction(s)!).state;
  expect(s.phase).toBe('shop');
  const travel = dispatch(s, { type: 'ACTIVATE_ITEM', itemId: machine.id });
  expect(travel.error).toBeFalsy();
  s = camp(travel.state);
  expect(s.chapterPlans[1]?.kingdom).toBe('clockwork');
  expect(clockworkLaunch(s)).toEqual(launch);
  const again = openBattle(s, clockworkLaunch(s)).battle;
  expect(s.battleJournal!.pending!.opportunity).toBe(pending.opportunity);
  expect(s.battleJournal!.pending!.id).not.toBe(pending.id);
  expect(again.inspect('human').board.boss).toEqual(right);
  expect(again.inspect('human').board.dice).toEqual(opening.dice);
  expect(again.inspect('opponent').board.dice).toEqual(opponent.dice);
});
test('Silence suppresses the penalty and switching, with ordinary scheduled Goal', () => {
  const s = cloneGameState(start);
  s.specialOfferEffects.silence = true;
  const b = openBattle(s, clockworkLaunch(s)).battle;
  const h = () => b.inspect('human').board;
  expect(h().bossSilenced).toBe(true);
  expect(b.preview('human', 'sixes', [2]).score).toBe(6n);
  expect(
    b.submit(b.command({ type: 'PLAY', hand: 'smallStraight', dieIds: [0, 1, 3, 4] })).error,
  ).toBeFalsy();
  expect(h().boss).toEqual(right);
});
test('allied scoring leaves the request on the human board alone', () => {
  const s = cloneGameState(start),
    launch = clockworkLaunch(s),
    c = teamFixture('Police');
  const b = openTeam(s, launch, {
    ally: { ...participantLoadout([[], []], [6, 6]), hands: ['sixes', 'ones'], rerolls: 0 },
    allyAP: c.allyAP,
    controllers: { ...c.controllers, opponent: launch.controller },
  }).battle;
  b.human(b.ticket(), { type: 'PLAY', hand: 'sixes', dieIds: [2] });
  expect(b.active).toBe('ally');
  b.step();
  expect(b.inspect('ally').board.score).toBe(12n);
  expect(b.inspect('ally').board.boss).toBeFalsy();
  expect(b.inspect('human').board.boss).toEqual(right);
});
test('qualifying Curtain Call Free Play switches exactly once', () => {
  const s = camp(newRun('clock-5', undefined, { rulesRevision: 23 }).state);
  const die = rosterDice(s)[0];
  die.effects = [createDieEffect(die.id, 'freePlay')];
  const b = openBattle(s, clockworkLaunch(s)).battle;
  const h = () => b.inspect('human').board;
  expect(h().boss).toEqual({ ...left, switches: 0 });
  const reply = b.submit(b.command({ type: 'MANUAL_REROLL', dieIds: [0] }));
  expect(reply.error).toBeFalsy();
  expect(
    reply.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'freePlay'),
  ).toHaveLength(1);
  expect(h().boss).toEqual({ ...right, switches: 1 });
});
test('defeat preserves the King and the Pendulum for a mandatory retry', () => {
  const s = cloneGameState(start);
  for (const d of rosterDice(s)) d.effects = [createDieEffect(d.id, 'hollow')];
  const b = openBattle(s, clockworkLaunch(s)).battle;
  for (let i = 0; !b.result && i < 35; i++) {
    const board = b.inspect('human').board;
    const command = b.command(
      b.active === 'human'
        ? (battlePlays(board)[0] ?? { type: 'MANUAL_REROLL', dieIds: [0] })
        : planNpc(observeBattle(b), s.battleJournal!.flight!.controller).action,
    );
    expect(b.submit(command).error).toBeFalsy();
    acceptedBattleCommand(s, b, command);
  }
  expect(b.result?.outcome).toBe('defeat');
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  expect(s.lives).toBe(start.lives - 1);
  let retry = s;
  for (let i = 0; i < 15; i++) {
    const action = fixtureAction(retry)!;
    if (action.type === 'RETRY_ROUND') break;
    retry = dispatch(retry, action).state;
  }
  const again = openBattle(retry, clockworkLaunch(retry)).battle;
  expect(again.configuration.opponent).toEqual(b.configuration.opponent);
  expect(again.inspect('human').board.boss).toEqual(right);
});
test('Quicken halves the already penalized Right Hand and Flurry uses the resulting score', () => {
  const s = camp(newRun('clock-5', undefined, { rulesRevision: 23 }).state);
  s.battleUpgrades = { quicken: 1, flurry: true };
  const b = openBattle(s, clockworkLaunch(s)).battle;
  const preview = b.preview('human', 'pair', [1, 2]);
  expect(preview.score).toBe(5n);
  expect(preview.projectsFlurry).toBe(true);
  const reply = b.submit(b.command({ type: 'PLAY', hand: 'pair', dieIds: [1, 2] }));
  expect(reply.flurry).toBe(true);
  expect(b.inspect('human').board.score).toBe(preview.score);
  expect(b.inspect('human').board.boss).toEqual({ ...left, switches: 0 });
});
test('Silencer disables an active human Pendulum for this attempt', () => {
  const s = cloneGameState(start);
  const item = grantItem(s, 'silencer');
  const b = openBattle(s, clockworkLaunch(s)).battle;
  expect(b.submit(b.command({ type: 'ACTIVATE_ITEM', itemId: item.id })).error).toBeFalsy();
  expect(b.inspect('human').board.bossSilenced).toBe(true);
  expect(b.inspect('opponent').board.bossSilenced).toBeFalsy();
});
