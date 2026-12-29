import { assignmentReview } from './assignmentReview';
import { revengeRoll } from '../game/retaliation';
import { currentQuest } from '../game/quests';
export const curses = ['greedy', 'hollow', 'jealous', 'brittle', 'pandora', 'diminished'] as const;
export function revengeReview(curse: string, scenario = '', results = false, gold = 80, build = '', revision:30|34=30) {
  if (!curses.some((c) => c === curse)) throw Error('Unknown curse');
  for (let i = /^seed[0-9]{1,3}$/.test(scenario) ? Number(scenario.slice(4)) : 0; i < 300; i++) {
    const s = assignmentReview(
      'hexer',
      2,
      'fail',
      scenario === 'old' ? 29 : revision,
      results,
      scenario === 'first' ? 0 : scenario === 'friendly' ? 2 : ['safe', 'risk'].includes(scenario) ? -1 : -2,
      i,
    );
    i = Number(s.seed.split('-').at(-1));
    if (currentQuest(s)?.curse?.type !== curse) continue;
    if (
      (scenario === 'safe' && revengeRoll(s.seed, 5) < 0.5) ||
      (scenario === 'risk' && revengeRoll(s.seed, 5) >= 0.5)
    )
      continue;
    s.gold = Math.max(0, Math.min(10000, Math.trunc(gold) || 0));
    if (build === 'strong' || build === 'medium')
      for (const h of [
        'ones',
        'twos',
        'threes',
        'fours',
        'fives',
        'sixes',
        'chance',
        'pair',
        'twoPair',
        'threeKind',
        'fourKind',
        'fullHouse',
        'smallStraight',
        'largeStraight',
      ])
        s.handLevels[h] = build === 'strong' ? 20 : 4;
    if (scenario === 'collision')
      s.routing = {
        stops: [{ at: 'map', kind: 'additional', source: 'cartel-debt', initiative: 'debt', round: 30 }],
      };
    return s;
  }
  throw Error('No matching rejected gift');
}
