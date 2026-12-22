import { targetForRound } from '../game/goals';
import { generateCombat, type CombatSettings, type Profile } from '../game/combatProfiles';
import { participantLoadout } from './participantFixture';
import type { BattleConfig } from '../game/battle';
import { createInitialState } from '../game/engine';
import { grantItem } from '../game/items';
import { HAND_IDS } from '../game/hands';
import type { Flame, HandId, ItemType, SpecialDieType, Rank } from '../game/types';
import type { ParticipantId } from '../game/participantScope';

export const presets = [
  'Equal boards',
  'Keep Fives',
  'Alternating',
  'Counterattack',
  'Two Hands',
  'Exact boundary',
  'Escape pressure',
  'Four AP',
  'Last reroll',
  'Group reroll',
  'Zero loop',
  'Item turn',
  'Beginner opponent',
  'Police-inspired',
  'Enforcer-inspired',
  'Player comeback',
  'Early victory',
  'Scorecard refresh',
  'Recovery and exhaustion',
  'Free Play chain',
  'Escape Rope',
  'Exact tie',
  'Extreme scoring',
  'NPC guaranteed win',
  'NPC comeback',
  'NPC reroll study',
  'NPC personality comparison',
] as const;
export type Preset = (typeof presets)[number];
export interface LoadoutEditor {
  dice: [SpecialDieType, number][][];
  ranks?: Rank[];
  hands: HandId[];
  training: Partial<Record<HandId, number>>;
  rerolls: number;
  gold: number;
  temper: number;
  score: string;
  used: HandId[];
}
export function fixtureSettings(name: Preset) {
  const basic = (): LoadoutEditor => ({
    dice: [[], [], [], [], []],
    hands: [...HAND_IDS],
    training: {},
    rerolls: 3,
    gold: 20,
    temper: 1,
    score: '0',
    used: [],
  });
  const dead = (): LoadoutEditor => ({ ...basic(), dice: [[]], ranks: [1], hands: ['sixes'], rerolls: 0 });
  const one = (): LoadoutEditor => ({
    ...basic(),
    dice: [[]],
    ranks: [6],
    hands: ['sixes', 'chance', 'ones'],
    rerolls: 0,
  });
  let human = basic(),
    opponent = basic();
  const items: ItemType[] = [];
  const flames: { type: Flame; investment: number }[] = [];
  let zone = '',
    baseAP = { human: 1, opponent: 1 };
  switch (name) {
    case 'Keep Fives':
      opponent.hands = ['fiveKind', 'fourKind', 'threeKind', 'chance'];
      baseAP.opponent = 2;
      break;
    case 'Alternating':
      zone = '6';
      human = one();
      human.hands = ['sixes', 'chance'];
      opponent = structuredClone(human);
      break;
    case 'Counterattack':
    case 'Two Hands':
    case 'Exact boundary':
    case 'Escape pressure':
    case 'Four AP':
    case 'Last reroll':
      zone = '6';
      human = one();
      opponent = one();
      if (name === 'Escape pressure') items.push('escapeRope');
      if (name === 'Four AP') baseAP.opponent = 2;
      if (name === 'Two Hands' || name === 'Exact boundary') {
        human.score = name === 'Two Hands' ? '5' : '6';
        opponent.ranks = [3];
        opponent.hands = ['threes', 'chance', 'ones'];
      }
      if (name === 'Last reroll') {
        opponent.dice = [[['clockwork', 1]]];
        delete opponent.ranks;
        opponent.rerolls = 1;
        opponent.hands = ['sixes', 'ones'];
      }
      break;
    case 'Group reroll':
      opponent.dice = Array.from({ length: 2 }, () => [
        ['heavyCargo', 1],
        ['magic', 1],
      ]);
      opponent.hands = ['sixes', 'ones'];
      opponent.rerolls = 4;
      baseAP.opponent = 2;
      break;
    case 'Zero loop':
      human = dead();
      human.score = '1';
      opponent = one();
      opponent.dice = [[['hollow', 1]]];
      opponent.hands = ['chance'];
      break;
    case 'Item turn':
      items.push('cherryBomb', 'hotIron');
      baseAP.human = 2;
      break;
    case 'Beginner opponent':
      opponent.dice = [[]];
      opponent.hands = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
      break;
    case 'Police-inspired':
      opponent.dice = [[['clockwork', 1]], [], []];
      opponent.hands = ['pair', 'ones', 'twos', 'threes', 'chance'];
      opponent.training = { pair: 4, chance: 3 };
      break;
    case 'Enforcer-inspired':
      opponent.dice = [
        [
          ['kingpin', 3],
          ['doubleTime', 2],
        ],
        [['bootleg', 1]],
        [['golden', 2]],
        [],
      ];
      opponent.training = { chance: 10, pair: 8 };
      break;
    case 'Player comeback':
      human = one();
      human.training = { chance: 12 };
      opponent = dead();
      opponent.score = '40';
      break;
    case 'Early victory':
      human = one();
      opponent = dead();
      opponent.score = '3';
      break;
    case 'Scorecard refresh':
      human = one();
      human.hands = ['ones', 'sixes'];
      human.used = ['ones'];
      opponent = structuredClone(human);
      break;
    case 'Recovery and exhaustion':
      human = one();
      human.used = ['sixes', 'chance'];
      items.push('refreshment');
      opponent = dead();
      opponent.score = '7';
      break;
    case 'Free Play chain':
      baseAP.human = 2;
      flames.push({ type: 'burnItDown', investment: 50 });
      items.push('cherryBomb', 'hotIron');
      human.dice = [
        [
          ['freePlay', 1],
          ['liveCargo', 1],
        ],
        [['jumpingBean', 1]],
        [['doubleTime', 1]],
      ];
      break;
    case 'Escape Rope':
      items.push('escapeRope');
      break;
    case 'Exact tie':
      human = dead();
      opponent = dead();
      break;
    case 'NPC guaranteed win':
    case 'NPC comeback':
      human = dead();
      human.score = name === 'NPC comeback' ? '80' : '10';
      opponent = one();
      opponent.training = { chance: 12 };
      if (name === 'NPC comeback') {
        opponent = basic();
        opponent.hands = ['chance', 'pair', 'smallStraight', 'largeStraight'];
        opponent.training = { pair: 3 };
      }
      break;
    case 'NPC reroll study':
      opponent.hands = ['smallStraight', 'largeStraight', 'chance'];
      break;
    case 'Extreme scoring':
      human.score = '1' + '0'.repeat(405);
      opponent.score = (3n * 10n ** 405n).toString();
      break;
  }
  return {
    name,
    upgrades: { quicken: 0, flurry: false },
    combat: undefined as CombatSettings | undefined,
    seed:
      name === 'Group reroll'
        ? 'heavy2'
        : name === 'Keep Fives'
          ? 'group0'
          : name === 'Last reroll'
            ? 'recover0'
            : name === 'NPC reroll study'
              ? 'meridian-315'
              : name === 'NPC personality comparison'
                ? 'personality-28'
                : 'battle-review',
    first: (['Escape pressure', 'Group reroll', 'Keep Fives'].includes(name) || name.startsWith('NPC ')
      ? 'opponent'
      : 'human') as ParticipantId,
    referenceGoal: '100',
    baseAP,
    zone,
    scale: 100,
    human,
    opponent,
    items,
    flames,
    lives: 3,
  };
}
export type FixtureSettings = ReturnType<typeof fixtureSettings> & {
  activeItems?: ItemType[];
  protectedLife?: boolean;
  previousCampPurchase?: boolean;
  quickDecision?: boolean;
};
export function configuredBattle(s: FixtureSettings): BattleConfig {
  const load = (spec: LoadoutEditor) => {
    if (
      spec.dice.length < 1 ||
      spec.dice.length > 7 ||
      (spec.ranks &&
        (spec.ranks.length !== spec.dice.length || spec.ranks.some((r) => !Number.isInteger(r) || r < 1 || r > 9)))
    )
      throw Error('Choose one to seven Dice and a rank for each fixed Die.');
    return {
      ...participantLoadout(spec.dice, spec.ranks),
      hands: spec.hands,
      levels: spec.training,
      rerolls: spec.rerolls,
      gold: spec.gold,
      temper: spec.temper,
      initialScore: BigInt(spec.score),
      usedHands: spec.used,
    };
  };
  const stash = createInitialState(s.seed);
  for (const [i, flame] of (s.flames ?? []).entries()) {
    if (i >= stash.flameSlots.length || !Number.isSafeInteger(flame.investment) || flame.investment < 0)
      throw Error('Invalid Flame loadout.');
    stash.flameSlots[i] = {
      instanceId: i + 1,
      type: flame.type,
      investedGold: flame.investment,
      stage: flame.investment >= 100 ? 'bonfire' : 'ember',
    };
  }
  for (const type of s.items) grantItem(stash, type);
  if (s.activeItems)
    for (const item of stash.itemInventory.slots) {
      if (
        item &&
        s.activeItems.includes(item.type) &&
        (item.type === 'lifeInsurance' || item.type === 'hotIron')
      ) {
        item.state = 'active';
        item.active = { kind: item.type };
      }
    }
  return {
    id: 'battle-lab/' + s.name + '/' + s.seed,
    seed: s.seed,
    first: s.first,
    referenceGoal: BigInt(s.referenceGoal),
    baseAP: s.baseAP,
    endZone: s.zone ? BigInt(s.zone) : (BigInt(s.referenceGoal) * BigInt(s.scale ?? 100) + 99n) / 100n,
    human: {
      ...load(s.human),
      ...(s.previousCampPurchase && { precedingShopDiePurchase: true }),
      upgrades: s.upgrades,
      items: stash.itemInventory,
      flames: stash.flameSlots,
      lives: s.lives,
    },
    opponent: load(s.opponent),
    names: { human: 'Player', opponent: 'Opponent' },
    ...(s.protectedLife && { defeatLifeCost: 0 as const }),
    encounter: 'oneTime',
  };
}

