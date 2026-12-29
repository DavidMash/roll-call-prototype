import { CompetitiveBattle, type BattleConfig, type BattleAction } from '../../game/battle';
import { TeamBattle } from '../../game/teamBattle';
import { battleTerms } from '../../game/battleTerms';
import { targetForRound } from '../../game/goals';
import { guardian, KINGDOMS, kingdomForChapter, type KingdomId } from '../../game/kingdoms';
import { availableHandIds } from '../../game/hands';
import { battlePlays, recoveryRoll } from '../../game/battleAvailability';
import { canonicalPlayPreview } from '../../game/playPreview';
import { addressedRng } from '../../game/rng';
import type { ParticipantLoadout } from '../../game/participants';
import type { SpecialDieType, HandId } from '../../game/types';
import type { ReviewPower } from '../../game/participantScope';
import { guardCamp } from '../guardianFixture';
import { signatureKing, signatureFloors } from '../king';
import { participantLoadout } from '../participantFixture';
import { equipReview } from '../pressureReview';
import { worldGear } from '../teamFixtures';
import { hexerGear } from '../alliedTrial';

export const coefficients = { Guardian: 100, Police: 70, Enforcer: 120, Hexer: 85, Wanderer: 60, Hunter: 70 };
export type Role = keyof typeof coefficients;
export type Model = 'Current' | 'A' | 'B' | 'C';
export const themes: Record<KingdomId, SpecialDieType[]> = {
  draconian: ['bonus', 'furnace', 'brittle'],
  clockwork: ['weighted', 'clockwork', 'magic'],
  hypnotized: ['mirror', 'chameleon', 'bootleg'],
  corrupted: ['brittle', 'pandora', 'diminished'],
  vassalized: ['teamPlayer', 'hitchhiker', 'conjoined'],
  feudal: ['golden', 'greedy', 'furnace'],
  militant: ['workout', 'tank', 'doubleTime'],
};
export const builds = ['basic', 'developing', 'established', 'strong', 'exceptional'] as const;
export type Options = {
  chapter: number;
  seed: string;
  kingdom: KingdomId;
  model: Model;
  role: Role;
  build: (typeof builds)[number];
  ally?: 'Wanderer' | 'Hunter';
  first?: 'human' | 'opponent';
  rate?: number;
  manual?: string;
  stage?: number;
  level?: number;
  leg?: number;
  curse?: string;
  pair?: boolean;
  failed?: boolean;
};
const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
export function power(
  round: number,
  role: Role,
  model: Model,
  color: string,
  rate = coefficients[role],
  manual = '',
): ReviewPower | undefined {
  if (round <= 6 || model === 'Current') return;
  const goal = (r: number) => targetForRound(r, null, undefined, undefined, 33);
  let n = goal(round) * BigInt(rate) * BigInt(model === 'C' ? 75 : 100),
    d = goal(((round - 1) % 6) + 1) * 10000n;
  if (manual) {
    if (!/^\d{1,180}(\.\d{1,6})?$/.test(manual)) throw Error('Use a positive decimal POWER.');
    const [a, b = ''] = manual.split('.');
    n = BigInt(a + b);
    d = 10n ** BigInt(b.length);
  }
  if (n <= 0n) throw Error('POWER must be positive.');
  const k = gcd(n, d);
  n /= k;
  d /= k;
  let rem = n % d,
    exact = String(n / d);
  if (rem) exact += '.';
  for (let i = 0; rem && i < 20; i++) {
    rem *= 10n;
    exact += String(rem / d);
    rem %= d;
  }
  return { numerator: n, denominator: d, exact: rem ? n + '/' + d : exact, color };
}
export function phase(ch: number) {
  return ch < 4 ? 1 : ch < 7 ? 2 : ch < 11 ? 3 : ch < 16 ? 4 : 5;
}
export function specialize(gear: ParticipantLoadout, o: Options, role: Role, round: number) {
  const king = role === 'Guardian',
    ch = o.chapter;
  const color = king
    ? KINGDOMS[o.kingdom].primary
    : { Police: '#76beff', Hexer: '#b4d798', Enforcer: '#ff776b', Hunter: '#62d1c8', Wanderer: '#b1a5ff' }[
        role
      ];
  if (o.model === 'Current' || ch === 1) return gear;
  const stage = o.stage ?? phase(ch),
    extra = o.model === 'C' ? 1 : 0;
  const t = o.model === 'A' ? 0 : stage;
  const base = [1, 1, 2, 2, 3, 3][t] + extra,
    focus = [2, 3, 4, 5, 6, 7][t] + 2 * extra;
  const preferred: HandId = king ? signatureFloors[o.kingdom][0] : 'threeKind';
  const primary = role === o.role;
  if (![stage, o.level ?? 1, o.rate ?? 100].every(Number.isSafeInteger) || stage < 1 || stage > 5)
    throw Error('Use whole values and equipment tiers 1–5.');
  gear.reviewPower = power(
    round,
    role,
    o.model,
    color,
    primary ? o.rate : undefined,
    primary ? o.manual : undefined,
  );
  gear.levels = Object.fromEntries(
    gear.hands.map((h) => [h, primary && o.level ? o.level : h === preferred ? focus : base]),
  );
  if (role === 'Hexer') return gear;
  const pool = king
    ? themes[o.kingdom]
    : (
        {
          Police: ['weighted', 'bonus', 'clockwork'],
          Wanderer: ['bonus', 'weighted', 'hitchhiker'],
          Hunter: ['weighted', 'workout', 'bonus'],
          Enforcer: ['bonus', 'tank', 'workout'],
        } as const
      )[role];
  const flip = addressedRng(o.seed, 'power-lab/' + role, ch).next() < 0.5;
  const slots: [SpecialDieType, number][][] = Array.from({ length: 5 }, () => []);
  if (t) {
    const count = Math.min(3, t + extra);
    for (let i = 0; i < count; i++) {
      const type = pool[flip && i < 2 ? 1 - i : i];
      slots[i] = [[type, i === 0 && t >= 4 ? 2 + extra : 1]];
    }
    if (t + extra >= 3) slots[0].push([slots[0][0][0] === 'bonus' ? 'basic' : 'bonus', t >= 5 ? 2 : 1]);
    if (t + extra >= 4) slots[1].push(['basic', 1 + extra]);
    if (t === 5) slots[3] = [[flip ? 'basic' : 'weighted', 2]];
  }
  gear.inventory = participantLoadout(slots).inventory;
  gear.rerolls = Math.min(gear.rerolls, 3 + (t >= 3 ? 1 : 0));
  return gear;
}

