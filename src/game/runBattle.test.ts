import { activeFace } from './dice';
import { unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { it, expect } from 'vitest';
import { integrationFixture, cases } from '../dev/integratedFixtures';
import { enterRunBattle, settleRunBattle } from './runBattle';
import { battlePlays } from './battleAvailability';
import { CompetitiveBattle, type BattleAction } from './battle';
import { currentQuest, questCommand } from './quests';
import { createDieEffect } from './specialDice';
import { dispatch } from './engine';
import { collectedLevels } from './collector';
import { evaluateEngulfmentOffering, ownedEngulfmentAssets } from './engulfment';
import { activeItems, grantItem } from './items';
import { rosterDice } from './inventory';
import { renderRunHistoryV2Event } from './runHistoryV2Renderer';

function send(b: CompetitiveBattle, a: BattleAction) {
  const reply = b.submit(b.command(a));
  if (reply.error) throw Error(reply.error);
}
function finish(b: CompetitiveBattle) {
  for (let i = 0; i < 16 && !b.result; i++) {
    const { board, quests } = b.inspect(b.active);
    const q = quests?.contracts.at(-1);
    if (q?.hunt?.pendingRound) {
      expect(b.active).toBe('human');
      send(b, { type: 'RESOLVE_PELT', questId: q.id, round: q.hunt.pendingRound, decision: 'sell' });
      continue;
    }
    const choices = battlePlays(board);
    send(b, choices.find((a) => a.hand === 'chance') ?? choices[0]);
  }
  expect(b.result).toBeTruthy();
}

for (const name of cases)
  it('integrated ' + name, () => {
    const { run, offer } = integrationFixture(name);
    if (name === 'additional' || name === 'additionalLoss' || name === 'interceptLoss') {
      for (const d of rosterDice(run)) d.effects = [createDieEffect(d.id, 'golden', 1)];
    }
    const camp = structuredClone(run.shop);
    const before = run.round;
    const progression=structuredClone(run.npcProgression);
    const lives = run.lives;
    const b = enterRunBattle(run, offer);
    expect(() => enterRunBattle(run, offer)).toThrow();
    expect(dispatch(run, { type: 'NEXT_ROUND' }).error).toBeTruthy();
    expect(b.inspect('human').board.dice.map((d) => d.id)).toEqual(rosterDice(run).map((d) => d.id));
    expect(b.inspect('opponent').board.itemInventory.slots.every((i) => !i)).toBe(true);
    expect(b.inspect('human').board.gold).toBe(run.gold);
    if (name === 'identity')
      expect(b.inspect('opponent').board.dice[0].id).toBe(b.inspect('human').board.dice[0].id);
    if (name === 'hunter' || name === 'captureLoss')
      expect(b.inspect('human').board.prey?.hand).toBe('chance');
    if (name.endsWith('Escape') || name === 'fairy' || name === 'active') {
      const item = run.itemInventory.slots.find((i) => i?.state === 'held')!;
      send(b, { type: 'ACTIVATE_ITEM', itemId: item.id });
    }
    if (name === 'fragile')
      send(
        b,
        battlePlays(b.inspect('human').board).find((a) =>
          ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'].includes(a.hand),
        )!,
      );
    finish(b);
    const replay = CompetitiveBattle.restore(JSON.parse(JSON.stringify(b.serialize())));
    expect(replay.result).toEqual(b.result);
    expect(() => settleRunBattle(run, b, 'wrong')).toThrow();
    const receipt = settleRunBattle(run, b, b.result!.id);
    expect(run.npcProgression).toEqual(progression);
    expect(() => settleRunBattle(run, b, b.result!.id)).toThrow();
    const lost =
      ['retry', 'terminal', 'badDream', 'caravan', 'fairy'].includes(name) || name.endsWith('Loss');
    expect(receipt.result.outcome).toBe(lost ? 'defeat' : name.endsWith('Escape') ? 'escape' : 'victory');
    const clear = receipt.result.outcome === 'victory' && offer.kind !== 'additional';
    expect(run.lives).toBe(
      (name === 'fairy' ? run.infernoRewards.upgrades.maxLives : lives) - Number(lost && name !== 'badDream'),
    );
    expect(run.participant).toBeUndefined();
    expect(run.roundCheckpoint?.board.participant).toBeUndefined();
    expect(
      run.historyV2.filter((e) => e.kind === 'round_attempt_finished' && e.outcome === 'cleared'),
    ).toHaveLength(Number(clear));
    expect(renderRunHistoryV2Event(run.historyV2.at(-1)!)).toContain(receipt.result.outcome);
    if (clear) {
      expect(run.phase).toBe('roundSummary');
      expect(run.round).toBe(before + 1);
      expect(run.roundSummary!.score).toBe(b.result!.humanScore);
      expect(run.lastRoundPayout!.bossRewardGold > 0).toBe(offer.kind === 'finalTrial');
      expect(run.lastRoundPayout!.interestGold).toBe(['tax', 'active'].includes(name) ? 20 : 10);
      if (name === 'tax')
        expect(activeItems(run, 'taxEvasion')[0]?.active).toMatchObject({ roundsRemaining: 3 });
    } else {
      expect(receipt.payout).toBeNull();
      if (name === 'badDream') {
        expect(run.phase).toBe('shop');
        expect(run.round).toBe(3);
        expect(run.specialOfferEffects.badDreamRounds).toBe(0);
        expect(run.badDreamCheckpoint).toBeNull();
        expect(receipt.result.continuation).toBe('camp');
      } else if (name === 'terminal') expect(run.phase).toBe('lost');
      else if (offer.kind === 'interception' && lost) {
        expect(run.phase).toBe('round');
        expect(run.roundCheckpoint).toBeTruthy();
        expect(run.score).toBe(0n);
      } else {
        expect(run.phase).toBe('shop');
        expect(run.shop?.visitId).toBe(camp?.visitId);
        expect(run.shop?.offers).toEqual(camp?.offers);
        if (offer.kind !== 'finalTrial') expect(() => enterRunBattle(run, offer)).toThrow();
      }
    }
    if (name.endsWith('Escape'))
      expect(run.itemInventory.slots.some((i) => i?.type === 'escapeRope')).toBe(false);
    if (name === 'retry' || name === 'trialEscape') {
      unlockFixtureShop(run);
      const retry = enterRunBattle(run, { ...offer, opponentName: 'Changed' });
      expect(retry.configuration.opponent).toEqual(offer.opponent);
      expect(retry.configuration.id).not.toBe(b.configuration.id);
    }
    const evidence = evaluateEngulfmentOffering(run, ownedEngulfmentAssets(run)).evidenceRounds;
    expect(evidence).toHaveLength(Number(clear));
    if (clear) expect(evidence[0].handCount).toBeGreaterThan(0);
    if (name === 'collector') expect(collectedLevels(run, currentQuest(run)!.collection!.type)).toBe(2);
    if (name === 'appreciation')
      expect(rosterDice(run)[0].effects[0].persistent.vintageAppreciation).toBeGreaterThan(0);
    if (name === 'additional' || name === 'additionalLoss' || name === 'interceptLoss')
      expect(run.gold).toBeGreaterThan(125);
    if (name === 'caravan') expect(currentQuest(run)?.stage).toBe('failed');
    if (name === 'hunter' || name === 'captureLoss')
      expect(currentQuest(run)?.hunt?.captures[receipt.round]).toBe('chance');
    if (name === 'captureLoss') expect(run.prey?.captured).toBe(true);
    if (name === 'fragile')
      expect(rosterDice(run).some((d) => d.effects.some((e) => e.type === 'basic'))).toBe(true);
  });

it('preserves the established Camp and independent receipt across consecutive opportunities', () => {
  const { run, offer } = integrationFixture('additional');
  const tax = grantItem(run, 'taxEvasion');
  const armed = dispatch(run, { type: 'ACTIVATE_ITEM', itemId: tax.id });
  expect(armed.error).toBeFalsy();
  const state = armed.state;
  const ledger = state.historyV2.length;
  for (const kind of ['additional', 'interception'] as const) {
    const b = enterRunBattle(state, { ...offer, kind });
    finish(b);
    settleRunBattle(state, b, b.result!.id);
    expect(activeItems(state, 'taxEvasion')[0].active).toMatchObject({
      roundsRemaining: kind === 'additional' ? 4 : 3,
    });
  }
  expect(state.battleJournal!.receipts).toHaveLength(2);
  expect(state.historyV2.slice(ledger).filter((e) => e.kind === 'round_attempt_started')).toHaveLength(1);
  expect(state.historyV2.filter((e) => e.kind === 'battle_settled')).toHaveLength(2);
  expect(new Set(state.historyV2.map((e) => e.seq)).size).toBe(state.historyV2.length);
});

it('rejects another run with the same seed and accepts a serialized active command stream', () => {
  const { run, offer } = integrationFixture('trial');
  const other = integrationFixture('trial').run;
  const original = enterRunBattle(run, offer);
  enterRunBattle(other, offer);
  const replay = CompetitiveBattle.restore(JSON.parse(JSON.stringify(original.serialize())));
  finish(replay);
  expect(() => settleRunBattle(other, replay, replay.result!.id)).toThrow();
  expect(other.gold).toBe(125);
  settleRunBattle(run, replay, replay.result!.id);
  expect(run.roundSummary!.score).toBe(replay.result!.humanScore);
});

it('matches ordinary payout and rolls on a won interception', () => {
  const { run, offer } = integrationFixture('intercept');
  // Ordinary and participant RNG have distinct addresses. Match every physical outcome.
  for (const die of rosterDice(run)) die.faces = die.faces.map(() => structuredClone(die.faces[5]));
  const normal = dispatch(run, { type: 'NEXT_ROUND' });
  expect(normal.error).toBeFalsy();
  const battle = enterRunBattle(run, offer);
  expect(battle.inspect('human').board.dice.map(activeFace)).toEqual(normal.state.dice.map(activeFace));
  const move = battlePlays(battle.inspect('human').board).find((a) => a.hand === 'chance')!;
  const ordinary = dispatch(normal.state, move);
  expect(ordinary.error).toBeFalsy();
  finish(battle);
  settleRunBattle(run, battle, battle.result!.id);
  expect(run.lastRoundPayout).toEqual(ordinary.state.lastRoundPayout);
  expect(run.gold).toBe(ordinary.state.gold);
  expect(run.temper).toBe(ordinary.state.temper);
});

it('passes the conquered Trial through delivery review and the actual Item reward session', () => {
  const { run, offer } = integrationFixture('delivery');
  const battle = enterRunBattle(run, offer);
  finish(battle);
  settleRunBattle(run, battle, battle.result!.id);
  let state = dispatch(run, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
  expect(state.phase).toBe('quest');
  for (const action of ['REVIEW_HANDOVER', 'SETTLE_QUEST'] as const) {
    const next = dispatch(state, questCommand(currentQuest(state)!, action));
    expect(next.error).toBeFalsy();
    state = next.state;
  }
  expect(state.phase).toBe('specialOffer');
  expect(state.quests!.favor.caravan).toBe(1);
  expect(state.battleJournal!.receipts).toHaveLength(1);
  expect(() => settleRunBattle(state, battle, battle.result!.id)).toThrow();
});

it('honors scheduled Merchant at the replacement boundary without another Round', () => {
  const { run, offer } = integrationFixture('intercept');
  run.round = 3;
  run.chapterPlans[1]!.merchantRound = 4;
  const b = enterRunBattle(run, offer);
  finish(b);
  settleRunBattle(run, b, b.result!.id);
  const next = dispatch(run, { type: 'CONTINUE_ROUND_SUMMARY' });
  expect(next.error).toBeFalsy();
  expect(next.state.phase).toBe('merchant');
  expect(next.state.round).toBe(4);
});

it('rolls back trial income and keeps committed Playbook Training on each retry', () => {
  const { run, offer } = integrationFixture('retry');
  const item = grantItem(run, 'playbook');
  for (const die of rosterDice(run)) die.effects = [createDieEffect(die.id, 'golden')];
  for (let i = 0; i < 2; i++) {
    unlockFixtureShop(run);
    const b = enterRunBattle(run, offer);
    if (!i) send(b, { type: 'ACTIVATE_ITEM', itemId: item.id });
    finish(b);
    expect(b.inspect('human').board.gold).toBeGreaterThan(125);
    settleRunBattle(run, b, b.result!.id);
    expect(run.handLevels.chance).toBe(13);
    expect(run.itemInventory.slots.some((s) => s?.id === item.id)).toBe(false);
    expect(run.gold).toBe(125);
    expect(run.lives).toBe(2 - i);
    expect(run.battleJournal!.receipts.at(-1)?.attempt).toBe(i + 1);
  }
});

it('keeps a consumed Rope and earned Gold across interception escape and the real retry checkpoint', () => {
  const { run, offer } = integrationFixture('interceptEscape');
  const item = run.itemInventory.slots.find((s) => s?.type === 'escapeRope')!;
  for (const die of rosterDice(run)) die.effects = [createDieEffect(die.id, 'golden')];
  const b = enterRunBattle(run, { ...offer, baseAP: { human: 2 } });
  send(b, battlePlays(b.inspect('human').board).find((a) => a.hand === 'chance')!);
  send(b, { type: 'ACTIVATE_ITEM', itemId: item.id });
  settleRunBattle(run, b, b.result!.id);
  expect(run.gold).toBe(130);
  const next = dispatch(run, { type: 'NEXT_ROUND' });
  expect(next.error).toBeFalsy();
  expect(next.state.roundCheckpoint!.board.gold).toBe(130);
  expect(next.state.roundCheckpoint!.board.itemInventory.slots.every((s) => !s)).toBe(true);
  expect(evaluateEngulfmentOffering(next.state, []).evidenceRounds).toHaveLength(0);
});
