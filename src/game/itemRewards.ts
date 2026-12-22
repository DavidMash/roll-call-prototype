import { eligibleItemTypes, generateItemTypeWithDiagnostics, isOrdinaryItemType } from './items';
import { planSpecialOfferRepetition } from './specialOfferRepetition';
import type { GameState, ItemRewardRequest, ItemRewardScope, RandomSource, SpecialOffer, SpecialOfferSelection } from './types';

export const miniBossItemReward: Readonly<ItemRewardRequest> = {
  source: 'specialOffer', heading: 'SPECIAL OFFER', allowance: 1, continuation: 'openShop',
};

export function validateRewardRequest(request: ItemRewardRequest): void {
  if (!['specialOffer', 'quest'].includes(request.source) || !request.heading?.trim()
    || ![1, 2, 3].includes(request.allowance) || !['openShop', 'resumeShop', 'postRound'].includes(request.continuation)
    || (request.continuation === 'postRound' && request.source !== 'quest'))
    throw new Error('Invalid Item reward configuration.');
}

/** Fail a damaged snapshot before another acquisition can spend one of its selections. */
export function validateSavedItemReward(selection: SpecialOfferSelection, revision: number): void {
  const reward = selection.reward!;
  validateRewardRequest(reward);
  const ids = new Set(selection.offers.map(offer => offer.id));
  const families = new Set(selection.offers.map(offer => offer.type === 'item' ? offer.itemType : null));
  const claims = reward.claimedOfferIds;
  const pending = selection.pendingItemOfferId;
  if (!Number.isSafeInteger(selection.screenOrdinal) || selection.screenOrdinal! < 1
    || selection.offers.length !== 3 || ids.size !== 3 || families.size !== 3
    || selection.offers.some(offer => !Number.isSafeInteger(offer.id) || offer.type !== 'item' || !isOrdinaryItemType(offer.itemType, revision))
    || selection.acquired || selection.chosen || !Array.isArray(claims) || claims.length >= reward.allowance
    || new Set(claims).size !== claims.length || claims.some(id => !ids.has(id))
    || !Number.isSafeInteger(reward.step) || reward.step < claims.length
    || (pending != null && (!ids.has(pending) || claims.includes(pending))))
    throw new Error('Invalid saved Item reward session.');
}

/** Allocation uses the same draw order and offer ID sequence as Phase 1. */
export function generateItemRewardChoices(state: GameState, rng: RandomSource, repetitionProtection = true) {
  const pool = eligibleItemTypes(state, true);
  const repetition = planSpecialOfferRepetition(state, [], pool, 0, 3, repetitionProtection);
  const excluded = pool.filter(type => !repetition.itemCandidates.includes(type));
  let rarityFallbacks = 0;
  const offers = Array.from({ length: 3 }, (): Extract<SpecialOffer, { type: 'item' }> => {
    const draw = generateItemTypeWithDiagnostics(state, rng, excluded, true);
    if (!draw.type) throw new Error('An Item reward requires three eligible families.');
    excluded.push(draw.type);
    if (draw.rarityFallback) rarityFallbacks++;
    return { id: state.nextOfferId++, type: 'item', itemType: draw.type };
  });
  return { offers, repetition, familyFallbacks: 0, rarityFallbacks };
}

export function itemRewardScope(selection: SpecialOfferSelection): ItemRewardScope | undefined {
  return selection.reward ? { ...(selection.reward.rewind && {rewind:selection.reward.rewind}), screenOrdinal: selection.screenOrdinal!, step: selection.reward.step } : undefined;
}

export function remainingItemSelections(selection: SpecialOfferSelection): number {
  const reward = selection.reward;
  return reward ? reward.allowance - reward.claimedOfferIds.length : Number(!selection.acquired);
}

export function rewardSelectionInstruction(selection: SpecialOfferSelection): string {
  const left = remainingItemSelections(selection);
  const partial = !!selection.reward?.claimedOfferIds.length;
  if (left === 1 && !partial) return 'Choose an Item';
  return `Choose ${left}${partial ? ' more' : ''} Item${left === 1 ? '' : 's'}`;
}