export function authoredBattle(character: Profile, level: number, seed: string, education?:import('../game/combatProfiles').Education) {
  const s = fixtureSettings('Equal boards');
  const { combat, ap, ...gear } = generateCombat(character, level, seed, education);
  s.combat = combat;
  s.baseAP.opponent = ap;
  s.opponent = { ...s.opponent, ...gear };
  return s;
}

// Set only the starting board. previewStart and the controller issue ordinary commands.
export function prepareFormation(f: FixtureSettings, mode: string) {
  f.first = 'opponent';
  if (mode === 'ready') {
    f.opponent.ranks = [6, 6, 6, 6, 6];
    return;
  }
  if (mode === 'refresh' || mode === 'pursuit') {
    f.human.hands = ['sixes'];
    f.human.ranks = [1, 1, 1, 1, 1];
    f.human.rerolls = 0;
    f.human.score = '1000000000000';
    f.zone = '2000000000000';
    if (mode === 'refresh') f.seed = 'renew14';
    else f.opponent.ranks = [6, 6, 6, 6, 6];
  }
}

export const humanBuilds = ['basic', 'balanced', 'left', 'right', 'free', 'forged', 'income', 'rogue'] as const;
export function equipHuman(s: FixtureSettings, build: string) {
  const h = s.human;
  const train = (hands: HandId[], n: number) => {
    h.training = Object.fromEntries(hands.map((id) => [id, n]));
  };
  switch (build) {
    case 'quickDecision':
      s.flames = [{ type: 'speedDemon', investment: 50 }];
      s.quickDecision = true;
      break;
    case 'previousCampPurchase':
      s.flames = [{ type: 'punchCard', investment: 50 }];
      s.previousCampPurchase = true;
      break;
    case 'tally':
      h.dice = [[['basic', 6]], [['doubleTime', 1]], [['basic', 3]], [], []];
      train(h.hands, 5);
      break;
    case 'charge':
      s.referenceGoal = '100';
      h.score = '75';
      s.flames = [{ type: 'burnItDown', investment: 50 }];
      s.baseAP.human = 3;
      break;
    case 'flames':
      h.dice = [[['golden', 2]], [['vintage', 1]], [], [], []];
      s.flames = [{ type: 'fatCat', investment: 50 }, { type: 'vineyard', investment: 50 }];
      break;
    case 'completion':
      h.used = h.hands.filter(hand => hand !== 'chance');
      break;
    case 'density':
      s.activeItems = ['lifeInsurance', 'hotIron'];
      h.dice = [
        [
          ['magic', 2],
          ['weighted', 3],
        ],
        [['bootleg', 2]],
        [['kingpin', 2]],
        [
          ['liveCargo', 2],
          ['golden', 1],
        ],
        [['heavyCargo', 2]],
        [['blackMarket', 2]],
        [
          ['clockwork', 3],
          ['fragileCargo', 1],
        ],
      ];
      h.hands = [
        ...HAND_IDS,
        'twoPair',
        'threePair',
        'smallStraight',
        'sixKind',
        'evenStraight',
        'oddStraight',
        'odds',
        'evens',
      ].filter((v, i, a) => a.indexOf(v) === i) as HandId[];
      train(h.hands, 20);
      h.gold = 123456;
      h.temper = 12345;
      h.rerolls = 12;
      s.items = ['lifeInsurance', 'hotIron', 'cherryBomb'];
      s.flames = [
        { type: 'burnItDown', investment: 50 },
        { type: 'minigun', investment: 50 },
        { type: 'bribery', investment: 50 },
      ];
      break;
    case 'balanced':
      h.dice = [[['weighted', 2]], [['clockwork', 1]], [['basic', 2]], [], []];
      train(h.hands, 3);
      break;
    case 'left':
    case 'rogue':
      h.dice =
        build === 'left'
          ? [[['magic', 1]], [['weighted', 2]], [['clockwork', 1]], [['basic', 2]], [['chameleon', 1]]]
          : [[['magic', 2]], [['chameleon', 2]], [['clockwork', 2]], [['weighted', 2]], [['doubleTime', 1]]];
      train(['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'], build === 'left' ? 6 : 10);
      break;
    case 'right':
      h.dice = [[['weighted', 2]], [['weighted', 2]], [['magic', 1]], [['basic', 2]], [['basic', 2]]];
      train(['pair', 'threeKind', 'fourKind', 'fiveKind', 'fullHouse', 'smallStraight', 'largeStraight'], 6);
      break;
    case 'free':
      h.dice = [
        [['freePlay', 2]],
        [['freePlay', 2]],
        [['jumpingBean', 1]],
        [['liveCargo', 1]],
        [['doubleTime', 1]],
      ];
      train(h.hands, 3);
      break;
    case 'forged':
      h.dice = [
        [
          ['basic', 3],
          ['weighted', 2],
        ],
        [
          ['magic', 1],
          ['doubleTime', 2],
        ],
        [['basic', 3]],
        [['bootleg', 1]],
        [['kingpin', 2]],
      ];
      train(h.hands, 6);
      break;
    case 'income':
      h.dice = [[['golden', 2]], [['vintage', 2]], [['blackMarket', 1]], [['basic', 2]], [['weighted', 2]]];
      train(h.hands, 3);
      break;
    case 'jump':
      s.seed = 'jump2';
      h.dice = [[['jumpingBean', 1]], [['jumpingBean', 1]], [['jumpingBean', 1]]];
      s.zone = '101';
      break;
    case 'boundary':
      h.dice = [[]];
      h.ranks = [6];
      s.zone = '60';
      break;
    case 'pair':
      h.dice = [[], []];
      h.ranks = [6, 6];
      s.zone = '100';
      break;
    case 'cycle':
      h.dice = [[]];
      h.ranks = [6];
      h.hands = ['chance'];
      s.zone = '101';
      break;
    case 'stand':
    case 'rescue':
    case 'counter':
      s.zone = '101';
      s.first = 'opponent';
      s.opponent.dice = [[], []];
      s.opponent.ranks = [5, 6];
      s.opponent.score = '100';
      h.dice = [[], [], []];
      h.ranks = [1, 2, 6];
      if (build === 'counter') h.training.chance = 50;
      if (build === 'stand') h.hands = ['chance'];
      break;
    case 'extreme':
      h.dice = [
        [['basic', 5]],
        ...Array.from({ length: 5 }, (): LoadoutEditor['dice'][number] => [['bootleg', 2]]),
        [['kingpin', 100]],
      ];
      h.ranks = [6, 6, 6, 6, 6, 6, 6];
      h.hands.push('sixKind');
      h.training.sixKind = 50;
      break;
  }
}

