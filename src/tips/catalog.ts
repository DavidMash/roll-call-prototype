import { interestStart } from '../game/config';
import {collectionOnly,showTemper,progressive} from '../game/campProgress';
import { currentlyPlayableManualHands } from '../game/bosses';
import { validateAction } from '../game/engine';
import { flameInstances, FLAMES, isChargeFlame } from '../game/flames';
import { activeItems, inventoryVisible } from '../game/items';
import { availableHandIds } from '../game/hands';
import { SPECIAL_DICE } from '../game/specialDice';
import type { CollectibleDie, GameState } from '../game/types';
import type { TipCatalogEntry, TipPresentation, TipsRuntimeFacts, TipTopicId } from './types';

import { hasLegalManualReroll } from '../game/manualRerolls';
import { linkTerms } from '../game/linkedCopy';
import { effect, text, type GlossaryTermId, type RichText } from '../game/richText';

const tipTerms: Record<TipTopicId, GlossaryTermId[]> = {
  'item-storage': [], 'item-offers': [], welcome: ['hand'], 'round-goal': ['roundTarget', 'round'], 'play-hand': ['hand', 'scorecard', 'play'],
  'read-score': ['pips', 'mult', 'scorecard', 'manualReroll'], 'used-hands': ['scorecard', 'hand', 'round', 'manualReroll'],
  'reroll-dice': ['manualReroll'], 'round-payout': ['gold', 'shop', 'training', 'interest'],
  'first-temper': ['temper', 'overkill', 'forge', 'scorecard'], 'first-shop': ['roster', 'gold', 'training', 'diceEffect', 'shop', 'hand'],
  'boss-rounds': ['bossEffect', 'shop', 'gold', 'temper'], flames: ['flame', 'charge', 'stoke', 'gold'],
  'stoke-flame': ['ember', 'stoke', 'gold', 'flame'], charge: ['charge', 'flame', 'stoke', 'capacity', 'hand'],
  'scorecard-refresh': ['scorecard', 'hand'], inferno: ['inferno', 'flame'],
  forging: ['forge', 'temper', 'diceEffect'], bust: ['bust', 'life', 'roundTarget', 'manualReroll', 'shop'],
  'roster-storage': ['storage', 'roster', 'round'],
};

const firstManualPlay = (state: GameState) => state.stats.handScores.find(score => score.playSource === 'manual');
const firstShop = (state: GameState) => state.phase === 'shop' && (progressive(state) ? state.round === 3 : state.shop?.visitId === 1) && !state.bust;

function canBuyAnyDie(state: GameState): boolean {
  if (!firstShop(state) || state.shop?.stage !== 'shop') return false;
  return state.shop.offers.some(offer => !offer.purchased
    && validateAction(state, { type: 'BUY_DIE', offerId: offer.id }) === null);
}

function canAffordTraining(state: GameState): boolean {
  if (!firstShop(state) || !state.shop) return false;
  const trainingState = { ...state, shop: { ...state.shop, stage: 'train' as const } };
  return availableHandIds(state).some(hand => validateAction(trainingState, { type: 'TRAIN_HAND', hand }) === null);
}

export function hasFirstShopTipVariant(state: GameState): boolean {
  return firstShop(state) && (canBuyAnyDie(state) || canAffordTraining(state));
}

function stokeableFlame(state: GameState) {
  return flameInstances(state).find(flame => flame.stage === 'ember');
}

function acknowledgedBossIntroBeforeShop(state: GameState): boolean {
  if (state.phase !== 'shop' || state.bust || state.shop?.kind === 'post_boss') return false;
  const intro = state.shop?.encounterIntro;
  return !!intro?.acknowledged && intro.round === state.round + 1
    && state.bossSchedule[intro.round] === intro.boss;
}

function chargeFlames(state: GameState) {
  return flameInstances(state).filter(flame => isChargeFlame(flame.type));
}

function bustVariant(facts: TipsRuntimeFacts): string {
  const bust = facts.state.bust;
  if (!bust) return '';
  if (bust.livesAfter <= 0)
    return `That Bust used your final Heart, so this run is over. You reached ${bust.score.toLocaleString()} of the ${bust.target.toLocaleString()} Round Goal.`;
  if (bust.reason === 'retreat')
    return `You retreated and still have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. Adjust your build at Camp before trying the Round again.`;
  if (bust.manualRerollsRemaining === 0 && bust.playableHandsRemaining === 0)
    return `No playable Hands or rerolls left. You have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. Regroup at Camp, then retry.`;
  return `You Busted before reaching the Round Goal and have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. Regroup at Camp before trying again.`;
}

