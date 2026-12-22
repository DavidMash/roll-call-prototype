import { describe, expect, it } from 'vitest';
import { generateCombat, validateCombat, combatProfiles, type Profile, milestones } from './combatProfiles';
import { authoredBattle, configuredBattle, fixtureSettings } from '../dev/battleFixtures';
import { CompetitiveBattle, type BattleAction } from './battle';
import { activeFace } from './dice';
import { runtimeFor, effectiveEffects } from './specialDice';
import { observeBattle } from './npcObservation';
import { planNpc } from './npcController';
import { HANDS } from './hands';
import { battlePlays } from './battleAvailability';
const ids = Object.keys(combatProfiles) as Profile[];
const board = (id: Profile, seed = 'lab0') => {
  const f = authoredBattle(id, 10, 'standard');
  f.first = 'opponent';
  f.seed = seed;
  return f;
};
const open = (s: ReturnType<typeof board>) => new CompetitiveBattle(configuredBattle(s));
const decide = (b: CompetitiveBattle, id: Profile) => {
  const combat = board(id).combat!;
  return planNpc(observeBattle(b), { profile: id, tier: combat.tier, combat });
};
function commit(b: CompetitiveBattle, a: BattleAction) {
  const cmd = b.command(a);
  const r = b.submit(cmd);
  expect(r.error).toBeUndefined();
  expect(b.submit(cmd).error).toBeTruthy();
  return r.events;
}
function tanks(b: CompetitiveBattle) {
  const { board } = b.inspect('opponent');
  return board.dice
    .filter((d) => d.owner === 'player' && runtimeFor(d, board.dieRoundState[d.id], 'tank')?.tankDeployed)
    .map((d) => d.id);
}
for (const id of ids)
  describe(id, () => {
    it.each(milestones)('authored level %i is repeatable, legal and independently owned', (level) => {
      const g = generateCombat(id, level, 'a');
      expect(g).toEqual(generateCombat(id, level, 'a'));
      expect(g.ap).toBe(id === 'Hunter' ? 2 : 1);
      expect(g.rerolls).toBeGreaterThan(0);
      expect(g.hands.every((h) => (HANDS[h].size ?? 1) <= g.dice.length && g.training[h] >= 1)).toBe(true);
      const s = authoredBattle(id, level, 'a');
      s.first = 'opponent';
      const b = open(s),
        before = b.serialize(),
        o = observeBattle(b),
        conf = { profile: id, tier: g.combat.tier, combat: g.combat };
      expect(b.active).toBe('opponent');
      expect(new Set(o.visible.dice.map((d) => d.id)).size).toBe(g.dice.length);
      if (id === 'Enforcer') {
        const count = o.visible.dice.filter(
          (d) => d.owner === 'player' && effectiveEffects(d).some((e) => e.type === 'tank'),
        ).length;
        expect(count).toBe(level >= 10 ? 5 : level >= 5 ? 3 : level >= 3 ? 2 : 1);
        expect(g.dice.at(-1)![0][0]).toBe('tank');
      }
      if (id === 'Police')
        expect(g.dice.flat().some(([e]) => ['kingpin', 'bootleg', 'blackMarket'].includes(e))).toBe(false);
      const choice = planNpc(o, conf);
      expect(planNpc(observeBattle(CompetitiveBattle.restore(before)), conf)).toEqual(choice);
      expect(b.serialize()).toEqual(before);
      commit(b, choice.action);
    });
    it('isolates procedural equipment from battle rolls and human strength', () => {
      const f = authoredBattle(id, 30, 'a'),
        g = authoredBattle(id, 30, 'b');
      expect(
        new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(generateCombat(id, 30, String(i)).dice))).size,
      ).toBeGreaterThan(1);
      expect(open(f).inspect('human')).toEqual(open(g).inspect('human'));
      const before = open(f).inspect('opponent');
      f.human.dice = [
        [
          ['kingpin', 7],
          ['doubleTime', 2],
        ],
      ];
      f.human.training = { chance: 20 };
      expect(open(f).inspect('opponent')).toEqual(before);
    });
    it('uses the shared Last Stand and finished-board safeguards', () => {
      const b = open(fixtureSettings('Counterattack'));
      commit(b, battlePlays(b.inspect('human').board)[0]);
      expect(b.lastStand).toBe(true);
      const a = decide(b, id);
      expect(a.reason).toContain('Recover now');
      commit(b, a.action);
      expect(b.required).toBe(0n);
      const win = open(fixtureSettings('NPC guaranteed win'));
      commit(win, decide(win, id).action);
      expect(win.result?.outcome).toBe('defeat');
    });
  });
