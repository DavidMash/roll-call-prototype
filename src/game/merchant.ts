import {
  eligibleItemTypes,
  generateItemTypeWithDiagnostics,
  ordinaryItemsForRevision,
  ITEMS,
  itemSellValue,
} from './items';
import { addressedRng, randomIndex } from './rng';
import type { Board, GameState, ItemType } from './types';

export interface MerchantOffer {
  id: number;
  type: ItemType;
  sold: boolean;
  discount: boolean;
}
export interface MerchantVisit {
  chapter: number;
  generation: number;
  paid: number;
  benefits: number;
  purchases: number;
  complete: boolean;
  offers: MerchantOffer[];
  recent: ItemType[][];
  previous: ItemType[];
}
export type MerchantDecision =
  | { kind: 'buy'; offerId: number; outgoing?: number }
  | { kind: 'refresh' }
  | { kind: 'leave' };
export const merchantRegularPrices = { common: 15, uncommon: 30, rare: 45, legendary: 60 };
export const merchantSpecialPrices = { common: 10, uncommon: 20, rare: 30, legendary: 40 };
const revisedPrices = { common: 10, uncommon: 20, rare: 35, legendary: 50 };
export const regularPricesFor = (revision = 1) =>
  revision >= 23 ? revisedPrices : merchantRegularPrices;
export const merchantPrice = (offer: MerchantOffer, revision = 1) => {
  const rarity = ITEMS[offer.type].rarity;
  const regular = regularPricesFor(revision)[rarity];
  if (!offer.discount) return regular;
  return revision >= 23 ? (regular * 4) / 5 : merchantSpecialPrices[rarity];
};
export const merchantRefreshPrice = (v: MerchantVisit) =>
  v.benefits >= 1 && !v.generation ? 0 : 5 * (1 + v.paid);

export function stockMerchant(state: GameState, visit: MerchantVisit) {
  const rng = addressedRng(state.seed, 'merchant-stock', visit.chapter, visit.generation);
  const eligible = eligibleItemTypes(state, true);
  const offers: MerchantOffer[] = [];
  const specialty = !visit.generation && visit.benefits >= 2 ? randomIndex(rng, 3) : -1;
  // Draw the specialty first so an earlier ordinary slot cannot take the only eligible Rare.
  const positions = [0, 1, 2].sort((a, b) => Number(b === specialty) - Number(a === specialty));
  for (const id of positions) {
    let pool = eligible.filter((t) => !offers.some((o) => o.type === t));
    if (id === specialty && visit.benefits >= 3) {
      const premium = pool.filter((t) => ['rare', 'legendary'].includes(ITEMS[t].rarity));
      if (premium.length) pool = premium;
    }
    let cooldown = [...visit.recent];
    let blocked = [...visit.previous, ...cooldown.flat()];
    if (pool.every((t) => blocked.includes(t))) blocked = cooldown.flat();
    while (cooldown.length && pool.every((t) => blocked.includes(t))) {
      cooldown = cooldown.slice(1);
      blocked = cooldown.flat();
    }
    const excluded = eligible.filter((t) => !pool.includes(t) || blocked.includes(t));
    const type = generateItemTypeWithDiagnostics(state, rng, excluded, true).type;
    if (type) offers.push({ id: visit.generation * 3 + id, type, discount: id === specialty, sold: false });
  }
  visit.offers = offers.sort((a, b) => a.id - b.id);
}
export function rememberShelf(v: MerchantVisit) {
  v.previous = v.offers.map((o) => o.type);
  v.recent = [...v.recent, v.offers.filter((o) => o.sold).map((o) => o.type)].slice(-3);
}
export function merchantError(state: Board, decision: MerchantDecision) {
  const v = state.merchant;
  if (!decision || (state.rulesRevision ?? 1) < 14 || state.phase !== 'merchant' || !v || v.complete)
    return 'This visit has ended.';
  if (decision.kind === 'leave') return null;
  if (decision.kind === 'refresh') return state.gold < merchantRefreshPrice(v) ? 'Insufficient Gold.' : null;
  if (decision.kind !== 'buy') return 'Unknown Merchant action.';
  const offer = v.offers.find((o) => o.id === decision.offerId);
  if (!offer || offer.sold) return 'This offer is unavailable.';
  const slots = state.itemInventory.slots;
  const outgoing = slots.find((c) => c && c.id === decision.outgoing);
  if (decision.outgoing !== undefined && (!outgoing || outgoing.state !== 'held' || slots.includes(null)))
    return 'Choose an eligible held Item.';
  if (!outgoing && !slots.includes(null)) return 'Sell an Item to make room.';
  return state.gold + (outgoing ? itemSellValue(ITEMS[outgoing.type]) : 0) < merchantPrice(offer, state.rulesRevision)
    ? 'Insufficient Gold.'
    : null;
}

export function assertMerchant(state: GameState): void {
  const v = state.merchant;
  if (!v) {
    if (state.phase === 'merchant') throw new Error('Missing Merchant inventory.');
    return;
  }
  const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    (state.rulesRevision ?? 1) < 14 ||
    !integer(v.chapter) ||
    v.chapter < 1 ||
    !integer(v.generation) ||
    !integer(v.paid) ||
    v.paid !== v.generation - (v.benefits >= 1 && v.generation > 0 ? 1 : 0) ||
    !Number.isInteger(v.benefits) ||
    v.benefits < -3 ||
    v.benefits > 3 ||
    !integer(v.purchases) ||
    typeof v.complete !== 'boolean' ||
    (state.phase === 'merchant') === v.complete ||
    !Array.isArray(v.offers) ||
    v.offers.length !== 3 ||
    new Set(v.offers.map((o) => o.type)).size !== 3 ||
    !v.offers.every(
      (o, i) =>
        o.id === v.generation * 3 + i &&
        ordinaryItemsForRevision(state.rulesRevision ?? 1).includes(o.type) &&
        typeof o.sold === 'boolean' &&
        typeof o.discount === 'boolean',
    ) ||
    !Array.isArray(v.recent) ||
    v.recent.length > 3 ||
    !v.recent.every((a) => Array.isArray(a)) ||
    !Array.isArray(v.previous)
  )
    throw new Error('Invalid Merchant visit.');
}
