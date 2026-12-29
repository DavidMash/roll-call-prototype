import { expect, it } from 'vitest';
import { interestForGoldAtCap, interestStart } from './config';
import { newRun, dispatch, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { grantItem } from './items';
import { infernoRewardEligible } from './infernoRewards';
import { legalHandCombinations } from './selection';
import { collection } from '../components/resolutionLedger';
import { encodePortableJson, decodePortableJson } from './portableJson';
import { snapshotRuleset, rulesRevision, CURRENT_RULES_REVISION } from './rulesRevision';
import type { GameState } from './types';

function restore(s: GameState) {
  return normalizeGameState(
    decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState,
  );
}

it.each([31, 32, 33, 34] as const)('claims and replays both rewards at revision %i', (revision) => {
  expect(CURRENT_RULES_REVISION).toBe(23);
  expect(rulesRevision(snapshotRuleset(revision))).toBe(revision);
  let s = newRun('interest', undefined, { rulesRevision: revision }).state;
  expect(infernoRewardEligible(s, 'higherInterest2')).toBe(false);
  for (const offerId of ['higherInterest', 'higherInterest2'] as const) {
    expect(infernoRewardEligible(s, offerId)).toBe(true);
    s.phase = 'infernoReward';
    s.infernoRewards.pending = {
      screenNumber: ++s.infernoRewards.screenCount,
      offers: [offerId],
      claimedOnScreen: [],
      claimCount: 1,
      recycledOfferIds: [],
      makeRoomOfferId: null,
    };
    const action = { type: 'CHOOSE_INFERNO_REWARD', offerId } as const;
    const out = dispatch(s, action);
    expect(out.error).toBeFalsy();
    expect(dispatch(restore(s), action).ledgerChunk.events).toEqual(out.ledgerChunk.events);
    s = restore(out.state);
    expect(infernoRewardEligible(s, offerId)).toBe(false);
    const first = offerId === 'higherInterest';
    expect(interestStart(s)).toBe(revision >= 33 ? (first ? 3 : 2) : 5);
    const cap = s.infernoRewards.upgrades.interestCap;
    expect(cap).toBe(revision >= 33 ? 10 : first ? 15 : 25);
    expect(interestForGoldAtCap(Number.MAX_SAFE_INTEGER, cap, 2, revision, interestStart(s))).toBe(cap * 2);
  }
});

it.each([5, 3, 2])('reconciles actual receipts for every threshold from %iG', (initial) => {
  const s = newRun('receipts', undefined, { rulesRevision: 33 }).state;
  if (initial <= 3) s.infernoRewards.claimedOfferIds.push('higherInterest');
  if (initial === 2) s.infernoRewards.claimedOfferIds.push('higherInterest2');
  s.target = 1n;
  const dieIds = legalHandCombinations(s, 'chance')[0];
  for (const tax of [1, 2]) {
    s.specialOfferEffects.taxEvasionRounds = s.roundCheckpoint!.board.specialOfferEffects.taxEvasionRounds =
      tax - 1;
    for (let n = 1; n <= 11; n++)
      for (const d of [-1, 0, 1]) {
        s.gold = initial * 2 ** (n - 1) + d;
        const level = Math.min(10, n - Number(d < 0));
        const out = dispatch(s, { type: 'PLAY', hand: 'chance', dieIds });
        expect(out.error).toBeFalsy();
        const p = out.state.lastRoundPayout!;
        expect(p.heldGoldSnapshot).toBe(s.gold);
        expect(p.baseGold).toBe(10);
        expect(p.interestGold).toBe(tax * level);
        expect(out.state.gold).toBe(s.gold + p.totalRoundRewardGold);
        const row = collection(out.state)!.rows.find((x) => x.label === 'Interest')!;
        expect(row.cap).toBe(tax * 10);
        expect(row.detail).toContain('starts at ' + initial + 'G');
        const next = initial * 2 ** level;
        if (level < 10)
          expect(row.detail).toContain('Next Interest at ' + next + 'G (' + (next - s.gold) + 'G more)');
        else expect(row.detail).not.toContain('Next Interest');
      }
  }
});

it.each([33, 34] as const)('rewinds a claim made after the chapter checkpoint at revision %i', (rulesRevision) => {
  const s = newRun('chapter-rewind', undefined, { rulesRevision }).state;
  s.infernoRewards.claimedOfferIds.push('higherInterest');
  grantItem(s, 'timeMachine');
  new Resolver(s).openShop();
  delete s.shop!.arrival;
  expect(interestStart(s)).toBe(3);
  const out = dispatch(restore(s), { type: 'ACTIVATE_ITEM', itemId: s.itemInventory.slots[0]!.id });
  expect(out.error).toBeFalsy();
  expect(interestStart(restore(out.state))).toBe(5);
});
