import { configuredBattle, fixtureSettings, finishFixture } from '../dev/battleFixtures';
import { effectiveEffects } from './specialDice';
import { expect, it } from 'vitest';
import { newDiagnostic, scenarios, teamFixture, teamFromWorld } from '../dev/teamFixtures';
import { TeamBattle, teamPosition } from './teamBattle';
import { initialProgression } from './npcProgression';
import { battlePlays } from './battleAvailability';
import { planNpc } from './npcController';
import { eventForDieSurface } from './participantScope';

const play = { type: 'PLAY' as const, hand: 'sixes' as const, dieIds: [0] };
function replay(b: TeamBattle) {
  const r = TeamBattle.restore(JSON.parse(JSON.stringify(b.serialize())));
  expect(r.serialize()).toEqual(b.serialize());
  expect(r.events).toEqual(b.events);
  for (const id of ['human', 'ally', 'opponent'] as const) {
    expect(r.inspect(id)).toEqual(b.inspect(id));
    expect(r.ap(id)).toEqual(b.ap(id));
  }
  return r;
}
it.each(scenarios)('reconstructs %s across every owner', (name) => {
  let b = newDiagnostic(name);
  for (let i = 0; i < 14 && b.active; i++) {
    const actor = b.active;
    const before = b.position('home').lead;
    const saved = b.inspect(actor).board.score;
    const peer = actor === 'human' ? 'ally' : 'human',
      untouched = b.inspect(peer);
    if (actor === 'human') {
      if (b.status(actor).wager) b.human(b.ticket(), { type: 'ACCEPT_DOUBLE_OR_NOTHING' });
      else b.human(b.ticket(), battlePlays(b.inspect(actor).board)[0]);
    } else b.step();
    const delta = b.inspect(actor).board.score - saved;
    expect(b.position('home').lead).toBe(before + (actor === 'opponent' ? -delta : delta));
    expect(b.inspect(peer)).toEqual(untouched);
  }
  expect(b.active).toBeUndefined();
  b = replay(b);
  if (name === 'Police')
    for (const id of ['human', 'ally', 'opponent'] as const)
      expect(b.inspect(id).board.score).toBeGreaterThan(0n);
});
it('keeps identical physical IDs and three independent copies local', () => {
  const b = newDiagnostic('Forged');
  for (const receipt of b.events) {
    const { board } = b.inspect(receipt.participantId);
    expect(board.dice[0].id).toBe(0);
    expect(effectiveEffects(b.inspect(receipt.participantId).inventory.instances[0])).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'golden' })]),
    );
    for (const e of receipt.events) {
      expect(eventForDieSurface(e, receipt)).toBe(e);
      expect(
        eventForDieSurface(e, {
          ...receipt,
          participantId: receipt.participantId === 'human' ? 'ally' : 'human',
        }),
      ).toBeUndefined();
    }
  }
  const t = b.ticket(),
    ally = b.inspect('ally');
  b.human(t, play);
  expect(b.inspect('ally')).toEqual(ally);
  expect(() => b.human(t, play)).toThrow();
  expect(() => b.human(b.ticket(), play)).toThrow();
});
it('protects controller identity, public information and AP', () => {
  const b = newDiagnostic('Hunter');
  b.human(b.ticket(), play);
  const { request, observation, config } = b.request();
  expect(observation).toMatchObject({
    actor: 'ally',
    team: 'home',
    teammates: ['human'],
    opponents: ['opponent'],
    teamScore: b.score('home'),
    ap: { remaining: 2 },
  });
  expect(observation.visible).not.toHaveProperty('seed');
  const decision = planNpc(observation, config);
  expect(() => b.accept({ request: request + 'x', decision })).toThrow();
  expect(() => b.accept({ request, decision: { ...decision, actor: 'opponent' } })).toThrow();
  b.accept({ request, decision });
  expect(() => b.accept({ request, decision })).toThrow();
  expect(b.ap('human').remaining).toBe(0);
  expect(b.ap('opponent').remaining).toBe(1);
  expect(replay(b).request()).toEqual(b.request());
});
it('preserves team arithmetic and individual exhaustion', () => {
  const b = newDiagnostic('Exhaustion');
  expect(b.remaining('home')).toEqual(['ally']);
  expect(b.exhausted('home')).toBe(false);
  expect(newDiagnostic('Exact').position('home').lead).toBe(1n);
  expect(teamPosition(0n, 10n ** 400n, 10n ** 400n, 'home').required).toBe(1n);
});
it('removes only the human package and leaves redemption open through allied play', () => {
  let b = newDiagnostic('Wager');
  b.human(b.ticket(), play);
  expect(b.status('human').wager).toBe(true);
  b = replay(b);
  b.human(b.ticket(), { type: 'ACCEPT_DOUBLE_OR_NOTHING' });
  expect(b.score('home')).toBe(77n);
  const human = b.inspect('human');
  b.step();
  expect(b.inspect('human')).toEqual(human);
  replay(b);
});
it('bases All In on combined pressure without spending allied points', () => {
  const c = teamFixture('All In');
  const b = new TeamBattle(c);
  b.human(b.ticket(), { type: 'TOGGLE_ALL_IN' });
  const projection = b.preview('human', play);
  expect(projection.wager?.needed).toBe(1000000n - 77n);
  b.human(b.ticket(), play);
  expect(b.score('home')).toBe(77n);
  c.endZone = projection.score + 77n;
  const exact = new TeamBattle(c);
  exact.human(exact.ticket(), { type: 'TOGGLE_ALL_IN' });
  exact.human(exact.ticket(), play);
  expect(exact.position('home').threat).toBe(true);
  expect(exact.inspect('ally').board.flameSlots.every((x) => !x)).toBe(true);
});
it('captures learned equipment without aliasing progression or replaying another attempt', () => {
  const world = { npcProgression: initialProgression(9) };
  world.npcProgression.education = { pair: { level: 1, chapter: 2, baseline: 99 } };
  const c = teamFromWorld(world, 'Wanderer', 'Police', 'a', 'attempt2', 'lesson');
  const b = new TeamBattle(c);
  world.npcProgression.characters.Wanderer.quarters = 400;
  expect(b.inspect('ally').board.handLevels.pair).toBeGreaterThanOrEqual(99);
  expect(b.configuration.controllers.ally.combat?.level).toBe(7);
  for (const patch of [{ attempt: 'attempt1' }, { team: 'away' as const }, { turn: 8 }])
    expect(() => b.human({ ...b.ticket(), ...patch }, play)).toThrow();
  expect(b.sequence).toBe(0);
});

