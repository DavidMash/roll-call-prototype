import {
  applyNpcInteraction,
  initialProgression,
  resolveInteraction,
  type Consequence,
  type World,
} from '../game/npcProgression';
import { owners, type Contact, type Relationship, type Policy } from '../game/relationships';

// Hypothetical design probes. None are imported by gameplay or Daily registration.
export const examples = {
  'Help Wanderer': {
    actor: 'Wanderer',
    outcome: 'completed',
    changes: [{ target: 'Wanderer', favor: 1, growth: 1 }],
  },
  'Reject Wanderer': {
    actor: 'Wanderer',
    outcome: 'declined',
    changes: [{ target: 'Wanderer', favor: -1, growth: -1 }],
  },
  'Betray Wanderer': {
    actor: 'Wanderer',
    outcome: 'betrayed',
    changes: [{ target: 'Wanderer', favor: -3, growth: -1 }],
  },
  'Decline business': { actor: 'Cartel', outcome: 'declined', changes: [] },
  'Accept agreement': { actor: 'Cartel', outcome: 'accepted', changes: [] },
  'Accidental failure': { actor: 'Cartel', outcome: 'failed', changes: [{ target: 'Cartel', favor: -1 }] },
  'Undetected delivery': {
    actor: 'Cartel',
    outcome: 'completed',
    changes: [
      { target: 'Cartel', favor: 1 },
      { target: 'Enforcer', growth: 1 },
    ],
  },
  'Surrender Contraband': {
    actor: 'Police',
    outcome: 'confrontations',
    changes: [
      { target: 'Police', favor: 1 },
      { target: 'Cartel', favor: -3 },
    ],
  },
  'Escape Police': { actor: 'Police', outcome: 'confrontations', changes: [{ target: 'Police', favor: -1 }] },
  'Defeat Police': { actor: 'Police', outcome: 'confrontations', changes: [{ target: 'Police', favor: -1 }] },
} as const satisfies Record<string, Consequence>;
export type Example = keyof typeof examples;
export const variants: Policy = {
  Wanderer: [{ min: 2, variant: 'assistance' }, { max: -2, variant: 'refusal' }, { variant: 'ordinary' }],
  Caravan: [{ min: 2, variant: 'improved' }, { max: -2, variant: 'restricted' }, { variant: 'ordinary' }],
  Collector: [{ min: 2, variant: 'improved' }, { variant: 'ordinary' }],
  Merchant: [{ min: 1, variant: 'improved' }, { variant: 'ordinary' }],
  Hunter: [{ max: -3, variant: 'replacement' }, { min: 2, variant: 'improved' }, { variant: 'ordinary' }],
  Cartel: [{ max: -2, variant: 'refusal' }, { variant: 'ordinary' }],
  Enforcer: [{ max: -2, variant: 'confrontation' }],
  Police: [{ max: -2, variant: 'confrontation' }],
};
export function simulate(w: World, source: Example) {
  const p = w.npcProgression;
  return resolveInteraction(
    w,
    { source, chapter: p.chapter, sequence: (p.last?.sequence ?? 0) + 1 },
    examples,
  );
}
export function adjust(w: World, id: Contact, growth?: 1 | -1, favor?: 1 | -1) {
  const p = w.npcProgression;
  if (
    !applyNpcInteraction(
      w,
      { chapter: p.chapter, sequence: (p.last?.sequence ?? 0) + 1, source: 'lab', target: id, growth, favor },
      id,
    )
  )
    throw Error('Invalid development interaction');
}
export function resetContact(w: World, id: Contact) {
  const p = w.npcProgression;
  for (const part of [p, p.opening]) {
    if (id in part.characters) {
      const key = id as keyof typeof part.characters;
      part.characters[key] = initialProgression(p.chapter).characters[key];
    }
    if(id==='Wanderer')delete part.education;
    if (part.memory) delete part.memory[id];
  }
  if (Object.hasOwn(owners, id)) {
    const key = owners[id as Relationship];
    if (w.quests) delete w.quests.favor[key];
    delete p.opening.favor[key];
  }
  // Retain the transaction ordinal so older receipts cannot become valid again.
}
