import { describe, expect, it } from 'vitest';
import { CompetitiveBattle } from './battle';
import { battlePlays } from './battleAvailability';
import { fixtureSettings, configuredBattle, type Preset } from '../dev/battleFixtures';
import { hunterScenario } from '../dev/characters/hunterFixtures';
import { participantLoadout } from '../dev/participantFixture';
import { observeBattle } from './npcObservation';
import { planNpc, profiles, type Profile, type Tier } from './npcController';
import { activeFace } from './dice';

import type { HandId, Rank, SpecialDieType } from './types';

const names = Object.keys(profiles) as Profile[];
function fixture(p: Preset = 'Equal boards') {
  const f = fixtureSettings(p);
  f.first = 'opponent';
  return new CompetitiveBattle(configuredBattle(f));
}
function setup(parts: [SpecialDieType, number][][], ranks: Rank[], hands: HandId[], rerolls = 2) {
  const conf = configuredBattle(fixtureSettings('Equal boards'));
  conf.first = 'opponent';
  conf.opponent = { ...participantLoadout(parts, ranks), hands, rerolls };
  return new CompetitiveBattle(conf);
}
function choose(b: CompetitiveBattle, p: Profile = 'Police', tier: Tier = profiles[p].tier) {
  return planNpc(observeBattle(b), { profile: p, tier });
}
function commit(b: CompetitiveBattle, d: ReturnType<typeof choose>) {
  expect(b.submit(b.command(d.action)).error).toBeUndefined();
}
describe('deterministic battle controllers', () => {
  it.each(names)('%s plays a made Large Straight and spends no reroll', (p) => {
    const b = setup([[], [], [], [], []], [2, 3, 4, 5, 6], ['largeStraight', 'smallStraight', 'chance']);
    const d = choose(b, p);
    expect(d.action).toMatchObject({ type: 'PLAY', hand: 'largeStraight' });
    commit(b, d);
    expect(b.active).toBe('human');
    expect(b.inspect('opponent').board.manualRerollsRemaining).toBe(2);
  });
  it.each(names)('%s secures a strict winning play before preparation', (p) => {
    const b = fixture('NPC guaranteed win'),
      d = choose(b, p);
    expect(d.reason).toMatch(/Secure victory/);
    commit(b, d);
    expect(b.result?.outcome).toBe('defeat');
    expect(() => observeBattle(b)).toThrow();
  });
  it('does not classify tying a finished human as victory, including 406-digit scores', () => {
    const f = fixtureSettings('NPC guaranteed win');
    f.human.score = String(10n ** 405n + 6n);
    f.opponent.score = String(10n ** 405n);
    f.opponent.training = {};
    f.opponent.hands = ['chance', 'ones'];
    const b = new CompetitiveBattle(configuredBattle(f)),
      d = choose(b);
    expect(d.reason).not.toMatch(/Secure victory/);
    commit(b, d);
    expect(b.result?.outcome).toBe('victory');
  });
  it('publishes only battle information and leaves both boards and streams untouched', () => {
    const b = fixture('Enforcer-inspired'),
      before = b.serialize(),
      o = observeBattle(b);
    expect(o.visible).not.toHaveProperty('randomState');
    expect(o.visible).not.toHaveProperty('chapterPlans');
    expect(o.visible.participant!.encounterId).not.toContain('battle-review');
    const a = choose(b, 'Enforcer');
    expect(choose(b, 'Enforcer')).toEqual(a);
    expect(choose(CompetitiveBattle.restore(before), 'Enforcer')).toEqual(a);
    expect(b.serialize()).toEqual(before);
    expect(b.sequence).toBe(0);
  });
  it('distinguishes two equal ranks and previews scoring in physical Kingpin order', () => {
    const b = setup(
      [
        [['basic', 3]],
        [],
        [
          ['kingpin', 3],
          ['doubleTime', 2],
        ],
      ],
      [3, 3, 3],
      ['pair', 'ones'],
      0,
    );
    const d = choose(b, 'Enforcer');
    expect(d.action).toMatchObject({ type: 'PLAY', hand: 'pair', dieIds: [0, 2] });
    const all = battlePlays(b.inspect('opponent').board);
    expect(d.expected).toBe(
      all.reduce((s, p) => {
        const v = b.preview('opponent', p.hand, p.dieIds).score;
        return v > s ? v : s;
      }, 0n),
    );
    commit(b, d);
  });
  it('uses a valuable Furnace before scoring and respects the Gold limit', () => {
    const b = setup([[['furnace', 2]]], [2], ['twos', 'sixes'], 0),
      d = choose(b);
    expect(d.action.type).toBe('FEED_FURNACE');
    commit(b, d);
    expect(b.inspect('opponent').board.gold).toBe(15);
    expect(choose(b).action.type).toBe('PLAY');
  });
  it('projects a Chameleon majority, commits once and reevaluates', () => {
    const b = setup([[['chameleon', 1]], [], []], [1, 4, 4], ['threeKind', 'chance'], 0),
      d = choose(b);
    expect(d.action.type).toBe('INVOKE_CHAMELEON');
    commit(b, d);
    expect(choose(b).action).toMatchObject({ type: 'PLAY', hand: 'threeKind' });
  });
  it('uses remaining Heavy restraints only through legal commands', () => {
    const f = fixtureSettings('Equal boards');
    f.first = 'opponent';
    f.opponent.dice = [
      [
        ['heavyCargo', 1],
        ['magic', 1],
      ],
    ];
    f.opponent.hands = ['sixes', 'ones'];
    f.opponent.rerolls = 3;
    f.baseAP.opponent = 3;
    for (let n = 0; n < 6; n++) {
      f.seed = 'heavy' + n;
      const b = new CompetitiveBattle(configuredBattle(f));
      if (b.status('opponent').stage !== 'reroll') continue;
      commit(b, choose(b));
      const next = choose(b);
      expect(next.action).toHaveProperty('magicChoices');
      commit(b, next);
      expect(choose(b).action.type).toBe('PLAY');
      return;
    }
    throw Error('Expected a restrained opening without a legal Hand.');
  });
  it('handles mandatory Jealous inclusion, copied Kingpin, attachments and Free Play effects', () => {
    const b = setup(
      [
        [['bootleg', 1]],
        [
          ['kingpin', 1],
          ['jealous', 1],
        ],
        [['hitchhiker', 1]],
        [
          ['freePlay', 1],
          ['liveCargo', 1],
        ],
      ],
      [3, 3, 2, 3],
      ['pair', 'threes', 'chance'],
      0,
    );
    const d = choose(b, 'Enforcer');
    expect(d.action.type).toBe('PLAY');
    if (d.action.type === 'PLAY') expect(d.action.dieIds).toContain(1);
    commit(b, d);
    expect(b.active).toBe('human');
  });
  it('changes risk preference at identical intelligence and equipment', () => {
    const b = fixture('NPC personality comparison');
    expect(choose(b, 'Police', 2).action).toMatchObject({ type: 'PLAY', hand: 'smallStraight' });
    expect(choose(b, 'Enforcer', 2).action).toMatchObject({ type: 'MANUAL_REROLL', dieIds: [2] });
  });
  it('uses controller tier separately from personality on the partial Straight fixture', () => {
    const b = fixture('NPC reroll study');
    expect(
      b
        .inspect('opponent')
        .board.dice.map((d) => activeFace(d).rank)
        .sort(),
    ).toEqual([2, 3, 4, 5, 5]);
    expect(choose(b, 'Police', 1).action).toMatchObject({ type: 'PLAY', hand: 'smallStraight' });
    const d = choose(b, 'Police', 3);
    expect(d.action.type).toBe('MANUAL_REROLL');
    const action = d.action;
    if (action.type === 'MANUAL_REROLL')
      expect(activeFace(b.inspect('opponent').board.dice.find((x) => x.id === action.dieIds[0])!).rank).toBe(5);
  });
  it('respects restricted boards, paid rerolls, and strict command identity after restore', () => {
    const b = fixture('Police-inspired');
    const replay = CompetitiveBattle.restore(b.serialize());
    for (let i = 0; i < 16 && !b.result; i++) {
      const a = choose(b),
        z = choose(replay);
      expect(a).toEqual(z);
      const token = b.command(a.action);
      expect(b.submit(token).error).toBeUndefined();
      expect(b.submit(token).error).toBeTruthy();
      commit(replay, z);
      expect(b.serialize()).toEqual(replay.serialize());
    }
  });
  it('bounds immediate scoring and projection work on a seven-Die Forged build', () => {
    const b = setup(
      [
        [['bootleg', 2]],
        [
          ['kingpin', 2],
          ['doubleTime', 2],
        ],
        [['tank', 1]],
        [['clockwork', 1]],
        [['weighted', 1]],
        [['basic', 2]],
        [['conjoined', 1]],
      ],
      [2, 3, 4, 5, 6, 3, 5],
      ['largeStraight', 'pair', 'chance'],
    );
    const d = choose(b, 'Enforcer');
    expect(d.candidates.length).toBeLessThanOrEqual(25);
    expect(d.projections).toBeLessThanOrEqual(36);
    commit(b, d);
  });
  it('preserves each Hollow refresh reward but closes the forced loop at turn resolution', () => {
    const f = fixtureSettings('NPC guaranteed win');
    f.baseAP.opponent = 13;
    f.opponent.dice = [[['hollow', 1]]];
    f.opponent.hands = ['chance'];
    f.opponent.training = {};
    f.opponent.rerolls = 0;
    f.human.score = '1';
    const b = new CompetitiveBattle(configuredBattle(f)),
      before = b.inspect('opponent').board.temper;
    for (let i = 0; i < 12; i++) {
      expect(b.active).toBe('opponent');
      commit(b, choose(b));
    }
    expect(b.result).toBeNull();
    expect(b.inspect('opponent').board.score).toBe(0n);
    expect(b.inspect('opponent').board.temper).toBe(before + 24);
    commit(b, choose(b));
    expect(b.inspect('opponent').board.temper).toBe(before + 26);
    expect(b.result).toMatchObject({ reason: 'stalemate', outcome: 'defeat' });
  });
  it('respects physical Clockwork outcomes when Only Sixes is available', () => {
    const f = fixtureSettings('Equal boards');
    f.first = 'opponent';
    f.opponent.dice = [[['clockwork', 1]]];
    f.opponent.hands = ['sixes'];
    f.opponent.rerolls = 3;
    f.baseAP.opponent = 3;
    for (let i = 0; i < 40; i++) {
      f.seed = 'clockwork-search-' + i;
      const b = new CompetitiveBattle(configuredBattle(f));
      if (b.result || b.active !== 'opponent' || activeFace(b.inspect('opponent').board.dice[0]).rank !== 5)
        continue;
      const d = choose(b);
      expect(d.action.type).toBe('MANUAL_REROLL');
      commit(b, d);
      expect(activeFace(b.inspect('opponent').board.dice[0]).rank).toBe(6);
      expect(choose(b).action.type).toBe('PLAY');
      return;
    }
    throw Error('No Clockwork Five fixture');
  });
  it('preserves high-value physical Dice when pursuing the same rank with Magic', () => {
    const b = setup([[['kingpin', 3]], [['magic', 1]], [], []], [4, 4, 4, 3], ['threeKind', 'pair', 'chance']);
    const d = choose(b, 'Enforcer');
    if (d.action.type === 'MANUAL_REROLL') expect(d.action.dieIds).not.toContain(0);
    else expect(d.action).toMatchObject({ type: 'PLAY', hand: 'threeKind', dieIds: [0, 1, 2] });
  });
  it('can resolve a required decision for a headless human while the live opponent waits', () => {
    const f = configuredBattle(fixtureSettings('Equal boards')),
      q = hunterScenario('huntFull').at(-1)!.state;
    f.round = 7;
    f.human = {
      ...participantLoadout(),
      hands: ['chance'],
      quests: q.quests,
      prey: q.prey,
      items: q.itemInventory,
    };
    const b = new CompetitiveBattle(f);
    commit(b, choose(b));
    expect(b.status('human').stage).toBe('decision');
    expect(b.ap.remaining).toBe(0);
    expect(b.submit(b.command({ type: 'PLAY', hand: 'chance', dieIds: [0] })).error).toBeTruthy();
    const restored = CompetitiveBattle.restore(b.serialize());
    expect(restored.ap).toEqual(b.ap);
    const d = choose(restored);
    expect(d.action).toMatchObject({ type: 'RESOLVE_PELT', decision: 'sell', round: 7 });
    commit(b, d);
    expect(b.active).toBe('opponent');
    expect(b.turn).toBe(2);
  });
  it('finds a reachable Heavy target when another die can roll but cannot qualify', () => {
    const f = fixtureSettings('Equal boards');
    f.first = 'opponent';
    f.opponent.dice = [
      [],
      [
        ['heavyCargo', 1],
        ['magic', 1],
      ],
    ];
    f.opponent.hands = ['sixes'];
    f.opponent.rerolls = 2;
    f.baseAP.opponent = 2;
    for (let i = 0; i < 16; i++) {
      f.seed = 'mixed-heavy-' + i;
      const config = configuredBattle(f);
      config.opponent.inventory.instances[0].faces.forEach((face, index) => {
        face.rank = index % 2 ? 2 : 1;
      });
      const b = new CompetitiveBattle(config);
      if (b.status('opponent').stage !== 'reroll') continue;
      const d = choose(b);
      expect(d.action).toMatchObject({ type: 'MANUAL_REROLL', dieIds: [1] });
      commit(b, d);
      const next = choose(b);
      expect(next.action).toMatchObject({ magicChoices: [{ dieId: 1, outcome: { kind: 'rank', rank: 6 } }] });
      return;
    }
    throw Error('Expected an initial Heavy restraint.');
  });
  it('accounts for scorecard scarcity in skilled utility and handles optional recovery', () => {
    const b = fixture('Equal boards'),
      d = choose(b, 'Police', 3);
    expect(d.candidates.some((c) => c.utility > c.score * 100n)).toBe(true);
    const r = new CompetitiveBattle(configuredBattle(fixtureSettings('Recovery and exhaustion')));
    const decision = choose(r);
    expect(decision.action.type).toBe('DECLINE_RECOVERY');
    commit(r, decision);
    expect(r.result?.outcome).toBe('defeat');
  });
});
