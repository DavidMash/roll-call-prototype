import { describe, it, expect } from 'vitest';
import { CompetitiveBattle, scorePosition, type BattleAction } from './battle';
import { configuredBattle, fixtureSettings, presets, type Preset } from '../dev/battleFixtures';
import { participantLoadout } from '../dev/participantFixture';
import { hunterScenario } from '../dev/characters/hunterFixtures';
import { battlePlays } from './battleAvailability';
import { currentQuest } from './quests';
import { runtimeFor } from './specialDice';
import { activeFace } from './dice';
import { createInitialState } from './engine';
import { grantItem } from './items';
import type { ItemType, HandId } from './types';

const config = (p: Preset = 'Equal boards') => configuredBattle(fixtureSettings(p));
const lab = (p: Preset) => new CompetitiveBattle(config(p));
const act = (b: CompetitiveBattle, action: BattleAction) => {
  const r = b.submit(b.command(action));
  expect(r.error).toBeUndefined();
  return r.events;
};
const hand = (b: CompetitiveBattle, id: HandId) => {
  const p = battlePlays(b.inspect(b.active).board).find((p) => p.hand === id);
  expect(p).toBeDefined();
  return act(b, p!);
};
function stash(...types: ItemType[]) {
  const s = createInitialState('battle-stock');
  for (const t of types) grantItem(s, t);
  return s.itemInventory;
}
const replay = (b: CompetitiveBattle) => CompetitiveBattle.restore(JSON.parse(JSON.stringify(b.serialize())));
const state = (b: CompetitiveBattle) => ({
  human: b.inspect('human'),
  opponent: b.inspect('opponent'),
  turn: b.turn,
  actor: b.active,
  result: b.result,
  sequence: b.sequence,
  status: [b.status('human'), b.status('opponent')],
});