// Short, legal endgames. The opponent has no useful play in the comparison cases.
export function finishFixture(s: FixtureSettings, kind: string | null) {
  if (!kind) return;
  if (kind === 'escape') {
    s.items = ['escapeRope'];
    return;
  }
  const fixed = (rank: 1 | 6, hands: HandId[], score = '0'): LoadoutEditor => ({
    ...s.human,
    dice: [[]],
    ranks: [rank],
    training: {},
    used: [],
    hands,
    score,
    rerolls: 0,
  });
  if (['grace','allin','wager','uncertain','danger','lastbet'].includes(kind)) {
    const stand = ['grace','danger','lastbet'].includes(kind);
    const type = kind === 'grace' ? 'fullOfGrace' :
      kind === 'wager' || kind === 'danger' ? 'doubleOrNothing' : 'allIn';
    s.first = stand ? 'opponent' : 'human';
    s.baseAP = { human: 1, opponent: 1 };
    s.zone = stand ? '100' : '72';
    s.human = { ...fixed(6, ['sixes','chance','ones']), dice:[[],[]], ranks:[6,1] };
    if (kind === 'uncertain') {
      s.seed = 'jump2';
      delete s.human.ranks;
      s.human.dice = [[['jumpingBean',1]],[['jumpingBean',1]],[['jumpingBean',1]]];
      s.zone = '150';
    }
    s.opponent = fixed(6, ['sixes','chance'], stand ? '94' : '0');
    s.flames = [{type,investment:100}];
    return;
  }
  if (kind === 'stalemate') {
    s.first = 'human';
    s.baseAP = { human: 1, opponent: 1 };
    s.zone = '100';
    s.human = { ...fixed(6, ['chance']), dice: [[['hollow', 1]]] };
    s.opponent = fixed(1, ['sixes'], '1');
    return;
  }
  if (kind === 'knockout' || kind === 'rebound' || kind === 'recover' || kind === 'chain') {
    s.first = 'human';
    s.baseAP = { human: 1, opponent: 1 };
    s.zone = kind === 'knockout' ? '2' : '6';
    s.human = fixed(6, ['chance', 'sixes', 'ones']);
    s.opponent = fixed(
      kind === 'knockout' ? 1 : 6,
      kind === 'knockout' ? ['ones', 'chance', 'sixes'] : ['chance', 'sixes', 'ones'],
    );
    if (kind === 'recover') {
      s.first = 'opponent';
      s.opponent.score = '5';
    }
    if (kind === 'chain') {
      // One unavailable Hand prevents a renewable card and permits automatic NPC play.
      s.zone = '4';
      for (const board of [s.human, s.opponent]) {
        board.dice = [[], [], []];
        board.ranks = [4, 5, 6];
        board.hands = ['chance', 'sixes', 'fives', 'fours', 'ones'];
      }
    }
    return;
  }
  if (!['win', 'loss', 'tie', 'protected', 'terminal', 'huge'].includes(kind)) return;
  const offset = kind === 'huge' ? 10n ** 405n : 0n;
  s.first = 'human';
  s.zone = '100';
  s.human = fixed(6, ['chance', 'ones'], String(offset));
  s.opponent = fixed(
    1,
    ['sixes'],
    String(offset + BigInt(kind === 'tie' ? 6 : kind === 'win' || kind === 'huge' ? 5 : 7)),
  );
  if (kind === 'terminal') s.lives = 1;
  s.protectedLife = kind === 'protected';
}

