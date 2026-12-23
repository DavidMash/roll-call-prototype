import type { Launch } from '../game/battlePersistence';
import type { KingdomId } from '../game/kingdoms';
import type { HandId, SpecialDieType } from '../game/types';
import { createDieEffect } from '../game/specialDice';
import { maxNpcTraining } from '../game/combatProfiles';

const signatures: Record<KingdomId, SpecialDieType> = {
  draconian: 'weighted',
  clockwork: 'clockwork',
  hypnotized: 'mirror',
  corrupted: 'vintage',
  vassalized: 'teamPlayer',
  feudal: 'workout',
  militant: 'magnetic',
};

// Disposable review launches only. Never register an alternative with campaign or Daily.
export function reviewModel(launch: Launch, model: string | null, id: KingdomId) {
  if (!model || !['B', 'C', 'D', 'E'].includes(model)) return launch;
  const ch = launch.offer.npcLevel!;
  const opponent = launch.offer.opponent;
  const dice = Object.values(opponent.inventory.instances);
  if (model !== 'C') {
    const extra: HandId[] = ['fourKind', 'twoPair'];
    if (dice.length >= 5) extra.push('fullHouse');
    opponent.hands = [...new Set([...opponent.hands, ...extra])];
    const levels = (opponent.levels ??= {});
    for (const h of opponent.hands) {
      const focus = ['pair', 'threeKind', 'fullHouse', 'fourKind', 'twoPair', 'smallStraight'].includes(h);
      const bonus = focus ? Math.ceil(ch / 2) : 0;
      levels[h] = Math.min(maxNpcTraining, (levels[h] ?? 1) + bonus);
    }
  }
  if (model !== 'B') {
    for (const die of dice) {
      die.effects = die.effects.map((e) =>
        e.type === 'basic' ? createDieEffect(die.id, 'basic', e.level + Math.ceil(ch / 3)) : e,
      );
    }
  }
  if (model === 'E') {
    const die = dice.at(-1)!;
    die.effects = [createDieEffect(die.id, signatures[id], Math.min(3, Math.ceil(ch / 5)))];
  }
  return launch;
}
