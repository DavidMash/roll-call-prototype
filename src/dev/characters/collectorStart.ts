import { newRun, availableShopStages } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { createCollectibleDie } from '../../game/dice';
import { SPECIAL_DICE, createDieEffect } from '../../game/specialDice';
import { ALL_HAND_IDS } from '../../game/hands';
import { grantItem } from '../../game/items';
import { chunkForResolution } from '../../game/ledger';
import { emptyQuestJournal, liveQuestRegistry, offerChapterQuest } from '../../game/quests';
import { syncActiveDiceProjection } from '../../game/inventory';
import type { SpecialDieType } from '../../game/types';

export const collectorFixtures = {
  collectorChapter:'Collector · Chapter introduction', collectorCommon:'Collector · Common', collectorUncommon:'Collector · Uncommon',
  collectorRare:'Collector · Rare', collectorLegendary:'Collector · Legendary', collectorFavored:'Collector · Favored',
  collectorDistrusted:'Collector · Distrusted', collectorShop:'Collector · initial Camp', collectorShop1:'Collector · first Dice offer refresh',
  collectorShop2:'Collector · second Dice offer refresh', collectorShop3:'Collector · third Dice offer refresh', collectorReady:'Collector · fulfilled at Camp',
  collectorSold:'Collector · sold specimen', collectorComplete:'Collector · complete collection', collectorPartial:'Collector · partial collection',
  collectorNone:'Collector · no specimens', collectorForged:'Collector · Forged specimens', collectorCursed:'Collector · Cursed specimens',
  collectorVintage:'Collector · Vintage appreciation', collectorEmpty:'Collector · surrender entire inventory',
  collectorRewards:'Collector · partial Item rewards', collectorRewind:'Collector · Time Machine',
} as const;
export type CollectorFixture = keyof typeof collectorFixtures;
export const isCollectorFixture = (id:string): id is CollectorFixture => Object.hasOwn(collectorFixtures,id);

export function collectorStart(fixture: CollectorFixture) {
  let type: SpecialDieType = 'golden';
  if (fixture === 'collectorRare' || fixture === 'collectorRewards') type = 'mirror';
  if (fixture === 'collectorUncommon') type = 'flywheel';
  if (fixture === 'collectorLegendary' || fixture === 'collectorFavored') type = 'magic';
  if (fixture === 'collectorVintage') type = 'vintage';
  const required = {common:3, uncommon:2, rare:1, legendary:1}[SPECIAL_DICE[type].rarity];
  const favor = fixture === 'collectorFavored' || fixture === 'collectorRewards' ? 2 : fixture === 'collectorDistrusted' ? -2 : 0;
  const build = (seed:string) => {
    const start = newRun(seed,undefined,fixture==='collectorRewind'||fixture==='collectorRewards'?{rulesRevision:17}:{rulesRevision:18});
    const s = start.state, bag = s.diceInventory;
    s.round = 12; s.gold = 450; s.temper = 150;
    s.quests = emptyQuestJournal(); s.quests.favor.collector = favor;
    for (const hand of ALL_HAND_IDS) s.handLevels[hand] = 10000;
    if (fixture === 'collectorCursed') { bag.storage[0] = bag.roster[4]; bag.roster[4] = null; }
    if (fixture === 'collectorEmpty') {
      for (const id of bag.roster.slice(1)) if (id !== null) delete bag.instances[id];
      bag.roster.fill(null); bag.roster[0] = 0;
    }
    if (required > 1 && fixture !== 'collectorNone') {
      bag.instances[0] = createCollectibleDie(0,type,required-1);
      if (fixture === 'collectorForged' || fixture === 'collectorCursed') bag.instances[0].effects.push(createDieEffect(0,fixture === 'collectorForged' ? 'clockwork':'hollow'));
      if (type === 'vintage') bag.instances[0].effects[0].persistent.vintageAppreciation = 90;
    }
    grantItem(s,'cloneMachine'); grantItem(s,'timeMachine');
    syncActiveDiceProjection(s);
    return start;
  };
  const probe = build('collector-probe').state;
  for (let i=0; i<20000; i++) {
    const seed = 'collector-chapter-' + i;
    const q = offerChapterQuest({...probe,seed,quests:{...probe.quests!,opportunities:[],contracts:[]}},3,liveQuestRegistry(probe.rulesRevision));
    if (q?.collection?.type !== type || q.terms.requirements[0].required !== required) continue;
    const start = build(seed), s = start.state;
    new Resolver(s).openShop();
    s.shop!.stage = availableShopStages(s).at(-1)!; s.shop!.exitUnlocked = true;
    return {...start,ledgerChunk:chunkForResolution(s,null,null,0)};
  }
  throw new Error('No matching Collector seed found.');
}
