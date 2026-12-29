import { cargoDescription } from './cargoCopy';
import type { RulesRevision } from './rulesRevision';
import type { Board, DieEffectInstance, Flame, SpecialDieType, SpecialOffer, SpecialOfferType } from './types';
import type { RichText } from './richText';
import { effect, richTextToPlain, term, text } from './richText';
import { linkTerms } from './linkedCopy';
import { GLOSSARY } from './glossary';
import * as scaling from './flameScaling';
import { formatPlayerNumber } from './copy';
import { doubleTimeScores, CONFIG } from './config';

export const highestHandTieRule = 'Ties favor later rows, reading down the Left column and then down the Right.';
export const lowestHandTieRule = 'Ties favor earlier rows, reading down the Left column and then down the Right.';

const uses = (count: number): RichText => [text(`This power can be used ${count} ${count === 1 ? 'time' : 'times'} per Round.`)];
const sentenceWithUses = (sentence: RichText, count: number): RichText => [...sentence, text(' '), ...uses(count)];

export function specialDieVerboseDescription(type: SpecialDieType, level: number, revision: RulesRevision = 2): RichText {
  const count = Math.max(1, Math.floor(level));
  const { guaranteed: guaranteedAdditionalScores, chance } = doubleTimeScores(count, revision);
  const additionalScoreChance = chance * 100;
  const doubleTimeCopy: RichText = guaranteedAdditionalScores === 0
    ? [text('Each time this Die '), term('score', 'Scores'), text(`, there is a ${additionalScoreChance}% chance that it will Score a second time.`)]
    : [text('Each time this Die '), term('score', 'Scores'),
      text(`, it will Score ${guaranteedAdditionalScores} additional ${guaranteedAdditionalScores === 1 ? 'time' : 'times'}`),
      ...(additionalScoreChance ? [text(`, with a ${additionalScoreChance}% chance to Score one more time`)] : []), text('.')];
  const descriptions: Record<SpecialDieType, RichText> = {
    liveCargo: cargoDescription('Live', count),
    heavyCargo: cargoDescription('Heavy', count),
    blackMarket: [text(`Gain ${10 * count}G in `), term('sellValue'), text(' whenever this Die is '), term('play', 'played'), text(`, up to ${100 * count}G in appreciation.`)],
    bootleg: [text(`At Round start, copy the effects of the Die immediately to the right at ×${count} their levels for this Round.`)],
    kingpin: [text('Scoring Dice resolve from left to right. Place Kingpin later in your Roster to multiply more '), term('pips'),
      text(`. With 12 PIPS already scored and 4 from this Die, (12 + 4) ×${count+1} = ${16*(count+1)} PIPS. Later contributions miss this multiplier. Brittle increases the bonus when Forged with Kingpin.`)],
    fragileCargo: cargoDescription('Fragile', count),
    basic: [text(`This die's raw `), term('exposedFace'), text(` PIPS are multiplied by ${count}. Other PIPS bonuses are added afterward.`)],
    bonus: [text('Whenever this Die '), term('score', 'Scores'), text(`, it adds +${CONFIG.bonusPips * count} `), term('pips'), text(' to its contribution.')],
    workout: [text('Each time this Die '), term('score', 'Scores'), text(`, it gains +${CONFIG.workoutPipsPerScore * count} `), term('pips'), text(' for the rest of the current '), term('round'), text('.')],
    vintage: [text('Each time this Die '), term('score', 'Scores'), text(`, its `), term('sellValue'), text(` increases by ${count} Gold. Its Sell Value can increase by up to ${90 * count} Gold this way.`)],
    golden: [text('Each time this Die '), term('score', 'Scores'), text(`, you earn 1 Gold. This die can earn up to ${3 * count} Gold each `), term('round'), text('.')],
    weighted: [text('When this Die '), term('roll', 'Rolls'), text(', higher-ranked faces are more likely to land face-up. Each level increases the bias toward higher ranks.')],
    clockwork: [text('After this Die is '), term('roll', 'Rolled'), text(` for the first time in a `), term('round'), text(`, its next ${3 * count} Rolls show the next face in sequence instead of being randomized normally.`)],
    teamPlayer: [text(`When you `), term('play'), text(` this die together with other dice, each of those other dice contributes ${count + 1} times as many `), term('pips'), text(' when it '), term('score', 'Scores'), text('. Levels from multiple Team Players add together.')],
    loneWolf: [text('When you '), term('play'), text(` this die by itself, it Scores ${count + 1} times instead of once.`)],
    hitchhiker: sentenceWithUses([text('This Die automatically '), term('score', 'Scores'), text(' as part of another '), term('hand'), text(' even when you did not select it for that '), term('play'), text('.')], count),
    magnetic: sentenceWithUses([text('The next other Die to be '), term('roll', 'Rolled'), text(' while this power is available will show the same '), term('exposedFace'), text(' as this Die instead of being randomized.')], count),
    jackpot: [text(`If this die `), term('score', 'Scores'), text(` in the `), term('play'), text(` that reaches the `), term('roundTarget'), text(`, you earn ${3 * count} Gold. In battle, score with it to take the lead from tied or behind instead.`)],
    freePlay: [text('Before you '), term('manualReroll', 'Manually Reroll'), text(' this Die, it '), term('freePlay'), text('s the '),
      term('leftHand'), text(' matching its current '), term('exposedFace'), text('. During that Free Play, this Die\'s '),
      term('pips'), text(' are multiplied by its Curtain Call level. Ranks without a Scorecard Left Hand use an unmodified virtual rank Hand without creating or consuming a Scorecard entry.')],
    chameleon: sentenceWithUses([term('onCommand'), text(', permanently change this Die\'s '), term('exposedFace'), text(' to match the face currently shown by most of your other Dice.')], count),
    flywheel: sentenceWithUses([text('When selected for a '), term('manualReroll'), text(', this Die covers only its own one-Die Reroll cost. Every uncovered selected Die still costs one Manual Reroll. In battle the action still costs 1 AP.')], count),
    tank: [term('onCommand'), text(', deploy this Die on its current '), term('exposedFace'),
      text('. Before deployment it Rolls normally and receives no Tank bonus. Once deployed, it holds its current face on ordinary Roll and Reroll attempts. Magic, Magnetic, Clockwork, and boss-controlled overrides can still change its face; Tank then holds the new face. When this deployed Die contributes to a scored '),
      term('hand'), text(`, it adds +${CONFIG.tankScoringPips * count} `), term('pips'),
      text(` before multipliers (+${CONFIG.tankScoringPips} per Tank level).`)],
    mirror: sentenceWithUses([text('During '), term('handQualification'), text(' for a matching '), term('hand'), text(', this Die can act as any face value you need. Its actual '), term('exposedFace'), text(' does not change.')], count),
    missingLink: sentenceWithUses([text('During '), term('handQualification'), text(' for a Mini, Small, Large or XL Straight, this Die can act as any face value you need. Its actual '), term('exposedFace'), text(' does not change.')], count),
    doubleTime: doubleTimeCopy,
    jumpingBean: sentenceWithUses([text('Whenever this Die '), term('roll', 'Rolls'), text(' the lowest rank currently available on this Die, it automatically '), term('freePlay'), text(' the matching '), term('leftHand'), text(', then Rolls again. Ranks without a Scorecard Left Hand use an unmodified virtual rank Hand without creating or consuming a Scorecard entry.')], count * 3),
    furnace: [text(`Feed Furnace up to ${CONFIG.furnaceMaxGoldPerRound} Gold each Round. Each Gold adds `),
      text(`${CONFIG.furnacePipsPerGoldPerLevel * count} `), term('pips'), text(' to its reserve. The reserve is added whenever this Die '),
      term('score', 'Scores'), text(' and loses 1 Pip after every Play.')],
    sustainable: sentenceWithUses([text('When you select this Die for a '), term('play'), text(' and it '),
      term('score', 'Scores'), text(', that Hand remains available and can be Played again later in the '), term('round'), text('.')], count),
    magic: sentenceWithUses([text('Before a player-initiated '), term('manualReroll', 'Manual Reroll'), text(', you may choose which available outcome this Die will show. Skipping Magic does not spend a Use.')], count),
    conjoined: sentenceWithUses([text('This Die acts like two Dice showing the same face. For example, this Die can be '), term('play', 'Played'), text(' by itself as a Pair, or '), term('score'), text(' in an '), term('leftHand'), text(' as if two Dice were Played.')], count),
    jealous: [text(count === 1
      ? 'While available, must be included in every player-selected Hand. Automatic single-die Free Plays are exempt. Scores twice.'
      : `While available, must be included in every player-selected Hand. Automatic single-die Free Plays are exempt. Scores ${count + 1} times.`)],
    brittle: [text(count === 1
      ? 'Breaks after being played once, rendering it unusable until the end of the Round. Doubles its bonus scoring pips.'
      : `Breaks after being played once, rendering it unusable until the end of the Round. Multiplies its bonus scoring PIPS by ${count + 1}.`)],
    greedy: [text(count === 1
      ? 'Consumes 1 Gold whenever played, if available. This Gold feeds Grease the Engine, Furnace, deliberately pending Bribery, and other relevant Gold-based effects, as well as Vintage Sell Value.'
      : `Consumes up to ${count} Gold whenever played, if available. This Gold feeds Grease the Engine, Furnace, deliberately pending Bribery, and other relevant Gold-based effects, as well as Vintage Sell Value.`)],
    hollow: [text(count === 1
      ? 'Contributes no natural scoring pips. Halves the Temper cost of any Forge operation involving this Die, to a minimum of 1 Temper.'
      : `Contributes no natural scoring PIPS. Divides the Temper cost of any Forge operation involving this die by ${count < 53 ? 2 ** count : `2^${count}`}, rounding up, to a minimum of 1 Temper.`)],
    pandora: [text(`Expands the available rank pool to include ranks 1 through ${6 + count}. When combined with Diminished, the highest available ranks are retained.`)],
    diminished: [text(count === 1
      ? "Keeps the lowest five ranks. When combined with Pandora's, retains the highest available ranks."
      : `Keeps the lowest ${6 - count} ${count===5?'rank':'ranks'}. When combined with Pandora's, retains the highest available ranks.`)],
  };
  return descriptions[type];
}

