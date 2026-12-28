import { expect, it } from 'vitest';
import { pocketReview } from './pocketReview';
import { normalizeGameState, dispatch, validateAction } from '../game/engine';
import { Resolver } from '../game/effects';
import { inventoryVisible } from '../game/items';
import type { Action, GameState } from '../game/types';
import { hunterPlay } from './characters/hunterFixtures';

function act(s: GameState, a: Action) {
  const r = dispatch(s, a);
  expect(r.error, a.type).toBeFalsy();
  return normalizeGameState(r.state);
}
it.each(['merchant', 'replacement', 'full', 'ally', 'early', 'pelt'])('loads %s', (mode) => {
  const s = normalizeGameState(pocketReview(mode));
  expect(inventoryVisible(s)).toBe(!['merchant', 'pelt'].includes(mode));
  if (mode === 'pelt') expect(act(s, hunterPlay(s)!).itemInventory.discovered).toBe(true);
});
it('retains one purchase after a bust without replaying a finished road', () => {
  let s = pocketReview('merchant');
  const command = (s: GameState, decision: import('../game/merchant').MerchantDecision) => ({
    type: 'MERCHANT' as const,
    chapter: s.merchant!.chapter,
    generation: s.merchant!.generation,
    expectedActionId: s.nextActionId,
    decision,
  });
  const purchase = command(s, { kind: 'buy', offerId: 0 });
  s = act(s, purchase);
  expect(validateAction(s, purchase)).toBeTruthy();
  s = act(s, command(s, { kind: 'leave' }));
  s = act(s, { type: 'NEXT_ROUND' });
  new Resolver(s).retreat();
  s = normalizeGameState(s);
  expect(s.shop?.road).toBeUndefined();
  expect(s.itemInventory.discovered).toBe(true);
  expect(s.itemInventory.slots.filter(Boolean)).toHaveLength(1);
  expect(act(s, { type: 'RETRY_ROUND' }).phase).toBe('round');
});
