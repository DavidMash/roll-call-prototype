import { it, expect } from 'vitest';
import { participantFixture, participantLoadout } from '../participantFixture';
import { Duel, defaults } from './model';
import { cards } from './catalog';
import { beginBootlegCopies } from '../../game/contraband';
import { effectOf } from '../../game/specialDice';
import { availableRanks } from '../../game/dice';
it.each([
  ['echo', 24],
  ['glass', 40],
  ['solo', 16],
  ['shell', 8],
  ['kiln', 16],
] as const)('isolates %s on a fixed Four', (key, n) => {
  const f = participantFixture(undefined, participantLoadout([cards[key].parts], [4]));
  const r = f.act('opponent', { type: 'PLAY', hand: 'chance', dieIds: [0] });
  expect(r.error).toBeUndefined();
  expect(r.events.find((e) => e.type === 'DIE_PIPS_RESOLVED')?.amount).toBe(n);
  expect(f.inspect('human').board.gold).toBe(20);
});
it('manual feeding competes with automatic credit but does not prevent the debit', () => {
  const f = participantFixture(undefined, participantLoadout([cards.kiln.parts], [4]));
  expect(f.act('opponent', { type: 'FEED_FURNACE', amount: 4, dieId: 0 }).error).toBeUndefined();
  const r = f.act('opponent', { type: 'PLAY', hand: 'chance', dieIds: [0] });
  expect(r.events.find((e) => e.effectCause === 'greedy_shared_spend')?.amount).toBe(1);
  expect(f.inspect('opponent').board.gold).toBe(14);
});
it('copies the filtered pool right to left without adding permanent liabilities', () => {
  const inv = participantLoadout([[['bootleg', 2]], cards.ridge.parts]).inventory;
  beginBootlegCopies(inv);
  expect(effectOf(inv.instances[0], 'diminished')?.level).toBe(5);
  expect(availableRanks(inv.instances[0])).toEqual([8]);
  expect(inv.instances[0].effects).toHaveLength(1);
});
it('restarts from the initial wallet, rejects repeat settlement and conserves funds', () => {
  const o = { ...defaults, model: 'Greedy', build: 'forged', fund: 'G3' };
  const d = new Duel(o);
  for (let i = 0; i < 80 && !d.b.result; i++) d.step();
  expect(d.returned).toBe(12);
  expect(() => d.step()).toThrow('Finished');
  expect(d.b.inspect('human').board.gold).toBe(20);
  expect(new Duel(o).stolen).toBe(0);
});