it('projects and commits the same team differential in both directions', () => {
  const b = newDiagnostic('Police');
  const projected = b.preview('human', play);
  b.human(b.ticket(), play);
  expect(b.position('home').lead).toBe(projected.difference);
  const a = b.request(),
    d = planNpc(a.observation, a.config);
  if (d.action.type !== 'PLAY') throw Error('Expected the authored opening Hand');
  const ally = b.preview('ally', d.action);
  b.step();
  expect(b.position('home').lead).toBe(ally.difference);
  const enemy = b.request().observation;
  expect(enemy.opponents).toEqual(['human', 'ally']);
  expect(enemy.lead).toBe(-ally.difference);
  expect(enemy.peerScore).toBe(b.score('home'));
});
it('requires a team lead change for Jackpot and Hot Iron and pays only the initiating board', () => {
  for (const ahead of [false, true]) {
    const c = teamFixture('Police');
    c.baseAP = { human: 2 };
    const f = fixtureSettings('Free Play chain');
    f.items = ['hotIron'];
    f.human.dice = [
      [
        ['jackpot', 1],
        ['liveCargo', 1],
      ],
    ];
    f.human.ranks = [1];
    f.human.hands = ['chance'];
    c.human = configuredBattle(f).human;
    c.ally.initialScore = ahead ? 11n : 10n;
    c.opponent.initialScore = 10n;
    const b = new TeamBattle(c);
    const ally = b.inspect('ally'),
      before = b.inspect('human').board;
    b.human(b.ticket(), { type: 'ACTIVATE_ITEM', itemId: 1 });
    b.human(b.ticket(), { type: 'PLAY', hand: 'chance', dieIds: [0] });
    expect(b.inspect('human').board.gold - before.gold).toBe(ahead ? 0 : 3);
    expect(b.inspect('human').board.temper - before.temper).toBe(ahead ? 2 : 27);
    expect(b.inspect('ally')).toEqual(ally);
  }
});
it('Burn It Down spends personal points only', () => {
  const c = teamFixture('Police');
  c.referenceGoal = 11n;
  c.human.initialScore = 40n;
  c.ally.initialScore = 200n;
  c.human.flames = configuredBattle(fixtureSettings('Free Play chain')).human.flames;
  const b = new TeamBattle(c);
  b.human(b.ticket(), { type: 'ACTIVATE_BURN_IT_DOWN' });
  expect(b.score('home')).toBe(200n);
  expect(b.inspect('human').board.chargeXMult).toBeGreaterThan(1);
  expect(b.ap('human').remaining).toBe(1);
});
it('Grace reads team danger independently of remaining Adrenaline', () => {
  const c = teamFixture('Police'),
    f = fixtureSettings('Alternating');
  finishFixture(f, 'grace');
  c.human = configuredBattle(f).human;
  c.endZone = 100n;
  c.windows[0].adrenaline = true;
  c.opponent.initialScore = 150n;
  c.ally.initialScore = 50n;
  const danger = new TeamBattle(c);
  expect(danger.preview('human', play).score).toBe(30n);
  c.ally.initialScore = 51n;
  const safe = new TeamBattle(c);
  expect(safe.ap('human').remaining).toBe(2);
  expect(safe.preview('human', play).score).toBeLessThan(30n);
});
it('rejects edited membership and substitution of an autonomous move', () => {
  const b = newDiagnostic('Police');
  b.human(b.ticket(), play);
  b.step();
  const snapshot = JSON.parse(JSON.stringify(b.serialize()));
  snapshot.membership.ally.team = 'away';
  expect(() => TeamBattle.restore(snapshot)).toThrow();
  snapshot.membership.ally.team = 'home';
  snapshot.commands[1].action = play;
  expect(() => TeamBattle.restore(snapshot)).toThrow();
});
it('does not consume peer randomness when a local reroll replaces a play', () => {
  const c = teamFixture('Police');
  const a = new TeamBattle(c),
    b = new TeamBattle(c);
  a.human(a.ticket(), play);
  b.human(b.ticket(), { type: 'MANUAL_REROLL', dieIds: [0] });
  expect(a.inspect('ally')).toEqual(b.inspect('ally'));
  expect(a.inspect('opponent')).toEqual(b.inspect('opponent'));
  expect(a.request().observation.visible).toEqual(b.request().observation.visible);
});
