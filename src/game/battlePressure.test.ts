import { describe, it, expect } from 'vitest';
import { CompetitiveBattle, actionCost, scorePosition, recoveryNeeded, type BattleAction } from './battle';
import { fixtureSettings, configuredBattle, type Preset } from '../dev/battleFixtures';
import { planNpc } from './npcController';
import { observeBattle } from './npcObservation';
import { battlePlays } from './battleAvailability';
import { activeFace } from './dice';
const setup = (name: Preset) => configuredBattle(fixtureSettings(name));
const lab = (name: Preset) => new CompetitiveBattle(setup(name));
function commit(b: CompetitiveBattle, a: BattleAction) {
  const cmd = b.command(a);
  expect(b.submit(cmd).error).toBeUndefined();
  const after = b.serialize();
  expect(b.submit(cmd).error).toBeTruthy();
  expect(b.serialize()).toEqual(after);
}
function play(b: CompetitiveBattle, hand = 'chance') {
  commit(b, battlePlays(b.inspect(b.active).board).find((p) => p.hand === hand)!);
}
const npc = (b: CompetitiveBattle) => planNpc(observeBattle(b), { profile: 'Police', tier: 2 }).action;
describe('competitive AP and pressure', () => {
  it.each([1, 2, 3, 4, 5, 6, 9])('initializes %i AP once under Adrenaline', (base) => {
    const c = setup('Counterattack');
    c.baseAP = { opponent: base };
    c.grants = { 1: 1 };
    const b = new CompetitiveBattle(c);
    expect(b.ap.remaining).toBe(1);
    const peer = b.inspect('opponent');
    play(b);
    expect(b.inspect('opponent')).toEqual(peer);
    expect(b.ap).toMatchObject({ starting: base * 2, multiplier: 2, spent: 0 });
    play(b);
    expect(b.required).toBe(0n);
    expect(b.ap).toMatchObject({ remaining: base * 2, earned: 1, spent: 1 });
    expect(b.bonusAPRemaining).toBe(1);
    const restored = CompetitiveBattle.restore(b.serialize());
    expect(restored.bonusAPRemaining).toBe(1);
    expect(restored.ap).toEqual(b.ap);
    play(restored, 'sixes');
    expect(restored.active).toBe('human');
    expect(restored.bonusAPRemaining).toBe(0);
    expect(restored.ap.remaining).toBe(2);
  });
  it('waits through a threshold crossing and a mid-action grant', () => {
    const c = setup('Counterattack');
    c.grants = { 0: 1 };
    const b = new CompetitiveBattle(c);
    play(b);
    expect(b.active).toBe('human');
    expect(b.lastStand).toBe(false);
    play(b, 'sixes');
    expect(b.required).toBe(7n);
    expect(b.ap.earned).toBe(0);
  });
  it('never charges previews, invalid plays, selections or canceled Item targeting', () => {
    const b = lab('Item turn');
    const before = b.serialize();
    b.preview('human', 'chance', [0, 1, 2, 3, 4]);
    expect(b.error(b.command({ type: 'ACTIVATE_ITEM', itemId: 1 }))).toBeNull();
    expect(b.submit(b.command({ type: 'ACTIVATE_ITEM', itemId: 777 })).error).toBeTruthy();
    expect(b.serialize()).toEqual(before);
    expect(b.ap.remaining).toBe(2);
    commit(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.ap.remaining).toBe(1);
    commit(b, { type: 'ACTIVATE_ITEM', itemId: 2 });
    expect(b.active).toBe('opponent');
    expect(b.ap.remaining).toBe(1);
  });
  it('charges a logical Manual Reroll once even for Lightning Strike', () => {
    expect(actionCost({ type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: [] })).toBe(1);
    expect(actionCost({ type: 'ACTIVATE_DARE_DEVIL' })).toBe(0);
    expect(actionCost({ type: 'FEED_FURNACE', amount: 1, dieId: 0 })).toBe(0);
  });
  it('one AP releases two restraints without changing faces', () => {
    const b = lab('Group reroll'),
      before = b.inspect('opponent').board;
    const action = npc(b);
    expect(action).toMatchObject({ type: 'MANUAL_REROLL', dieIds: [0, 1] });
    commit(b, action);
    const after = b.inspect('opponent').board;
    expect(after.manualRerollsRemaining).toBe(before.manualRerollsRemaining - 2);
    expect(after.dice.map(activeFace)).toEqual(before.dice.map(activeFace));
    expect(b.ap.remaining).toBe(1);
  });
  it('keeps the two Fives during a simultaneous three-target reroll', () => {
    const b = lab('Keep Fives'),
      d = planNpc(observeBattle(b), { profile: 'Enforcer', tier: 3 });
    expect(d).toMatchObject({ apBefore: 2, apCost: 1, rerollCost: 3 });
    expect(d.groupForecasts).toContainEqual(expect.objectContaining({ dieIds: [0, 1, 3], resourceCost: 3 }));
    expect(d.retained).toEqual([2, 4]);
    expect(d.action).toMatchObject({ type: 'MANUAL_REROLL', dieIds: [0, 1, 3] });
    commit(b, d.action);
    expect(b.ap.remaining).toBe(1);
    expect(b.inspect('opponent').board.manualRerollsRemaining).toBe(0);
  });
  it('recovers on the final action after a Clockwork reroll', () => {
    const b = lab('Last reroll');
    play(b);
    expect(npc(b).type).toBe('MANUAL_REROLL');
    commit(b, npc(b));
    expect(b.required).toBe(1n);
    expect(b.ap.remaining).toBe(1);
    expect(npc(b).type).toBe('PLAY');
    commit(b, npc(b));
    expect(b.active).toBe('human');
    expect(b.difference).toBe(0n);
    expect(b.lastStand).toBe(false);
    expect(b.inspect('opponent').board.manualRerollsRemaining).toBe(0);
  });
  it.each(['Two Hands', 'Exact boundary'] as const)('evaluates strict recovery on exhaustion for %s', (name) => {
    const b = lab(name);
    play(b);
    commit(b, npc(b));
    expect(b.required).toBe(name === 'Two Hands' ? 3n : 4n);
    commit(b, npc(b));
    if (name === 'Two Hands') expect(b.result).toMatchObject({ outcome: 'victory', reason: 'exhaustion' });
    else expect(b.result).toMatchObject({ outcome: 'victory', reason: 'knockout', livesAfter: 3 });
  });
  it('alternates threats without repeated Adrenaline or a turn cap', () => {
    // The escape option keeps this chain genuinely open for as many replies as desired.
    const f = fixtureSettings('Alternating');
    f.items = ['escapeRope'];
    const b = new CompetitiveBattle(configuredBattle(f));
    play(b);
    for (let i = 0; i < 8; i++) {
      expect(b.lastStand).toBe(true);
      expect(b.required).toBe(1n);
      expect(b.ap.remaining).toBe(2);
      play(b, battlePlays(b.inspect(b.active).board)[0].hand);
      expect(b.required).toBe(0n);
      play(b, battlePlays(b.inspect(b.active).board)[0].hand);
      expect(b.turn).toBe(i + 3);
    }
    play(b, battlePlays(b.inspect(b.active).board)[0].hand);
    play(b, battlePlays(b.inspect(b.active).board)[0].hand);
    commit(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.result?.outcome).toBe('escape');
  });
  it('allows Escape during human Last Stand without charging a Life', () => {
    const b = lab('Escape pressure');
    play(b);
    commit(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.ap.spent).toBe(1);
    expect(b.result).toMatchObject({ outcome: 'escape', livesAfter: 3, continuation: 'camp' });
  });
  it('settles a human knockout once', () => {
    const c = setup('Exact boundary');
    c.first = 'opponent';
    const { human, opponent } = c;
    c.opponent = human;
    c.human = { ...human, ...opponent };
    const b = new CompetitiveBattle(c);
    play(b);
    play(b);
    play(b, 'threes');
    expect(b.result).toMatchObject({ outcome: 'defeat', reason: 'knockout', livesAfter: 2 });
    expect(CompetitiveBattle.restore(b.serialize()).result).toEqual(b.result);
  });
  it('preserves unclamped hundreds of digits', () => {
    const h = 10n ** 460n;
    expect(scorePosition(h + 2500n, h, 10000n)).toBe(62.5);
    expect(scorePosition(h, 0n, 100n)).toBe(100);
    expect(recoveryNeeded(-h, 100n)).toBe(h - 99n);
    expect(recoveryNeeded(-15000n, 10000n)).toBe(5001n);
  });
  it('banks a playable Hand on the final AP even when a Magic reroll could improve the next face', () => {
    const f = fixtureSettings('Exact boundary');
    f.human.score = '1000';
    f.opponent.dice = [[['magic', 1]]];
    f.opponent.rerolls = 2;
    const b = new CompetitiveBattle(configuredBattle(f));
    play(b);
    commit(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.required).toBeGreaterThan(0n);
    expect(b.ap.remaining).toBe(1);
    expect(npc(b).type).toBe('PLAY');
  });
  it('keeps automatic scoring and retriggers inside a paid action, then resets AP independently', () => {
    const f = fixtureSettings('Free Play chain');
    f.zone = '1';
    const b = new CompetitiveBattle(configuredBattle(f));
    commit(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.ap.remaining).toBe(1);
    expect(b.difference).toBeGreaterThan(0n);
    expect(b.lastStand).toBe(false);
    play(b);
    expect(b.lastStand).toBe(true);
    expect(b.required).toBe(b.difference);
  });
  it('continues to charge one AP on fully Flywheel-covered rerolls', () => {
    const f = fixtureSettings('Equal boards');
    f.human.dice = [[['flywheel', 1]]];
    f.baseAP.human = 2;
    const b = new CompetitiveBattle(configuredBattle(f));
    commit(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.ap.remaining).toBe(1);
    expect(b.inspect('human').board.manualRerollsRemaining).toBe(3);
    commit(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.active).toBe('opponent');
  });
  it('prevents invalid budgets', () => {
    for (const n of [-1, 0, 0.5, Infinity])
      expect(() => new CompetitiveBattle({ ...setup('Equal boards'), baseAP: { human: n } })).toThrow();
    expect(() => new CompetitiveBattle({ ...setup('Equal boards'), endZone: 0n })).toThrow();
  });
});
