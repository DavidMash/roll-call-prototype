import { describe, expect, it } from 'vitest';
import { createCollectibleDie } from './dice';
import { cursesPhase2Fixture } from './cursesPhase2Fixtures';
import { quoteDieDisposal } from './dieManagement';
import { dispatch, validateAction } from './engine';
import { forgeCompatibilityError, hollowDiscountLabel, previewForge } from './forge';
import { availableRanks } from './dice';

const fixed = { next: () => .2 };

describe('Phase 2 die management presentation contracts', () => {
  it('quotes positive values as SELL and zero or negative values as REMOVE', () => {
    const positive = cursesPhase2Fixture('positive-cursed');
    const zero = cursesPhase2Fixture('zero-removal');
    const negative = cursesPhase2Fixture('negative-removal');
    expect(quoteDieDisposal(positive.diceInventory.instances[0], positive.gold)).toMatchObject({ kind: 'sell', actionLabel: 'SELL', proceeds: 25 });
    expect(quoteDieDisposal(zero.diceInventory.instances[0], zero.gold)).toMatchObject({ kind: 'remove-free', actionLabel: 'REMOVE', cost: 0 });
    expect(quoteDieDisposal(negative.diceInventory.instances[0], 0)).toMatchObject({ kind: 'remove-paid', actionLabel: 'REMOVE', affordable: false });
  });

  it('keeps positive-value Cursed dice Roster-locked and excludes them as Storage swap targets', () => {
    const state = cursesPhase2Fixture('positive-cursed');
    const storageDie = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[storageDie.id] = storageDie;
    state.diceInventory.storage[0] = storageDie.id;
    expect(validateAction(state, { type: 'MOVE_DIE', source: { area: 'storage', index: 0 }, destination: { area: 'roster', index: 0 },
      expectedSourceDieId: storageDie.id, expectedDestinationDieId: 0 })).toContain('Cursed Die');
  });

  it('commits an affordable paid removal once and rejects the same stale transaction afterward', () => {
    const state = cursesPhase2Fixture('negative-removal');
    const quote = quoteDieDisposal(state.diceInventory.instances[0], state.gold);
    const action = { type: 'SELL_DIE' as const, slot: { area: 'roster' as const, index: 0 }, expectedDieId: 0 };
    const result = dispatch(state, action, fixed);
    expect(result.error).toBeUndefined();
    expect(result.state.gold).toBe(state.gold - quote.cost);
    expect(result.state.diceInventory.instances[0]).toBeUndefined();
    expect(dispatch(result.state, action, fixed).error).toContain('collection changed');
  });

  it('uses the combined Hollow level for actual cost, affordability, and readable high-level labels', () => {
    const state = cursesPhase2Fixture('hollow-forge');
    const preview = previewForge(state.diceInventory.instances[0], state.diceInventory.instances[1]);
    expect(preview.combinedHollowLevel).toBe(5);
    expect(preview.cost).toBe((preview.normalCost + 31n) / 32n);
    expect(hollowDiscountLabel(2)).toBe('75%');
    expect(hollowDiscountLabel(20)).toBe('>99.9%');
  });

  it('projects specialized rank pools and rejects capped-effect loss before preview', () => {
    const specialized = cursesPhase2Fixture('specialized-ranks');
    expect(availableRanks(specialized.diceInventory.instances[0])).toEqual([9]);
    const overCap = cursesPhase2Fixture('over-cap-forge');
    const [a, b] = [overCap.shop!.forgeSelection!.dieAId!, overCap.shop!.forgeSelection!.dieBId!];
    expect(forgeCompatibilityError(overCap.diceInventory.instances[a], overCap.diceInventory.instances[b])).toBe("Pandora's cannot be forged above level 3.");
  });
});
