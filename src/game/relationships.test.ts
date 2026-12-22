import { expect, it } from 'vitest';
import { dispatch, newRun, normalizeGameState } from './engine';
import { currentQuest, emptyQuestJournal } from './quests';
import { advanceFixture, fixtureRegistry, questFixture } from '../dev/characters/questFixtures';
import { examples, simulate, variants, adjust } from '../dev/relationshipFixtures';
import {
  advanceProgression,
  initialProgression,
  normalizeProgression,
  openingWorld,
  npcLevel,
  resolveInteraction,
  type World,
} from './npcProgression';
import {
  classify,
  disposition,
  eligibleVariant,
  interactionHistory,
  npcFavor,
  adjustedFavor,
} from './relationships';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { MemoryRunRepository } from './runRepository';
import { makeCampaign, campaignStep } from '../dev/campaign';
import { verifyFixture } from '../../worker/battleVerification';
import { liveMerchantFixture } from '../dev/merchant/liveFixture';
import type { Action } from './types';

const world = (): World => ({ npcProgression: initialProgression() });
function next(w: World, n = 1) {
  w.npcProgression = advanceProgression(w.npcProgression, w.npcProgression.chapter + n, w.quests?.favor);
}
it('preserves the seven integers, with no overflow debt or class leakage', () => {
  expect([-3, -2, -1, 0, 1, 2, 3].map(classify)).toEqual([
    'Adversarial',
    'Hostile',
    'Distrustful',
    'Neutral',
    'Appreciative',
    'Friendly',
    'Devoted',
  ]);
  for (const n of [-4, 4, NaN, 0.5]) expect(() => classify(n)).toThrow();
  for (const sign of [-1, 1]) expect(adjustedFavor(adjustedFavor(0, sign * 50), -sign)).toBe(sign * 2);
  const w = world();
  expect(npcFavor(w, 'Hexer')).toBeUndefined();
  expect(npcFavor(w, 'Enforcer')).toBeUndefined();
  expect(disposition(w, 'Enforcer')).toBe(0);
  expect(eligibleVariant(w, 'Collector', {})).toBeUndefined();
  expect(interactionHistory(w, 'Wanderer')).toBeUndefined();
});
it.each([-1, 1] as const)('allows either disposition at either rate %i', (rate) => {
  for (const favor of [-1, 1] as const) {
    const w = world();
    next(w);
    for (let i = 0; i < 6; i++) adjust(w, 'Wanderer', rate, favor);
    expect(w.npcProgression.characters.Wanderer).toEqual({ quarters: 7, rate: rate > 0 ? 6 : 2 });
    expect(npcFavor(w, 'Wanderer')).toBe(3 * favor);
    adjust(w, 'Wanderer', rate === 1 ? -1 : 1);
    next(w, 10);
    expect(w.npcProgression.characters.Wanderer.quarters).toBe(rate === 1 ? 57 : 37);
    expect(npcFavor(w, 'Wanderer')).toBe(favor * 3);
  }
});
it('changes several owners once and preserves absence and fractional development through rewind', () => {
  const w = world();
  simulate(w, 'Help Wanderer');
  next(w, 10);
  expect(interactionHistory(w, 'Wanderer')).toMatchObject({ first: 1, latest: 1, completed: 1 });
  expect(npcLevel(w, 'Wanderer')).toBe(11);
  const id = { source: 'Undetected delivery', chapter: 11, sequence: 2 } as const;
  expect(resolveInteraction(w, id, examples)).toBe(true);
  expect(npcFavor(w, 'Police')).toBe(0);
  expect(npcFavor(w, 'Cartel')).toBe(1);
  expect(w.npcProgression.characters.Enforcer.rate).toBe(5);
  simulate(w, 'Surrender Contraband');
  expect(disposition(w, 'Enforcer')).toBe(-2);
  expect(npcFavor(w, 'Police')).toBe(1);
  expect(eligibleVariant(w, 'Enforcer', variants)).toBe('confrontation');
  expect(eligibleVariant(w, 'Cartel', variants)).toBe('refusal');
  expect(eligibleVariant(w, 'Cartel', {})).toBeUndefined();
  const before = structuredClone(w);
  expect(resolveInteraction(w, id, examples)).toBe(false);
  expect(w).toEqual(before);
  const start = openingWorld(w);
  expect(npcFavor(start, 'Cartel')).toBe(0);
  expect(interactionHistory(start, 'Cartel')).toBeUndefined();
  expect(start.npcProgression.characters.Enforcer.rate).toBe(4);
  expect(resolveInteraction(start, id, examples)).toBe(true);
  expect(resolveInteraction(start, id, examples)).toBe(false);
  expect(simulate(openingWorld(w), 'Betray Wanderer')).toBe(true);
  expect(w).toEqual(before);
});
it('rejects an unauthorized last target and a duplicate target without partial mutation', () => {
  const w = world(),
    before = structuredClone(w);
  for (const target of ['Enforcer', 'Cartel'] as const) {
    expect(
      resolveInteraction(
        w,
        { source: 'bad', chapter: 1, sequence: 1 },
        {
          bad: {
            actor: 'Hunter',
            outcome: 'failed',
            changes: [
              { target: 'Hunter', growth: 1 },
              { target: 'Cartel', favor: 1 },
              { target, favor: -1 },
            ],
          },
        },
      ),
    ).toBe(false);
    expect(w).toEqual(before);
  }
});
it('round trips the same cross-character receipt through local and portable storage', async () => {
  const r = newRun('relationship-portable');
  const receipt = { chapter: 1, sequence: 1, source: 'Surrender Contraband' } as const;
  expect(resolveInteraction(r.state, receipt, examples)).toBe(true);
  let data = '';
  const store = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(store, r.state)).toBe(true);
  const repo = new MemoryRunRepository(),
    remote = new MemoryRunRepository();
  await repo.commit('normal', r.session, [r.ledgerChunk]);
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  for (const copy of [loadPersistedRun(store, r.state.seed)!, (await remote.load('normal'))!.session.state]) {
    expect(copy.npcProgression).toEqual(r.state.npcProgression);
    expect(npcFavor(copy, 'Police')).toBe(1);
    expect(npcFavor(copy, 'Cartel')).toBe(-3);
    expect(resolveInteraction(copy, receipt, examples)).toBe(false);
  }
});
it('keeps old balances without inventing decisions and rejects malformed memory', () => {
  const s = newRun('old').state;
  s.quests = emptyQuestJournal();
  s.quests.favor = { pilgrim: -2, merchant: 3, collector: -1 };
  Reflect.deleteProperty(s, 'npcProgression');
  const copy = normalizeGameState(s);
  expect(copy.quests).toEqual(s.quests);
  expect(npcFavor(copy, 'Wanderer')).toBe(-2);
  expect(interactionHistory(copy, 'Wanderer')).toBeUndefined();
  copy.npcProgression.memory = { Hunter: { first: 1, latest: 2, meetings: 1 } };
  expect(() => normalizeProgression(copy, 1)).toThrow();
});
it.each(['standard', 'failed'] as const)('projects %s evidence without mutating the Quest or RNG', (f) => {
  let s = questFixture(f).state;
  function act(a: Action) {
    const r = dispatch(s, a, undefined, { questRegistry: fixtureRegistry(f) });
    expect(r.error).toBeFalsy();
    s = r.state;
  }
  act({ type: 'NEXT_CHAPTER' });
  const questId = currentQuest(s)!.id;
  const before = structuredClone(s);
  expect(interactionHistory(s, 'Caravan')).toEqual({ first: 2, latest: 2, meetings: 1 });
  expect(s).toEqual(before);
  act({ type: 'SHOW_QUEST_OFFER', questId });
  expect(npcFavor(s, 'Caravan')).toBe(0);
  act({ type: 'ACCEPT_QUEST', questId });
  s = advanceFixture(s, f, 'settlement').at(-1)!.state;
  act({ type: 'SETTLE_QUEST', questId });
  expect(npcFavor(s, 'Caravan')).toBe(f === 'standard' ? 1 : -1);
  expect(interactionHistory(s, 'Caravan')).toEqual({
    first: 2,
    latest: 2,
    meetings: 1,
    accepted: 1,
    [f === 'standard' ? 'completed' : 'failed']: 1,
  });
  expect(interactionHistory(openingWorld(s), 'Caravan')).toBeUndefined();
  expect(dispatch(s, { type: 'SETTLE_QUEST', questId }).error).toBeTruthy();
});
it('uses only retained Merchant evidence when a legacy shelf is absent', () => {
  const s = liveMerchantFixture(3, 'normal');
  const result = dispatch(s, {
    type: 'MERCHANT',
    chapter: s.merchant!.chapter,
    generation: 0,
    expectedActionId: s.nextActionId,
    decision: { kind: 'buy', offerId: s.merchant!.offers[0].id },
  });
  expect(result.error).toBeFalsy();
  const copy = result.state;
  expect(interactionHistory(copy, 'Merchant')).toMatchObject({ meetings: 1, purchases: 1 });
  delete copy.merchant;
  expect(interactionHistory(copy, 'Merchant')).toMatchObject({ meetings: 1, purchases: 1 });
});
it('uses actual purchase counts once across Merchant shelf replacement', () => {
  const s = liveMerchantFixture(3, 'normal'),
    visit = s.merchant!;
  visit.purchases = 2;
  const p = advanceProgression(s.npcProgression, 2, s.quests?.favor, visit);
  const w = { npcProgression: p, merchant: visit };
  expect(interactionHistory(w, 'Merchant')).toMatchObject({ purchases: 2, meetings: 1 });
  expect(interactionHistory(openingWorld(w), 'Merchant')).toEqual(interactionHistory(w, 'Merchant'));
});
it.each(['review', 'trialRetry'] as const)('replays %s evidence from actual receipts', (name) => {
  let s = makeCampaign(name).state;
  for (let i = 0; i < 200 && s.round < 13; i++) s = campaignStep(s).state;
  const replay = verifyFixture({ name, actions: s.actionJournal }).state;
  const history = interactionHistory(s, 'Hunter');
  expect(history?.confrontations).toBe(s.battleJournal!.receipts.length);
  expect(interactionHistory(replay, 'Hunter')).toEqual(history);
  expect(replay.quests?.favor).toEqual(s.quests?.favor);
});
it('does not create an opening encounter or consume a gameplay draw', () => {
  const a = newRun('unmet').state,
    b = newRun('unmet').state;
  expect(a.quests).toBeUndefined();
  simulate(b, 'Surrender Contraband');
  const action: Action = { type: 'MANUAL_REROLL', dieIds: [a.dice[0].id] };
  const x = dispatch(a, action),
    y = dispatch(b, action);
  expect(x.error || y.error).toBeFalsy();
  expect(y.events).toEqual(x.events);
  expect(y.state.randomState).toEqual(x.state.randomState);
  expect(y.state.rngState).toBe(x.state.rngState);
  expect(y.state.actionJournal).toEqual(x.state.actionJournal);
});
