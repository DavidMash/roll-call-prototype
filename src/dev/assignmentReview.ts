import { newRun, availableShopStages } from '../game/engine';
import { Resolver } from '../game/effects';
import { currentQuest, emptyQuestJournal, questCommand, duePresenter, questRandom } from '../game/quests';
import { initialProgression } from '../game/npcProgression';
import { grantItem } from '../game/items';
import { createDieEffect } from '../game/specialDice';
import { rosterDice } from '../game/inventory';
import { addressedRng } from '../game/rng';
export const issuers = ['caravan', 'cartel', 'hunter', 'collector', 'pilgrim', 'hexer'] as const;
export type Issuer = (typeof issuers)[number];

// Disposable Chapter 5 snapshots. Pin the reservation and construct holdings,
// leaving issuance, quotes, handover and reward commands to the normal engine.
export function assignmentReview(
  id: Issuer,
  leg: number,
  stage: string,
  revision: 28 | 29 | 30 | 34 = 28,
  results = false,
  disposition = 0,
  start = 0,
) {
  const round = 24 + leg;
  // Use a multi-level Collector request for the proportional example.
  let i = start;
  while (
    (stage === 'merchant' && addressedRng('contract-' + i, 'road.merchant', 5, 6).next() >= 0.3) ||
    (stage === 'police' && addressedRng('contract-' + i, 'police.detect', 30).next() >= 0.2) ||
    (id === 'collector' && questRandom('contract-' + i, 5, 'difficulty', 'collector').next() >= 0.5) ||
    addressedRng('contract-' + i, 'study.arrival', 5, leg).next() >= [0.6, 0.75, 1][leg - 1]
  )
    i++;
  const s = newRun('contract-' + i, undefined, { rulesRevision: revision }).state;
  s.quests = emptyQuestJournal();
  if(disposition)s.quests.favor[id]=disposition;
  s.npcProgression = initialProgression(5,s.quests.favor);
  s.campLevel = 4;
  s.forgeUnlocked = true;
  s.round = round;
  const r = new Resolver(s);
  r.enterChapterIfNeeded(round);
  s.chapterPlans[5]!.presenterOrder = [id];
  if (duePresenter(s, round) !== id) throw Error('Ineligible ' + id);
  if ((stage === 'depart' || stage==='wealth') && leg > 1) {
    s.round--;
    r.openShop();
    s.shop!.stage = availableShopStages(s).at(-1)!;
    s.shop!.exitUnlocked = true;
    return s;
  }
  r.startChapterRound(true);
  const q = currentQuest(s)!;
  if (stage === 'offer') return s;
  if (q.curse) {
    s.hexer.pendingEncounter = null;
    r.startRound();
  } else {
    r.questDecision(questCommand(q, 'SHOW_QUEST_OFFER'));
    r.questDecision(questCommand(q, 'ACCEPT_QUEST'));
  }
  if (stage === 'active') return s;
  const full = ['full', 'packed', 'forged', 'ordinary', 'merchant', 'police'].includes(stage),
    some = stage === 'partial',
    bag = s.diceInventory;
  const units = full ? q.terms.requirements[0].required : some ? 1 : 0;
  const shipment = q.cartel ?? q.delivery;
  // Controlled evidence for presentation review, not a simulated Police battle.
  if(q.cartel && stage==='surrendered'){
    q.cartel.surrendered=true;
    q.stage='failed';
    q.failure='Surrendered to Police';
    s.quests.favor.cartel=-3;
  }
  if(q.cartel && stage==='seized')
    r.emitV2({kind:'contraband',operation:'confiscation',removed:[...q.cartel.issued!]});
  if (shipment && !full)
    for (const die of shipment.issued!.slice(some ? 1 : 0)) {
      if(q.cartel && stage==='sold')r.emitV2({kind:'shop_transaction',transaction:{
        type:'dice_sold',dieId:die,effects:bag.instances[die].effects,
        source:{area:'storage',index:bag.storage.indexOf(die)},
        componentSalvage:0,complexityPremium:0,vintageAppreciation:0,proceeds:0
      }});
      for (const slots of [bag.roster, bag.storage])
        if (slots.includes(die)) slots[slots.indexOf(die)] = null;
      delete bag.instances[die];
    }
  if (q.collection && units) {
    const d = rosterDice(s)[0],
      t = q.collection.type;
    d.effects = [
      createDieEffect(d.id, t, units),
      createDieEffect(d.id, t === 'golden' ? 'magic' : 'golden', 1),
    ];
  }
  if (q.hunt) for (let j = 0; j < units; j++) grantItem(s, 'pelt');
  if (q.lesson) q.progress[q.lesson.hand] = units;
  if (q.curse && !full) {
    const die = bag.instances[q.curse.dieId];
    die.effects = die.effects.filter((e) => e.type !== q.curse!.type);
  }
  if (stage === 'forged' && shipment) {
    const die = bag.instances[shipment.issued![0]];
    die.effects.push(createDieEffect(die.id, 'golden', 1));
  }
  if (stage === 'packed')
    for (const type of ['whistle', 'silencer', 'playbook'] as const)
      if (s.itemInventory.slots.includes(null)) grantItem(s, type);
  if (stage === 'ordinary') s.quests = emptyQuestJournal();
  if (stage === 'merchant' || id === 'hexer') s.gold = 200;
  if (stage === 'police') {
    const d = rosterDice(s)[0];
    d.effects = [createDieEffect(d.id, 'kingpin', 4), createDieEffect(d.id, 'bootleg', 4)];
  }
  s.round = 29;
  r.startRound();
  r.refreshQuestProgress();
  s.score = s.target;
  r.evaluate();
  if (results) return s;
  r.continuePostRoundDestination();
  if (q.lesson?.pending) r.questDecision(questCommand(q, 'ACK_LESSON'));
  if (q.stage !== 'settlement') throw Error('Missing settlement ' + s.phase + ' ' + q.stage);
  return s;
}