export function collectibleDieName(die: CollectibleDie): string {
  const names = [...new Set(die.effects.map(effect => SPECIAL_DICE[effect.type].name))];
  return names.length ? `${names.join(' + ')} die` : 'die';
}

function teachReroll(state: GameState) {
  if (state.phase !== 'round' || state.stats.manualRerollActions > 0 || !hasLegalManualReroll(state)) return false;
  return (!!firstManualPlay(state) && state.roundPlayCount <= 1) || currentlyPlayableManualHands(state).length === 0;
}

function temperAward(state: GameState): { amount: number; source: string } | null {
  const summary = state.roundSummary?.temper;
  if (state.phase === 'roundSummary' && summary?.total) {
    const sources = [
      [summary.overkill, 'overkill'], [summary.boardRefresh, 'refreshing the Scorecard'],
      [state.roundSummary?.treasury?.guaranteedTemper, 'clearing the Treasury'],
      [state.roundSummary?.treasury?.bonusTemper, 'distinct Hands at the Foundry'],
      [summary.miniBoss, 'the mini-boss'], [summary.boss, 'the boss'], [summary.hotIron, 'Hot Iron'],
    ] as const;
    return { amount: summary.total, source: sources.filter(([amount]) => amount && amount > 0).map(([, label]) => label).join(' and ') };
  }
  const first = state.stats.temperTransactions.find(transaction => transaction.kind === 'earned');
  // A board refresh credits the balance immediately. Its statistics settle with the receipt.
  if (!first && state.phase === 'round' && state.roundTemper.boardRefresh > 0)
    return { amount: state.roundTemper.boardRefresh, source: 'refreshing the Scorecard' };
  if (!first || first.round !== state.round) return null;
  if (state.phase === 'shop' && (first.shopVisitId === state.shop?.visitId || first.source === 'infernoReward')
    || state.phase === 'infernoReward' && first.source === 'infernoReward') {
    const source = first.source === 'bonfire' ? 'completing a Bonfire' : first.source === 'infernoReward' ? 'the Inferno reward' : '';
    return { amount: first.amount, source };
  }
  return null;
}