export const CURSED_ROSTER_RESTRICTION_SENTENCE = 'This die cannot be removed from the Roster.';

/** Complete mechanics copy; the whole-die Roster restriction is appended exactly once. */
export function completeDieEffectDescription(effects: readonly Pick<DieEffectInstance, 'type' | 'level'>[], revision: RulesRevision = 2): RichText {
  const copy = effects.flatMap((effect, index) => [
    ...(index ? [text(' ')] : []),
    ...specialDieVerboseDescription(effect.type, effect.level, revision),
  ]);
  return effects.some(effect => ['jealous', 'brittle', 'greedy', 'hollow', 'pandora', 'diminished'].includes(effect.type))
    ? [...copy, ...(copy.length ? [text(' ')] : []), text(CURSED_ROSTER_RESTRICTION_SENTENCE)] : copy;
}

export const chameleonTieDetail: RichText = [text('If multiple faces are tied for most common, one of those tied faces is chosen at random.')];

/** Offers and reference entries quote the Bonfire. Owned Flames use their actual investment. */
/** Keep capacity formulas in the detail view. The offer needs the trigger and its payoff. */
export function flameOfferTrigger(id: Flame, revision: RulesRevision = 2): RichText {
  return [term('bonfire'), text(' (100 Gold invested) · '), ...flameTriggerDescription(id, 100, revision)];
}