it('rejects missing signatures, broken ordering, unreachable Hands and renewable-only loadouts', () => {
  const g = generateCombat('Enforcer', 10, 'x');
  expect(() => validateCombat({ ...g, dice: g.dice.slice().reverse() })).toThrow();
  expect(() => validateCombat({ ...g, hands: ['chance'] })).toThrow();
  expect(() => validateCombat({ ...g, dice: [[], ...g.dice.slice(1)] })).toThrow();
  expect(() => generateCombat('Hunter', -1, 'x')).toThrow();
  const w = generateCombat('Wanderer', 1, 'x');
  expect(() => validateCombat({ ...w, hands: ['ones', 'pair'] })).toThrow();
  expect(() => validateCombat({ ...w, dice: [[['hollow', 1]]] })).toThrow();
});
it('starts with two ordinary Dice and conserves a high Wanderer face', () => {
  const s = authoredBattle('Wanderer', 1, 'standard');
  s.first = 'opponent';
  expect(s.opponent.dice).toHaveLength(2);
  s.opponent.ranks = [6, 6];
  expect(s.opponent.rerolls).toBe(2);
  expect(s.opponent.hands).toHaveLength(6);
  expect(decide(open(s), 'Wanderer').action).toMatchObject({ type: 'PLAY', hand: 'sixes' });
});
it('protects the Police made match', () => {
  const s = board('Police');
  s.zone = '50000';
  const d = decide(open(s), 'Police');
  expect(d.reason).toContain('Protect');
  expect(d.action).toMatchObject({ type: 'PLAY', hand: 'threeKind' });
});
it('Hunter identifies retained follow-ups and actually scores twice in a turn', () => {
  const b = open(board('Hunter'));
  const d = decide(b, 'Hunter');
  expect(d.followUp?.hand).toBe('sixes');
  const hands = [];
  while (b.active === 'opponent' && b.sequence < 6) {
    const a = decide(b, 'Hunter').action;
    commit(b, a);
    if (a.type === 'PLAY') hands.push(a.hand);
  }
  expect(hands).toEqual(['fives', 'sixes']);
  expect(b.turn).toBe(2);
});
it('Hunter closes a nearly completed card on the first AP', () => {
  const f = board('Hunter');
  f.zone = '100000';
  f.opponent.used = f.opponent.hands.filter((h) => h !== 'sixes');
  const b = open(f),
    d = decide(b, 'Hunter');
  expect(d.refreshOnPlay).toBe(true);
  expect(commit(b, d.action).some((e) => e.type === 'SCORECARD_REFRESHED')).toBe(true);
  expect(b.ap.remaining).toBe(1);
  expect(b.inspect('opponent').board.consumed).toEqual([]);
});
it('holds a physical Tank group through another turn and saves, then fires early under pressure', () => {
  const s = board('Enforcer');
  let b = open(s);
  const before = b.inspect('human');
  for (const id of [0, 2, 3]) {
    const a = decide(b, 'Enforcer').action;
    expect(a).toEqual({ type: 'DEPLOY_TANK', dieId: id });
    commit(b, a);
    b = CompetitiveBattle.restore(b.serialize());
    expect(tanks(b)).toHaveLength([0, 2, 3].indexOf(id) + 1);
  }
  const roll = decide(b, 'Enforcer');
  expect(roll.action).toEqual({ type: 'MANUAL_REROLL', dieIds: [1, 4] });
  commit(b, roll.action);
  expect(b.inspect('human')).toEqual(before);
  commit(b, battlePlays(b.inspect('human').board).find((p) => p.hand === 'chance')!);
  expect(decide(b, 'Enforcer').formation?.rank).toBe(5);
  s.human.score = '90';
  b = open(s);
  for (let i = 0; i < 3; i++) commit(b, decide(b, 'Enforcer').action);
  expect(decide(b, 'Enforcer').action).toMatchObject({ type: 'PLAY', hand: 'threeKind' });
});
it('five deployed Tanks retain independent faces through a complete scorecard cycle', () => {
  const f = board('Enforcer');
  f.opponent.ranks = [6, 6, 6, 6, 6];
  // Preserve the legacy renewable fixture independently of new authored cards.
  f.opponent.hands = ['threeKind','fourKind','fiveKind'];
  f.baseAP.opponent = 5;
  const b = open(f);
  for (let i = 0; i < 5; i++) commit(b, decide(b, 'Enforcer').action);
  expect(tanks(b)).toEqual([0, 1, 2, 3, 4]);
  for (const hand of ['fiveKind', 'fourKind', 'threeKind', 'fiveKind']) {
    const d = decide(b, 'Enforcer');
    expect(d.renewableFormation).toContain('after refresh');
    expect(d.action).toMatchObject({ type: 'PLAY', hand });
    commit(b, d.action);
    expect(tanks(b)).toHaveLength(5);
  }
  expect(b.inspect('opponent').board.consumed).toEqual(['fiveKind']);
});
it.each(['magic', 'clockwork', 'basic'] as const)('checks deployed Tank roll precedence with %s', (effect) => {
  const f = fixtureSettings('Equal boards');
  f.human.dice = [
    [
      ['tank', 1],
      [effect, 1],
    ],
  ];
  const b = open(f),
    face = () => activeFace(b.inspect('human').board.dice[0]).rank;
  const rank = face(),
    next = rank === 6 ? 1 : rank + 1;
  commit(b, { type: 'DEPLOY_TANK', dieId: 0 });
  commit(b, {
    type: 'MANUAL_REROLL',
    dieIds: [0],
    ...(effect === 'magic'
      ? { magicChoices: [{ dieId: 0, outcome: { kind: 'rank' as const, rank: next as import('./types').Rank } }] }
      : {}),
  });
  expect(face()).toBe(effect === 'basic' ? rank : next);
});

it('resolves extreme diagnostic Bootleg chains without leaking them into generation', () => {
  const f = board('Enforcer', 'lab86');
  for (const slot of f.opponent.dice.slice(0, 4)) slot[0][1] = 2;
  f.opponent.dice[4][0][1] = 3;
  f.opponent.ranks = [6, 6, 6, 6, 6];
  const b = open(f);
  expect(
    b
      .inspect('opponent')
      .board.dice.filter((d) => d.owner === 'player')
      .map((d) => effectiveEffects(d).find((e) => e.type === 'tank')?.level),
  ).toEqual([48, 24, 12, 6, 3]);
  for (let i = 0; i < 6; i++) commit(b, decide(b, 'Enforcer').action);
  expect(b.inspect('opponent').board.score).toBe(41496n);
  expect(() => validateCombat({ ...generateCombat('Enforcer', 30, 'standard'), dice: f.opponent.dice })).toThrow();
});
