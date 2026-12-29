import { it, expect } from 'vitest';
import { journey, policies } from './journey';
import { mkdirSync, writeFileSync } from 'node:fs';
it('reaches the opening gift', () => {
  const { metrics } = journey('clock-22', 25, 'balanced');

  expect(metrics.gift).toBeGreaterThanOrEqual(0);
});
it.runIf(process.env.CAMP_ECON)(
  'matched purchases',
  () => {
    const rows = [];
    for (const seed of [
      'clock-22',
      'castle-87',
      'castle-44',
      'dispatch-147',
      'roll-1ulvv9w-1gxjgop',
      'route-15',
      'roll-15nqcs5-ffirr4',
      'roll-12yvsd2-12rp4ul',
      'roll-1ch0wml-yoi6c9',
    ])
      for (const policy of policies)
        for (const revision of [24, 25] as const) {
          try {
            const { metrics, run } = journey(seed, revision, policy);
            const { goldEarned, goldSpent, temperEarned, temperSpent } = run.state.stats;
            const first: Record<string, number> = {};
            for (const stop of ['trainer', 'visit', 'dealer', 'chapter', 'opening']) {
              const camp = journey(seed, revision, policy, stop).run.state;
              if (camp.phase !== 'shop' || camp.bust) break;
              if (!availableShopStages(camp).includes('forge')) continue;
              const dice = Object.values(camp.diceInventory.instances);
              for (const [i, a] of dice.entries())
                for (const b of dice.slice(i + 1)) {
                  if (
                    !forgeCompatibilityError(a, b) &&
                    Number(previewForge(a, b, revision).cost) <= camp.temper
                  )
                    first[classifyForge(a, b)] ??= camp.round;
                }
            }
            rows.push({ ...metrics, goldEarned, goldSpent, temperEarned, temperSpent, first });
          } catch (e) {
            console.log(seed, policy, revision, String(e));
          }
        }
    mkdirSync('artifacts/phase-7d2c', { recursive: true });
    writeFileSync('artifacts/phase-7d2c/study.json', JSON.stringify(rows));
    expect(rows.length).toBe(90);
  },
  240000,
);

import { dispatch, validateAction, availableShopStages } from '../../game/engine';
import { MemoryRunRepository } from '../../game/runRepository';
import { grantItem } from '../../game/items';
import type { Action, GameState } from '../../game/types';
function act(s: GameState, a: Action) {
  const r = dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a);
  expect(r.error).toBeFalsy();
  return r.state;
}
it.each(['trainer', 'visit', 'dealer', 'inferno', 'gift', 'invest', 'opening', 'smith', 'full', 'ordinary'])(
  'restores %s',
  async (stop) => {
    const { run, chunks, metrics } = journey(
      'clock-22',
      25,
      ['smith', 'full', 'ordinary'].includes(stop) ? 'right' : 'balanced',
      stop,
    );
    const a = new MemoryRunRepository(),
      b = new MemoryRunRepository();
    await a.commit('normal', run.session, chunks);
    await b.importSnapshot(await a.exportSnapshot('normal'), { replaceExisting: false });
    let s = (await b.load('normal'))!.session.state;
    expect(s.campLevel).toBe(run.state.campLevel);
    expect(s.shop?.arrival).toBe(run.state.shop?.arrival);
    expect(s.phase).not.toBe('lost');
    if (stop === 'smith') expect(metrics.smith).toBe(s.temper);
    if (s.shop?.arrival) {
      const ack = { type: 'ACK_CAMP', visitId: s.shop.visitId! } as const;
      expect(validateAction(s, { type: 'NEXT_ROUND' })).toBeTruthy();
      s = act(s, ack);
      expect(validateAction(s, ack)).toBeTruthy();
    }
    if (stop === 'trainer' || stop === 'visit') {
      expect(availableShopStages(s)).toEqual(['train']);
      expect(s.shop!.offers).toHaveLength(0);
      expect(validateAction(s, { type: 'SET_SHOP_STAGE', stage: 'shop' })).toBeTruthy();
    }
    if (stop === 'dealer' || stop === 'full') {
      expect(s.shop!.stage).toBe(stop === 'dealer' ? 'shop' : 'forge');
      const itemId = grantItem(s, 'timeMachine').id;
      s = act(s, { type: 'ACTIVATE_ITEM', itemId });
      expect(s.campLevel).toBe(stop === 'dealer' ? 0 : 3);
    }
    if (stop === 'gift') expect(validateAction(s, { type: 'SKIP_FLAME_SELECTION' })).toBeTruthy();
    if (stop === 'invest') {
      const amount = s.gold;
      const flameInstanceId = s.infernoVisit!.flameInstanceId!;
      for (const n of [1, 5]) s = act(s, { type: 'STOKE_FLAME', amount: n, flameInstanceId });
      expect(s.gold).toBe(amount - 6);
      s = act(s, { type: 'ADVANCE_INFERNO_VISIT', chapter: 1, stage: 'invest' });
      expect(s.shop!.stage).toBe('flames');
      expect(s.shop!.arrival).toBeUndefined();
    }
    if (stop === 'ordinary') expect(s.round).toBe(10);
  },
);
it('leaves earlier Camp unrestricted', () => {
  const s = journey('clock-22', 24, 'save', 'trainer').run.state;
  expect(s.shop?.arrival).toBeUndefined();
  expect(availableShopStages(s)).toContain('shop');
});

