import {
  adjustedFavor,
  contacts,
  facts,
  favorValue,
  interactionHistory,
  owners,
  remember,
  validFavor,
  validateMemory,
  type Contact,
  type Fact,
  type Memories,
  type Relationship,
} from './relationships';
export { npcFavor } from './relationships';
import { FINAL_RIGHT_HAND_ORDER, rightHand } from './hands';
import { emptyQuestJournal, type QuestJournal } from './quests';

// Recurring growth is independent of equipment, controller tier and scheduling.
// All rates and balances below are integer quarter-levels.
export const recurring = {
  Wanderer: { start: 1, rate: 3 },
  Police: { start: 1, rate: 4 },
  Hunter: { start: 1, rate: 4 },
  Enforcer: { start: 2, rate: 4 },
} as const;
export type Recurring = keyof typeof recurring;
export const recurringIds = Object.keys(recurring) as Recurring[];
type Favor = QuestJournal['favor'];
type Character = Contact;
export interface Development {
  quarters: number;
  rate: number;
}
export type NpcInteraction = {
  sequence: number;
  chapter: number;
  source: string;
  target: Character;
  growth?: 1 | -1;
  favor?: 1 | -1;
};
interface Progress {
  patrol?: {checked:number[]; suppressed?:boolean};
  // Omitted when advancing to a fresh Chapter or restoring its opening checkpoint.
  volunteered?: Partial<Record<import('./intervention').Volunteer, string>>;
  chapter: number;
  characters: Record<Recurring, Development>;
  memory?: Memories;
  education?: import('./combatProfiles').Education;
  last?: NpcInteraction | (InteractionId & { target: Contact; outcome: Fact });
}
export type NpcProgression = Progress & { opening: Progress & { favor: Favor } };
export type World = { npcProgression: NpcProgression; quests?: QuestJournal };

function checked(n: number) {
  if (!Number.isSafeInteger(n) || n < 1) throw Error('Invalid or overflowing NPC progression.');
  return n;
}
function validChange({ source, target, growth, favor }: NpcInteraction) {
  return (
    typeof source === 'string' &&
    source.length > 0 &&
    source.length <= 80 &&
    (growth !== undefined || favor !== undefined) &&
    (growth === undefined || (Object.hasOwn(recurring, target) && (growth === 1 || growth === -1))) &&
    (favor === undefined || (Object.hasOwn(owners, target) && (favor === 1 || favor === -1)))
  );
}
function verify(p: Progress) {
  checked(p.chapter);
  if (p.patrol) {
    const {checked:rounds,suppressed}=p.patrol;
    if(!Array.isArray(rounds) || new Set(rounds).size!==rounds.length ||
       rounds.some(round=>![1,2,4,5].includes(round-(p.chapter-1)*6)) ||
       (suppressed!==undefined && typeof suppressed!=='boolean')) throw Error('Invalid Chapter patrols');
  }
  if (p.volunteered && Object.entries(p.volunteered).some(([id, key]) =>
    !['Wanderer', 'Hunter'].includes(id) || typeof key !== 'string' || !key))
    throw Error('Invalid intervention record');
  if (p.education) {
    for (const [key, entry] of Object.entries(p.education)) {
      if (
        !rightHand(key as import('./types').HandId) ||
        checked(entry.chapter) > p.chapter ||
        checked(entry.level) > Math.floor(p.characters.Wanderer.quarters / 4)
      )
        throw Error('Invalid education');
      checked(entry.baseline);
    }
  }
  for (const id of recurringIds) {
    const row = p.characters[id];
    checked(row.quarters);
    if (!Number.isInteger(row.rate) || row.rate < 2 || row.rate > 6) throw Error('Invalid NPC growth.');
  }
  if (p.memory !== undefined) validateMemory(p.memory, p.chapter);
  if (p.last) {
    checked(p.last.sequence);
    if (
      checked(p.last.chapter) > p.chapter ||
      !validId(p.last) ||
      ('outcome' in p.last
        ? !facts.includes(p.last.outcome) || !contacts.includes(p.last.target)
        : !validChange(p.last))
    )
      throw Error('Invalid NPC interaction.');
  }
}
function capture(progress: Progress, favor: Favor): NpcProgression {
  return { ...progress, opening: structuredClone({ ...progress, favor }) };
}
export function initialProgression(chapter = 1, favor: Favor = {}): NpcProgression {
  const characters = {} as Progress['characters'];
  for (const id of recurringIds) {
    const { start, rate } = recurring[id];
    characters[id] = { quarters: start * 4, rate };
  }
  return advanceProgression(capture({ chapter: 1, characters }, favor), chapter, favor);
}
export function advanceProgression(
  p: NpcProgression,
  chapter: number,
  favor: Favor = {},
  visit?: import('./merchant').MerchantVisit,
): NpcProgression {
  const elapsed = checked(chapter) - p.chapter;
  if (elapsed <= 0) return p;
  const characters = {} as Progress['characters'];
  for (const id of recurringIds) {
    const { quarters, rate } = p.characters[id];
    characters[id] = { quarters: checked(quarters + elapsed * rate), rate };
  }
  // Only the latest shelf persists. Fold a prior visit once before its replacement.
  let memory = p.memory;
  if (visit && visit.chapter < chapter && visit.chapter > (memory?.Merchant?.latest ?? 0))
    memory = {
      ...memory,
      Merchant: remember(memory?.Merchant, visit.chapter, { purchases: visit.purchases }),
    };
  return capture(
    {
      chapter,
      characters,
      ...(p.education && { education: p.education }),
      ...(p.last && { last: p.last }),
      ...(memory && { memory }),
    },
    favor,
  );
}
export function normalizeProgression(world: World, chapter: number) {
  const p = world.npcProgression;
  if (p === undefined) {
    world.npcProgression = initialProgression(chapter, world.quests?.favor);
    return;
  }
  verify(p);
  verify(p.opening);
  if (
    p.chapter !== p.opening.chapter ||
    (p.opening.last?.sequence ?? 0) > (p.last?.sequence ?? 0) ||
    recurringIds.some((id) => p.opening.characters[id].quarters !== p.characters[id].quarters) ||
    Object.entries(p.opening.favor).some(
      ([k, n]) => !(k==='hexer'||Object.values<string>(owners).includes(k)) || !validFavor(n),
    )
  )
    throw Error('Inconsistent NPC checkpoint.');
}
/** A detached view for checkpoint consumers. No live Time Machine command uses it. */
export function openingWorld(world: Parameters<typeof interactionHistory>[0]): World {
  const { favor, ...progress } = structuredClone(world.npcProgression.opening);
  // Archived contracts and receipts stay with the parent. Project only prior Chapters.
  const past = { ...world, historyV2: world.historyV2, npcProgression: capture(progress, favor) };
  const memory: Memories = {};
  for (const id of contacts) {
    const row = interactionHistory(past, id, progress.chapter);
    if (row) memory[id] = row;
  }
  if (Object.keys(memory).length) progress.memory = memory;
  return {
    npcProgression: capture(progress, favor),
    quests: {
      ...emptyQuestJournal(),
      favor,
      excluded: FINAL_RIGHT_HAND_ORDER.every((h) => progress.education?.[h]) ? ['pilgrim'] : [],
    },
  };
}
export function npcLevel(world: World, id: Recurring, chaptersAhead = 0) {
  const { quarters, rate } = world.npcProgression.characters[id];
  if (!Number.isSafeInteger(chaptersAhead) || chaptersAhead < 0) throw Error('Invalid projection.');
  return Math.floor(checked(quarters + rate * chaptersAhead) / 4);
}

