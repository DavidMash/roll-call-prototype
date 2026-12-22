import { newRun, dispatch } from '../game/engine';
import {
  currentQuest,
  questCommand,
  selectChapterCharacter,
  liveQuestRegistry,
  questRandom,
  emptyQuestJournal,
} from '../game/quests';
import { shipment } from '../game/cartel';
import { Resolver } from '../game/effects';
import { addressedRng } from '../game/rng';
import { grantItem, activateItemInstance } from '../game/items';
import { createDieEffect } from '../game/specialDice';
import { rosterDice } from '../game/inventory';
import { streetLaunch } from './alliedTrial';
import type { GameState } from '../game/types';

export function openingSeed(size = 2, failed = false, offset = 0) {
  const s = newRun('selection', undefined, { rulesRevision: 21 }).state;
  s.round = 25;
  for (let i = offset; i < offset + 3000; i++) {
    const seed = (s.seed = 'dispatch-' + i);
    s.quests = emptyQuestJournal();
    if (selectChapterCharacter(s, 5, liveQuestRegistry(21)) !== 'cartel') continue;
    if (addressedRng(seed, 'police.run', 25).next() >= 0.75 !== failed) continue;
    if (
      shipment(questRandom(seed, 5, 'parameters', 'cartel'), questRandom(seed, 5, 'difficulty', 'cartel'), 0)
        .length === size
    )
      return seed;
  }
  throw Error('Missing shipment seed');
}
export function reviewRun(scene = 'offer', size = 2, seed = openingSeed(size, scene === 'failed')) {
  let s = newRun(seed, undefined, { rulesRevision: 21 }).state;
  s.round = 25;
  s.roundAttemptNumber = 1;
  grantItem(s, 'escapeRope');
  const dice = rosterDice(s);
  if (scene === 'tax')
    activateItemInstance(grantItem(s, 'taxEvasion'), { kind: 'taxEvasion', roundsRemaining: 2 });
  else grantItem(s, 'timeMachine');
  if (['police', 'failed', 'win', 'ally', 'forged'].includes(scene)) {
    dice[0].effects = [
      createDieEffect(0, 'kingpin', 3),
      createDieEffect(0, 'bootleg', 4),
      createDieEffect(0, 'basic'),
    ];
    dice[1].effects = [createDieEffect(1, 'blackMarket')];
  }
  if (['win', 'debtWin'].includes(scene))
    for (const d of dice.slice(2)) d.effects = [createDieEffect(d.id, 'bonus', 5000)];
  if (scene === 'ally') {
    s.quests = emptyQuestJournal();
    s.quests.favor.hunter = 3;
  }
  if (scene === 'tax') {
    s.quests = emptyQuestJournal();
    s.quests.opportunities.push(5);
    new Resolver(s).startChapterRound();
    return s;
  }
  new Resolver(s).startChapterRound();
  if (scene === 'offer') return s;
  for (const type of ['SHOW_QUEST_OFFER', 'ACCEPT_QUEST'] as const) {
    const r = dispatch(s, questCommand(currentQuest(s)!, type));
    if (r.error) throw Error(r.error);
    s = r.state;
  }
  if (scene === 'rewind') new Resolver(s).openShop();
  if (['delivery', 'debt', 'debtWin', 'extra'].includes(scene)) {
    if (scene === 'extra') {
      const d = rosterDice(s)[0];
      d.effects = [createDieEffect(d.id, 'blackMarket'), createDieEffect(d.id, 'basic')];
      d.blackMarketAppreciation = 90;
    }
    s.round = 30;
    const r = new Resolver(s);
    r.startRound();
    r.settleCompetitiveRound('victory', true);
    r.beginQuestSettlement('postRound');
    if (scene.startsWith('debt'))
      for (const type of ['REVIEW_REFUSAL', 'REFUSE_QUEST'] as const)
        s = dispatch(s, questCommand(currentQuest(s)!, type)).state;
  }
  return s;
}
export function cartelFixture(scene: string, size = 2): GameState {
  if (scene === 'tax' || scene === 'ally') {
    for (let offset = 0; offset < 5000; ) {
      const seed = openingSeed(size, false, offset);
      offset = Number(seed.split('-')[1]) + 1;
      if (scene === 'tax' && addressedRng(seed, 'police.detect', 25).next() >= 0.25) continue;
      const s = reviewRun(scene, size, seed);
      if (scene === 'tax' || streetLaunch(s).offer.intervention?.selected) return s;
    }
    throw Error('No eligible review');
  }
  return reviewRun(scene, size);
}