describe('competitive encounter coordinator', () => {
  it.each(presets)('can initialize and reconstruct %s', (p) => {
    const b = lab(p);
    expect(state(replay(b))).toEqual(state(b));
    expect(b.events.filter((r) => r.action === null).map((r) => r.participantId)).toEqual(['human', 'opponent']);
  });
  it('protects identical local IDs, the starting actor, stale actions and settled faces', () => {
    const c = config();
    c.first = 'opponent';
    c.baseAP = { opponent: 2 };
    const b = new CompetitiveBattle(c),
      before = b.inspect('human'),
      old = b.command({ type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.submit({ ...old, participantId: 'human' }).error).toBeTruthy();
    expect(b.submit({ ...old, encounterId: 'other' }).error).toBeTruthy();
    expect(b.sequence).toBe(0);
    act(b, old.action);
    expect(b.turn).toBe(1);
    expect(b.submit(old).error).toMatch(/stale/);
    expect(b.inspect('human')).toEqual(before);
    hand(b, 'chance');
    expect(b.active).toBe('human');
    const paused = b.inspect('opponent');
    hand(b, 'chance');
    expect(b.active).toBe('opponent');
    expect(b.inspect('opponent')).toEqual(paused);
    expect(b.events.filter((r) => r.action === null)).toHaveLength(2);
    expect(state(replay(b))).toEqual(state(b));
  });
  it('keeps a manual Hand spent across a mandatory capture decision and restore', () => {
    const base = hunterScenario('huntFull').at(-1)!.state;
    const c = config();
    c.round = 7;
    c.human = {
      ...participantLoadout(),
      hands: ['chance'],
      quests: base.quests,
      prey: base.prey,
      items: base.itemInventory,
    };
    const b = new CompetitiveBattle(c);
    hand(b, 'chance');
    expect(b.status('human').stage).toBe('decision');
    expect(b.active).toBe('human');
    const saved = replay(b);
    expect(saved.submit(saved.command({ type: 'PLAY', hand: 'chance', dieIds: [0] })).error).toBeTruthy();
    const q = currentQuest(saved.inspect('human'))!;
    act(saved, { type: 'RESOLVE_PELT', questId: q.id, round: 7, decision: 'sell' });
    expect(saved.active).toBe('opponent');
    expect(saved.turn).toBe(2);
  });
  it('waits for a winning capture and keeps the Pelt proceeds before automatic settlement', () => {
    const base = hunterScenario('huntFull').at(-1)!.state;
    const c = config('Early victory');
    c.round = 7;
    c.opponent.initialScore = 1n;
    c.human = {
      ...participantLoadout(),
      hands: ['chance'],
      quests: base.quests,
      prey: base.prey,
      items: base.itemInventory,
    };
    const b = new CompetitiveBattle(c);
    hand(b, 'chance');
    expect(b.result).toBeNull();
    const saved = replay(b);
    const before = saved.inspect('human').board.gold;
    act(saved, {
      type: 'RESOLVE_PELT',
      questId: currentQuest(saved.inspect('human'))!.id,
      round: 7,
      decision: 'sell',
    });
    expect(saved.result?.outcome).toBe('victory');
    expect(saved.inspect('human').board.gold).toBeGreaterThan(before);
    expect(state(replay(saved))).toEqual(state(saved));
  });
  it('closes an initially tied renewable card before the first play', () => {
    const c = config('Early victory');
    c.opponent.initialScore = 0n;
    c.human.hands = ['chance'];
    const b = new CompetitiveBattle(c);
    expect(b.result).toMatchObject({ outcome: 'victory', reason: 'exhaustion' });
    expect(b.sequence).toBe(0);
    expect(state(replay(b))).toEqual(state(b));
  });
  it('keeps preparation Free Plays and automatic rolls inside their initiating turn', () => {
    const b = lab('Free Play chain'),
      peer = b.inspect('opponent');
    act(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.active).toBe('human');
    expect(b.turn).toBe(1);
    expect(b.events.at(-1)!.history.some((e) => e.kind === 'hand_scored' && e.playSource === 'freePlay')).toBe(
      true,
    );
    hand(b, 'chance');
    expect(b.turn).toBe(2);
    expect(b.inspect('opponent')).toEqual(peer);
  });
  it('awards repeated restricted scorecard cycles to both wallets', () => {
    const c = config();
    const load = { ...participantLoadout([[]], [1]), hands: ['chance' as const] };
    c.human = load;
    c.opponent = load;
    const b = new CompetitiveBattle(c);
    for (let i = 0; i < 8; i++) hand(b, 'chance');
    for (const id of ['human', 'opponent'] as const) {
      expect(b.inspect(id).board.temper).toBe(load.temper + 8);
      expect(b.inspect(id).board.consumed).toEqual([]);
      expect(b.status(id).stage).toBe('play');
    }
    expect(b.result).toBeNull();
  });
  it('settles on overtaking with no post-victory move and compares exact ties', () => {
    const b = lab('Early victory');
    expect(b.result).toBeNull();
    hand(b, 'sixes');
    expect(b.result).toMatchObject({ outcome: 'victory', reason: 'exhaustion' });
    const before = state(b);
    expect(b.submit(b.command({ type: 'PLAY', hand: 'chance', dieIds: [0] })).error).toBeTruthy();
    expect(state(replay(b))).toEqual(before);
    expect(lab('Exact tie').result?.outcome).toBe('victory');
  });
  it('lets a tied opponent play after human exhaustion and settles immediately after it leads', () => {
    const c = config('Early victory');
    [c.human, c.opponent] = [c.opponent, c.human];
    c.human.initialScore = 0n;
    c.human.lives = 1;
    const b = new CompetitiveBattle(c);
    expect(b.active).toBe('opponent');
    expect(b.result).toBeNull();
    hand(b, 'sixes');
    expect(b.result).toMatchObject({ outcome: 'defeat', livesBefore: 1, livesAfter: 0, continuation: 'gameOver' });
    const before = state(b);
    expect(b.submit(b.command({ type: 'DECLINE_RECOVERY' })).error).toBeTruthy();
    expect(state(replay(b))).toEqual(before);
  });
  it('honors encounter-specific defeat cost and outstanding Trial', () => {
    const c = config('Exact tie');
    c.opponent.initialScore = 1n;
    c.defeatLifeCost = 0;
    c.encounter = 'mandatoryTrial';
    expect(new CompetitiveBattle(c).result).toMatchObject({ outcome: 'defeat', outstanding: true, livesAfter: 3 });
  });
  it('consumes one Escape Rope, retains wallet and returns to Camp exactly once', () => {
    const c = config('Escape Rope');
    c.encounter = 'roundReplacement';
    c.human.items = stash('escapeRope', 'escapeRope');
    const b = new CompetitiveBattle(c),
      before = b.inspect('human').board,
      cmd = b.command({ type: 'ACTIVATE_ITEM', itemId: 1 });
    act(b, cmd.action);
    expect(b.result).toMatchObject({
      outcome: 'escape',
      continuation: 'camp',
      outstanding: true,
      livesAfter: before.lives,
    });
    expect(b.submit(cmd).error).toBeTruthy();
    const after = replay(b).inspect('human').board;
    expect(after.itemInventory.slots.filter(Boolean)).toHaveLength(1);
    expect(after.gold).toBe(before.gold);
    expect(after.lastRoundPayout).toBeNull();
    expect(after.shop).toBeNull();
  });
  it('offers optional Refreshment without auto-spending it, and makes declining final', () => {
    const b = lab('Recovery and exhaustion');
    expect(b.status('human').stage).toBe('recovery');
    expect(b.inspect('human').board.itemInventory.slots[0]?.type).toBe('refreshment');
    act(b, b.status('human').recoveries[0]);
    expect(b.turn).toBe(2);
    hand(b, 'sixes');
    const alt = lab('Recovery and exhaustion');
    act(alt, { type: 'DECLINE_RECOVERY' });
    expect(alt.result?.outcome).toBe('defeat');
    expect(alt.inspect('human').board.itemInventory.slots[0]?.type).toBe('refreshment');
  });
  it('distinguishes a useful Emergency Pack from spending rerolls on unattainable faces', () => {
    const c = config('Exact tie');
    c.opponent.initialScore = 10n; // Recovery is meaningful only while behind.
    c.human.items = stash('emergencyPack');
    expect(new CompetitiveBattle(c).status('human').stage).toBe('finished');
    c.human = { ...participantLoadout(), hands: ['ones'], rerolls: 0, items: stash('emergencyPack') };
    for (let n = 0; n < 20; n++) {
      c.seed = 'rescue-' + n;
      const b = new CompetitiveBattle(c);
      if (activeFace(b.inspect('human').board.dice[0]).rank === 1) continue;
      expect(b.status('human').stage).toBe('recovery');
      act(b, b.status('human').recoveries[0]);
      expect(b.status('human').stage).toBe('reroll');
      return;
    }
    throw Error('Expected an unplayable opening.');
  });
  it('finishes an immovable Tank and a Heavy board without enough rolls to release its restraints', () => {
    for (const type of ['tank', 'heavyCargo'] as const) {
      let checked = false;
      const c = config();
      c.human = { ...participantLoadout([[[type, 2]]]), hands: ['chance', 'ones'], rerolls: 1 };
      for (let n = 0; n < 40; n++) {
        c.seed = 'locked-' + n;
        const b = new CompetitiveBattle(c);
        if (type === 'tank') {
          if (activeFace(b.inspect('human').board.dice[0]).rank === 1) continue;
          act(b, { type: 'DEPLOY_TANK', dieId: 0 });
        }
        hand(b, 'chance');
        if (activeFace(b.inspect('human').board.dice[0]).rank === 1) continue;
        expect(b.inspect('human').board.manualRerollsRemaining).toBe(1);
        expect(b.status('human').stage).toBe('finished');
        checked = true;
        break;
      }
      expect(checked).toBe(true);
    }
  });
  it('uses the Reference Goal for direct Score and Charge without ending the battle', () => {
    const c = config('Free Play chain');
    c.referenceGoal = 11n;
    c.human.initialScore = 40n;
    const b = new CompetitiveBattle(c);
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.inspect('human').board.score).toBe(45n);
    act(b, { type: 'ACTIVATE_BURN_IT_DOWN' });
    expect(b.inspect('human').board.score).toBe(0n);
    expect(b.inspect('human').board.chargeXMult).toBeGreaterThan(1);
    expect(b.turn).toBe(1);
    expect(b.result).toBeNull();
    expect(b.inspect('opponent').board.flameSlots.every((f) => !f)).toBe(true);
  });
  it('pays Hot Iron and Jackpot on a strict lead change without ending roll chains', () => {
    const c = config();
    c.baseAP = { human: 2 };
    c.human = {
      ...participantLoadout(
        [
          [
            ['jackpot', 1],
            ['liveCargo', 1],
          ],
        ],
        [1],
      ),
      hands: ['chance'],
      items: stash('hotIron'),
    };
    c.opponent = { ...participantLoadout([[]], [1]), hands: ['chance'] };
    const b = new CompetitiveBattle(c),
      before = b.inspect('human').board;
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    hand(b, 'chance');
    const after = b.inspect('human').board;
    expect(after.temper).toBe(before.temper + 27);
    expect(after.gold).toBe(before.gold + 3);
    expect(
      runtimeFor(
        after.dice[0] as (typeof c.human.inventory.instances)[number],
        after.dieRoundState[0],
        'liveCargo',
      )?.invocationsRemaining,
    ).toBe(2);
    expect(b.result).toBeNull();
  });
  it('refuses opponent Items and keeps a permanent Fragile transformation after closure', () => {
    const c = config();
    c.human = {
      ...participantLoadout(
        [
          [
            ['fragileCargo', 20],
            ['golden', 1],
          ],
        ],
        [1],
      ),
      items: stash('escapeRope'),
    };
    c.opponent.items = stash('cherryBomb');
    const b = new CompetitiveBattle(c);
    hand(b, 'ones');
    expect(b.submit(b.command({ type: 'ACTIVATE_ITEM', itemId: 1 })).error).toMatch(/Opponent/);
    hand(b, 'chance');
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.inspect('human').inventory.instances[0].effects.map((e) => [e.type, e.level])).toEqual(
      expect.arrayContaining([
        ['basic', 20],
        ['golden', 1],
      ]),
    );
  });
  it('binds selections to the acting owner, turn and sequence and restores inspection without a new action', () => {
    const b = lab('Equal boards'),
      s = b.scope('human');
    const ref = { ...s, dieId: 0 };
    expect(b.select(s, 1, 0, [{ ...ref, participantId: 'opponent' }])).toBeTruthy();
    expect(b.select(s, 1, 0, [ref])).toBeNull();
    expect(replay(b).inspect('human').selection.dieIds).toEqual([0]);
    expect(b.sequence).toBe(0);
    hand(b, 'chance');
    expect(b.select(s, 1, 0, [ref])).toBeTruthy();
    expect(b.inspect('opponent').selection.dieIds).toEqual([]);
  });
  it('offers a useful Chameleon invocation but never cosmetic selection as recovery', () => {
    const c = config();
    c.human = { ...participantLoadout([[['chameleon', 1]], []], [1, 2]), hands: ['pair', 'sixes'], rerolls: 0 };
    const b = new CompetitiveBattle(c);
    expect(b.status('human')).toMatchObject({
      stage: 'recovery',
      recoveries: [{ type: 'INVOKE_CHAMELEON', dieId: 0 }],
    });
    act(b, { type: 'INVOKE_CHAMELEON', dieId: 0 });
    hand(b, 'pair');
    expect(b.status('human').stage).toBe('finished');
  });
  it('qualifies virtual-rank Free Plays as a reason to keep a live board', () => {
    const c = config();
    c.human = { ...participantLoadout([[['freePlay', 1]]], [2]), hands: ['ones'], rerolls: 1 };
    const b = new CompetitiveBattle(c);
    expect(b.status('human').stage).toBe('reroll');
    act(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.inspect('human').board.score).toBeGreaterThan(0n);
    expect(b.status('human').stage).toBe('finished');
  });
  it('keeps score beyond the reference from terminating Free Plays and preserves permanent benefits through escape', () => {
    const c = config();
    c.baseAP = { human: 2 };
    c.referenceGoal = 1n;
    c.human = {
      ...participantLoadout(
        [
          [
            ['golden', 1],
            ['blackMarket', 1],
            ['vintage', 1],
          ],
        ],
        [2],
      ),
      items: stash('playbook', 'escapeRope'),
    };
    const b = new CompetitiveBattle(c),
      before = b.inspect('human');
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    hand(b, 'chance');
    hand(b, 'chance');
    act(b, { type: 'ACTIVATE_ITEM', itemId: 2 });
    const end = replay(b).inspect('human');
    expect(end.board.handLevels.chance).toBe(before.board.handLevels.chance + 3);
    expect(end.board.gold).toBeGreaterThan(before.board.gold);
    expect(end.inventory.instances[0].blackMarketAppreciation).toBeGreaterThan(0);
    expect(
      end.inventory.instances[0].effects.find((e) => e.type === 'vintage')!.persistent.vintageAppreciation,
    ).toBeGreaterThan(0);
    expect(end.board.lastRoundPayout).toBeNull();
  });
  it('uses the ordinary healing Item before a later defeat and keeps unused battle buffs out of the outgoing inventory', () => {
    const c = config('Early victory');
    c.human.lives = 1;
    c.human.items = stash('fairyInABottle', 'hotIron', 'escapeRope');
    const b = new CompetitiveBattle(c);
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    expect(b.inspect('human').board.lives).toBe(3);
    act(b, { type: 'ACTIVATE_ITEM', itemId: 2 });
    act(b, { type: 'ACTIVATE_ITEM', itemId: 3 });
    expect(b.inspect('human').board.itemInventory.slots.every((i) => !i)).toBe(true);
  });
  it('rejects malformed terminal commands without charging or closing either board', () => {
    const b = lab('Early victory');
    const invalid = { ...b.command({ type: 'DECLINE_RECOVERY' }), bad: () => false };
    expect(b.submit(invalid).error).toBeTruthy();
    expect(b.turn).toBe(1);
    expect(b.result).toBeNull();
  });
  it.each([
    [0n, 0n, 50],
    [0n, 100n, 0],
    [100n, 0n, 100],
    [150n, 100n, 75],
    [100n, 150n, 25],
    [10000n, 1000n, 100],
    [10n ** 450n, 10n ** 450n, 50],
  ] as const)('projects the End Zone differential', (h, o, p) => expect(scorePosition(h, o, 100n)).toBe(p));
  it('pays Jackpot and Hot Iron once on a preparation Free Play that takes the lead', () => {
    const c = config();
    c.baseAP = { human: 3 };
    c.human = {
      ...participantLoadout(
        [
          [
            ['freePlay', 1],
            ['jackpot', 1],
            ['doubleTime', 2],
          ],
        ],
        [2],
      ),
      items: stash('hotIron'),
    };
    const b = new CompetitiveBattle(c),
      before = b.inspect('human').board;
    act(b, { type: 'ACTIVATE_ITEM', itemId: 1 });
    act(b, { type: 'MANUAL_REROLL', dieIds: [0] });
    expect(b.turn).toBe(1);
    expect(b.inspect('human').board.gold).toBe(before.gold + 3);
    expect(b.inspect('human').board.temper).toBe(before.temper + 25);
    hand(b, 'chance');
    expect(b.inspect('human').board.gold).toBe(before.gold + 3);
  });
  it('Sustainable saves a scorecard use without saving the manual turn', () => {
    const c = config();
    c.human = { ...participantLoadout([[['sustainable', 1]]], [1]), hands: ['ones', 'chance'] };
    const b = new CompetitiveBattle(c);
    hand(b, 'ones');
    expect(b.active).toBe('opponent');
    expect(b.inspect('human').board.consumed).toEqual([]);
    hand(b, 'chance');
    hand(b, 'ones');
    expect(b.inspect('human').board.consumed).toEqual(['ones']);
  });
  it('rejects a stale selection and a physical Die in Storage', () => {
    const c = config();
    c.human.inventory.storage[0] = c.human.inventory.roster.pop()!;
    c.human.inventory.roster.push(null);
    const id = c.human.inventory.storage[0]!,
      b = new CompetitiveBattle(c),
      s = b.scope('human');
    expect(b.select(s, 1, 0, [{ ...s, dieId: id }])).toBeTruthy();
    expect(b.inspect('human').selection.dieIds).toEqual([]);
    expect(b.sequence).toBe(0);
  });
});
