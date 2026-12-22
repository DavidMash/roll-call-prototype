import type { RulesRevision } from '../../game/rulesRevision';
import { ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { createCollectibleDie } from '../../game/dice';
import { availableShopStages, newRun } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { ALL_HAND_IDS } from '../../game/hands';
import { syncActiveDiceProjection } from '../../game/inventory';
import { grantItem } from '../../game/items';
import { chunkForResolution } from '../../game/ledger';
import { emptyQuestJournal, liveQuestRegistry, offerChapterQuest } from '../../game/quests';
import { createDieEffect } from '../../game/specialDice';

export const caravanFixtures = {
  caravanFirst:'Caravan · first meeting', caravanThree:'Caravan · 3 standard', caravanFour:'Caravan · 4 standard',
  caravanFive:'Caravan · 5 High Risk', caravanSix:'Caravan · 6 High Risk', caravanFavored:'Caravan · favored',
  caravanDistrusted:'Caravan · distrusted', caravanRoom:'Caravan · make room', caravanSuccess:'Caravan · successful handover',
  caravanBust:'Caravan · failed after Bust', caravanBreak:'Caravan · failed after break', caravanSale:'Caravan · failed after sale',
  caravanForged:'Caravan · Forged delivery', caravanCursed:'Caravan · Cursed delivery', caravanClone:'Caravan · cloned surplus',
  caravanRetained:'Caravan · retained Cargo', caravanRefusal:'Caravan · refusal', caravanEmpty:'Caravan · empty delivery',
  caravanPartial:'Caravan · partial Item rewards', caravanBeforeRewind:'Caravan · rewind before settlement', caravanAfterRewind:'Caravan · rewind after settlement',
} as const;
export type CaravanFixture = keyof typeof caravanFixtures;
export function isCaravanFixture(value: string): value is CaravanFixture { return Object.hasOwn(caravanFixtures,value); }

export function caravanStart(preset: CaravanFixture, rulesRevision: RulesRevision | undefined = preset.includes("Rewind") ? 17 : undefined) {
  const favor = preset === 'caravanDistrusted' ? -2 : ['caravanFavored','caravanPartial'].includes(preset) ? 2 : 0;
  const size = ['caravanSix','caravanRoom'].includes(preset) ? 6 : ['caravanFive','caravanBust','caravanPartial'].includes(preset) ? 5 :
    ['caravanFour','caravanFavored'].includes(preset) ? 4 : 3;
  const probe = newRun('caravan-probe', undefined, { rulesRevision }).state;
  const registry = liveQuestRegistry(probe.rulesRevision);
  let seed: string | undefined;
  for (let i = 0; i < 2000; i++) {
    const candidate = 'caravan-lab-' + i;
    const quests = emptyQuestJournal();
    quests.favor.caravan = favor;
    const offer = offerChapterQuest({ ...probe, seed: candidate, quests }, 2, registry);
    const shipment = offer?.delivery?.shipment;
    if (shipment?.length === size && shipment.includes('fragileCargo')) {
      seed = candidate;
      break;
    }
  }
  if (seed === undefined) throw new Error('No matching Caravan fixture seed.');
  const start = newRun(seed, undefined, { rulesRevision });
  const s = start.state;
  s.round = ROUNDS_PER_CHAPTER;
  s.quests = emptyQuestJournal(); s.quests.favor.caravan = favor;
  s.gold = 125; s.temper = 200; s.forgeUnlocked = true;
  for (const hand of ALL_HAND_IDS) s.handLevels[hand] = 10_000;
  const bag = s.diceInventory;
  if (size === 6 && preset !== 'caravanRoom') { delete bag.instances[bag.roster[4]!]; bag.roster[4] = null; }
  if (preset === 'caravanRoom') {
    for (let i=0;i<3;i++) { const d=createCollectibleDie(bag.nextDieId++,'basic'); bag.instances[d.id]=d; bag.storage[i]=d.id; }
    bag.instances[0] = createCollectibleDie(0,'hollow');
  }
  if (['caravanCursed','caravanForged','caravanRetained','caravanBreak'].includes(preset)) {
    bag.instances[0] = createCollectibleDie(0, preset === 'caravanBreak' ? 'fragileCargo' : 'heavyCargo',preset === 'caravanBreak' ? 20 : 2);
    if (preset === 'caravanCursed' || preset === 'caravanForged') bag.instances[0].effects.push(createDieEffect(0,preset === 'caravanCursed' ? 'hollow' : 'golden'));
  }
  if (preset === 'caravanClone') grantItem(s,'cloneMachine');
  if (preset.includes('Rewind')) grantItem(s,'timeMachine');
  syncActiveDiceProjection(s);
  new Resolver(s).openShop();
  s.shop!.stage = availableShopStages(s).at(-1)!; s.shop!.exitUnlocked = true;
  return {...start, ledgerChunk: chunkForResolution(s,null,null,0)};
}

