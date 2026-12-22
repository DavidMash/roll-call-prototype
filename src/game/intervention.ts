import { addressedRng } from './rng';
import type { Recurring, World } from './npcProgression';
import { npcFavor, type Relationship } from './relationships';
import { assistance, interventionRates } from './teaching';

export type Volunteer = 'Wanderer' | 'Hunter';
export type Intervention = {
  source: 'quest' | 'voluntary' | 'solo';
  selected?: Volunteer;
  eligible: Partial<Record<Volunteer, number>>;
  volunteers: Volunteer[];
};
export type InterventionPolicy = { hostile: boolean; solo?: boolean; organization?: Relationship };
export function selectIntervention(
  run: World & { seed: string; lives: number },
  opportunity: string,
  opponent: Recurring,
  trial: boolean,
  policy: InterventionPolicy,
): Intervention {
  const lesson = assistance(run);
  const allowed = (id: Volunteer) => id !== opponent && id !== policy.organization;
  if (trial && lesson.kind === 'quest') {
    if (policy.solo || !allowed('Wanderer')) throw Error('Incompatible teaching Trial');
    return { source: 'quest', selected: 'Wanderer', eligible: {}, volunteers: [] };
  }
  const decision: Intervention = { source: 'solo', eligible: {}, volunteers: [] };
  if (!policy.hostile || policy.solo) return decision;
  const roll = (key: string) => addressedRng(run.seed, 'ally-intervention', opportunity, key).next();
  let total = 0;
  for (const id of ['Wanderer', 'Hunter'] as const) {
    if (!allowed(id) || run.npcProgression.volunteered?.[id]) continue;
    const base =
      id === 'Wanderer'
        ? lesson.kind === 'voluntary'
          ? lesson.percent
          : 0
        : interventionRates.Hunter[Math.max(0, npcFavor(run, id) ?? 0)];
    const weight = Math.min(100, base * (run.lives === 1 ? 2 : 1));
    if (!weight) continue;
    decision.eligible[id] = weight;
    if (roll(id) * 100 < weight) {
      decision.volunteers.push(id);
      total += weight;
    }
  }
  if (total) {
    decision.source = 'voluntary';
    const [first, second] = decision.volunteers;
    decision.selected = !second || roll('choice') * total < decision.eligible[first]! ? first : second;
  }
  return decision;
}
