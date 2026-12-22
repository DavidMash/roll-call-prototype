import trace from '../../tests/fixtures/chapter-opening-hunter.json' with { type: 'json' };
import { emptyQuestJournal } from '../game/quests';
import { fixtureAction } from './characters/questFixtures';
import { grantItem } from '../game/items';
import { dispatch, newRun } from '../game/engine';
import { currentQuest, questCommand } from '../game/quests';
import { itemRewardScope } from '../game/itemRewards';
import type { Action, GameState } from '../game/types';

import { kindOf, type Stop } from '../game/encounterRoutes';
import { recoveryFixture } from './integratedFixtures';
import { progressionLaunch } from './npcEquipment';
import {
  openBattle,
  restoreBattle,
  acceptedBattleCommand,
  acknowledgeBattle,
} from '../game/battlePersistence';
import { planNpc } from '../game/npcController';
import { observeBattle } from '../game/npcObservation';
import { battlePlays } from '../game/battleAvailability';
export const campaigns = [
  'growth',
  'campaign',
  'hostile',
  'occupied',
  'preCamp',
  'preLoss',
  'preEscape',
  'interception',
  'interceptFail',
  'mapEscape',
  'trialRetry',
  'trialRope',
  'review',
  'reviewEscape',
  'rewards',
  'extraMap',
  'character',
  'between',
  'ending',
  'conquest',
  'merchant',
  'reviewLoss',
  'rewardEscape',
  'partial',
  'mapExtraEscape',
  'fresh',
] as const;
// Paired challenges deliberately share the encounter key, equipment seed and opening rolls.
const reviews = {
  friendly: {at:'opening',round:1,source:'wanderer',initiative:'friendly'},
  attack: {at:'opening',round:1,source:'police',initiative:'policeAttack'},
  failedRun: {at:'opening',round:1,source:'police',initiative:'failedEscape'},
  challenge: {at:'opening',round:1,source:'hunter',initiative:'challenge'},
  ambush: {at:'opening',round:1,source:'hunter',initiative:'ambush'},
  debt: {at:'opening',round:1,source:'enforcer',initiative:'debt'},
  guardian: {at:'map',kind:'finalTrial',round:6,source:'guardian',initiative:'guardian'},
  routeIntercept: {at:'map',kind:'interception',round:2,source:'intercept',initiative:'generic'},
  treasury: {at:'between',round:3,source:'treasury',initiative:'generic'},
  settle: {at:'review',round:12,source:'settle',initiative:'generic'},
  closing: {at:'ending',round:6,source:'closing',initiative:'generic'},
} as const satisfies Record<string,Stop>;
export const allCampaigns = [...campaigns,...Object.keys(reviews) as (keyof typeof reviews)[]];
export type Campaign = (typeof allCampaigns)[number];
export const reviewStop = (name:Campaign) => Object.hasOwn(reviews,name) ? reviews[name as keyof typeof reviews] : undefined;
export function makeCampaign(name: Campaign, rulesRevision: GameState['rulesRevision'] = 18) {
  const stops: Stop[] = [
    {
      at: 'map',
      round: 6,
      kind: 'finalTrial',
      source: name === 'trialRetry' || name === 'trialRope' ? name : 'trial1',
    },
    { at: 'map', round: 10, kind: 'interception', source: 'merchant' },
    { at: 'map', round: 12, kind: 'finalTrial', source: name==='growth' ? 'growth' : 'trial2' },
  ];
  if (name.startsWith('pre') || name === 'hostile' || name === 'occupied')
    stops.push({
      at: 'opening',
      round: name.startsWith('pre') ? 1 : 7,
      source: name,
      occupies: name === 'occupied',
    });
  if (['interception', 'interceptFail', 'mapEscape', 'extraMap'].includes(name))
    stops.push({
      at: 'map',
      kind: name === 'extraMap' ? 'additional' : 'interception',
      round: 2,
      source: name,
    });
  if (name.startsWith('review') || name.startsWith('reward'))
    stops.push({ at: name.startsWith('review') ? 'review' : 'rewards', round: 12, source: name });
  if (name === 'character' || name === 'between' || name === 'ending' || name === 'conquest')
    stops.push({ at: name, round: name === 'character' ? 7 : name === 'between' ? 1 : 6, source: name });
  if (name === 'partial') stops.push({ at: 'rewards', round: 12, source: name, afterClaims: 1 });
  if (name === 'mapExtraEscape') stops.push({ at: 'map', kind: 'additional', round: 2, source: name });
  const review = reviewStop(name);
  if (review) {
    if (name === 'guardian') stops.shift();
    stops.unshift({...review});
  }
  const r = newRun(name === 'fresh' ? trace.seed : 'route-15', undefined, { battleStops: stops, rulesRevision });
  if (name === 'partial') (r.state.quests ??= emptyQuestJournal()).favor.caravan = 3;
  if (name !== 'fresh' && (!review || review.round > 1)) r.state.infernoMultiplier = 10000n;
  if (name.endsWith('Escape') || name === 'trialRope') grantItem(r.state, 'escapeRope');
  return r;
}
export function campaignLaunch(s: GameState) {
  const g = s.routing?.gate;
  if (g?.stage !== 'ready') return;
  const { launch } = recoveryFixture('trial');
  const o = launch.offer;
  o.kind = kindOf(g.stop);
  o.source = g.stop.source;
  if (g.stop.initiative) {
    delete o.first;
    delete o.endZone;
    const id = o.source === 'police' ? 'Police' : o.source === 'hunter' ? 'Hunter'
      : o.source === 'enforcer' ? 'Enforcer' : 'Wanderer';
    return progressionLaunch(s,id,launch);
  }
  if(o.source==='growth') return progressionLaunch(s,'Hunter',launch);
  if (['preLoss', 'interceptFail', 'reviewLoss'].includes(o.source)) o.opponent.initialScore = 10n ** 40n;
  return launch;
}
export function suggested(state: GameState, accept = true): Action {
  if (state.routing?.gate) return { type: 'RETURN_FROM_BATTLE', token: state.routing.gate.token };
  if (
    state.seed === trace.seed &&
    state.round < 6 &&
    !state.battleJournal &&
    state.actionJournal.every((a, i) => a.type === trace.trace[i]?.type)
  )
    return trace.trace[state.nextActionId] as Action;
  const quest = currentQuest(state);
  if (quest?.hunt?.pendingRound !== undefined)
    return { type: 'RESOLVE_PELT', questId: quest.id, round: quest.hunt.pendingRound, decision: 'sell' };
  if (state.phase === 'quest' && quest) {
    if (quest.stage === 'encounter') return questCommand(quest, 'SHOW_QUEST_OFFER');
    if (quest.stage === 'offer') return questCommand(quest, accept ? 'ACCEPT_QUEST' : 'DECLINE_QUEST');
    if (
      (quest.delivery && !quest.delivery.decision) ||
      (quest.collection?.review?.dice.length && !quest.collection.review.decision)
    )
      return questCommand(quest, 'REVIEW_HANDOVER');
    return questCommand(quest, 'SETTLE_QUEST');
  }
  if (state.phase === 'flameSelection')
    return { type: 'CHOOSE_FLAME', offerId: state.flameSelection!.offers[0].id };
  if (state.phase === 'specialOffer') {
    const offer = state.specialOffer!;
    const available = offer.offers.find((o) => !offer.reward?.claimedOfferIds.includes(o.id));
    if (available && state.itemInventory.slots.includes(null))
      return { type: 'CHOOSE_SPECIAL_OFFER', offerId: available.id, scope: itemRewardScope(offer) };
  }
  const action = fixtureAction(state);
  if (!action) throw Error('No action for ' + state.phase);
  return action;
}