import { dailyChallengeAt, replayDailyActions } from '../../../server/dailyRunVerifier';
import { CAMP_RULESET } from '../../game/rulesRevision';
import { classifyForge, previewForge, forgeCompatibilityError } from '../../game/forge';
it('replays the first three Camps from a trusted Daily configuration', () => {
  const { chunks, run } = journey('clock-22', 25, 'balanced', 'dealer');
  const daily = { ...dailyChallengeAt(Date.now(), CAMP_RULESET), seed: 'clock-22' };
  const replay = replayDailyActions(
    daily,
    chunks.flatMap((c) => (c.action ? [c.action] : [])),
  );
  expect(replay.state.shop).toEqual(run.state.shop);
  expect(replay.state.gold).toBe(run.state.gold);
});
it.each(['fusion', 'forge'])('spends the quoted Temper once on %s', (kind) => {
  let s = journey('clock-22', 25, 'right', 'full').run.state;
  const dice = Object.values(s.diceInventory.instances);
  const [a, b] = dice
    .flatMap((a, i) => dice.slice(i + 1).map((b) => [a, b]))
    .find(([a, b]) => classifyForge(a, b) === kind)!;
  const remaining = s.temper - Number(previewForge(a, b, 25).cost);
  s = act(s, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: a.id });
  s = act(s, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: b.id });
  s = act(s, { type: 'CONFIRM_FORGE' });
  expect(s.temper).toBe(remaining);
  expect(validateAction(s, { type: 'CONFIRM_FORGE' })).toBeTruthy();
});

it('does not allow a stale investment, gift skip or a second Chapter 1 reward', () => {
  const { run } = journey('clock-22', 25, 'balanced', 'gift');
  const s = run.state;
  expect(validateAction(s, { type: 'SKIP_FLAME_SELECTION', infernoActionId: s.nextActionId })).toMatch(
    /first Flame/,
  );
  const choice: Action = {
    type: 'CHOOSE_FLAME',
    offerId: s.flameSelection!.offers[0].id,
    infernoActionId: s.nextActionId,
  };
  const t = act(s, choice);
  expect(validateAction(t, choice)).toBeTruthy();
  const spend: Action = {
    type: 'STOKE_FLAME',
    flameInstanceId: t.infernoVisit!.flameInstanceId!,
    amount: 1,
    infernoActionId: t.nextActionId,
  };
  const u = act(t, spend);
  expect(validateAction(u, spend)).toBeTruthy();
  const v = act(u, { type: 'ADVANCE_INFERNO_VISIT', chapter: 1, stage: 'invest' });
  expect(v.chapterLifecycle[1]).toMatchObject({ infernoCompleted: true, flameRewardConsumed: true });
  expect(v.flameSlots.filter(Boolean)).toHaveLength(1);
  expect(v.shop?.arrival).toBeUndefined();
});
it('keeps inventory actions independent of selling Dice offers and rejects early Forge', () => {
  let s = journey('clock-22', 25, 'balanced', 'trainer').run.state;
  s = act(s, { type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  const id = s.diceInventory.roster[0]!;
  for (const action of [
    { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: id },
    { type: 'CONFIRM_FORGE' },
    { type: 'BUY_DIE', offerId: 1 },
    { type: 'REROLL_OFFERS' },
  ] as Action[])
    expect(validateAction(s, action)).toMatch(/unavailable/);
  const sale = { type: 'SELL_DIE', expectedDieId: id, slot: { area: 'roster', index: 0 } } as const;
  const sold = act(s, sale);
  expect(sold.gold).toBeGreaterThan(s.gold);
  expect(validateAction(sold, sale)).toBeTruthy();
});
