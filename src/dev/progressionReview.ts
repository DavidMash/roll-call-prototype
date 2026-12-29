import { newRun } from '../game/engine';
import { Resolver } from '../game/effects';
import { createCollectibleDie } from '../game/dice';
import { placeFlameInstance } from '../game/flames';
import { createDieEffect } from '../game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { appendEvidenceRound } from './evidenceRound';

// Synthetic inputs only. The real resolver owns evaluation, settlement and subsequent play.
export function progressionReview(key: string) {
  const s = newRun('progression-' + key, undefined, { rulesRevision: 32 }).state;
  const resolver = new Resolver(s);
  if (key === 'bridge' || key === 'overflow') {
    s.round = 18;
    s.campLevel = 4;
    resolver.enterChapterIfNeeded(s.round);
    const a = placeFlameInstance(s, 'speedDemon', 100);
    const b = placeFlameInstance(s, 'heavyHitters', 100);
    const die = createCollectibleDie(s.diceInventory.nextDieId++, 'basic', key === 'bridge' ? 10 : 30000);
    s.diceInventory.instances[die.id] = die;
    s.diceInventory.storage[0] = die.id;
    for (let round = 13; round <= 18; round++)
      appendEvidenceRound(
        s,
        round,
        round === 16
          ? []
          : [
              { instanceId: a.instanceId, factor: 4 },
              { instanceId: b.instanceId, factor: 3 },
            ],
      );
    s.chapterLifecycle[3] = {specialOfferConsumed:true, infernoEvidenceThrough:s.nextHistorySeq-1};
    resolver.startChapterInferno();
    resolver.advanceChapterInferno();
  } else if (key === 'match' || key === 'mixed') {
    s.round = 10;
    s.campLevel = 4;
    s.temper = 50;
    resolver.enterChapterIfNeeded(s.round);
    const [a, b] = rosterDice(s);
    a.effects = [createDieEffect(a.id, 'jackpot', 2)];
    b.effects = [createDieEffect(b.id, key === 'match' ? 'jackpot' : 'bonus', 3)];
    syncActiveDiceProjection(s);
    resolver.openShop();
    delete s.shop!.arrival;
    s.shop!.stage = 'forge';
  } else {
    s.gold = key === 'cap' ? 2560 : key === 'early' ? 0 : 65;
    s.stats.rounds[0].goldBefore = s.gold;
    if (key === 'upgrade') {
      s.infernoRewards.upgrades.overkillTemperCap = 20;
      s.infernoRewards.claimedOfferIds.push('temperCapacity', 'temperCapacity2');
    }
    s.infernoMultiplier = 50n;
    s.target = 100n;
    s.stats.rounds[0].target = s.target;
  }
  return s;
}