// Development loadouts use Chapter opening Goals as a reference only.
export const tours = {
  early: ['basic', 1],
  intermediate: ['balanced', 3],
  heavy: ['right', 6],
  rogue: ['rogue', 6],
  economic: ['income', 4],
  late: ['density', 9],
} as const;

export function playtestBuild(s: FixtureSettings, tour: keyof typeof tours) {
  const [build, chapter] = tours[tour];
  equipHuman(s, build);
  s.referenceGoal = String(targetForRound(6 * (chapter - 1) + 1));
  s.zone = '';
  if (tour === 'early') return;
  const h = s.human;
  if (tour !== 'late') {
    s.items = ['playbook', 'cherryBomb', 'escapeRope'];
    h.gold = 85;
    h.temper = 8;
    s.flames = [{type:'fatCat',investment:50},{type:'burnItDown',investment:50}];
  }
  if (tour === 'intermediate') {
    h.dice[0].push(['basic',2]);
    h.dice[2].push(['golden',1]);
  } else if (tour === 'heavy') {
    h.dice[0].push(['doubleTime',2]);
    h.dice[1].push(['basic',4]);
    h.dice[3].push(['kingpin',2]);
    s.flames.push({type:'hotStreak',investment:100});
  } else if (tour === 'economic') {
    s.flames.push({type:'vineyard',investment:50});
  } else if (tour === 'rogue') {
    s.upgrades = {quicken:3,flurry:true};
  } else if (tour === 'late') {
    h.dice[1].push(['doubleTime',2]);
    h.dice[2].push(['hitchhiker',1]);
    h.dice[4].push(['jealous',1]);
    h.dice[5].push(['vintage',2]);
    s.flames.push({type:'fatCat',investment:100},{type:'vineyard',investment:100});
    s.upgrades = {quicken:5,flurry:true};
  }
}
