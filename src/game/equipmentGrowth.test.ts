import { it, expect } from 'vitest';
import { generateCombat, reviewLevels, maxNpcTraining } from './combatProfiles';
import { recurringIds } from './npcProgression';
import { HANDS, ALL_HAND_IDS, handMultiplier } from './hands';
import { planNpc } from './npcController';
import { observeBattle } from './npcObservation';
import { authoredBattle, configuredBattle, prepareFormation } from '../dev/battleFixtures';
import { CompetitiveBattle } from './battle';
import { battlePlays } from './battleAvailability';
import { effectiveEffects } from './specialDice';
import { formatOpponentStat } from './copy';

it('preserves every quarter and monotone increment through the cache boundary', () => {
  for (const h of ALL_HAND_IDS) {
    let m = HANDS[h].startingMultiplier,
      step = 0.25;
    const expected = [0, m];
    for (let t = 2; t <= 520; t++) {
      const next = Math.max(m + step, Math.round(HANDS[h].startingMultiplier * ((t + 5) / 6) ** 3.3 * 4) / 4);
      step = next - m;
      m = next;
      expected.push(m);
    }
    const actual = expected.map((_, i) => (i ? handMultiplier(h, i) : 0));
    expect(actual).toEqual(expected);
  }
  expect(formatOpponentStat(1234567.25)).toBe('1.23M');
  expect(formatOpponentStat(103.25)).toBe('103.25');
  expect(formatOpponentStat(123456789n)).toBe('123M');
});
it.each(recurringIds)('%s develops continuously with bounded real components', (id) => {
  for (const seed of ['a', 'b', 'c2a-0']) {
    let old = generateCombat(id, 1, seed);
    for (let l = 2; l <= 251; l++) {
      const g = generateCombat(id, l, seed);
      for (const h of old.hands)
        if (!(g.training[h] >= old.training[h])) throw Error([id, h, l, seed].join(' '));
      expect(g.dice.length).toBeGreaterThanOrEqual(old.dice.length);
      expect(g.rerolls).toBeGreaterThanOrEqual(old.rerolls);
      expect(Math.max(...Object.values(g.training))).toBeLessThanOrEqual(maxNpcTraining);
      expect(
        g.dice
          .flat()
          .every(
            ([type, n]) =>
              n <= 80 &&
              !['kingpin', 'jealous', 'doubleTime', 'loneWolf', 'jumpingBean', 'freePlay'].includes(type),
          ),
      ).toBe(true);
      old = g;
    }
    const top = generateCombat(id, Number.MAX_SAFE_INTEGER, seed);
    expect(top.dice).toEqual(old.dice);
    expect(top.training).toEqual(old.training);
    expect(top.ap).toBe(id === 'Hunter' ? 2 : 1);
    expect(top.combat.level).toBe(Number.MAX_SAFE_INTEGER);
    expect(top.training).not.toEqual(generateCombat(id, 30, seed).training);
  }
});
it.each(recurringIds)('%s expanded Hands have physical witnesses', (id) => {
  const g = generateCombat(id, 250, 'qualification');
  const seen = new Set<string>();
  const witnesses: import('./types').Rank[][] = [
    [1, 2, 3, 4, 5],
    [6, 6, 6, 6, 6],
    [1, 1, 1, 2, 2],
    [1, 3, 5, 6, 6],
    [2, 4, 6, 2, 2],
    [5, 5, 5, 5, 5],
  ];
  for (const ranks of witnesses) {
    const f = authoredBattle(id, 250, 'qualification');
    f.opponent.ranks = [...ranks, ranks[0]].slice(0, g.dice.length);
    const b = new CompetitiveBattle(configuredBattle(f));
    for (const p of battlePlays(b.inspect('opponent').board)) seen.add(p.hand);
  }
  expect(g.hands.filter((h) => !seen.has(h))).toEqual([]);
});
it('plays an incompatible Straight before committing, earns one ordinary refresh and exhausts', () => {
  const f = authoredBattle('Enforcer', 10, 'standard');
  prepareFormation(f, 'refresh');
  let b = new CompetitiveBattle(configuredBattle(f));
  const play = battlePlays(b.inspect('opponent').board).find((a) => a.hand === 'smallStraight')!;
  expect(b.submit(b.command(play)).error).toBeUndefined();
  const initial = b.inspect('opponent').board.temper;
  let refresh = 0,
    holds = 0;
  const config = { profile: 'Enforcer' as const, tier: 3 as const, combat: f.combat };
  while (!b.result && b.sequence < 24) {
    const { action } = planNpc(observeBattle(b), config);
    if (action.type === 'DEPLOY_TANK') holds++;
    const r = b.submit(b.command(action));
    expect(r.error).toBeUndefined();
    if (r.events.some((e) => e.type === 'SCORECARD_REFRESHED')) {
      refresh++;
      b = CompetitiveBattle.restore(b.serialize());
      expect(b.inspect('opponent').board.temper).toBe(initial + 2);
      expect(b.inspect('opponent').board.consumed).toEqual([]);
    }
  }
  expect(holds).toBe(5);
  expect(refresh).toBe(1);
  expect(b.result).toMatchObject({ reason: 'comparison', outcome: 'victory' });
});
it.each(reviewLevels.filter((l) => l >= 10))(
  'level %i locked Tanks finish, even when closing a prior card',
  (l) => {
    for (const history of ['fresh', 'partial', 'complete']) {
      const f = authoredBattle('Enforcer', l, 'locked');
      f.opponent.ranks = [6, 6, 6, 6, 6];
      f.first = 'opponent';
      f.zone = '10000000000000000';
      f.human.score = '1000000000000000';
      f.human.ranks = [1, 1, 1, 1, 1];
      f.human.hands = ['sixes'];
      f.human.rerolls = 0;
      const incompatible = f.opponent.hands.filter(
        (h) => !['threeKind', 'fourKind', 'fiveKind', 'sixes'].includes(h),
      );
      f.opponent.used =
        history === 'complete' ? incompatible : history === 'partial' ? incompatible.slice(1) : [];
      let b = new CompetitiveBattle(configuredBattle(f));
      for (let dieId = 0; dieId < 5; dieId++)
        expect(b.submit(b.command({ type: 'DEPLOY_TANK', dieId })).error).toBeUndefined();
      const board = b.inspect('opponent').board;
      for (const die of board.dice) {
        if (die.owner !== 'player') throw Error('missing die');
        expect(effectiveEffects(die).find((e) => e.type === 'tank')?.level).toBe(f.opponent.dice[4][0][1]);
      }
      let refresh = 0,
        plays = 0;
      while (!b.result && plays < 9) {
        const action = battlePlays(b.inspect('opponent').board)[0];
        const value = b.preview('opponent', action.hand, action.dieIds).score;
        const prior = b.difference;
        const res = b.submit(b.command(action));
        expect(res.error).toBeUndefined();
        expect(prior - b.difference).toBe(value);
        expect(res.events.length).toBeLessThan(100);
        refresh += res.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
        if (++plays === 2) b = CompetitiveBattle.restore(b.serialize());
      }
      expect(refresh).toBe(history === 'complete' ? 1 : 0);
      expect(b.inspect('opponent').board.temper).toBe(board.temper + refresh * 2);
      expect(b.result?.outcome).toBe('victory');
      expect(b.result?.reason).toBe('comparison');
      expect(plays).toBe((l >= 20 ? 4 : 3) * (1 + refresh));
    }
  },
);
