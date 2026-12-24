import type { Launch } from '../game/battlePersistence';
import { maxNpcTraining } from '../game/combatProfiles';
import { HANDS, handMultiplier } from '../game/hands';
import type { KingdomId } from '../game/kingdoms';
import type { HandId } from '../game/types';

// Review-only estimates of natural PIPS for a made combination, never scoring inputs.
const candidates: Record<KingdomId, [HandId, number]> = {
  draconian: ['fourKind', 14],
  clockwork: ['smallStraight', 14],
  hypnotized: ['twoPair', 14],
  corrupted: ['threeKind', 10.5],
  vassalized: ['fullHouse', 17.5],
  feudal: ['largeStraight', 17.5],
  militant: ['ones', 1.5],
};

export function specialize(launch: Launch, id: KingdomId, model: string) {
  const [hand, pips] = candidates[id];
  const gear = launch.offer.opponent;
  if (!['A','B','C','D'].includes(model) || launch.offer.source !== 'king:' + id ||
      (HANDS[hand].size ?? 1) > gear.inventory.roster.length) throw Error('Invalid signature review');
  const levels = gear.levels ??= {};
  const original = levels[hand] ?? 1;
  if (model !== 'A') {
    if (!gear.hands.includes(hand)) gear.hands = [...gear.hands, hand];
    const chapter = Math.min(5, launch.offer.npcLevel!);
    const target = (model === 'D' ? 225 : 90) * ((chapter + 1) / 2) ** 2;
    let level = original;
    while (level < maxNpcTraining && handMultiplier(hand, level) * pips < target) level++;
    if (model === 'B') {
      let budget = level - original;
      // Spend rank and Chance surplus first. Never remove a Hand or its base level.
      for (const h of gear.hands) {
        if (h === hand) continue;
        const take = Math.min(budget, (levels[h] ?? 1) - 1);
        if (take) levels[h] = levels[h]! - take;
        budget -= take;
      }
      level -= budget;
    }
    levels[hand] = level;
  }
  return {hand, level: levels[hand] ?? 1, available: gear.hands.includes(hand)};
}