export function campaignStep(s: GameState) {
  const j = s.battleJournal;
  if (j?.awaiting) return acknowledgeBattle(s, j.awaiting);
  if (j?.pending) {
    const b = restoreBattle(s);
    const board = b.inspect('human').board;
    const rope = board.itemInventory.slots.find((i) => i?.type === 'escapeRope');
    const plays = battlePlays(board);
    const cmd = b.command(
      b.active === 'opponent'
        ? planNpc(observeBattle(b), j.flight!.controller).action
        : j.pending.source === 'trialRetry' && j.pending.attempt === 1
          ? { type: 'MANUAL_REROLL', dieIds: [board.dice[0].id] }
          : rope && (j.pending.source.endsWith('Escape') || j.pending.source === 'trialRope')
            ? { type: 'ACTIVATE_ITEM', itemId: rope.id }
            : (plays.find((p) => p.hand === 'chance') ?? plays[0]),
    );
    const result = b.submit(cmd);
    if (result.error) throw Error(result.error);
    return acceptedBattleCommand(s, b, cmd);
  }
  const launch = campaignLaunch(s);
  if (launch) return openBattle(s, launch).resolution;
  const a = suggested(s);
  if (s.infernoVisit) a.infernoActionId = s.nextActionId;
  const r = dispatch(s, a);
  if (r.error) throw Error(a.type + ' ' + r.error);
  return r;
}