export function flameVerboseDescription(id: Flame, revision: RulesRevision = 2): RichText {
  return [term('bonfire'), text(' (100 Gold invested) · '), ...flameDescriptionAtInvestment(id, 100, undefined, revision)];
}

export function flameDescriptionAtInvestment(id: Flame, gold: number, board?: Board, revision: RulesRevision = board ? board.rulesRevision ?? 1 : 2): RichText {
  const copy = flameTriggerDescription(id, gold, revision, board);
  if (!scaling.isChargeFlame(id)) return copy;
  const solo = scaling.maxChargeContribution(gold);
  const cap = text(` Adds +${formatPlayerNumber(solo - 1)} to Max Charge (×${formatPlayerNumber(solo)} solo).`);
  if (!board) return [...copy, cap, text(` Each other fully invested Charge Flame adds +${formatPlayerNumber(scaling.chargePairBonus(gold, 100))} more.`)];
  let synergy = 0;
  for (const partner of board.flameSlots) {
    if (partner && partner.type !== id && scaling.isChargeFlame(partner.type)) synergy += scaling.chargePairBonus(gold, partner.investedGold);
  }
  return synergy > 0 ? [...copy, cap, text(` Your other Charge Flames add +${formatPlayerNumber(synergy)} more through pair synergy.`)] : [...copy, cap];
}

