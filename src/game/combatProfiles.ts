import { addressedRng, randomIndex } from './rng';
import { HANDS, rightHand } from './hands';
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
    hands: ranks,
    preferred: ranks,
    forge: ['weighted', 'flywheel'],
    forgeSlot: 0,
    stages: [
      [[basic(), basic()], 2, 1, 1],
      [[basic(2), basic()], 2, 1, 1],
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
// Anchor columns are focus Training, direct component level and secondary power.
// Interpolate numerical components only. Utility uses and physical slots are authored.
type Anchor = [level: number, focus: number, direct: number, secondary: number];
type Development = {
  anchors: Anchor[];
  supportDivisor: number;
  unlocks: [number, HandId[]][];
};
export const development: Record<Profile, Development> = {
  Wanderer: {
    anchors: [
      [10, 3, 2, 1],
      [15, 5, 3, 1],
      [20, 8, 4, 1],
      [30, 13, 6, 2],
      [50, 23, 10, 3],
      [100, 68, 30, 8],
      [250, 144, 64, 16],
    ],
    supportDivisor: 2,
    unlocks: [],
  },
  Police: {
    anchors: [
      [10, 5, 2, 1],
      [15, 8, 3, 1],
      [20, 13, 5, 2],
      [30, 20, 8, 3],
      [50, 34, 13, 5],
      [100, 105, 36, 12],
      [250, 224, 80, 24],
    ],
    supportDivisor: 2,
    unlocks: [
      [15, ['smallStraight', 'chance']],
      [20, ['largeStraight', 'fiveKind']],
    ],
  },
  Hunter: {
    anchors: [
      [10, 10, 1, 1],
      [15, 16, 2, 1],
      [20, 23, 3, 2],
      [30, 36, 5, 3],
      [50, 60, 9, 5],
      [100, 180, 30, 12],
      [250, 383, 64, 24],
    ],
    supportDivisor: 4,
    unlocks: [
      [15, ['odds', 'evens']],
      [25, ['chance']],
    ],
  },
  Enforcer: {
    anchors: [
      [10, 3, 1, 1],
      [15, 5, 2, 1],
      [20, 7, 3, 1],
      [30, 10, 5, 2],
      [50, 17, 8, 3],
      [100, 52, 24, 8],
      [250, 112, 48, 16],
    ],
    supportDivisor: 4,
    unlocks: [
      [10, ['smallStraight']],
      [15, ['fullHouse']],
      [20, ['ones', 'sixes']],
    ],
  },
};
export const reviewLevels = [1, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 250];
export const equipmentMilestones = [...new Set([...milestones, 25, 40, 50, 100, 250])].sort((a, b) => a - b);
export const maxNpcTraining = 384;
function interpolate(anchors: Anchor[], level: number, col: 1 | 2 | 3) {
  for (let i = 1; i < anchors.length; i++) {
    const [lo, hi] = [anchors[i - 1], anchors[i]];
    if (level <= hi[0])
      return lo[col] + Math.floor(((level - lo[0]) * (hi[col] - lo[col])) / (hi[0] - lo[0]));
  }
  return anchors[anchors.length - 1][col];
}
function developGear(id: Profile, level: number, dice: Gear) {
  const { anchors } = development[id];
  const direct = interpolate(anchors, level, 2),
    secondary = interpolate(anchors, level, 3);
  for (const slot of dice) {
    const root = slot[0];
    if (root[0] === 'basic' || root[0] === 'tank') root[1] = Math.max(root[1], direct);
  }
  if (level < 15) return;
  const forge = (i: number, type: 'basic' | 'bonus', n: number) => dice[i].push([type, n]);
  switch (id) {
    case 'Wanderer':
      if (level >= 25) forge(1, 'bonus', secondary);
      if (level >= 40) dice.push(basic(direct));
      if (level >= 50) dice.push(basic(direct));
      break;
    case 'Police':
      forge(0, 'basic', direct);
      if (level >= 20) forge(1, 'basic', direct);
      if (level >= 25) forge(2, 'bonus', secondary);
      break;
    case 'Hunter':
      forge(0, 'bonus', secondary);
      if (level >= 20) forge(2, 'bonus', secondary);
      if (level >= 25) forge(3, 'basic', direct);
      break;
    case 'Enforcer':
      forge(4, 'bonus', secondary);
      break;
  }
}

export type Education = Partial<Record<HandId, { baseline: number; level: number; chapter: number }>>;
export function lessonTraining(level: number, lesson: NonNullable<Education[HandId]>) {
  const support = (at: number) =>
    at < 10 ? 1 : Math.ceil(interpolate(development.Wanderer.anchors, at, 1) / (at >= 15 ? 2 : 4));
  const value = lesson.baseline + Math.max(0, support(level) - support(lesson.level));
  if (!Number.isSafeInteger(value) || value < 1) throw Error('Invalid learned Training');
  return value;
}
export function generateCombat(character: Profile, level: number, seed: string, education: Education = {}) {
  if (!Number.isSafeInteger(level) || level < 1) throw Error('Choose a positive NPC level.');
  const def: Definition = combatProfiles[character];
  const index = milestones.filter((x) => x <= level).length - 1;
  const [base, rerolls, tier, trainingLevel] = def.stages[index];
  const dice = structuredClone(base);
  const curve = development[character];
  const focusLevel = level >= 10 ? interpolate(curve.anchors, level, 1) : trainingLevel;
  // Keep utility and specialist variation stable after the initial milestones.
  const variantLevel = 10; // Reuse the established level-10 seed namespace.
  const choose = (key: string, n: number) =>
    randomIndex(addressedRng(seed, 'battle.equipment', character, variantLevel, key), n);
  if (level >= 20)
    dice[def.forgeSlot].push([def.forge[choose('forge', def.forge.length)], level >= 30 ? 2 : 1]);
  if (def.support && level >= def.support.from) {
    const { slot, pool } = def.support;
    dice[slot] = [[pool[choose('utility', pool.length)], dice[slot][0][1]]];
  }
  if (level >= 10) developGear(character, level, dice);
  const extras = curve.unlocks.flatMap(([at, list]) => (level >= at ? list : []));
  const hands = [...def.hands, ...extras].filter((h) => (HANDS[h].size ?? 1) <= dice.length);
  const focus = def.preferred.filter((h) => hands.includes(h));
  const specialist = level >= 3 ? focus[choose('training', focus.length)] : undefined;
  if (character === 'Hunter') focus.push(...extras);
  const divisor = level >= 15 ? curve.supportDivisor : 4;
  const training = Object.fromEntries(
    hands.map((h) => [
      h,
      (focus.includes(h) ? focusLevel : Math.ceil(focusLevel / divisor)) + Number(h === specialist),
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
  if (Object.values(training).some((t) => t > maxNpcTraining)) throw Error('Unsafe authored Training');
  if (character === 'Wanderer')
    for (const hand of Object.keys(education) as HandId[]) {
      if (!rightHand(hand)) throw Error('Invalid lesson');
      hands.push(hand);
      training[hand] = lessonTraining(level, education[hand]!);
    }
  validateCombat(generated, education);
  return generated;
}
// A narrow allowlist for authored equipment. Manual diagnostic boards remain unrestricted.
export function validateCombat(
  g: {
    combat: CombatSettings;
    dice: Gear;
    hands: HandId[];
    rerolls: number;
    ap: number;
  },
  education: Education = {},
) {
  const d: Definition = combatProfiles[g.combat.character];
  const [signature] = d.stages[milestones.filter((x) => x <= g.combat.level).length - 1];
  const { level, character } = g.combat;
  const additions = development[character].unlocks.flatMap(([at, h]) => (level >= at ? h : []));
  if (character === 'Wanderer') additions.push(...(Object.keys(education) as HandId[]).filter(rightHand));
  const template = structuredClone(signature);
  if (level >= 10) developGear(character, level, template);
  if (
    g.ap !== d.ap ||
    !Number.isSafeInteger(g.ap) ||
    g.ap < 1 ||
    !Number.isSafeInteger(g.rerolls) ||
    g.rerolls < 1 ||
    g.hands.length < 2 ||
    new Set(g.hands).size !== g.hands.length ||
    g.hands.some(
      (h) => (!d.hands.includes(h) && !additions.includes(h)) || (HANDS[h].size ?? 1) > g.dice.length,
    ) ||
    [...d.hands, ...additions].some((h) => (HANDS[h].size ?? 1) <= g.dice.length && !g.hands.includes(h)) ||
    g.dice.length !== template.length ||
    g.dice.length > 7
  )
    throw Error('Invalid combat scorecard or budget.');
  g.dice.forEach((slot, i) => {
    const [key, min] = template[i][0];
    const utility =
      d.support?.slot === i && g.combat.level >= d.support.from && d.support.pool.includes(slot[0]?.[0]);
    if (
      !slot.length ||
      slot.length > 2 ||
      (!utility && slot[0][0] !== key) ||
      slot[0][1] !== min ||
      slot.length !== (i === d.forgeSlot && level >= 20 ? 2 : template[i].length) ||
      slot.some(
        ([type, n], j) =>
          !Number.isInteger(n) ||
          n < 1 ||
          n > 1000 ||
          (type === 'bootleg' && (n !== 1 || i === g.dice.length - 1)) ||
          (j > 0 &&
            (i === d.forgeSlot
              ? !d.forge.includes(type) || n !== (level >= 30 ? 2 : 1)
              : type !== template[i][j][0] || n !== template[i][j][1])),
      )
    )
      throw Error('Invalid signature equipment.');
  });
}
