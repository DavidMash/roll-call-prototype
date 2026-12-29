import {lessonTarget} from './assignment';
import { chapterNumberForRound, chapterRoundForRound } from './chapters';
import { availableRightHandIds, HANDS, handIsStructurallyImpossible, rightHand } from './hands';
import { availableRanks } from './dice';
import { rosterDice } from './inventory';
import { applyNpcInteraction, npcFavor, npcLevel, type World } from './npcProgression';

import { generateCombat } from './combatProfiles';
import type { Quest, QuestBehavior } from './quests';
import type { GameState, HandId } from './types';

export const demonstrations: Partial<Record<HandId, number>> = {
  pair: 4,
  threeKind: 3,
  twoPair: 3,
  smallStraight: 3,
  fullHouse: 2,
  largeStraight: 2,
  fourKind: 2,
  threePair: 1,
  fiveKind: 1,
  sixKind: 1,
  evenStraight: 1,
  oddStraight: 1,
  miniStraight: 3,
  wideStraight: 1,
  doubleTriple: 1,
  fullerHouse: 1,
  xlStraight: 1,
};
export type Lesson = {
  hand: HandId;
  banked: number;
  pending?: boolean;
  assistance?: 'guaranteed' | 'victory' | 'defeat' | 'escape';
};
export function graduated(w: World) {
  return (Object.keys(demonstrations) as HandId[]).every((h) => w.npcProgression.education?.[h]);
}
export const interventionRates = {
  Wanderer: [0, 10, 25, 40],
  Hunter: [0, 0, 10, 20],
  graduated: 60,
} as const;
export function assistance(w: World) {
  const q = w.quests?.contracts.at(-1);
  if (
    q?.lesson &&
    q.chapter === w.npcProgression.chapter &&
    ((q.arrival&&q.stage==='completed')||!['declined', 'completed', 'unsuccessful', 'refused'].includes(q.stage))
  ) {
    if (q.lesson.assistance === 'guaranteed') return { kind: 'quest', percent: 100, hearts: 2 } as const;
    return { kind: 'unavailable', percent: 0, hearts: 1 } as const;
  }
  const percent = graduated(w)
    ? interventionRates.graduated
    : interventionRates.Wanderer[Math.max(0, npcFavor(w, 'Wanderer') ?? 0)];
  return { kind: 'voluntary', percent, hearts: 1 } as const;
}
// Require a natural witness. Do not promise a lesson on the strength of a
// consumable invocation, a future Forge or a face change after acceptance.
function naturalWitness(hand: HandId, pools: number[][]) {
  const { size, groups } = HANDS[hand];
  // Bind each required face to a different physical Die. At most 128 slot masks.
  function fits(pattern: number[]) {
    let masks = new Set([0]);
    for (const rank of pattern) {
      const next = new Set<number>();
      for (const mask of masks)
        for (let i = 0; i < pools.length; i++) {
          if (!(mask & (1 << i)) && pools[i].includes(rank)) next.add(mask | (1 << i));
        }
      if (!next.size) return false;
      masks = next;
    }
    return true;
  }
  if (hand === 'oddStraight') return fits([1, 3, 5]);
  if (hand === 'evenStraight') return fits([2, 4, 6]);
  const ranks = [...new Set(pools.flat())];
  if (hand === 'wideStraight') return ranks.some((n) => fits([n, n, n + 1, n + 1, n + 2, n + 2]));
  if (!groups) return ranks.some((n) => fits(Array.from({ length: size! }, (_, i) => n + i)));
  function match(chosen: number[]): boolean {
    if (chosen.length === groups!.length) return fits(chosen.flatMap((n, i) => Array(groups![i]).fill(n)));
    return ranks.some((n) => !chosen.includes(n) && match([...chosen, n]));
  }
  return match([]);
}
export function candidates(s: GameState) {
  const ahead = Math.max(0, chapterNumberForRound(s.round) - s.npcProgression.chapter);
  const count = generateCombat('Wanderer', npcLevel(s, 'Wanderer', ahead), s.seed).dice.length;
  const pools = rosterDice(s).map(availableRanks);
  const size = Math.min(count, pools.length);
  return availableRightHandIds(s).filter(
    (h) =>
      !s.npcProgression.education?.[h] && !handIsStructurallyImpossible(h, size) && naturalWitness(h, pools),
  );
}
export const teacher: QuestBehavior = {
  eligible: (s) => candidates(s).length > 0,
  generate(s, rng) {
    const options = candidates(s);
    const weight = (h: HandId) => Math.max(1, 7 - HANDS[h].size!);
    let ticket = rng.parameters.next() * options.reduce((sum, h) => sum + weight(h), 0);
    const hand = options.find((h) => (ticket -= weight(h)) < 0);
    if (!hand || !demonstrations[hand]) throw Error('Missing lesson');
    const required = demonstrations[hand],
      name = HANDS[hand].name;
    return {
      lesson: { hand, banked: 0 },
      progress: { [hand]: 0 },
      terms: {
        objective: 'A HELPING HAND',
        requirements: [{ id: hand, label: name, required }],
        highRisk: false,
        failOnBust: false,
        expectedGold: 0,
        failureConditions: ['Finish before the Final Trial and win together.'],
        settlementMode: 'confirm',
        dialogue: [
          "You're headed for the castle, too?",
          'I know my way around a few Dice…',
          'But how do you play ' + name + '?',
          'Would you mind showing me?',
        ],
      },
    };
  },
  prepareSettlement(_s, q) {
    if (q.lesson?.assistance !== (q.arrival?'guaranteed':'victory')) q.failure ??= 'The lesson was unfinished before the Final Trial.';
    q.terms.settlementDialogue = [
      q.failure ? "Maybe I'll get it next time." : q.arrival?'I’ll help you in the Final Trial.':'We did it! Thanks for showing me how.',
    ];
  },
};
export function demonstrate(s: GameState, q: Quest, hand: HandId) {
  const l = q.lesson;
  if (
    !l ||
    q.stage !== 'active' ||
    l.hand !== hand ||
    s.participant ||
    chapterNumberForRound(s.round) !== q.chapter ||
    chapterRoundForRound(s.round) === 6 ||
    q.progress[hand] >= q.terms.requirements[0].required
  )
    return false;
  q.progress[hand]++;
  return true;
}
export function lessonChange(s: GameState, q: Quest, step: 1 | -1) {
  if (
    !applyNpcInteraction(
      s,
      {
        source: step === 1 ? 'lesson' : 'decline',
        sequence: (s.npcProgression.last?.sequence ?? 0) + 1,
        chapter: q.chapter,
        target: 'Wanderer',
        growth: step,
        favor: step,
      },
      'Wanderer',
    )
  )
    throw Error('Invalid lesson receipt');
}
export function learn(s: GameState, q: Quest) {
  const p = s.npcProgression,
    l = q.lesson!;
  if (
    q.stage !== 'active' ||
    l.assistance ||
    p.education?.[l.hand] ||
    !rightHand(l.hand) ||
    l.banked !== lessonTarget(demonstrations[l.hand]!,q.arrival)
  )
    throw Error('Invalid demonstration');
  const baseline = Math.max(1, Math.ceil((s.handLevels[l.hand] ?? 1) / 2));
  if (!Number.isSafeInteger(baseline)) throw Error('Invalid Training');
  lessonChange(s, q, 1);
  p.education = {
    ...p.education,
    [l.hand]: { level: npcLevel(s, 'Wanderer'), chapter: q.chapter, baseline },
  };
  if (graduated(s)) {
    const j = s.quests!;
    j.favor.pilgrim = 3;
    if (!j.excluded.includes('pilgrim')) j.excluded.push('pilgrim');
  }
  l.assistance = 'guaranteed';
  l.pending = true;
}
export function validateLesson(q: Quest) {
  const l = q.lesson;
  if (!l) return;
  const r = q.terms.requirements[0];
  if (
    q.character !== 'pilgrim' ||
    q.terms.requirements.length !== 1 ||
    !rightHand(l.hand) ||
    r?.id !== l.hand ||
    r.required !== lessonTarget(demonstrations[l.hand]!,q.arrival) ||
    !Number.isSafeInteger(l.banked) ||
    l.banked < 0 ||
    !Number.isSafeInteger(q.progress[l.hand]) ||
    l.banked > q.progress[l.hand] ||
    q.progress[l.hand] > r.required ||
    (l.pending !== undefined &&
      (l.pending !== true || q.stage !== 'active' || l.assistance !== 'guaranteed')) ||
    (l.assistance !== undefined &&
      (!['guaranteed', 'victory', 'defeat', 'escape'].includes(l.assistance) || l.banked !== r.required))
  )
    throw Error('Invalid teaching Quest');
}