function flameTriggerDescription(id: Flame, gold: number, revision: RulesRevision, board?: Board): RichText {
  const factor = (value: number) => `×${formatPlayerNumber(value)}`;
  const xMult = (value: number): RichText => [text(factor(value) + ' '), term('xMult')];
  const charge = (value: number): RichText => [text(factor(value) + ' '), term('charge')];
  switch (id) {
    case 'ultimate': return [text('Your highest-level '), term('hand'), text(' gains '), ...xMult(scaling.standardFlameMultiplier(gold)),
      text(`. ${highestHandTieRule}`)];
    case 'minigun': return [text('Consecutive '), term('leftHand', 'Left Hands'),
      text(` gain ${factor(scaling.minigunMultiplier(gold, 1))} on the first Play, rising in equal steps to `),
      ...xMult(scaling.minigunMultiplier(gold, 6)), text(' on the sixth. Playing a Right Hand resets the chain.')];
    case 'hailMary': return [text('After you use all normal '), term('manualReroll', 'Manual Rerolls'), text(', each Hand gains '),
      ...xMult(scaling.standardFlameMultiplier(gold)), text('.')];
    case 'fullOfGrace': return [term('lastPlay', 'Last Plays'), text(board?.participant
      ? ', Plays that risk leaving no playable Hands, and Plays while still in Last Stand danger gain '
      : ' and Plays that risk leaving no playable Hands gain '),
      ...xMult(scaling.standardFlameMultiplier(gold)), text('.')];
    case 'momentum': return [text('Each '), term('play'), text(' multiplies your current '), term('charge'),
      text(` by ${factor(scaling.momentumChargeGain(gold))}.`)];
    case 'thirdRail': return [text('Each Die '), term('roll', 'Rolled'), text(' to a 3 multiplies your current '), term('charge'),
      text(` by ${factor(scaling.thirdRailChargeGain(gold))}.`)];
    case 'jumpStart': return [text('Each Die in a '), term('manualReroll'), text(' multiplies your current '), term('charge'),
      text(` by ${factor(scaling.jumpStartChargeGain(gold))}, including dice covered by Flywheel.`)];
    case 'powerSurge': return [text('Playing your highest-level '), term('hand'), text(' multiplies your current '), term('charge'),
      text(` by ${factor(scaling.powerSurgeChargeMultiplier(gold))}. ${highestHandTieRule}`)];
    case 'speedDemon': return [text('Play within 1 second for '), ...xMult(scaling.speedDemonMultiplier(gold, 0)),
      text('. The bonus fades evenly to ×1 at 5 seconds.')];
    case 'sixPack': return [text('Each '), term('round'), text(' starts at '), ...xMult(scaling.sixPackStartingMultiplier(gold)),
      text(`. Each Left Hand uses the current multiplier, then reduces it by ${formatPlayerNumber(scaling.FLAME_SCALING.sixPack.leftDecay * scaling.flameProgress(gold))}, down to ×1. Right Hands preserve it.`)];
    case 'fluxCapacitor': return [text('When '), effect({ kind: 'die', id: 'magnetic' }, 'Magnetic'),
      text(' pulls Dice in a Roll, multiply '), term('charge'),
      text(` once by 1 + ${formatPlayerNumber(scaling.fluxCapacitorChargeMultiplier(gold, 1) - 1)} per die pulled (${factor(scaling.fluxCapacitorChargeMultiplier(gold, 2))} for two).`)];
    case 'fatCat': return [text('For each Played Die with an active '), effect({ kind: 'die', id: 'golden' }, 'Golden'), text(' or '),
      effect({ kind: 'die', id: 'jackpot' }, 'Jackpot'), text(' effect, '), ...perDieXMult(scaling.fatCatMultiplier, gold)];
    case 'vineyard': return [text('For each Played Die with an active '), effect({ kind: 'die', id: 'vintage' }, 'Vintage'),
      text(' effect, '), ...perDieXMult(scaling.vineyardMultiplier, gold)];
    case 'assemblyLine': return [text('For each Played Die with an active '), effect({ kind: 'die', id: 'clockwork' }, 'Clockwork'),
      text(' effect, '), ...perDieXMult(scaling.assemblyLineMultiplier, gold)];
    case 'gymBros': return [text('For each Played Die with an active '), effect({ kind: 'die', id: 'workout' }, 'Workout'),
      text(' effect, '), ...perDieXMult(scaling.gymBrosMultiplier, gold)];
    case 'fetch': return [text('When the exact face marked FETCH '), term('score', 'Scores'), text(', the Hand gains '),
      ...xMult(scaling.standardFlameMultiplier(gold)), text(' and FETCH moves to another face.')];
    case 'targetPractice': return [text('Playing your '), term('targetHand'), text(' grants '),
      ...xMult(scaling.targetPracticeMultiplier(gold)), text('.')];
    case 'hotStreak': return [text('Play '), term('rightSectionHand', 'Right Section Hands'),
      text(' in order from top to bottom. The first grants '), ...xMult(scaling.hotStreakMultiplier(gold, 1)),
      text(`, increasing by ${formatPlayerNumber(scaling.flameProgress(gold))} each step to ${factor(scaling.hotStreakMultiplier(gold, scaling.HOT_STREAK_SEQUENCE.length))}.`)];
    case 'lowball': return [text('When the majority of your Played Dice show 1, 2, or 3, the Hand gains '),
      ...xMult(scaling.lowballMultiplier(gold)), text('.')];
    case 'straightShooter': return [text('Play a Small Straight to set up Large Straight. The following Large Straight gains '),
      ...xMult(scaling.handFamilyFlameMultiplier(id, gold)), text('.')];
    case 'doubleDown': return [text('Play a Pair to set up Two Pair. The following Two Pair gains '),
      ...xMult(scaling.handFamilyFlameMultiplier(id, gold)), text('.')];
    case 'threesCompany': return [text('Play Three of a Kind to set up Full House. The following Full House gains '),
      ...xMult(scaling.handFamilyFlameMultiplier(id, gold)), text('.')];
    case 'boxSet': return [text('Play Four of a Kind to set up Five of a Kind. The following Five of a Kind gains '),
      ...xMult(scaling.handFamilyFlameMultiplier(id, gold)), text('.')];
    case 'missingPair': return [text('Pair and Three of a Kind each gain '), ...xMult(scaling.missingPairMultiplier(gold)), text('.')];
    case 'oneShort': return [text('Small Straight and Four of a Kind each gain '), ...xMult(scaling.oneShortMultiplier(gold)), text('.')];
    case 'potentialEnergy': return [text('While your Ultimate Hand is playable, manually Playing a different Hand grants '),
      ...charge(scaling.potentialEnergyChargeGain(gold)), text('.')];
    case 'allHandsOnDeck': return [text('Play every available Die in one Hand to multiply '), term('charge'),
      text(` by 1 + ${formatPlayerNumber(scaling.allHandsOnDeckChargeGain(gold, 1) - 1)} per die (${factor(scaling.allHandsOnDeckChargeGain(gold, 5))} with five dice).`)];
    case 'casual': return [text('Your three highest-ranked Hands gain '), ...xMult(scaling.casualMultiplier(gold)),
      text(' until you use a '), term('manualReroll'), text(` this Round. ${highestHandTieRule}`)];
    case 'freeRealEstate': return [term('freePlay', 'Free Plays'), text(' gain '), ...xMult(scaling.freeRealEstateMultiplier(gold)), text('.')];
    case 'heavyHitters': return [text('If your Played Dice contribute more scoring '), term('pips'),
      text(' than their visible face values, the Hand gains '), ...xMult(scaling.heavyHittersMultiplier(gold)), text('.')];
    case 'frankenstein': return [text('If the scoring Dice have more than twice as many enhancements as the number of Dice you Played, the Hand gains '),
      ...xMult(scaling.frankensteinMultiplier(gold)), text('.')];
    case 'highRoller': return [text('When the majority of your Played Dice show 4, 5, or 6, the Hand gains '),
      ...xMult(scaling.highRollerMultiplier(gold)), text('.')];
    case 'cleanSweep': return [text('The final '), term('possibleHand'), text(' needed to complete the scorecard gains '),
      ...xMult(scaling.cleanSweepMultiplier(gold)), text('.')];
    case 'benchWarmer': return [text('Your lowest-level Hand is your Bench Warmer. Playing it grants '),
      ...xMult(scaling.benchWarmerMultiplier(gold)), text(revision >= 2 ? `. ${lowestHandTieRule}` : '.')];
    case 'epinephrine': return [text(revision >= 23 ? 'While on your final Heart, gain ' : 'If you start the Round with exactly 1 Life, your first Play gains '),
      ...xMult(scaling.epinephrineMultiplier(gold, revision)), text('.')];
    case 'punchCard': return [text(revision >= 23 ? 'If you bought a Die at the previous Camp, every Hand gains ' : 'If you bought a Die at the previous Camp, your first Play gains '),
      ...xMult(scaling.punchCardMultiplier(gold, revision)), text('.')];
    case 'blackHole': return [text((revision >= 2 ? 'On every Hand Play, ' : 'On your first Play, ') + 'each die short of a five-die Roster at Round start adds '),
      text(`+${formatPlayerNumber(scaling.blackHoleMultiplier(gold, 1) - 1)} to this Flame’s `), term('xMult'),
      text(`, starting from ×1 (${factor(scaling.blackHoleMultiplier(gold, 4))} with four missing).`)];
    case 'burnItDown': return [term('onCommand'), text(', sacrifice your Round Score to multiply '), term('charge'),
      text(` by ${factor(scaling.burnItDownChargeGain(gold, .5))} at half the Round Target or ${factor(scaling.burnItDownChargeGain(gold, 1))} at the full target. The multiplier rises evenly between ×1 and the full-target value.`)];
    case 'greaseTheEngine': {
      const spent = board?.interactiveFlames.greaseTheEngineGoldSpentThisRound ?? 0;
      return [term('onCommand'), text(', feed 1 Gold at a time. Each Gold adds '),
        text(`+${formatPlayerNumber(scaling.greaseTheEngineTotalChargeFactor(gold, 1) - 1)} to this Flame’s cumulative `), term('charge'),
        text(` multiplier for the Round, starting at ×1. The ${spent ? 'next' : 'first'} Gold multiplies current Charge by ${factor(scaling.greaseTheEngineChargeGain(gold, spent))}. Gold consumed by Greedy also feeds this Flame.`)];
    }
    case 'lightningStrike': return [text('Predict every Die in your next '), term('manualReroll'),
      text('. Each correct prediction independently grants '), ...charge(scaling.lightningStrikeChargeGain(gold)),
      text('. Predictions use the Manual Reroll outcome before any automatic follow-up Rolls.')];
    case 'hotPotatoClock': {
      const streak = board?.interactiveFlames.hotPotatoStreak ?? 0;
      return [text('Avoid Playing the Hot Potato Die to multiply '), term('charge'),
        text(` by ${factor(scaling.hotPotatoClockChargeGain(gold, 1))} on the first avoidance, ${factor(scaling.hotPotatoClockChargeGain(gold, 2))} on the second, and ${formatPlayerNumber(scaling.hotPotatoClockChargeGain(gold, 1) - 1)} more each time. Playing it resets the streak. The Hot Potato moves after every Play.`),
        ...(streak ? [text(` The next avoidance grants ${factor(scaling.hotPotatoClockChargeGain(gold, streak + 1))} Charge.`)] : [])];
    }
    case 'dareDevil': return [text('When your Ultimate Hand is playable, Dare to Roll all available player Dice. Each Dare adds '),
      text(`+${formatPlayerNumber(scaling.dareDevilMultiplier(gold, 1) - 1)} to this Flame’s `), term('xMult'),
      text(` for your next Ultimate Hand, starting at ×1 and reaching ${factor(scaling.dareDevilMultiplier(gold, 4))} after four Dares.`)];
    case 'doubleOrNothing': return [text('After manually Playing one of your three highest-level '), term('possibleHand', 'Possible Hands'),
      text(board?.participant ? ' without reaching the opposing End Zone or winning' : ''),
      text(`, you may give up that Play’s Score to reopen its Hand until your next manual Play. ${highestHandTieRule} Manually replay that Hand later for `),
      ...xMult(scaling.doubleOrNothingMultiplier(gold)), text('.')];
    case 'allIn': return [term('onCommand'), text(', arm your next manual Play for '), ...xMult(scaling.allInMultiplier(gold)),
      text(board?.participant
        ? '. Reach the opposing End Zone or win against a finished opponent with that Play and its Free Plays. Otherwise lose their Score.'
        : '. If that Play and its resulting Free Plays do not clear the Round, their Score is removed.')];
    case 'topDown':
    case 'countDown': {
      const factors = scaling.PROGRESSIVE_FLAME_SEQUENCES[id].hands.map((_, index) => factor(scaling.progressiveSequenceMultiplier(id, gold, index)));
      const hands = id === 'topDown' ? [term('rightSectionHand', 'Right Section Hands'), text(' from Five of a Kind down to Pair')]
        : [term('leftHand', 'Left Hands'), text(' from Sixes down to Ones')];
      return [text('Play '), ...hands, text('. In order, the steps grant '), text(factors.join(', ') + ' '), term('xMult'),
        text('. Unrelated Plays do not break the sequence.')];
    }
    case 'bribery': return [text(`Each Gold adds +${formatPlayerNumber(scaling.briberyXMultPerGold(gold))} to this Flame’s `), term('xMult'),
      text(` for your next manual Play, starting at ×1. You can invest up to ${scaling.BRIBERY_ROUND_GOLD_CAP} Gold per Round (${factor(scaling.briberyFactor(gold, scaling.BRIBERY_ROUND_GOLD_CAP))} if all Gold goes to one Play).`)];
  }
}