// The ordinal is assigned once by the authoritative transaction, never by a UI callback.
export type InteractionId = { chapter: number; sequence: number; source: string };
type Change = { target: Contact; favor?: number; growth?: 1 | -1 };
export interface Consequence {
  actor: Contact;
  outcome: Fact;
  changes: readonly Change[];
}
function validId(id: InteractionId) {
  return (
    typeof id.source === 'string' &&
    id.source.length > 0 &&
    id.source.length <= 80 &&
    Number.isSafeInteger(id.sequence)
  );
}
function commit(
  w: World,
  id: InteractionId,
  changes: readonly Change[],
  last: NonNullable<Progress['last']>,
) {
  const p = w.npcProgression;
  if (!validId(id) || id.chapter !== p.chapter || id.sequence !== (p.last?.sequence ?? 0) + 1) return false;
  const seen = new Set<Contact>();
  const rates = { ...p.characters };
  const balances = { ...w.quests?.favor };
  let writeFavor = false;
  for (const change of changes) {
    const { target, growth, favor } = change;
    if (seen.has(target) || !contacts.includes(target) || (favor === undefined && growth === undefined))
      return false;
    seen.add(target);
    if (growth !== undefined) {
      if (!Object.hasOwn(recurring, target) || (growth !== 1 && growth !== -1)) return false;
      const key = target as Recurring;
      rates[key] = { ...rates[key], rate: Math.max(2, Math.min(6, rates[key].rate + growth)) };
    }
    if (favor !== undefined) {
      if (!Object.hasOwn(owners, target) || !Number.isSafeInteger(favor)) return false;
      const key = owners[target as Relationship];
      balances[key] = adjustedFavor(favorValue(balances, key), favor);
      writeFavor = true;
    }
  }
  const memory =
    'outcome' in last
      ? { ...p.memory, [last.target]: remember(p.memory?.[last.target], id.chapter, { [last.outcome]: 1 }) }
      : undefined;
  if (writeFavor) (w.quests ??= emptyQuestJournal()).favor = balances;
  p.characters = rates;
  if (memory) p.memory = memory;
  p.last = last;
  return true;
}

// Callers supply a trusted, authored table. No Action accepts a table or a delta.
export function resolveInteraction<K extends string>(
  w: World,
  id: InteractionId & { source: K },
  rules: Readonly<Record<K, Consequence>>,
) {
  if (!Object.hasOwn(rules, id.source)) return false;
  const { actor, outcome, changes } = rules[id.source];
  if (!contacts.includes(actor) || !facts.includes(outcome)) return false;
  return commit(w, id, changes, {
    chapter: id.chapter,
    sequence: id.sequence,
    source: id.source,
    target: actor,
    outcome,
  });
}

// Compatibility entry for the existing progression lab and its single-target receipts.
export function applyNpcInteraction(world: World, receipt: NpcInteraction, authorizedTarget: Character) {
  if (!validChange(receipt) || receipt.target !== authorizedTarget) return false;
  const { source, target, chapter, sequence, growth, favor } = receipt;
  return commit(world, receipt, [receipt], {
    source,
    target,
    chapter,
    sequence,
    ...(growth && { growth }),
    ...(favor && { favor }),
  });
}
