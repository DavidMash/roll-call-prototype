import { targetForRound } from './goals';
import { addressedRng } from './rng';
import { KINGDOMS, type KingdomId } from './kingdoms';
import type { GameState, SpecialDieType } from './types';
import type { ParticipantLoadout } from './participants';
import type { NpcPower } from './participantScope';
import { createDiceInventory, createCollectibleDie, reconcileDieRankPool } from './dice';
import { createDieEffect } from './specialDice';

export const coefficients = { Guardian: 100, Police: 70, Enforcer: 120, Hexer: 85, Wanderer: 60, Hunter: 70 };
export type Role = keyof typeof coefficients;
export const themes: Record<KingdomId, SpecialDieType[]> = {
  draconian: ['bonus', 'furnace', 'brittle'],
  clockwork: ['weighted', 'clockwork', 'magic'],
  hypnotized: ['mirror', 'chameleon', 'bootleg'],
  corrupted: ['brittle', 'pandora', 'diminished'],
  vassalized: ['teamPlayer', 'hitchhiker', 'conjoined'],
  feudal: ['golden', 'greedy', 'furnace'],
  militant: ['workout', 'tank', 'doubleTime'],
};
const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);

export function progressionPower(
  round: number,
  role: Role,
  color: string,
  rate = coefficients[role],
  percent = 100,
) {
  if (round <= 6) return;
  const goal = (r: number) => targetForRound(r, null, undefined, undefined, 34);
  return ratio(goal(round) * BigInt(rate) * BigInt(percent), goal(((round - 1) % 6) + 1) * 10000n, color);
}
export function ratio(n: bigint, d: bigint, color: string): NpcPower {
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

export function npcColor(role: Role, kingdom?: KingdomId) {
  return role === 'Guardian'
    ? KINGDOMS[kingdom!].primary
    : { Police: '#76beff', Hexer: '#b4d798', Enforcer: '#ff776b', Hunter: '#62d1c8', Wanderer: '#b1a5ff' }[
        role
      ];
}
export function themedInventory(
  role: Exclude<Role, 'Hexer'>,
  kingdom: KingdomId | undefined,
  seed: string,
  ch: number,
  t: number,
  extra = 0,
) {
  const king = role === 'Guardian';
  const pool = king
    ? themes[kingdom!]
    : (
        {
          Police: ['weighted', 'bonus', 'clockwork'],
          Wanderer: ['bonus', 'weighted', 'hitchhiker'],
          Hunter: ['weighted', 'workout', 'bonus'],
          Enforcer: ['bonus', 'tank', 'workout'],
        } as const
      )[role];
  const flip = addressedRng(seed, 'power-lab/' + role, ch).next() < 0.5;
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

  const inventory = createDiceInventory();
  inventory.instances = {};
  inventory.nextDieId = slots.length;
  inventory.roster = slots.map((parts, id) => {
    const die = createCollectibleDie(id);
    die.effects = parts.map(([type, level]) => createDieEffect(id, type, level));
    reconcileDieRankPool(die);
    inventory.instances[id] = die;
    return id;
  });
  return inventory;
}

// Called only at initial entry. Captured offers own retries and replay.
export function develop(
  gear: ParticipantLoadout,
  role: Role,
  seed: string,
  round: number,
  kingdom?: KingdomId,
  education?: GameState['npcProgression']['education'],
): ParticipantLoadout {
  const chapter = Math.ceil(round / 6);
  if (chapter === 1) return gear;
  const t = phase(chapter);
  const preferred = role === 'Guardian' ? gear.signature?.hand : 'threeKind';
  const levels = Object.fromEntries(
    gear.hands.map((hand) => [
      hand,
      role === 'Wanderer' && education?.[hand]
        ? (gear.levels?.[hand] ?? 1)
        : hand === preferred
          ? Math.min(5, t + 2)
          : Math.min(2, t),
    ]),
  );
  return {
    ...gear,
    levels,
    npcPower: progressionPower(round, role, npcColor(role, kingdom)),
    ...(role !== 'Hexer' && {
      inventory: themedInventory(role, kingdom, seed, chapter, t),
      rerolls: Math.min(gear.rerolls, t >= 3 ? 4 : 3),
    }),
  };
}