export const TIP_CATALOG: readonly TipCatalogEntry[] = [
  {
    id: 'welcome', revision: 1, title: 'WELCOME TO ROLL CALL', priority: 1000, lifetime: 'opening',
    eligibility: facts => facts.openingStage === 'welcome' && facts.state.phase === 'round',
    variants: [{ id: 'default', message: 'Choose Dice, play Hands and reach the Goal. Take your time. Turn Tips off here.' }],
  },
  {
    id: 'round-goal', revision: 1, title: 'ROUND GOAL', priority: 990, lifetime: 'opening',
    eligibility: facts => facts.openingStage === 'goal' && facts.state.phase === 'round'
      && facts.state.score === 0n && !firstManualPlay(facts.state),
    anchor: '[data-testid="round-score-progress"]',
    variants: [{ id: 'default', message: 'Reach the Round Goal to clear the Round.' }],
  },
  {
    id: 'read-score', revision: 1, title: 'READ THE SCORE', priority: 900, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'round' && facts.scoreSnapshot !== null,
    anchor: facts => facts.scoreSnapshot ? `[data-testid="scorecard-row-${facts.scoreSnapshot.hand}"]` : undefined,
    variants: [{ id: 'default', message: facts => {
      const score = facts.scoreSnapshot!;
      return `${score.handName} started with ${score.pipsCount} PIPS × ${score.handMultiplier} MULT.`;
    } }],
  },
  {
    id: 'used-hands', revision: 1, title: 'USED HANDS', priority: 890, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'round' && !!facts.scoreSnapshot?.consumed
      && facts.state.consumed.includes(facts.scoreSnapshot.hand),
    anchor: facts => facts.scoreSnapshot ? `[data-testid="scorecard-row-${facts.scoreSnapshot.hand}"]` : undefined,
    variants: [{ id: 'default', message: facts => `${facts.scoreSnapshot!.handName} is used until the next refresh or Round.` }],
  },
  {
    id: 'boss-rounds', revision: 1, title: 'ENCOUNTER PREPARATION', priority: 850, lifetime: 'context',
    eligibility: facts => acknowledgedBossIntroBeforeShop(facts.state), anchor: '[data-testid="shop-encounter-badge"]',
    variants: [{ id: 'default', message: 'Select the encounter badge at this Camp to review the upcoming rule and rewards.' }],
  },
  {
    id: 'round-payout', revision: 1, title: 'ROUND PAYOUT', priority: 820, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'roundSummary' && !!facts.state.roundSummary,
    anchor: '[data-tutorial="payout"]',
    variants: [{ id: 'default', message: ({ state }) => (state.rulesRevision??1)>=32
      ? `Earn 10G per clear and 1G per unused reroll. Interest starts at ${interestStart(state)}G held, then every doubling. Select a row for details.`
      : (state.rulesRevision??1)>=30
      ? 'Each unused reroll pays 1 Gold. Held Gold earns Interest. Beat the Goal by 20% per Temper. Select a row for details.'
      : activeItems(state, 'taxEvasion').length
      ? 'Tax Evasion doubles Interest and its cap. Even a payout with zero Interest counts toward its duration.'
      : collectionOnly(state)?'Save Gold or spend it on Hand Training at Camp.':'Spend Gold at Camp on Dice or Training, or save it for later.' }],
  },
  {
    id: 'first-temper', revision: 1, title: 'TEMPER', priority: 835, lifetime: 'screen',
    eligibility: ({ state }) => showTemper(state)&&temperAward(state) !== null,
    anchor: ({ state }) => state.phase === 'roundSummary' ? '[data-testid="summary-temper"]' : '[data-testid="stat-temper"]',
    variants: [{ id: 'default', message: ({ state }) => {
      const { amount, source } = temperAward(state)!;
      return `You earned ${amount} Temper${source ? ' from ' + source : ''}. Save it for the Forge.`;
    } }],
  },
  {
    id: 'item-storage', revision: 1, title: 'ITEMS', priority: 805, lifetime: 'screen',
    eligibility: ({ state }) => (state.rulesRevision ?? 1) >= 29 && inventoryVisible(state)
      && ['round', 'merchant', 'shop'].includes(state.phase)
      && !state.shop?.arrival && !(state.phase === 'shop' && state.shop?.road) && !state.quests?.contracts.at(-1)?.hunt?.pendingRound
      && !state.routing?.gate && !(state.phase === 'shop' && state.shop?.encounterIntro && !state.shop.encounterIntro.acknowledged),
    anchor: '[data-testid="header-item-inventory"]',
    variants: [{ id: 'default', message: 'Items are stored here until you use or sell them. Select an Item to inspect its effect.' }],
  },
  {
    id: 'item-offers', revision: 1, title: 'ITEM REWARDS', priority: 801, lifetime: 'screen',
    eligibility: ({ state }) => inventoryVisible(state) && state.phase === 'specialOffer' && !!state.specialOffer?.offers.length
      && state.specialOffer.offers.every(offer => offer.type === 'item'),
    anchor: '[data-tutorial="special-offers"]',
    variants: [{ id: 'default', message: 'Take adds the Item to your inventory. Select Use when you want its effect.' }],
  },
  {
    id: 'flames', revision: 1, title: 'FLAMES', priority: 800, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'flameSelection' && !!facts.state.flameSelection?.offers.length && !facts.state.flameSelection.acquired,
    anchor: '[data-tip-anchor="flame-offers"]',
    variants: [{ id: 'default', message: ({ state }) => state.flameSelection!.offers.every(offer => isChargeFlame(offer.flame))
      ? 'These Flames build Charge. Choose one, then stoke it with Gold. Arm stored Charge before playing the hand you want to multiply.'
      : 'Choose a trigger you can use. Invest Gold to activate the Flame.' }],
  },
  {
    id: 'stoke-flame', revision: 1, title: 'STOKE A FLAME', priority: 790, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'shop' && facts.state.shop?.stage === 'flames' && !!stokeableFlame(facts.state),
    anchor: facts => {
      const flame = stokeableFlame(facts.state);
      return flame ? `[data-testid="fire-keeping-flame-${flame.instanceId}"]` : undefined;
    },
    variants: [
      { id: 'new-ember', when: facts => stokeableFlame(facts.state)?.investedGold === 0,
        message: facts => `Your ${FLAMES[stokeableFlame(facts.state)!.type].name} starts as an Ember. Stoke it with Gold to strengthen its effect.` },
      { id: 'invested-ember', message: facts => {
        const flame = stokeableFlame(facts.state)!;
        return `Your ${FLAMES[flame.type].name} Flame is an Ember with ${flame.investedGold} Gold invested. Stoke it with Gold to strengthen its effect.`;
      } },
    ],
  },
  {
    id: 'charge', revision: 1, title: 'CHARGE', priority: 780, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'round' && chargeFlames(facts.state).length > 0,
    anchor: '[data-testid="charge-dock-controls"]',
    variants: [
      { id: 'single', when: facts => chargeFlames(facts.state).length === 1,
        message: ({ state }) => state.chargeArmed ? 'Charge is armed. Your next manual Hand spends it. Disarm to save it.' : state.chargeXMult > 1 ? 'Arm Charge before your next manual Hand to spend the stored multiplier.' :
          `${FLAMES[chargeFlames(state)[0].type].name} can build Charge. ${state.maxCharge <= 1 ? 'Stoke it to raise capacity.' : 'Follow its trigger to fill the meter.'}` },
      { id: 'multiple', message: ({ state }) => state.chargeArmed ? 'Your shared Charge is armed for the next manual Hand. Disarm to save it.' : state.chargeXMult > 1 ? 'Your Flames share one meter. Arm Charge to spend it on your next manual Hand.' : 'Your Flames share one Charge meter. Stoke them and follow their triggers to fill it.' },
    ],
  },
  {
    id: 'scorecard-refresh', revision: 1, title: 'SCORECARD REFRESH', priority: 770, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'round' && facts.naturalRefreshSeen,
    anchor: '[data-tip-anchor="scorecard"]',
    variants: [{ id: 'default', message: 'You used every possible Hand this cycle. Scorecard refreshed · +2 Temper.' }],
  },
  {
    id: 'inferno', revision: 1, title: 'THE INFERNO', priority: 760, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'infernoMeter' && !!facts.state.infernoMeter.current
      && (!facts.state.infernoVisit || facts.state.infernoMeter.current.actualFlamePower > 1),
    anchor: '[data-testid="inferno-meter-shell"]',
    variants: [{ id: 'default', message: ({state}) => (state.rulesRevision ?? 1) >= 32
      ? 'The Inferno considers your five strongest Rounds this Chapter. A valuable Die may help you earn a Deal.'
      : 'Using your Flames well can earn an offer from the Inferno.' }],
  },
  {
    id: 'forging', revision: 1, title: 'FORGING', priority: 750, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'shop' && facts.state.shop?.stage === 'forge',
    anchor: '[data-testid="forge-shop"]',
    variants: [{ id: 'default', message: 'Spend Temper in the Forge to combine Dice. Matching effects grow stronger and different effects carry over.' }],
  },
  {
    id: 'bust', revision: 1, title: 'BUST', priority: 740, lifetime: 'context',
    eligibility: facts => !!facts.state.bust && (facts.state.phase === 'shop' || facts.state.phase === 'lost'),
    anchor: facts => facts.event?.type==='ROUND_BUST' && (facts.state.rulesRevision??1)>=30
      ? '[data-testid="bust-resolution"]' : facts.state.phase === 'shop' ? '[data-testid="bust-shop-banner"]' : undefined,
    variants: [{ id: 'actual-result', message: bustVariant }],
  },
  {
    id: 'roster-storage', revision: 1, title: 'ROSTER AND STORAGE', priority: 730, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'shop' && facts.state.shop?.stage === 'shop' && facts.storageSnapshot !== null,
    anchor: facts => facts.storageSnapshot ? `[data-testid="collection-slot-storage-${facts.storageSnapshot.storageIndex}"]` : undefined,
    variants: [{ id: 'default', message: facts => `Your ${facts.storageSnapshot!.dieName} went to Storage. Move it to your Roster at Camp to use it.` }],
  },
  {
    id: 'first-shop', revision: 1, title: 'BUILD YOUR ROSTER', priority: 600, lifetime: 'context',
    trackVariantsSeparately: true,
    eligibility: facts => firstShop(facts.state) && facts.state.shop?.stage === 'shop'
      && hasFirstShopTipVariant(facts.state),
    anchor: '[data-testid="dice-shop"]',
    variants: [
      { id: 'buy-die', when: facts => canBuyAnyDie(facts.state), message: 'You can afford a Die at Camp. Inspect its effects before spending Gold.' },
      { id: 'train-or-save', when: facts => !canBuyAnyDie(facts.state) && canAffordTraining(facts.state), message: 'You can’t afford these Dice. Train a Hand or save your Gold.' },
    ],
  },
  {
    id: 'reroll-dice', revision: 1, title: 'REROLL DICE', priority: 500, lifetime: 'context',
    eligibility: facts => teachReroll(facts.state),
    anchor: '[data-testid="manual-reroll"]',
    variants: [{ id: 'default', message: 'Select Dice and press REROLL. Each Die normally costs 1 Manual Reroll. Some effects can score.' }],
  },
  {
    id: 'play-hand', revision: 1, title: 'PLAY A HAND', priority: 510, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'round' && !firstManualPlay(facts.state)
      && currentlyPlayableManualHands(facts.state).length > 0,
    anchor: '[data-testid="play-action"]',
    variants: [{ id: 'default', message: 'Select a Hand or Dice, then press PLAY.' }],
  },
] as const;

