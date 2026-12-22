import { initialProgression, npcLevel, type World, type Recurring } from '../game/npcProgression';
import { TeamBattle, type TeamConfig } from '../game/teamBattle';
import { equipHuman, authoredBattle, configuredBattle, finishFixture } from './battleFixtures';
import { reviewEducation } from './educationFixtures';
import { participantLoadout } from './participantFixture';

export const scenarios = [
  'Police',
  'Enforcer',
  'Hunter',
  'Graduate',
  'Forged',
  'Flame',
  'Wager',
  'All In',
  'Exhaustion',
  'Exact',
] as const;
export type Scenario = (typeof scenarios)[number];

export function worldGear(world: World, profile: Recurring, seed: string) {
  const settings = authoredBattle(profile, npcLevel(world, profile), seed, world.npcProgression.education);
  const combat = settings.combat!;
  return {
    settings,
    loadout: configuredBattle(settings).opponent,
    ap: settings.baseAP.opponent,
    controller: { profile, combat, tier: combat.tier },
  };
}

export function teamFromWorld(
  world: World,
  ally: Recurring,
  opponent: Recurring,
  seed: string,
  attempt: string,
  encounterId: string,
): TeamConfig {
  const a = worldGear(world, ally, seed),
    o = worldGear(world, opponent, seed);
  const settings = o.settings;
  return {
    ...configuredBattle(settings),
    id: encounterId,
    attempt,
    first: 'human',
    ally: a.loadout,
    allyAP: a.ap,
    opponent: o.loadout,
    controllers: { ally: a.controller, opponent: o.controller },
    windows: [{ actor: 'human' }, { actor: 'ally' }, { actor: 'opponent' }],
    provenance: structuredClone({
      characters: world.npcProgression.characters,
      education: world.npcProgression.education,
    }),
  };
}

export function teamFixture(name: Scenario) {
  const npcProgression = initialProgression(name === 'Graduate' ? 100 : 6);
  if (name === 'Graduate') npcProgression.education = reviewEducation('Graduate', 6);
  const c = teamFromWorld(
    { npcProgression },
    name === 'Hunter' ? 'Hunter' : 'Wanderer',
    name === 'Enforcer' || name === 'Hunter' ? 'Enforcer' : 'Police',
    'review-' + name,
    '1',
    'team/' + name,
  );
  c.endZone = c.referenceGoal = 1000000n;
  c.human = participantLoadout([[], [], []], [6, 6, 1]);
  if (name === 'Police')
    c.windows.push(
      { actor: 'ally' },
      { actor: 'opponent' },
      { actor: 'ally' },
      { actor: 'opponent' },
      { actor: 'opponent' },
    );
  if (name === 'Flame') {
    const s = authoredBattle('Police', 5, c.seed);
    finishFixture(s, 'grace');
    c.human = configuredBattle(s).human;
    c.windows[0].adrenaline = true;
    c.endZone = 100n;
    c.opponent.initialScore = 100n;
  }
  if (name === 'Exact') {
    const big = 10n ** 350n;
    c.human.initialScore = big;
    c.ally.initialScore = big + 1n;
    c.opponent.initialScore = 2n * big;
  }
  if (name === 'Forged') {
    for (const [i, id] of (['human', 'ally', 'opponent'] as const).entries()) {
      c[id] = {
        ...participantLoadout(
          [
            [['bootleg', 1]],
            [['bootleg', 1]],
            [
              ['basic', i + 2],
              ['golden', 1],
            ],
          ],
          [6, 6, 6],
        ),
        gold: 10 + i,
        temper: i,
      };
    }
  }
  if (name === 'Exhaustion') c.human = { ...participantLoadout([[]], [1]), hands: ['sixes'], rerolls: 0 };
  if (name === 'Wager' || name === 'All In') {
    const s = authoredBattle('Police', 5, c.seed);
    finishFixture(s, name === 'Wager' ? 'wager' : 'allin');
    c.human = configuredBattle(s).human;
    c.ally.initialScore = 77n;
  }
  return c;
}
export function newDiagnostic(name: Scenario) {
  return new TeamBattle(teamFixture(name));
}

