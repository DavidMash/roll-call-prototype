import { canonicalRunHistoryV2Events } from './runHistoryV2Timeline';
import { chapterNumberForRound } from './chapters';
import type { OrdinaryCharacter } from './characters';
import type { GameState } from './types';
import type { World } from './npcProgression';

// QuestJournal.favor remains the single live store. Storage keys are also legacy save IDs.
export type FavorOwner = OrdinaryCharacter | 'hexer' | 'merchant' | 'police';
export type Favor = Partial<Record<FavorOwner, number>>;
export const owners = {
  Wanderer: 'pilgrim',
  Police: 'police',
  Hunter: 'hunter',
  Caravan: 'caravan',
  Collector: 'collector',
  Merchant: 'merchant',
  Cartel: 'cartel',
  Gambler: 'gambler',
  Broker: 'broker',
  Hitman: 'hitman',
} as const satisfies Record<string, FavorOwner>;
export type Relationship = keyof typeof owners;
export type Contact = Relationship | 'Enforcer' | 'Hexer';
export const contacts: Contact[] = [...(Object.keys(owners) as Relationship[]), 'Enforcer', 'Hexer'];
export const dispositions: Partial<Record<Contact, Relationship>> = { Enforcer: 'Cartel' };
export const standings = [
  'Adversarial',
  'Hostile',
  'Distrustful',
  'Neutral',
  'Appreciative',
  'Friendly',
  'Devoted',
] as const;
export const validFavor = (n: number) => Number.isInteger(n) && n >= -3 && n <= 3;
export function classify(n: number) {
  if (!validFavor(n)) throw Error('Invalid Favor.');
  return standings[n + 3];
}
export function favorValue(journal: Favor | undefined, key: FavorOwner) {
  return journal?.[key] ?? 0;
}
export function adjustedFavor(value: number, delta: number) {
  if (!validFavor(value) || !Number.isSafeInteger(delta)) throw Error('Invalid Favor adjustment.');
  return Math.max(-3, Math.min(3, value + delta));
}
export function npcFavor(world: World, id: Contact) {
  if(id==='Hexer'&&world.quests?.favor.hexer!==undefined)return world.quests.favor.hexer;
  return Object.hasOwn(owners, id) ? favorValue(world.quests?.favor, owners[id as Relationship]) : undefined;
}
export function disposition(world: World, id: Contact) {
  return npcFavor(world, dispositions[id] ?? id);
}

export type Fact =
  | 'accepted'
  | 'declined'
  | 'completed'
  | 'failed'
  | 'refused'
  | 'betrayed'
  | 'confrontations'
  | 'purchases';
export type Memory = { first: number; latest: number; meetings: number } & Partial<Record<Fact, number>>;
export type Memories = Partial<Record<Contact, Memory>>;
export const facts: Fact[] = [
  'accepted',
  'declined',
  'completed',
  'failed',
  'refused',
  'betrayed',
  'confrontations',
  'purchases',
];
export function remember(
  previous: Memory | undefined,
  chapter: number,
  counts: Partial<Record<Fact, number>> = {},
): Memory {
  const next = {
    ...previous,
    first: Math.min(previous?.first ?? chapter, chapter),
    latest: Math.max(previous?.latest ?? chapter, chapter),
    meetings: (previous?.meetings ?? 0) + 1,
  };
  for (const key of facts) if (counts[key]) next[key] = (next[key] ?? 0) + counts[key]!;
  if (!Object.values(next).every((n) => Number.isSafeInteger(n) && n > 0))
    throw Error('Invalid relationship memory.');
  return next;
}
export function validateMemory(memory: Memories, chapter: number) {
  if (!memory || typeof memory !== 'object' || Array.isArray(memory))
    throw Error('Invalid relationship data.');
  for (const [key, row] of Object.entries(memory)) {
    if (
      !contacts.includes(key as Contact) ||
      !row ||
      !row.meetings ||
      !row.first ||
      !row.latest ||
      row.first > row.latest ||
      row.latest > chapter ||
      Object.entries(row).some(
        ([k, n]) =>
          !['first', 'latest', 'meetings', ...facts].includes(k) || !Number.isSafeInteger(n) || n < 1,
      )
    )
      throw Error('Invalid relationship evidence.');
  }
}

type Evidence = World & Partial<Pick<GameState, 'battleJournal' | 'merchant' | 'stats' | 'historyV2'>>;
// Read existing evidence on demand. Never increment counters for showing an offer or resuming playback.
export function interactionHistory(w: Evidence, id: Contact, before = Infinity) {
  let row = w.npcProgression.memory?.[id];
  if (row) row = { ...row };
  const key = id==='Hexer'?'hexer':owners[id as Relationship];
  for (const q of w.quests?.contracts ?? []) {
    if (q.character !== key || q.chapter >= before) continue;
    const decided = !['encounter', 'offer'].includes(q.stage);
    const outcome = q.settlement?.outcome;
    row = remember(row, q.chapter, {
      accepted: Number(decided && q.stage !== 'declined'),
      declined: Number(q.stage === 'declined'),
      completed: Number(outcome === 'completed'),
      failed: Number(outcome === 'unsuccessful'),
      refused: Number(outcome === 'refused'),
    });
  }
  for (const r of w.battleJournal?.receipts ?? [])
    if (r.opponentName === id && r.chapter < before) row = remember(row, r.chapter, { confrontations: 1 });
  if (id === 'Hexer')
    for (const e of w.stats?.hexerEvents ?? []) {
      const chapter = e.chapter ?? chapterNumberForRound(e.round);
      if (chapter < before && !w.quests?.contracts.some(q=>q.chapter===chapter&&q.curse) && (e.kind === 'manifestation' || e.kind === 'affliction'))
        row = remember(row, chapter);
    }
  const visit = w.merchant;
  if (id === 'Merchant' && visit && visit.chapter < before && (!row || visit.chapter > row.latest))
    row = remember(row, visit.chapter, { purchases: visit.purchases });
  // Earlier saves may still have ledger evidence preceding the first retained shelf.
  // Read it only for historical queries. A partial ledger must never affect a live transaction.
  if (id === 'Merchant' && (!row || row.first > 1)) {
    const cutoff = Math.min(before, row?.first ?? Infinity);
    let previous = 0;
    const events = w.historyV2 ?? [];
    const current = events.some(e=>e.kind==='checkpoint_restored' && e.preservedState==='chapter_opening')
      ? canonicalRunHistoryV2Events(events) : events;
    for (const e of current) {
      if (e.kind !== 'merchant_visit' || e.chapter >= cutoff || e.chapter < previous) continue;
      if (e.chapter !== previous) row = remember(row, e.chapter);
      previous = e.chapter;
      if (e.operation === 'bought' && row) row.purchases = (row.purchases ?? 0) + 1;
    }
  }
  return row;
}

export type Variant =
  | 'ordinary'
  | 'improved'
  | 'restricted'
  | 'assistance'
  | 'refusal'
  | 'confrontation'
  | 'replacement';
export type Policy = Partial<
  Record<Contact, readonly { min?: number; max?: number; met?: boolean; variant: Variant }[]>
>;
// A policy can propose a variant only. The scheduler owns opportunity and Chapter eligibility.
export function eligibleVariant(world: Evidence, id: Contact, policy: Policy) {
  const value = disposition(world, id);
  return policy[id]?.find(
    (r) =>
      (r.min === undefined || (value !== undefined && value >= r.min)) &&
      (r.max === undefined || (value !== undefined && value <= r.max)) &&
      (r.met === undefined || r.met === !!interactionHistory(world, id)),
  )?.variant;
}
