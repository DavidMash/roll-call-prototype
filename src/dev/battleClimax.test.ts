import { it, expect } from 'vitest';
import { CompetitiveBattle, recoveryNeeded } from '../game/battle';
import { battlePlays } from '../game/battleAvailability';
import { configuredBattle, fixtureSettings, finishFixture } from './battleFixtures';
import { battleDetails, remark, resultCopy, zoneImpact } from './battleClimax';
import { battleFrames } from './battleScoring';

function start(kind: string) {
  const s = fixtureSettings('Equal boards');
  finishFixture(s, kind);
  return new CompetitiveBattle(configuredBattle(s));
}
function play(b: CompetitiveBattle, hand = 'chance') {
  const actions = battlePlays(b.inspect(b.active).board);
  const action = actions.find((a) => a.hand === hand) ?? actions[0];
  const command = b.command(action);
  const raw = b.submit(command);
  expect(raw.error).toBeUndefined();
  return { command, events: battleFrames(raw.events, action) };
}
it.each([
  ['win', 'Won by 1 point', 1],
  ['huge', 'Won by 1 point', 1],
  ['tie', 'Tied scores favor you.', 1],
  ['loss', 'Lost by 1 point', -1],
  ['terminal', 'Lost by 1 point', -1],
  ['protected', 'Lost by 1 point', 0],
] as const)('retains exact %s settlement and statistics on replay', (kind, copy, change) => {
  const b = start(kind);
  const { command } = play(b);
  const r = b.result!;
  expect(resultCopy(r)).toBe(copy);
  expect(r.livesAfter - r.livesBefore).toBe(Math.min(change, 0));
  expect(r.continuation).toBe(kind === 'terminal' ? 'gameOver' : 'encounter');
  const saved = b.serialize();
  expect(b.submit(command).error).toBeTruthy();
  expect(battleDetails(b)[1]).toMatchObject({ 'AP spent': 1, 'Hands played': 1, 'Highest Hand': '6' });
  for (const name of ['Enforcer', 'Hunter', 'Wanderer', 'Police'] as const) {
    expect(remark('s', name, r)).toBe(remark('s', name, r));
    expect(remark('s', name, r, 'on')).not.toMatch(/debt|quest|police|cargo/i);
    expect(remark('s', name, r, 'off')).toBeNull();
  }
  expect(b.serialize()).toEqual(saved);
  expect(CompetitiveBattle.restore(saved).result).toEqual(r);
});
it('impacts only on entry, including exact threshold, without ending a multi-AP turn', () => {
  const s = fixtureSettings('Equal boards');
  finishFixture(s, 'rebound');
  s.baseAP.human = 2;
  const b = new CompetitiveBattle(configuredBattle(s));
  expect(play(b).events.filter((e) => zoneImpact(e, 0n, b.endZone))).toHaveLength(1);
  expect(b.active).toBe('human');
  expect(b.lastStand).toBeFalsy();
  expect(play(b).events.filter((e) => zoneImpact(e, 0n, b.endZone))).toHaveLength(0);
  expect(b.lastStand).toBeTruthy();
});
it('requires the last point and keeps Adrenaline after narrow recovery', () => {
  const b = start('recover');
  play(b);
  expect(b.required).toBe(6n);
  expect(recoveryNeeded(-6n, 6n)).toBe(1n);
  play(b);
  expect(b.required).toBe(0n);
  expect(b.ap.remaining).toBe(1);
});
it('only fractures on a committed failed recovery', () => {
  const b = start('knockout');
  play(b);
  expect(b.result).toBeNull();
  play(b);
  expect(b.result).toBeNull();
  play(b);
  expect(b.result).toMatchObject({ outcome: 'victory', reason: 'knockout' });
});
it('alternates counterattacks without a second grant on restore', () => {
  let b = start('chain');
  play(b);
  for (const [i, [first, second]] of [
    ['chance', 'sixes'],
    ['sixes', 'fives'],
    ['fives', 'fours'],
  ].entries()) {
    expect(b.active).toBe(i % 2 === 0 ? 'opponent' : 'human');
    expect(b.required).toBeGreaterThan(0n);
    expect(b.ap.starting).toBe(2);
    play(b, first);
    b = CompetitiveBattle.restore(b.serialize());
    expect(b.ap.remaining).toBe(1);
    play(b, second);
  }
  expect(b.required).toBe(1n);
});

it('direct Cherry Bomb credit impacts once without manufacturing a Hand', () => {
  const s = fixtureSettings('Equal boards');
  s.items = ['cherryBomb'];
  s.zone = '1';
  const b = new CompetitiveBattle(configuredBattle(s));
  const action = { type: 'ACTIVATE_ITEM' as const, itemId: 1 };
  const reply = b.submit(b.command(action));
  expect(reply.error).toBeUndefined();
  expect(battleFrames(reply.events, action).filter((e) => zoneImpact(e, 0n, b.endZone))).toHaveLength(1);
  expect(battleDetails(b)[1]).toMatchObject({ 'Hands played': 0, 'AP spent': 1 });
});