export const matches = [
  'Surfaces',
  'Dense',
  'Learned',
  'Wanderer',
  'Away',
  'Hunter',
  'Graduate',
  'Combined',
  'Human recovery',
  'Ally recovery',
  'Counter',
  'Failure',
  'Solo ally',
  'Solo human',
  'Tie',
  'Grace',
  'All In',
  'Wager',
  'Hollow',
] as const;
export type Match = (typeof matches)[number];
export function scheduledConfig(name: Match) {
  const c = teamFixture(
    name === 'Grace'
      ? 'Flame'
      : name === 'Hunter' || name === 'Graduate' || name === 'Wager' || name === 'All In'
        ? name
        : 'Police',
  );
  c.scheduled = true;
  c.windows = [];
  if (name === 'Surfaces') {
    c.id = 'allied/surfaces';
    c.opponent = participantLoadout([[]], [1]);
    c.human = participantLoadout([[]], [3]);
    c.ally = participantLoadout([[]], [6]);
    return c;
  }
  if (name === 'Dense') {
    const s = authoredBattle('Enforcer', 50, c.seed);
    equipHuman(s, 'density');
    s.flames.push({ type: 'fatCat', investment: 50 }, { type: 'hotStreak', investment: 50 });
    c.human = configuredBattle(s).human;
    c.human.upgrades = { quicken: 5, flurry: true };
    c.human.initialScore = 10n ** 150n;
    c.opponent.initialScore = c.human.initialScore + 10n ** 120n;
    return c;
  }
  if (name === 'Learned') {
    c.provenance!.education = reviewEducation('Taught', 2);
    c.ally = {
      ...participantLoadout([[], []], [6, 6]),
      hands: ['pair', 'ones', 'sixes'],
      levels: { pair: 5 },
      rerolls: 0,
    };
    c.human.hands = ['chance', 'sixes', 'ones'];
    c.opponent = { ...participantLoadout([[]], [6]), hands: ['sixes', 'chance', 'ones'], rerolls: 0 };
    c.endZone = 30n;
    return c;
  }
  c.id = 'allied/' + (name === 'Away' ? 'Wanderer' : name);
  if (['Wanderer', 'Away', 'Hunter', 'Graduate', 'All In'].includes(name)) {
    if (name === 'Away') c.first = 'opponent';
    c.human.hands = ['sixes', 'ones', 'chance', 'pair'];
    return c;
  }
  const fixed = () => ({
    ...participantLoadout([[]], [6]),
    hands: ['sixes', 'chance', 'ones'] as const,
    rerolls: 0,
  });
  const done = () => ({ ...fixed(), hands: ['ones'] as const });
  c.ally = fixed();
  c.opponent = fixed();
  c.endZone = 10n;
  if (name === 'Solo ally' || name === 'Solo human' || name === 'Tie') {
    c.human = name === 'Solo human' ? fixed() : done();
    c.ally = name === 'Solo ally' ? fixed() : done();
    c.opponent = done();
    c.opponent.initialScore = name === 'Tie' ? 0n : 5n;
    return c;
  }
  if (name === 'Hollow') {
    c.human = done();
    c.ally = { ...participantLoadout([[['hollow', 1]]]), rerolls: 0, hands: ['chance'] };
    c.opponent = done();
    c.opponent.initialScore = 5n;
    return c;
  }
  if (name !== 'Grace' && name !== 'Wager') c.human = fixed();
  c.first = 'opponent';
  c.ally.initialScore = 0n;
  c.opponent.initialScore =
    ({ Combined: 17n, 'Ally recovery': 12n, Failure: 40n } as Partial<Record<Match, bigint>>)[name] ?? 4n;
  if (name === 'Wager') {
    c.endZone = 100n;
    c.opponent.initialScore = 94n;
  }
  if (name === 'Combined') c.opponent.hands = ['sixes', 'ones'];
  if (name === 'Counter') c.human.levels = { sixes: 10 };
  return c;
}