function perDieXMult(multiplier: (gold: number, dice: number) => number, gold: number): RichText {
  return [text(`add +${formatPlayerNumber(multiplier(gold, 1) - 1)} to this Flame’s `), term('xMult'),
    text(`, starting at ×1 (×${formatPlayerNumber(multiplier(gold, 5))} with five matching dice).`)];
}

export function specialOfferVerboseDescription(type: SpecialOfferType, handName?: string, revision: RulesRevision = 2): RichText {
  const descriptions: Record<SpecialOfferType, RichText> = {
    onTheHouse: [text('Next Camp · first Die and first individual '), term('training'), text(' are free.')],
    greatFairy: [text('Restore all '), term('life', 'Hearts'), text('. At full Hearts, gain 15 Gold instead.')],
    focus: [term('training', 'Train'), text(` ${handName ?? '[HAND]'} 4 times for free.`)],
    timeTravel: [text('Return to Round 1 of the current Chapter while keeping your current '), term('build'), text(revision >= 2 ? '. The Inferno remembers earlier clears. Clearing a Round again counts as another clear.' : '.')],
    carePackage: [text('Gain 3 '), term('manualReroll', 'Manual Rerolls'), text('. Unused extras carry over to later '), term('round', 'Rounds'), text('.')],
    silence: [text('The next '), term('bossEffect'), text(' that would affect your run will be disabled.')],
    taxEvasion: [text('For the next 3 '), term('round', 'Rounds'), text(', the amount of '), term('interest'), text(' you earn will be doubled.')],
    fireKeeper: [text('A random '), term('ember'), text(' moves halfway to '), term('bonfire'), text('. Round up to the next whole Gold.')],
    bottledFairy: [text('For the next 3 '), term('round', 'Rounds'), text(', if you would '), term('bust'), text(', your '), term('manualReroll', 'Manual Rerolls'), text(' refill once per Round.')],
    badDream: [text('For the next 3 '), term('round', 'Rounds'), text(', a fatal loss returns you to Camp after Round 3 with your current '), term('build'), text(' and 1 '), term('life'), text('.')],
    teamTraining: [text('Train every '), term('hand'), text(' once for free.')],
  };
  return linkTerms(descriptions[type], ['gold', 'shop', 'flame', 'scorecard']);
}