export function setup(o: Options) {
  const { chapter: ch, kingdom: id, role, seed } = o;
  if (!Number.isInteger(ch) || ch < KINGDOMS[id].chapter || ch > 250)
    throw Error('Check Chapter and Kingdom eligibility.');
  let worldSeed = seed;
  for (let i = 0; kingdomForChapter(worldSeed, ch) !== id; i++) {
    if (i >= 250) throw Error('Try another seed.');
    worldSeed = seed + '-' + i;
  }
  const s = guardCamp(id, 0, undefined, ch, worldSeed, 33);
  const king = role === 'Guardian',
    leg = role === 'Police' ? (o.leg ?? 4) : 6,
    round = 6 * (ch - 1) + leg;
  const g = guardian(id, 33);
  const b = o.build;
  equipReview(
    s,
    b === 'developing' ? 2 : b === 'established' ? 3 : 5,
    b === 'basic' ? 'starter' : b === 'exceptional' ? 'extreme' : b === 'strong' ? 'heart' : 'balanced',
  );
  s.rulesRevision = 33;
  // Controlled human scale, constant across all opponent models and overrides.
  const scale = targetForRound(ch * 6, null, undefined, undefined, 33) / 400n;
  s.infernoMultiplier =
    ch === 1 || b === 'basic'
      ? 1n
      : scale / BigInt(b === 'exceptional' ? 1 : b === 'strong' ? 2 : b === 'established' ? 3 : 4) || 1n;
  s.gold = 40;
  if (role === 'Hexer') s.shop!.road = 'hexer';
  const gear =
    role === 'Guardian'
      ? signatureKing(seed, ch, id)
      : role === 'Hexer'
        ? hexerGear(ch, seed, o.curse ?? 'greedy')
        : worldGear(s, role, seed);
  const opponent = specialize('opponent' in gear ? gear.opponent : gear.loadout, o, role, round);
  if (opponent.reviewPower && o.pair) opponent.reviewPair = true;
  const ap = 'ap' in gear ? gear.ap : gear.settings.baseAP.opponent;
  const terms = battleTerms(
    s,
    round,
    {
      source: king ? 'king:' + id : role,
      opponentName: king ? g.king : role,
      opponent,
      kind: king ? 'finalTrial' : 'additional',
      humanTrial: king ? g.mechanic : undefined,
      initiative: king
        ? 'guardian'
        : role === 'Enforcer'
          ? 'debt'
          : role === 'Police'
            ? o.failed
              ? 'failedEscape'
              : 'policeAttack'
            : 'generic',
    },
    { at: 'map' } as import('../../game/encounterRoutes').Stop,
  );
  const config: BattleConfig = {
    id: 'power-lab/' + seed,
    seed,
    round,
    referenceGoal: terms.referenceGoal,
    endZone: terms.endZone,
    first: o.first ?? terms.first,
    baseAP: { human: 1, opponent: ap },
    encounter: king ? 'mandatoryTrial' : 'oneTime',
    names: { human: 'You', opponent: king ? g.king : role },
    opponent,
    human: {
      inventory: s.diceInventory,
      hands: availableHandIds(s),
      gold: s.gold,
      temper: s.temper,
      rerolls: 3,
      upgrades: s.battleUpgrades,
      origin: { runId: 'power-lab', state: s, additional: !king, trial: king ? g.mechanic : undefined },
    },
  };
  const ally = o.ally && worldGear(s, o.ally, seed + '/ally');
  const controller = gear.controller;
  const battle = ally
    ? new TeamBattle({
        ...config,
        ally: specialize(ally.loadout, o, o.ally!, round),
        allyAP: ally.ap,
        controllers: { ally: ally.controller, opponent: controller },
        attempt: 'review',
        assistanceSource: 'voluntary',
        scheduled: true,
        windows: [],
      })
    : new CompetitiveBattle(config);
  return { battle, controller, config, guardian: king ? g : undefined, terms, worldSeed };
}
export type Match = ReturnType<typeof setup>;
export function pilot(b: Match['battle']): BattleAction {
  const board = b.inspect('human').board;
  if (board.boss?.type === 'warden' && board.boss.startingDieId === null)
    return { type: 'UNLOCK_WARDEN_DIE', dieId: board.boss.encounterDieIds[0] };
  if (b.status('human').stage === 'recovery') return { type: 'DECLINE_RECOVERY' };
  let best: BattleAction | undefined,
    value = -1n;
  for (const p of battlePlays(board)) {
    const v = canonicalPlayPreview(board, p.hand, p.dieIds, 0, p.qualificationClaims).score;
    if (v > value) {
      value = v;
      best = p;
    }
  }
  const ids: number[] = [];
  if (!best) recoveryRoll(board, (i) => ids.push(i));
  return best ?? { type: 'MANUAL_REROLL', dieIds: ids };
}
