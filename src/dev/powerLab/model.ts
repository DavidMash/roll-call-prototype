import { CompetitiveBattle, type BattleConfig } from '../../game/battle';
import { TeamBattle } from '../../game/teamBattle';
import { battleTerms } from '../../game/battleTerms';
import { targetForRound } from '../../game/goals';
import { guardian, KINGDOMS, kingdomForChapter, type KingdomId } from '../../game/kingdoms';
import { availableHandIds } from '../../game/hands';


import type { ParticipantLoadout } from '../../game/participants';
import type { HandId } from '../../game/types';
import type { NpcPower } from '../../game/participantScope';
import { guardCamp } from '../guardianFixture';
import { signatureKing, signatureFloors } from '../king';

import { equipReview } from '../pressureReview';
import { worldGear } from '../teamFixtures';
import { hexerGear } from '../alliedTrial';

import {
  coefficients,
  develop,
  npcColor,
  phase,
  progressionPower,
  ratio,
  themedInventory,
  type Role,
} from '../../game/npcPower';
export { coefficients };
export type Model = 'Current' | 'A' | 'B' | 'C' | 'Final';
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
export function power(
  round: number,
  role: Role,
  model: Model,
  color: string,
  rate = coefficients[role],
  manual = '',
): NpcPower | undefined {
  if (round <= 6 || model === 'Current') return;
  if (manual) {
    if (!/^\d{1,180}(\.\d{1,6})?$/.test(manual)) throw Error('Use a positive decimal POWER.');
    const [a, b = ''] = manual.split('.');
    const n = BigInt(a + b);
    return ratio(n, 10n ** BigInt(b.length), color);
  }
  return progressionPower(round, role, color, rate, model === 'C' ? 75 : 100);
}
export function specialize(gear: ParticipantLoadout, o: Options, role: Role, round: number) {
  const king = role === 'Guardian',
    ch = o.chapter;
  const color = npcColor(role, o.kingdom);
  if (o.model === 'Current' || ch === 1) return gear;
  if (o.model === 'Final') {
    const final = develop(gear, role, o.seed, round, o.kingdom);
    if (role === o.role) {
      final.npcPower = power(round, role, o.model, color, o.rate, o.manual);
      if (o.level) final.levels = Object.fromEntries(gear.hands.map((h) => [h, o.level!]));
    }
    return final;
  }
  const stage = o.stage ?? phase(ch),
    extra = o.model === 'C' ? 1 : 0;
  const t = o.model === 'A' ? 0 : stage;
  const base = [1, 1, 2, 2, 3, 3][t] + extra,
    focus = [2, 3, 4, 5, 6, 7][t] + 2 * extra;
  const preferred: HandId = king ? signatureFloors[o.kingdom][0] : 'threeKind';
  const primary = role === o.role;
  if (![stage, o.level ?? 1, o.rate ?? 100].every(Number.isSafeInteger) || stage < 1 || stage > 5)
    throw Error('Use whole values and equipment tiers 1–5.');
  gear.npcPower = power(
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
  gear.inventory = themedInventory(role, o.kingdom, o.seed, ch, t, extra);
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
  if (opponent.npcPower && o.pair) opponent.reviewPair = true;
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
export {pilot} from './pilot';
