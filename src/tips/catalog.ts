import { currentlyPlayableManualHands } from '../game/bosses';
import { validateAction } from '../game/engine';
import { flameInstances, FLAMES, isChargeFlame } from '../game/flames';
import { availableHandIds, rightHand } from '../game/hands';
import { SPECIAL_DICE } from '../game/specialDice';
import type { CollectibleDie, GameState } from '../game/types';
import type { TipCatalogEntry, TipPresentation, TipsRuntimeFacts, TipTopicId } from './types';

const firstManualPlay = (state: GameState) => state.stats.handScores.find(score => score.playSource === 'manual');
const firstShop = (state: GameState) => state.phase === 'shop' && state.shop?.visitId === 1 && !state.bust;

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
    return `You retreated and still have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. Use the Shop to adjust your build before trying the Round again.`;
  if (bust.manualRerollsRemaining === 0 && bust.playableHandsRemaining === 0)
    return `Looks like you ran out of rerolls and had no hands left to play. Don't worry. You have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. You can regroup, perhaps purchase a new Heart and change around your build, then try again!`;
  return `You Busted before reaching the Round Goal and have ${bust.livesAfter} ${bust.livesAfter === 1 ? 'Heart' : 'Hearts'} remaining. Use the Shop to regroup before trying again.`;
}

export function collectibleDieName(die: CollectibleDie): string {
  const names = [...new Set(die.effects.map(effect => SPECIAL_DICE[effect.type].name))];
  return names.length ? `${names.join(' + ')} die` : 'die';
}