export function evaluateTip(facts: TipsRuntimeFacts, acknowledged: ReadonlySet<string>): TipPresentation | null {
  for (const entry of [...TIP_CATALOG].sort((left, right) => right.priority - left.priority)) {
    if (!entry.eligibility(facts)) continue;
    const variant = entry.variants.find(candidate => !candidate.when || candidate.when(facts));
    if (!variant) continue;
    const seenKey = tipSeenKey(entry, variant.id);
    if (acknowledged.has(seenKey)) continue;
    let message = typeof variant.message === 'function' ? variant.message(facts) : variant.message;
    const acknowledgeKeys = [seenKey];
    if (entry.id === 'read-score' && facts.scoreSnapshot?.consumed && facts.state.phase === 'round'
      && facts.state.consumed.includes(facts.scoreSnapshot.hand) && !acknowledged.has('used-hands@1')) {
      message += ' This hand is used until the next refresh or Round.';
      acknowledgeKeys.push('used-hands@1');
    }
    if ((entry.id === 'read-score' || entry.id === 'used-hands') && teachReroll(facts.state)
      && !acknowledged.has('reroll-dice@1')) {
      message += ' Select Dice and press REROLL. Normally spend 1 Manual Reroll per Die. Some effects can score.';
      acknowledgeKeys.push('reroll-dice@1');
    }
    let copy: RichText = [text(message)];
    if (entry.id === 'roster-storage' && facts.storageSnapshot) {
      const die = facts.state.diceInventory.instances[facts.storageSnapshot.dieId];
      for (const type of new Set(die?.effects.map(instance => instance.type))) {
        const name = SPECIAL_DICE[type].name;
        copy = copy.flatMap(token => {
          if (token.kind !== 'text' || !token.value.includes(name)) return [token];
          const index = token.value.indexOf(name);
          return [text(token.value.slice(0, index)), effect({ kind: 'die', id: type }, name), text(token.value.slice(index + name.length))];
        });
      }
    }
    const namedFlame = entry.id === 'charge' ? chargeFlames(facts.state)[0]
      : entry.id === 'stoke-flame' ? stokeableFlame(facts.state) : undefined;
    if (namedFlame) {
      const name = FLAMES[namedFlame.type].name;
      const index = message.indexOf(name);
      if (index >= 0) copy = [text(message.slice(0, index)), effect({ kind: 'flame', id: namedFlame.type }, name),
        text(message.slice(index + name.length))];
    }
    return {
      topicId: entry.id, variantId: variant.id, seenKey, title: entry.title,
      message, copy: linkTerms(copy, tipTerms[entry.id]), acknowledgeKeys,
      priority: entry.priority, lifetime: entry.lifetime,
      anchor: typeof entry.anchor === 'function' ? entry.anchor(facts) : entry.anchor,
    };
  }
  return null;
}

export function tipSeenKey(entry: Pick<TipCatalogEntry, 'id' | 'revision' | 'trackVariantsSeparately'>,
  variantId = 'default'): string {
  return `${entry.id}${entry.trackVariantsSeparately ? `/${variantId}` : ''}@${entry.revision}`;
}

export function seenKeysForTopic(topicId: TipTopicId): string[] {
  const entry = TIP_CATALOG.find(candidate => candidate.id === topicId);
  if (!entry) return [];
  return entry.trackVariantsSeparately
    ? entry.variants.map(variant => tipSeenKey(entry, variant.id))
    : [tipSeenKey(entry)];
}
