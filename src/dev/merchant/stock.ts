import { merchantRegularPrices as regular, merchantSpecialPrices as special } from '../../game/merchant';
import { INITIAL_ITEM_CAPACITY, ITEMS, itemSellValue } from '../../game/items';
import type { ItemType } from '../../game/types';

export const fixtures = {
  standard: 'Standard visit',
  returning: 'Returning visit',
  familiar: 'Another returning visit',
  poor: 'Insufficient Gold',
  full: 'Full inventory · 35G',
  active: 'All slots active',
  generous: 'Buy all three',
  sold: 'Sold out',
  free: 'Complimentary refresh',
  special: 'Discounted specialty',
  legendary: 'Legendary specialty',
} as const;
export type Fixture = keyof typeof fixtures;
const shipments: readonly (readonly ItemType[])[] = [
  ['batteryPack', 'playbook', 'timeMachine'],
  ['fairyInABottle', 'emergencyPack', 'littleInferno'],
  ['andresHammer', 'whistle', 'taxEvasion'],
  ['growthHormone', 'refreshment', 'cloneMachine'],
];
export const greetings = {
  first: [
    'Ah! A new customer!',
    'A traveler such as yourself should never venture forth unprepared.',
    'Fortunately, I have everything you’ll need!',
  ],
  returning: ['Fancy seeing you here!', 'I’ve just received a fresh shipment.'],
  familiar: ['Ah, there you are!', 'Have a look at what I’ve brought you this time.'],
  favored: ['For one of my favorite customers?', 'I suppose I could make an exception.'],
  specialty: ['I had a feeling you’d appreciate this one.', 'I put it aside especially for you.'],
};
export interface Copy {
  id: number;
  type: ItemType;
  active?: boolean;
}
export interface Offer {
  id: number;
  type: ItemType;
  discount: boolean;
  sold: boolean;
}
export interface Visit {
  fixture: Fixture;
  gold: number;
  slots: (Copy | null)[];
  offers: Offer[];
  refreshes: number;
  purchases: number;
  left: boolean;
}
function stock(fixture: Fixture, refreshes: number): Offer[] {
  return shipments[refreshes % shipments.length].map((type, index) => ({
    id: refreshes * 3 + index,
    type,
    sold: false,
    discount: !refreshes && ((fixture === 'special' && index === 1) || (fixture === 'legendary' && index === 2)),
  }));
}
export function startVisit(fixture: Fixture): Visit {
  const offers = stock(fixture, 0);
  const slots: Visit['slots'] = Array.from({ length: INITIAL_ITEM_CAPACITY }, () => null);
  let gold = fixture === 'poor' ? 3 : fixture === 'full' ? 35 : fixture === 'generous' ? 180 : 85;
  let purchases = 0;
  if (fixture === 'full')
    (['whistle', 'lifeInsurance', 'playbook'] as const).forEach((type, id) => {
      slots[id] = { type, id: id + 1, active: id === 2 };
    });
  if (fixture === 'active')
    (['playbook', 'taxEvasion', 'lifeInsurance'] as const).forEach((type, id) => {
      slots[id] = { type, id: id + 1, active: true };
    });
  if (fixture === 'sold') {
    offers.forEach((offer, index) => {
      offer.sold = true;
      slots[index] = { id: index + 1, type: offer.type };
    });
    purchases = 3;
    gold = 45;
  }
  return { offers, slots, fixture, gold, purchases, refreshes: 0, left: false };
}
export const regularPrice = (offer: Offer) => regular[ITEMS[offer.type].rarity];
export const price = (offer: Offer) => (offer.discount ? special : regular)[ITEMS[offer.type].rarity];
export const proceeds = (copy: Copy) => itemSellValue(ITEMS[copy.type]);
export function refreshPrice(v: Visit) {
  const free = ['free', 'special', 'legendary'].includes(v.fixture);
  return !v.refreshes && free ? 0 : 5 * (v.refreshes + (free ? 0 : 1));
}
export function blocked(v: Visit, offer: Offer) {
  if (v.left || offer.sold) return 'Sold';
  const full = v.slots.every(Boolean);
  const held = v.slots.filter((x): x is Copy => !!x && !x.active);
  if (full && !held.length) return 'Every slot holds an active Item.';
  const credit = full ? Math.max(0, ...held.map(proceeds)) : 0;
  return v.gold + credit < price(offer) ? 'Insufficient Gold' : '';
}
export type Transaction =
  | { type: 'buy'; offerId: number; outgoing?: number }
  | { type: 'sell'; id: number }
  | { type: 'refresh'; generation: number }
  | { type: 'leave' };
export function transact(v: Visit, action: Transaction): Visit {
  if (v.left) return v;
  if (action.type === 'leave') return { ...v, left: true };
  if (action.type === 'refresh') {
    const cost = refreshPrice(v);
    if (action.generation !== v.refreshes || cost > v.gold) return v;
    return { ...v, gold: v.gold - cost, refreshes: v.refreshes + 1, offers: stock(v.fixture, v.refreshes + 1) };
  }
  const slots = [...v.slots];
  if (action.type === 'sell') {
    const i = slots.findIndex((c) => c?.id === action.id && !c.active);
    const copy = slots[i];
    if (!copy) return v;
    slots[i] = null;
    return { ...v, slots, gold: v.gold + proceeds(copy) };
  }
  const offer = v.offers.find((o) => o.id === action.offerId);
  if (!offer || blocked(v, offer)) return v;
  const i =
    action.outgoing === undefined
      ? slots.indexOf(null)
      : slots.findIndex((c) => c !== null && c.id === action.outgoing && !c.active);
  if (i === -1 || (action.outgoing !== undefined && slots.includes(null))) return v;
  const gold = v.gold + (slots[i] ? proceeds(slots[i]!) : 0) - price(offer);
  if (gold < 0) return v;
  slots[i] = { id: 10 + v.purchases, type: offer.type };
  return {
    ...v,
    slots,
    gold,
    purchases: v.purchases + 1,
    offers: v.offers.map((o) => (o === offer ? { ...o, sold: true } : o)),
  };
}