export const plainDescription = (copy: RichText): string => richTextToPlain(copy, {
  termLabel: id => GLOSSARY[id].label,
  effectLabel: reference => reference.id,
});

export const specialOfferCopy = (offer: Extract<SpecialOffer, { type: SpecialOfferType }>, handName?: string, revision: RulesRevision = 2): RichText =>
  specialOfferVerboseDescription(offer.type, handName, revision);

// Keep the first line independent of temporary uses and copied abilities.
export function dieSummary(type: SpecialDieType, n: number, revision: RulesRevision, pandora=false): string {
  const uses = ' ' + n + (n===1?' use':' uses') + ' per Round.';
  const {guaranteed,chance} = doubleTimeScores(n,revision);
  const copy: Record<SpecialDieType,string> = {
    basic: n===1?'Scores its face in PIPS.':'Face PIPS ×'+n+'.',
    bonus: '+'+CONFIG.bonusPips*n+' PIPS when scoring.',
    workout: 'Gains +'+CONFIG.workoutPipsPerScore*n+' PIPS after each Score this Round.',
    vintage: 'Gains '+n+' Gold in sale value per Score. Up to +'+90*n+' Gold.',
    golden: 'Earn 1 Gold whenever this Die scores. Up to '+3*n+' per Round.',
    weighted: 'Favors higher ranks. Stronger at higher levels.',
    clockwork: 'After the first roll, the next '+3*n+' rolls follow face order each Round.',
    teamPlayer: 'Other Dice played with this Die score ×'+(n+1)+' PIPS.',
    loneWolf: 'Scores '+(n+1)+' times when played alone.',
    hitchhiker: 'Scores even when left out of a Hand.'+uses,
    magnetic: 'The next other Die rolled matches this face.'+uses,
    jackpot: 'Earn '+3*n+' Gold if this Die scores as you reach the Goal or take the battle lead.',
    freePlay: 'Before a Manual Reroll, Free Play this rank at ×'+n+' Die PIPS.',
    chameleon: 'Permanently change this face to match the most common other face.'+uses,
    flywheel: 'Covers its own Manual Reroll cost. Battles still cost 1 AP per action.'+uses,
    tank: 'Deploy to hold this face. +'+CONFIG.tankScoringPips*n+' PIPS whenever this deployed Die scores.',
    mirror: 'Counts as any rank for matching Hands.'+uses,
    missingLink: 'Fills a gap in Mini, Small, Large or XL Straights.'+uses,
    doubleTime: (guaranteed?'Scores '+(1+guaranteed)+' times. ':'')+(chance?formatPlayerNumber(chance*100)+'% chance to score once more.':''),
    jumpingBean: 'Roll its lowest rank to Free Play it and roll again. '+3*n+' uses per Round.',
    furnace: 'Feed up to '+CONFIG.furnaceMaxGoldPerRound+' Gold each Round for +'+CONFIG.furnacePipsPerGoldPerLevel*n+' PIPS each. Loses 1 per Play.',
    sustainable: 'Play and score this Die to keep the Hand available.'+uses,
    magic: 'Choose its face on a Manual Reroll.'+uses,
    conjoined: 'Counts as two Dice showing this face.'+uses,
    jealous: 'Required in every manual Hand while available. Scores '+(n+1)+' times.',
    brittle: 'Bonus PIPS ×'+(n+1)+'. Breaks for this Round after one Play.',
    greedy: 'Consumes up to '+n+' Gold each time you play it.',
    hollow: 'No face PIPS. Forge cost ÷'+(n<53?2**n:'2^'+n)+', rounded up to at least 1 Temper.',
    pandora: 'Expands the rank pool to 1–'+(6+n)+'.',
    diminished: 'Keeps the '+(pandora?'highest':'lowest')+(n===5?' rank.':' '+(6-n)+' ranks.'),
    liveCargo: 'Automatically rerolls after each of the first '+3*n+' Hands each Round.',
    heavyCargo: 'Spend '+n+' Manual Reroll'+(n===1?'':'s')+' to unlock rerolling this Die each Round.',
    fragileCargo: Math.min(100,n*5)+'% chance for Fragile Cargo to permanently become Basic when played in a Left Hand. Right Hands are safe.',
    blackMarket: 'Gains '+10*n+' Gold in sale value per Play. Up to +'+100*n+' Gold.',
    bootleg: 'Copies the Die to its right for the Round at ×'+n+' effect levels.',
    kingpin: (n===1?'Doubles all':n===2?'Triples all':`Applies ×${n+1} to all`)+' PIPS accumulated so far, including this Die’s PIPS.',
  };
  return copy[type].trim();
}

export function forgedSummary(effects: readonly DieEffectInstance[]) {
  const basic = effects.find(e=>e.type==='basic');
  const bonus = effects.find(e=>e.type==='bonus');
  return effects.length===2 && basic && bonus
    ? 'Face PIPS ×'+basic.level+', then +'+CONFIG.bonusPips*bonus.level+' PIPS.' : null;
}
