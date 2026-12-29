import { journey } from './camp/journey';
import { rosterDice } from '../game/inventory';
import { createDieEffect } from '../game/specialDice';
import { grantItem } from '../game/items';

export const stops = [
  'quest',
  'floor',
  'early',
  'castle',
  'absent',
  'police',
  'failed',
  'debt',
  'rewind',
  'collision',
  'defer',
] as const;
export type Example = (typeof stops)[number];

// These fixtures use disposable campaign storage. Only the departure inputs below
// are controlled. The scheduler, stock, Police decisions and combat stay live.
export function roadReview(example: Example) {
  const leg = {
    quest: 13,
    floor: 17,
    early: 14,
    castle: 18,
    absent: 18,
    police: 18,
    failed: 18,
    debt: 18,
    rewind: 13,
    collision: 18,
    defer: 13,
  }[example];
  const result = journey(example === 'failed' ? 'road-0' : 'castle-87', 27, 'right', 'leg-' + leg);
  const s = result.run.state;
  if (s.phase !== 'shop' || s.round + 1 !== leg || s.bust) throw Error('Missing review departure');
  if (example === 'rewind') grantItem(s, 'timeMachine');
  if (example === 'floor') s.gold = 40;
  if (example === 'early') s.gold = 100;
  if (example === 'castle') s.gold = 60;
  if (['police', 'failed', 'collision', 'defer'].includes(example)) {
    const [d] = rosterDice(s);
    d.effects = [createDieEffect(d.id, 'kingpin', 4), createDieEffect(d.id, 'bootleg', 4)];
  }
  if (example === 'collision' || example === 'debt')
    s.routing = {
      stops: [{ at: 'map', source: 'cartel-debt', kind: 'additional', initiative: 'debt', round: leg }],
    };
  return result;
}
