import { addressedRng, randomIndex } from './rng';
import { HANDS } from './hands';
import type { HandId, SpecialDieType } from './types';
import type { Character } from './characters';

export const milestones = [1, 3, 5, 10, 15, 20, 30] as const;
export const strategies = ['Beginner', 'Soldier', 'Rogue', 'Heavy Hitter'] as const;
export type Strategy = (typeof strategies)[number];
export const personalities = {
  cautious: { risk: 10, reserve: 28 },
  disciplined: { risk: 16, reserve: 32 },
  agile: { risk: 24, reserve: 18 },
  bold: { risk: 40, reserve: 12 },
};
export type Personality = keyof typeof personalities;
export type Tier = 1 | 2 | 3;
type Effect = [SpecialDieType, number];
type Gear = Effect[][];
type Stage = [dice: Gear, rerolls: number, tier: Tier, preferredLevel: number];
interface Definition {
  portrait: Character;
  strategy: Strategy;
  personality: Personality;
  ap: number;
  hands: HandId[];
  preferred: HandId[];
  support?: { slot: number; from: number; pool: SpecialDieType[] };
  stages: Stage[];
  forge: SpecialDieType[];
  forgeSlot: number;
}
const ranks: HandId[] = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
const basic = (level = 1): Effect[] => [['basic', level]];
const w = (level = 1): Effect[] => [['weighted', level]];
const clock = (level = 1): Effect[] => [['clockwork', level]];
const tank = (level = 1): Effect[] => [['tank', level]];
const copies = (n: number): Gear => Array.from({ length: n }, () => [['bootleg', 1]]);
const precision = (m: number, c: number, k: number, v: number): Gear => [
  [['magic', m]],
  [['chameleon', c]],
  clock(k),
  w(v),
];
const kinds: HandId[] = ['threeKind', 'fourKind', 'fiveKind'];
export const combatProfiles = {
  Wanderer: {
    support: { slot: 2, from: 15, pool: ['weighted', 'clockwork'] },
    portrait: 'pilgrim',
    strategy: 'Beginner',
    personality: 'cautious',
    ap: 1,
    hands: [...ranks, 'pair', 'threeKind'],
    preferred: ranks,
    forge: ['weighted', 'flywheel'],
    forgeSlot: 0,
    stages: [
      [[basic()], 2, 1, 1],
      [[basic(2)], 2, 1, 1],
      [[basic(2), basic()], 2, 1, 2],
      [[basic(2), basic(2)], 3, 1, 3],
      [[basic(3), basic(2), w()], 3, 2, 4],
      [[basic(3), basic(3), w()], 4, 2, 6],
      [[basic(4), basic(3), w(2), clock()], 4, 3, 9],
    ],
  },
  Police: {
    portrait: 'police',
    strategy: 'Soldier',
    personality: 'disciplined',
    ap: 1,
    hands: [...ranks, 'pair', 'threeKind', 'fourKind', 'fullHouse'],
    preferred: ['fours', 'fives', 'sixes', 'threeKind', 'fourKind', 'fullHouse'],
    forge: ['magic', 'flywheel', 'chameleon'],
    forgeSlot: 3,
    stages: [
      [[basic(), basic(), basic()], 2, 2, 1],
      [[w(), basic(), basic()], 3, 2, 2],
      [[w(), w(), clock(), basic()], 3, 2, 3],
      [[w(2), w(2), clock(), basic(2), basic(2)], 4, 2, 5],
      [[w(3), w(2), clock(2), basic(3), basic(2)], 5, 2, 7],
      [[w(3), w(3), clock(2), basic(3), basic(3)], 6, 3, 10],
      [[w(4), w(4), clock(3), basic(4), basic(4)], 7, 3, 14],
    ],
  },
  Hunter: {
    portrait: 'hunter',
    strategy: 'Rogue',
    personality: 'agile',
    ap: 2,
    hands: [...ranks, 'pair', 'threeKind', 'smallStraight'],
    preferred: ranks,
    forge: ['flywheel', 'basic', 'weighted'],
    forgeSlot: 1,
    stages: [
      [precision(1, 1, 1, 1), 3, 2, 2],
      [precision(1, 1, 1, 1), 4, 2, 4],
      [precision(1, 1, 2, 1), 4, 3, 6],
      [precision(1, 1, 2, 1), 5, 3, 10],
      [precision(2, 2, 2, 1), 5, 3, 14],
      [precision(2, 2, 3, 2), 6, 3, 18],
      [precision(3, 3, 3, 3), 7, 3, 24],
    ],
  },
  Enforcer: {
    portrait: 'enforcer',
    strategy: 'Heavy Hitter',
    personality: 'bold',
    ap: 1,
    hands: kinds,
    preferred: kinds,
    forge: ['weighted', 'basic'],
    forgeSlot: 0,
    stages: [
      [[basic(), basic(), basic(), basic(), tank()], 6, 3, 1],
      [[basic(), basic(), w(), ...copies(1), tank()], 7, 3, 1],
      [[w(), w(), ...copies(2), tank()], 8, 3, 2],
      [[...copies(4), tank()], 10, 3, 3],
      [[...copies(4), tank(2)], 11, 3, 4],
      [[...copies(4), tank(2)], 12, 3, 5],
      [[...copies(4), tank(3)], 14, 3, 7],
    ],
  },
} satisfies Record<string, Definition>;
export type Profile = keyof typeof combatProfiles;
export interface CombatSettings {
  character: Profile;
  level: number;
  seed: string;
  strategy: Strategy;
  personality: Personality;
  tier: Tier;
}
export function generateCombat(character: Profile, level: number, seed: string) {
  if (!Number.isSafeInteger(level) || level < 1) throw Error('Choose a positive NPC level.');
  const def: Definition = combatProfiles[character];
  const index = milestones.filter((x) => x <= level).length - 1;
  const [base, rerolls, tier, trainingLevel] = def.stages[index];
  const dice = structuredClone(base);
  const choose = (key: string, n: number) =>
    randomIndex(addressedRng(seed, 'battle.equipment', character, level, key), n);
  if (level >= 20) dice[def.forgeSlot].push([def.forge[choose('forge', def.forge.length)], level >= 30 ? 2 : 1]);
  if (def.support && level >= def.support.from) {
    const { slot, pool } = def.support;
    dice[slot] = [[pool[choose('utility', pool.length)], dice[slot][0][1]]];
  }
  const hands = def.hands.filter((h) => (HANDS[h].size ?? 1) <= dice.length);
  const focus = def.preferred.filter((h) => hands.includes(h));
  const specialist = level >= 3 ? focus[choose('training', focus.length)] : undefined;
  const training = Object.fromEntries(
    hands.map((h) => [
      h,
      (focus.includes(h) ? trainingLevel : Math.ceil(trainingLevel / 4)) + Number(h === specialist),
    ]),
  );
  const combat: CombatSettings = {
    character,
    level,
    seed,
    tier,
    strategy: def.strategy,
    personality: def.personality,
  };
  const generated = { combat, dice, hands, training, rerolls, ap: def.ap };
  validateCombat(generated);
  return generated;
}
// A narrow allowlist for authored equipment. Manual diagnostic boards remain unrestricted.
export function validateCombat(g: {
  combat: CombatSettings;
  dice: Gear;
  hands: HandId[];
  rerolls: number;
  ap: number;
}) {
  const d: Definition = combatProfiles[g.combat.character];
  const [signature] = d.stages[milestones.filter((x) => x <= g.combat.level).length - 1];
  if (
    !Number.isSafeInteger(g.ap) ||
    g.ap < 1 ||
    !Number.isSafeInteger(g.rerolls) ||
    g.rerolls < 1 ||
    g.hands.length < 2 ||
    new Set(g.hands).size !== g.hands.length ||
    g.hands.some((h) => !d.hands.includes(h) || (HANDS[h].size ?? 1) > g.dice.length) ||
    g.dice.length !== signature.length ||
    g.dice.length > 7
  )
    throw Error('Invalid combat scorecard or budget.');
  g.dice.forEach((slot, i) => {
    const [key, min] = signature[i][0];
    const utility =
      d.support?.slot === i && g.combat.level >= d.support.from && d.support.pool.includes(slot[0]?.[0]);
    if (
      !slot.length ||
      slot.length > 2 ||
      (!utility && slot[0][0] !== key) ||
      slot[0][1] < min ||
      slot.some(
        ([type, n], j) =>
          !Number.isInteger(n) ||
          n < 1 ||
          n > 4 ||
          (type === 'bootleg' && (n !== 1 || i === g.dice.length - 1)) ||
          (j > 0 && (i !== d.forgeSlot || !d.forge.includes(type))),
      )
    )
      throw Error('Invalid signature equipment.');
  });
}
