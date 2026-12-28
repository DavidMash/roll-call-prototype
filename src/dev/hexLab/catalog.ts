import type { SpecialDieType as T } from '../../game/types';
export type Parts = [T, number][];
export const cards: Record<string, { parts: Parts; note: string }> = {
  crown: {
    parts: [
      ['pandora', 3],
      ['diminished', 5],
    ],
    note: 'Only 9 remains. Excellent Chance anchor, but no natural Sixes. Eight curse levels cost 320 Gold in liability.',
  },
  ridge: {
    parts: [
      ['pandora', 1],
      ['diminished', 3],
      ['basic', 2],
    ],
    note: 'Ranks 5–7 average 12 PIPS at Basic II. Less rigid than a fixed Nine, still misses low Hands.',
  },
  echo: {
    parts: [
      ['jealous', 1],
      ['bonus', 2],
    ],
    note: 'At rank 4, two passes of 4 + 8 give 24 PIPS. Must fit every manual Hand.',
  },
  wild: {
    parts: [
      ['jealous', 1],
      ['mirror', 1],
    ],
    note: 'At rank 4, two passes give 8 PIPS. One matching claim can save a formation, then the lock remains.',
  },
  solo: {
    parts: [
      ['jealous', 1],
      ['loneWolf', 1],
    ],
    note: 'A lone 5 gets four passes for 20 PIPS. Group play loses the solo repeat.',
  },
  glass: {
    parts: [
      ['brittle', 2],
      ['bonus', 3],
    ],
    note: 'At rank 4, 4 + 3 × 12 gives 40 PIPS once. A small Hand can waste the burst.',
  },
  siege: {
    parts: [
      ['brittle', 1],
      ['tank', 1],
    ],
    note: 'A deployed 5 gives 5 + 2 × 20 = 45 PIPS. Needs setup before the only hit.',
  },
  kiln: {
    parts: [
      ['greedy', 2],
      ['furnace', 2],
    ],
    note: 'First spend of 2 adds 12 PIPS before scoring. Feeding stops at 5 Gold per Die. Spending can continue.',
  },
  recycle: {
    parts: [
      ['greedy', 1],
      ['golden', 1],
      ['jealous', 1],
    ],
    note: 'From 1 Gold, spend 1 then earn up to 2 on two Scores. Golden I caps at 3 earnings.',
  },
  shell: {
    parts: [
      ['hollow', 2],
      ['bonus', 2],
    ],
    note: 'Any rank gives 8 PIPS. Quarter Forge cost rounded up. Face still qualifies, natural PIPS lost.',
  },
  twins: {
    parts: [
      ['diminished', 5],
      ['conjoined', 1],
    ],
    note: 'Always a 1. One double-count claim can make a Pair. Weak raw PIPS after that.',
  },
  spring: {
    parts: [
      ['pandora', 3],
      ['diminished', 5],
      ['jumpingBean', 1],
    ],
    note: '9 is also the lowest face. Up to three automatic Nines, then the uses run out. Expensive to assemble.',
  },
  magnet: {
    parts: [
      ['pandora', 1],
      ['diminished', 5],
      ['magnetic', 1],
    ],
    note: 'A fixed 7 can pull the next roll to 7 once. Needs a second Pandora Die outside the source roll.',
  },
};
export const signature: Partial<Record<T, string>> = {
  jealous: 'echo',
  brittle: 'glass',
  pandora: 'ridge',
  diminished: 'twins',
  hollow: 'shell',
  greedy: 'kiln',
};
