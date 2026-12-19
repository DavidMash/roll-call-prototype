import { it, expect } from 'vitest';
import { CompetitiveBattle, type BattleAction } from './battle';
import { battleHandScore, qualifiesForFlurry } from './battleUpgrades';
import { battlePlays } from './battleAvailability';
import { configuredBattle, fixtureSettings, equipHuman, type FixtureSettings } from '../dev/battleFixtures';
import { createInitialState } from './engine';
import { Resolver } from './effects';
import type { HandId, SpecialDieType } from './types';
function setup(build = 'pair', quicken = 0, flurry = true) {
  const s = fixtureSettings('Equal boards');
  equipHuman(s, build);
  s.upgrades = { quicken, flurry };
  return s;
}
const start = (s: FixtureSettings) => new CompetitiveBattle(configuredBattle(s));
const restore = (b: CompetitiveBattle) => CompetitiveBattle.restore(b.serialize());
function act(b: CompetitiveBattle, a: BattleAction) {
  const cmd = b.command(a),
    r = b.submit(cmd);
  expect(r.error).toBeUndefined();
  const after = b.serialize();
  expect(b.submit(cmd).error).toBeTruthy();
  expect(b.serialize()).toStrictEqual(after);
  return r;
}
function play(b: CompetitiveBattle, h: HandId) {
  const a = battlePlays(b.inspect(b.active).board).find((a) => a.hand === h);
  expect(a).toBeDefined();
  return act(b, a!);
}
const human = (b: CompetitiveBattle) => b.inspect('human').board;
it.each([0, 1, 2, 3, 4, 5])('Quicken %i uses the exact human contribution and normal AP before doubling', (q) => {
  const s = setup('pair', q);
  s.baseAP.human = 3;
  const b = start(s),
    scope = human(b).participant;
  expect(b.ap.starting).toBe(3 + q);
  const n = 10n ** 500n + 8191n;
  for (const value of [0n, 1n, 1000n, n]) {
    expect(battleHandScore(scope, 'pair', value)).toBe(value === 0n ? 0n : value / 2n ** BigInt(q) || 1n);
    for (const h of ['ones', 'sixes', 'sevens', 'nines', 'odds', 'chance'] as const)
      expect(battleHandScore(scope, h, value)).toBe(value);
    expect(battleHandScore(undefined, 'pair', value)).toBe(value);
  }
  const before = b.serialize();
  const preview = b.preview('human', 'pair', [0, 1]);
  expect(b.serialize()).toStrictEqual(before);
  expect(preview.score).toBe(24n >> BigInt(q) || 1n);
  expect(preview.projectsFlurry).toBe(q >= 2);
  const r = play(b, 'pair');
  expect(human(b).score).toBe(preview.score);
  expect(!!r.flurry).toBe(preview.projectsFlurry);
  expect(b.ap.remaining).toBe(2 + q + Number(q >= 2));
  expect(restore(b).ap).toEqual(b.ap);
  const f = setup('stand', q);
  f.baseAP.human = 3;
  const stand = start(f);
  play(stand, 'chance');
  expect(stand.ap.starting).toBe((3 + q) * 2);
});
it.each([-1, 6, 0.1, NaN, Infinity])('rejects Quicken %s before opening', (q) =>
  expect(() => start(setup('pair', q))).toThrow(),
);
it.each([0, 1, 500, 999, 1000, 1001])('strict positive threshold at %i', (v) => {
  expect(qualifiesForFlurry(BigInt(v), 10000n)).toBe(v > 0 && v < 1000);
  const x = 10n ** 409n;
  expect(qualifiesForFlurry(x, x * 10n)).toBe(false);
  expect(qualifiesForFlurry(x, x * 10n + 1n)).toBe(true);
});
it.each([false, true])('allows exactly seven or thirteen plays across card refreshes, Adrenaline %s', (stand) => {
  let b = start(setup(stand ? 'stand' : 'cycle', 5));
  if (stand) play(b, 'chance');
  const budget = stand ? 12 : 6;
  expect(b.ap.remaining).toBe(budget);
  for (let i = 0; i <= budget; i++) {
    b = restore(b);
    expect(b.flurryAvailable).toBe(i === 0);
    const r = play(b, 'chance');
    expect(!!r.flurry).toBe(i === 0);
    expect(r.events.filter((e) => e.type === 'SCORECARD_REFRESHED')).toHaveLength(1);
    if (i < budget) expect(b.ap.remaining).toBe(budget - i);
  }
  expect(b.active).toBe('opponent');
  expect(b.ap.starting).toBe(1);
  expect(b.ap.earned).toBe(0);
  expect(human(b).temper).toBe(1 + 2 * (budget + 1));
});
it('resets Flurry on solo turns and closes the renewable Temper farm on the winning Hand', () => {
  const f = setup('cycle');
  f.opponent = fixtureSettings('Early victory').opponent;
  f.opponent.score = '30';
  let b = start(f);
  for (let i = 0; i < 2; i++) {
    expect(play(b, 'chance').flurry).toBe(true);
    b = restore(b);
    expect(play(b, 'chance').flurry).toBeUndefined();
    expect(b.flurryAvailable).toBe(true);
  }
  expect(play(b, 'chance').flurry).toBe(true);
  expect(b.result).toMatchObject({ humanScore: 30n, reason: 'exhaustion', outcome: 'victory' });
  expect(human(b).temper).toBe(11);
  b = restore(b);
  for (let i = 0; i < 100; i++)
    expect(b.submit(b.command({ type: 'PLAY', hand: 'chance', dieIds: [0] })).error).toContain('settled');
  expect(human(b).temper).toBe(11);
  expect(restore(b).result).toEqual(b.result);
});
it.each(['rescue', 'counter'])('grants the final recovery action before settlement for %s', (key) => {
  for (const enabled of [false, true]) {
    const b = start(setup(key, 0, enabled));
    play(b, 'chance');
    expect(b.required).toBe(11n);
    play(b, 'ones');
    play(b, 'twos');
    if (!enabled) {
      expect(b.result?.reason).toBe('knockout');
      continue;
    }
    expect(b.required).toBe(8n);
    play(b, 'chance');
    expect(b.active).toBe('opponent');
    expect(b.lastStand).toBe(key === 'counter');
    expect(b.result).toBeNull();
  }
});
it('never upgrades the opponent or triggers from a natural zero', () => {
  const f = setup('pair', 5);
  f.human.dice = [[['hollow', 1]], [['hollow', 1]]];
  f.opponent = setup().human;
  const b = start(f);
  expect(play(b, 'pair').flurry).toBeUndefined();
  expect(human(b).score).toBe(0n);
  expect(b.preview('opponent', 'pair', [0, 1]).score).toBe(24n);
  expect(b.inspect('opponent').board.participant?.quicken).toBeUndefined();
});
it('handles a genuine multi-Die Right Free Play once and leaves a rank Free Play alone', () => {
  const scores = [0, 2].map((q) => {
    const f = setup('pair', q);
    const board = createInitialState(f.seed);
    board.participant = human(start(f)).participant;
    board.diceInventory = configuredBattle(f).human.inventory;
    const resolver = new Resolver(board);
    resolver.openParticipantBoard();
    resolver.play('pair', [0, 1], 'freePlay');
    resolver.play('sixes', [0], 'freePlay');
    return board.stats.handScores.map((s) => s.score);
  });
  expect(scores).toEqual([
    [24n, 12n],
    [6n, 12n],
  ]);
});
it('Curtain Calls and automatic rolls cannot refund a reroll', () => {
  const f = setup('free', 3);
  f.zone = '10000';
  const b = start(f);
  const r = act(b, { type: 'MANUAL_REROLL', dieIds: [0, 1] });
  expect(r.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'freePlay')).toHaveLength(2);
  expect(b.ap.remaining).toBe(3);
  expect(b.flurryAvailable).toBe(true);
  expect(human(b).manualRerollsRemaining).toBe(1);
});
it.each([
  'golden',
  'vintage',
  'blackMarket',
  'doubleTime',
  'liveCargo',
  'sustainable',
  'clockwork',
  'magic',
  'chameleon',
  'greedy',
  'heavyCargo',
  'fragileCargo',
] as SpecialDieType[])('preserves ordinary %s state and retriggers with the adjusted final award', (effect) => {
  const scores = [0, 3].map((q) => {
    const f = setup('pair', q);
    f.human.dice = [[[effect, 1]], [['doubleTime', 2]]];
    f.baseAP.human = 2;
    f.zone = '1000000';
    const b = start(f),
      r = play(b, 'pair');
    expect(r.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED')).toHaveLength(1);
    expect(b.ap.earned).toBe(1);
    return human(b);
  });
  const [before, after] = scores;
  expect(after.score).toBe(before.score / 8n || 1n);
  for (const k of [
    'gold',
    'temper',
    'handLevels',
    'consumed',
    'dice',
    'dieRoundState',
    'manualRerollsRemaining',
  ] as const)
    expect(after[k]).toEqual(before[k]);
});
it('keeps exact Kingpin and Bootleg totals beyond safe integers', () => {
  const a = start(setup('extreme', 0)),
    b = start(setup('extreme', 5));
  play(a, 'sixKind');
  play(b, 'sixKind');
  expect(human(b).score).toBeGreaterThan(BigInt(Number.MAX_SAFE_INTEGER));
  expect(human(b).score).toBe(human(a).score / 32n);
});
it('keeps Flurry spent through Refreshment, Playbook and Whistle', () => {
  const f = setup('pair', 5);
  f.items = ['playbook', 'whistle', 'refreshment'];
  f.zone = '1000000';
  const b = start(f);
  act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
  act(b, { type: 'ACTIVATE_ITEM', itemId: 2 });
  const preview = b.preview('human', 'pair', [0, 1]);
  play(b, 'pair');
  expect(human(b).score).toBe(preview.score);
  expect(human(b).handLevels.pair).toBeGreaterThanOrEqual(4);
  act(b, { type: 'ACTIVATE_ITEM', itemId: 3 });
  expect(human(b).consumed).toEqual([]);
  expect(play(b, 'pair').flurry).toBeUndefined();
  expect(b.ap.earned).toBe(1);
});
it('preserves Cherry Bomb, Burn It Down and escape settlement', () => {
  const f = fixtureSettings('Free Play chain');
  f.upgrades = { quicken: 4, flurry: true };
  f.referenceGoal = '11';
  f.human.score = '40';
  f.items.push('escapeRope');
  const b = start(f);
  act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
  expect(human(b).score).toBe(45n);
  act(b, { type: 'ACTIVATE_BURN_IT_DOWN' });
  expect(human(b).chargeXMult).toBeGreaterThan(1);
  expect(b.ap.earned).toBe(0);
  act(b, { type: 'ACTIVATE_ITEM', itemId: 3 });
  expect(b.result?.reason).toBe('escape');
});

it('refunds the last recovery AP even after a nonqualifying first Hand', () => {
  const f = setup('rescue');
  f.zone = '60';
  f.opponent.score = '59';
  const b = start(f);
  expect(play(b, 'chance').flurry).toBeUndefined();
  expect(play(b, 'sixes').flurry).toBeUndefined();
  expect(b.ap.remaining).toBe(1);
  expect(play(b, 'ones').flurry).toBe(true);
  expect(b.required).toBeGreaterThan(0n);
  expect(b.ap.remaining).toBe(1);
  expect(b.result).toBeNull();
  play(b, 'chance');
  expect(b.active).toBe('opponent');
  expect(b.result).toBeNull();
});
it('does not strand an exhausted participant with a refunded AP', () => {
  const f = setup('boundary', 5);
  f.zone = '100';
  f.human.hands = ['sixes', 'ones'];
  f.human.rerolls = 0;
  const b = start(f);
  expect(play(b, 'sixes').flurry).toBe(true);
  expect(b.status('human').stage).toBe('finished');
  expect(b.active).toBe('opponent');
});
it('replays manual scoring with a separately resolved automatic roll chain', () => {
  const f = setup('pair', 2);
  f.zone = '61';
  f.human.dice = [[['liveCargo', 1]], [['basic', 1]]];
  const b = start(f);
  const before = restore(b);
  const a = play(b, 'pair'),
    copy = play(before, 'pair');
  expect(a.flurry).toBe(true);
  expect(a.events).toEqual(copy.events);
  expect(restore(b).serialize()).toEqual(b.serialize());
});

it.each([100, 101])('qualifies just the manual Hand independently from Jumping Bean at zone %i', (zone) => {
  const f = setup('basic', 1);
  f.seed = 'jump2';
  f.zone = String(zone);
  f.human.dice = [[['jumpingBean', 1]], [['jumpingBean', 1]], [['jumpingBean', 1]]];
  const b = start(f);
  const r = play(b, 'chance');
  expect(r.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED').map((e) => [e.playSource, e.amount])).toEqual([
    ['manual', 10n],
    ['jumpingBean', 1n],
  ]);
  expect(!!r.flurry).toBe(zone === 101);
  expect(human(b).score).toBe(11n);
});
it('applies the reduction after ordinary Flame calculations', () => {
  const run = (q: number) => {
    const f = setup('pair', q);
    f.flames = [{ type: 'sixPack', investment: 50 }];
    const b = start(f);
    const p = b.preview('human', 'pair', [0, 1]);
    play(b, 'pair');
    expect(human(b).score).toBe(p.score);
    return p;
  };
  const a = run(0),
    b = run(1);
  expect(b.xMult).toBe(a.xMult);
  expect(b.score).toBe(a.score / 2n);
});
