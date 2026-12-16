import { describe, expect, it } from 'vitest';
import { blocked, price, refreshPrice, startVisit, transact } from './stock';

describe('isolated Merchant fixture transactions', () => {
  it('buys all stock once at catalog prices and preserves three physical copies', () => {
    let visit = startVisit('generous');
    expect(visit.offers.map(price)).toEqual([30, 45, 60]);
    for (const offer of visit.offers) {
      const action = { type: 'buy', offerId: offer.id } as const;
      visit = transact(visit, action);
      expect(transact(visit, action)).toBe(visit);
    }
    expect(visit.gold).toBe(45);
    expect(visit.slots.map((i) => i?.type)).toEqual(['batteryPack', 'playbook', 'timeMachine']);
    expect(visit.slots.some((i) => i?.active)).toBe(false);
  });
  it('uses sale credit atomically, preserves active copies and rejects stale commands', () => {
    const visit = startVisit('full');
    const offer = visit.offers[1];
    expect(blocked(visit, offer)).toBe('');
    expect(transact(visit, { type: 'buy', offerId: offer.id, outgoing: 3 })).toBe(visit);
    const next = transact(visit, { type: 'buy', offerId: offer.id, outgoing: 1 });
    expect(next.gold).toBe(0);
    expect(next.slots[0]?.type).toBe('playbook');
    expect(next.slots[2]).toEqual(visit.slots[2]);
    expect(visit.gold).toBe(35);
    const sold = transact(next, { type: 'sell', id: next.slots[0]!.id });
    expect(sold.gold).toBe(15);
    expect(transact(sold, { type: 'sell', id: next.slots[0]!.id })).toBe(sold);
  });
  it('guards an all-active inventory and an unaffordable purchase or refresh', () => {
    const active = startVisit('active'),
      poor = startVisit('poor');
    expect(blocked(active, active.offers[0])).toContain('active');
    expect(transact(active, { type: 'sell', id: 1 })).toBe(active);
    expect(transact(poor, { type: 'buy', offerId: 0 })).toBe(poor);
    expect(transact(poor, { type: 'refresh', generation: 0 })).toBe(poor);
  });
  it.each(['standard', 'free', 'special', 'legendary'] as const)(
    'prices and replaces the complete %s shelf',
    (fixture) => {
      const start = startVisit(fixture);
      const discount = start.offers.find((o) => o.discount);
      expect(discount && price(discount)).toBe(
        fixture === 'legendary' ? 40 : fixture === 'special' ? 30 : undefined,
      );
      let v = transact(start, { type: 'buy', offerId: 0 });
      for (let i = 0; i < 3; i++) {
        const cost = i === 0 && fixture !== 'standard' ? 0 : 5 * (i + (fixture === 'standard' ? 1 : 0));
        expect(refreshPrice(v)).toBe(cost);
        const next = transact(v, { type: 'refresh', generation: i });
        expect(next.gold).toBe(v.gold - cost);
        expect(next.slots).toEqual(v.slots);
        expect(next.offers.every((o) => !o.discount && !o.sold)).toBe(true);
        expect(transact(next, { type: 'buy', offerId: v.offers[0].id })).toBe(next);
        v = next;
      }
      const closed = transact(v, { type: 'leave' });
      expect(transact(closed, { type: 'refresh', generation: 3 })).toBe(closed);
    },
  );
});