export const TIP_CATALOG: readonly TipCatalogEntry[] = [
  {
    id: 'welcome', revision: 1, title: 'WELCOME TO ROLL CALL', priority: 1000, lifetime: 'opening',
    eligibility: facts => facts.openingStage === 'welcome' && facts.state.phase === 'round',
    variants: [{ id: 'default', message: 'Welcome to Roll Call! I will give you tips as you play. You can turn tips on or off at any time in the settings!' }],
  },
  {
    id: 'round-goal', revision: 1, title: 'ROUND GOAL', priority: 990, lifetime: 'opening',
    eligibility: facts => facts.openingStage === 'goal' && facts.state.phase === 'round'
      && facts.state.score === 0n && !firstManualPlay(facts.state),
    anchor: '[data-testid="round-score-progress"]', placement: 'below-anchor',
    variants: [{ id: 'default', message: 'Every round has a score goal that you must reach in order to continue to the next round.' }],
  },
  {
    id: 'read-score', revision: 1, title: 'READ THE SCORE', priority: 900, lifetime: 'event',
    eligibility: facts => (facts.state.phase === 'round' || facts.state.phase === 'roundSummary')
      && facts.scoreSnapshot !== null,
    anchor: facts => facts.scoreSnapshot ? `[data-testid="scorecard-row-${facts.scoreSnapshot.hand}"]` : undefined,
    variants: [{ id: 'default', message: facts => {
      const score = facts.scoreSnapshot!;
      return `You just played ${score.handName} using ${score.diceDescription}. The Pips total was ${score.pipsCount}, and ${score.handName}'s Hand Mult was x${score.handMultiplier}.`;
    } }],
  },
  {
    id: 'used-hands', revision: 1, title: 'USED HANDS', priority: 890, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'round' && !!facts.scoreSnapshot?.consumed
      && facts.state.consumed.includes(facts.scoreSnapshot.hand),
    anchor: facts => facts.scoreSnapshot ? `[data-testid="scorecard-row-${facts.scoreSnapshot.hand}"]` : undefined,
    variants: [{ id: 'default', message: facts => `You've now used up ${facts.scoreSnapshot!.handName}. When a hand is 'used,' it cannot be played again during this round.` }],
  },
  {
    id: 'boss-rounds', revision: 1, title: 'BOSS ROUNDS', priority: 850, lifetime: 'context',
    eligibility: facts => acknowledgedBossIntroBeforeShop(facts.state), anchor: '[data-testid="shop-stage-indicator"]',
    variants: [{ id: 'default', message: 'Some rounds will come with extra rules. You may be challenged to play differently, but you will also be rewarded with extra Gold!' }],
  },
  {
    id: 'round-payout', revision: 1, title: 'ROUND PAYOUT', priority: 820, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'roundSummary' && !!facts.state.roundSummary,
    anchor: '[data-testid="round-summary"]',
    variants: [{ id: 'default', message: 'After each round, you will see a breakdown of your rewards. You can earn Gold and Temper, which are two currencies that can be used between rounds to improve your build.' }],
  },
  {
    id: 'flames', revision: 1, title: 'FLAMES', priority: 800, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'flameSelection' && !!facts.state.flameSelection && !facts.state.flameSelection.acquired,
    anchor: '[data-tip-anchor="flame-offers"]',
    variants: [{ id: 'default', message: 'At the end of each chapter, you can select a new Flame. Each Flame comes with a condition, but when that condition is met, the Flame will apply an additional multiplier to your played hands, called XMULT. This power will become a necessity as the rounds get more challenging, so it is important to select a Flame that you think you can utilize effectively.' }],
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
        message: facts => `Right now your ${FLAMES[stokeableFlame(facts.state)!.type].name} Flame is an ineffective Ember. Stoke it by investing Gold into it, and its XMULT will increase!` },
      { id: 'invested-ember', message: facts => {
        const flame = stokeableFlame(facts.state)!;
        return `Your ${FLAMES[flame.type].name} Flame is an Ember with ${flame.investedGold} Gold invested. Stoke it with more Gold, and its XMULT will increase!`;
      } },
    ],
  },
  {
    id: 'charge', revision: 1, title: 'CHARGE', priority: 780, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'round' && chargeFlames(facts.state).length > 0,
    anchor: '[data-testid="charge-dock-controls"]',
    variants: [
      { id: 'single', when: facts => chargeFlames(facts.state).length === 1,
        message: facts => `Your ${FLAMES[chargeFlames(facts.state)[0].type].name} Flame will contribute to your Charge meter when its condition is met. To use the XMULT from your built-up Charge, click ARM CHARGE before playing a hand.` },
      { id: 'multiple', message: 'Your Charge Flames contribute to the Charge meter when their conditions are met. To use the XMULT from your built-up Charge, click ARM CHARGE before playing a hand.' },
    ],
  },
  {
    id: 'scorecard-refresh', revision: 1, title: 'SCORECARD REFRESH', priority: 770, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'round' && facts.naturalRefreshSeen,
    anchor: '[data-tip-anchor="scorecard"]',
    variants: [{ id: 'default', message: 'The Scorecard has refreshed, so every hand can be used again! This happens when you have used up every hand.' }],
  },
  {
    id: 'inferno', revision: 1, title: 'THE INFERNO', priority: 760, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'infernoMeter' && !!facts.state.infernoMeter.current,
    anchor: '[data-testid="inferno-meter-shell"]',
    variants: [{ id: 'default', message: 'There is an entity called The Inferno that is watching how much your Flames are contributing to your overall score. The Inferno may have an interesting offer for you if you can get enough perceived power out of your Flames. For now, just keep using your Flames as much as possible.' }],
  },
  {
    id: 'forging', revision: 1, title: 'FORGING', priority: 750, lifetime: 'screen',
    eligibility: facts => facts.state.phase === 'shop' && facts.state.shop?.stage === 'forge',
    anchor: '[data-testid="forge-shop"]',
    variants: [{ id: 'default', message: 'You can now forge dice together. Forging two of the same type together will give you a die with a stronger or longer-lasting effect. You can also discover amazing combinations by forging different types together.' }],
  },
  {
    id: 'bust', revision: 1, title: 'BUST', priority: 740, lifetime: 'context',
    eligibility: facts => !!facts.state.bust && (facts.state.phase === 'shop' || facts.state.phase === 'lost'),
    anchor: facts => facts.state.phase === 'shop' ? '[data-testid="bust-shop-banner"]' : undefined,
    variants: [{ id: 'actual-result', message: bustVariant }],
  },
  {
    id: 'roster-storage', revision: 1, title: 'ROSTER AND STORAGE', priority: 730, lifetime: 'event',
    eligibility: facts => facts.state.phase === 'shop' && facts.state.shop?.stage === 'shop' && facts.storageSnapshot !== null,
    anchor: facts => facts.storageSnapshot ? `[data-testid="collection-slot-storage-${facts.storageSnapshot.storageIndex}"]` : undefined,
    variants: [{ id: 'default', message: facts => `Your ${facts.storageSnapshot!.dieName} went into Storage. Dice in your Roster roll during rounds. If you want to use this die, move it into your Roster.` }],
  },
  {
    id: 'first-shop', revision: 1, title: 'BUILD YOUR ROSTER', priority: 600, lifetime: 'context',
    trackVariantsSeparately: true,
    eligibility: facts => firstShop(facts.state) && facts.state.shop?.stage === 'shop'
      && hasFirstShopTipVariant(facts.state),
    anchor: '[data-testid="dice-shop"]',
    variants: [
      { id: 'buy-die', when: facts => canBuyAnyDie(facts.state), message: 'Consider purchasing a new die. Dice can have effects that alter how they roll, open up new sources of Gold, and change the game in all sorts of ways! You can read their descriptions to see what they can do.' },
      { id: 'train-or-save', when: facts => !canBuyAnyDie(facts.state) && canAffordTraining(facts.state), message: 'In between each round, you will have the opportunity to get new dice which come with special effects. You can also train your hands to improve their multipliers. Since you cannot yet afford any new dice, consider training a hand or saving your money.' },
    ],
  },
  {
    id: 'reroll-dice', revision: 1, title: 'REROLL DICE', priority: 500, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'round' && facts.state.manualRerollsRemaining > 0
      && facts.state.stats.manualRerollActions === 0
      && currentlyPlayableManualHands(facts.state).every(hand => !rightHand(hand)),
    anchor: '[data-testid="manual-reroll"]',
    variants: [{ id: 'default', message: 'After dice are played in a hand, they are rolled. You can also manually reroll dice by selecting them and then clicking Reroll. You have a limited number of rerolls available to you.' }],
  },
  {
    id: 'play-hand', revision: 1, title: 'PLAY A HAND', priority: 510, lifetime: 'context',
    eligibility: facts => facts.state.phase === 'round' && !firstManualPlay(facts.state)
      && currentlyPlayableManualHands(facts.state).length > 0,
    anchor: '[data-testid="play-action"]',
    variants: [{ id: 'default', message: 'Try playing a hand. You can select the hand in the scorecard or click the relevant dice at the bottom, then press PLAY.' }],
  },
] as const;

export function evaluateTip(facts: TipsRuntimeFacts, acknowledged: ReadonlySet<string>): TipPresentation | null {
  for (const entry of [...TIP_CATALOG].sort((left, right) => right.priority - left.priority)) {
    if (!entry.eligibility(facts)) continue;
    const variant = entry.variants.find(candidate => !candidate.when || candidate.when(facts));
    if (!variant) continue;
    const seenKey = tipSeenKey(entry, variant.id);
    if (acknowledged.has(seenKey)) continue;
    return {
      topicId: entry.id, variantId: variant.id, seenKey, title: entry.title,
      message: typeof variant.message === 'function' ? variant.message(facts) : variant.message,
      priority: entry.priority, lifetime: entry.lifetime,
      anchor: typeof entry.anchor === 'function' ? entry.anchor(facts) : entry.anchor,
      placement: entry.placement,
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
