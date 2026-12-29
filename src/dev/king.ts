import { chapterNumberForRound } from '../game/chapters';
import { trialAt, guardian, type KingdomId } from '../game/kingdoms';
import { controllerVersion } from '../game/npcController';
import type { Launch } from '../game/battlePersistence';
import { authoredBattle, configuredBattle } from './battleFixtures';
import type { GameState, HandId } from '../game/types';
import { automaticLaunch } from './alliedTrial';
import { HANDS } from '../game/hands';
import { createDieEffect } from '../game/specialDice';
import { maxNpcTraining, type Tier } from '../game/combatProfiles';

// Same Beginner baseline as the Guardian placeholder, keyed to Chapter, never to a relationship.
function legacyKingProfile(seed: string, chapter: number) {
  const settings = authoredBattle('Wanderer', chapter, JSON.stringify([seed, chapter, 'finalTrial', 'King']));
  const combat = settings.combat!;
  return {
    opponent: configuredBattle(settings).opponent,
    ap: settings.baseAP.opponent,
    controller: { profile: combat.character, tier: combat.tier, combat },
  };
}

export function clockworkLaunch(run: GameState): Launch {
  const round = run.round + Number(!run.bust);
  const chapter = chapterNumberForRound(round);
  if (!trialAt(run, round, 'pendulum') || run.bossSchedule[round] !== 'pendulum')
    throw Error('Expected the Clockwork Final Trial.');
  const { opponent, ap, controller } = legacyKingProfile(run.seed, chapter);
  return {
    version: controllerVersion,
    controller,
    offer: {
      kind: 'finalTrial',
      humanTrial: 'pendulum',
      source: 'king:clockwork',
      opponentName: 'Clockwork King',
      npcLevel: chapter,
      initiative: 'guardian',
      opponent,
      baseAP: { human: 1, opponent: ap },
    },
  };
}

// Chapter, physical dice, rerolls, planning tier. The Soldier curve supplies numerical
// development, specialty variation and bounded two-component forges.
export const guardStages: [number, number, number, Tier][] = [
  [1, 4, 3, 1],
  [2, 5, 3, 2],
  [3, 5, 4, 2],
  [5, 5, 5, 2],
  [10, 6, 5, 3],
  [20, 7, 6, 3],
];
export function kingProfile(seed: string, chapter: number, countOverride?: number) {
  const [, count, rerolls, tier] = guardStages.filter(([at]) => chapter >= at).at(-1)!;
  const s = authoredBattle('Police', chapter, JSON.stringify([seed, chapter, 'guardian']));
  const gear = s.opponent;
  const size = countOverride ?? count;
  const level = Math.max(
    1,
    ...gear.dice.flatMap((d) => d.filter(([type]) => type === 'basic').map(([, n]) => n)),
  );
  gear.dice = gear.dice.slice(0, size);
  while (gear.dice.length < size) gear.dice.push([['basic', level]]);
  const extras: HandId[] = ['chance', 'smallStraight', 'largeStraight', 'fiveKind'];
  gear.hands = [...new Set([...gear.hands, ...extras])].filter((h) => (HANDS[h].size ?? 1) <= size);
  gear.training = Object.fromEntries(gear.hands.map((h) => [h, gear.training[h] ?? level]));
  gear.rerolls = rerolls;
  const combat = { ...s.combat!, tier };
  return {
    opponent: configuredBattle(s).opponent,
    controller: { profile: combat.character, tier, combat },
    ap: 1,
  };
}
// Freeze the extra Chapter-15 increments. The underlying Soldier curve continues.
export function graduatedKing(seed: string, chapter: number) {
  const profile = kingProfile(seed, chapter);
  if (chapter === 1) return profile;
  const gear = profile.opponent;
  const focus: HandId[] = ['pair', 'threeKind', 'fullHouse', 'fourKind', 'twoPair', 'smallStraight'];
  const additions: HandId[] = ['fourKind', 'twoPair', 'fullHouse'];
  gear.hands = [...new Set([...gear.hands, ...additions])];
  const levels = (gear.levels ??= {});
  for (const hand of focus) {
    levels[hand] = Math.min(maxNpcTraining, (levels[hand] ?? 1) + Math.min(8, Math.ceil(chapter / 2)));
  }
  if (chapter >= 3) {
    const extra = Math.min(5, Math.ceil(chapter / 3));
    for (const die of Object.values(gear.inventory.instances)) {
      die.effects = die.effects.map(e => e.type === 'basic'
        ? createDieEffect(die.id, 'basic', Math.min(80, e.level + extra)) : e);
    }
  }
  return profile;
}

// Frozen outputs of the reviewed C/D profiles for Chapters 2 through 5.
// Retain higher authored Training and never modify a captured retry.
export const signatureFloors = {
  draconian: ['fourKind', 6, 8, 10, 11],
  clockwork: ['smallStraight', 7, 9, 11, 13],
  hypnotized: ['twoPair', 6, 8, 10, 12],
  corrupted: ['threeKind', 6, 8, 10, 12],
  vassalized: ['fullHouse', 6, 8, 9, 11],
  feudal: ['largeStraight', null, 6, 8, 10],
  militant: ['ones', 22, 27, 32, 36],
} as const satisfies Record<KingdomId, readonly [HandId, number | null, number, number, number]>;

export function signatureKing(seed: string, chapter: number, kingdom: KingdomId) {
  const profile = graduatedKing(seed, chapter);
  if (chapter < Math.max(2, guardian(kingdom).chapter)) return profile;
  const [hand, ...floors] = signatureFloors[kingdom];
  const floor = floors[Math.min(chapter, 5) - 2];
  const gear = profile.opponent;
  if (!floor || !gear.hands.includes(hand)) throw Error('Unavailable Guardian signature Hand');
  const levels = gear.levels ??= {};
  levels[hand] = Math.max(levels[hand] ?? 1, floor);
  gear.signature = { kingdom, hand };
  return profile;
}

export function guardianLaunch(run: GameState): Launch {
  const round = run.round + Number(!run.bust),
    chapter = chapterNumberForRound(round);
  const id = run.chapterPlans[chapter]?.kingdom;
  if ((run.rulesRevision ?? 1) < 19 || !id || !trialAt(run, round, run.bossSchedule[round]))
    throw Error('Expected a Guardian Trial');
  const g = guardian(id,run.rulesRevision);
  const { opponent, controller, ap } = (run.rulesRevision ?? 1) >= 23
    ? signatureKing(run.seed, chapter, id) : kingProfile(run.seed, chapter);
  return automaticLaunch(run, {
    version: controllerVersion,
    controller,
    offer: {
      kind: 'finalTrial',
      source: 'king:' + id,
      opponentName: g.king,
      npcLevel: chapter,
      initiative: 'guardian',
      humanTrial: g.mechanic,
      opponent,
      baseAP: { human: 1, opponent: ap },
    },
  });
}
