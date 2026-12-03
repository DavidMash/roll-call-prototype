import type { DieEffectInstance, Flame, SpecialDieType, SpecialOffer, SpecialOfferType } from './types';
import type { RichText } from './richText';
import { effect, richTextToPlain, term, text } from './richText';
import { GLOSSARY } from './glossary';
import { CONFIG } from './config';

const uses = (count: number): RichText => [text(`This power can be used ${count} ${count === 1 ? 'time' : 'times'} per Round.`)];
const sentenceWithUses = (sentence: RichText, count: number): RichText => [...sentence, text(' '), ...uses(count)];

export function specialDieVerboseDescription(type: SpecialDieType, level: number): RichText {
  const count = Math.max(1, Math.floor(level));
  const guaranteedAdditionalScores = Math.floor(count / 4);
  const additionalScoreChance = (count % 4) * 25;
  const doubleTimeCopy: RichText = guaranteedAdditionalScores === 0
    ? [text('Each time this die '), term('score', 'Scores'), text(`, there is a ${additionalScoreChance}% chance that it will Score a second time.`)]
    : [text('Each time this die '), term('score', 'Scores'),
      text(`, it will Score ${guaranteedAdditionalScores} additional ${guaranteedAdditionalScores === 1 ? 'time' : 'times'}`),
      ...(additionalScoreChance ? [text(`, with a ${additionalScoreChance}% chance to Score one more time`)] : []), text('.')];
  const descriptions: Record<SpecialDieType, RichText> = {
    basic: [text(`This die's raw `), term('exposedFace'), text(` Pips are multiplied by ${count}. Other Pips bonuses are added afterward.`)],
    bonus: [text('Whenever this die '), term('score', 'Scores'), text(`, it adds +${CONFIG.bonusPips * count} `), term('pips'), text(' to its contribution.')],
    workout: [text('Each time this die '), term('score', 'Scores'), text(`, it gains +${CONFIG.workoutPipsPerScore * count} `), term('pips'), text(' for the rest of the current '), term('round'), text('.')],
    vintage: [text('Each time this die '), term('score', 'Scores'), text(`, its `), term('sellValue'), text(` increases by ${count} Gold. Its Sell Value can increase by up to ${90 * count} Gold this way.`)],
    golden: [text('Each time this die '), term('score', 'Scores'), text(`, you earn 1 Gold. This die can earn up to ${3 * count} Gold each `), term('round'), text('.')],
    weighted: [text('When this die '), term('roll', 'Rolls'), text(', faces showing the highest rank currently available on this die are more likely to land face-up. The chance increases with each level.')],
    clockwork: [text('After this die is '), term('roll', 'Rolled'), text(` for the first time in a `), term('round'), text(`, its next ${3 * count} Rolls show the next face in sequence instead of being randomized normally.`)],
    teamPlayer: [text(`When you `), term('play'), text(` this die together with other dice, each of those other dice contributes ${count + 1} times as many `), term('pips'), text(' when it '), term('score', 'Scores'), text('. Levels from multiple Team Players add together.')],
    loneWolf: [text('When you '), term('play'), text(` this die by itself, it Scores ${count + 1} times instead of once.`)],
    hitchhiker: sentenceWithUses([text('This die automatically '), term('score', 'Scores'), text(' as part of another '), term('hand'), text(' even when you did not select it for that '), term('play'), text('.')], count),
    magnetic: sentenceWithUses([text('The next other die to be '), term('roll', 'Rolled'), text(' while this power is available will show the same '), term('exposedFace'), text(' as this die instead of being randomized.')], count),
    jackpot: [text(`If this die `), term('score', 'Scores'), text(` in the `), term('play'), text(` that reaches the `), term('roundTarget'), text(`, you earn ${3 * count} Gold.`)],
    freePlay: [text('Before you '), term('manualReroll', 'Manually Reroll'), text(' this die, it '), term('freePlay'), text('s the '),
      term('leftHand'), text(' matching its current '), term('exposedFace'), text('. During that Free Play, this die\'s '),
      term('pips'), text(' are multiplied by its Curtain Call level. Ranks without a Scorecard Left Hand use an unmodified virtual rank Hand without creating or consuming a Scorecard entry.')],
    chameleon: sentenceWithUses([term('onCommand'), text(', permanently change this die\'s '), term('exposedFace'), text(' to match the face currently shown by most of your other dice.')], count),
    flywheel: sentenceWithUses([text('When selected for a '), term('manualReroll'), text(', this die covers only its own one-die Reroll cost. Every uncovered selected die still costs one Manual Reroll. If every selected die is covered, the whole action is free.')], count),
    tank: [term('onCommand'), text(', deploy this die on its current '), term('exposedFace'),
      text('. Before deployment it Rolls normally and receives no Tank bonus. Once deployed, it holds its current face on ordinary Roll and Reroll attempts. Magic, Magnetic, Clockwork, and boss-controlled overrides can still change its face; Tank then holds the new face. When this deployed die contributes to a scored '),
      term('hand'), text(`, it adds +${CONFIG.tankScoringPips * count} `), term('pips'),
      text(` before multipliers (+${CONFIG.tankScoringPips} per Tank level).`)],
    mirror: sentenceWithUses([text('During '), term('handQualification'), text(' for a matching '), term('hand'), text(', this die can act as any face value you need. Its actual '), term('exposedFace'), text(' does not change.')], count),
    missingLink: sentenceWithUses([text('During '), term('handQualification'), text(' for a Straight, this die can act as any face value you need. Its actual '), term('exposedFace'), text(' does not change.')], count),
    doubleTime: doubleTimeCopy,
    jumpingBean: sentenceWithUses([text('Whenever this die '), term('roll', 'Rolls'), text(' the lowest rank currently available on this die, it automatically '), term('freePlay'), text(' the matching '), term('leftHand'), text(', then Rolls again. Ranks without a Scorecard Left Hand use an unmodified virtual rank Hand without creating or consuming a Scorecard entry.')], count * 3),
    furnace: [text(`Feed Furnace up to ${CONFIG.furnaceMaxGoldPerRound} Gold each Round. Each Gold adds `),
      text(`${CONFIG.furnacePipsPerGoldPerLevel * count} `), term('pips'), text(' to its reserve. The reserve is added whenever this die '),
      term('score', 'Scores'), text(' and loses 1 Pip after every Play.')],
    sustainable: sentenceWithUses([text('When you select this die for a '), term('play'), text(' and it '),
      term('score', 'Scores'), text(', that Hand remains available and can be Played again later in the '), term('round'), text('.')], count),
    magic: sentenceWithUses([text('Before a player-initiated '), term('manualReroll', 'Manual Reroll'), text(', you may choose which available outcome this die will show. Skipping Magic does not spend a Use.')], count),
    conjoined: sentenceWithUses([text('This die acts like two dice showing the same face. For example, this die can be '), term('play', 'Played'), text(' by itself as a Pair, or '), term('score'), text(' in an '), term('leftHand'), text(' as if two dice were Played.')], count),
    jealous: [text(count === 1
      ? 'While available, must be included in every player-selected Hand. Automatic single-die Free Plays are exempt. Scores twice.'
      : `While available, must be included in every player-selected Hand. Automatic single-die Free Plays are exempt. Scores ${count + 1} times.`)],
    brittle: [text(count === 1
      ? 'Breaks after being played once, rendering it unusable until the end of the Round. Doubles its bonus scoring pips.'
      : `Breaks after being played once, rendering it unusable until the end of the Round. Multiplies its bonus scoring Pips by ${count + 1}.`)],
    greedy: [text(count === 1
      ? 'Consumes 1 Gold whenever played, if available. This Gold feeds Grease the Engine, Furnace, deliberately pending Bribery, and other relevant Gold-based effects, as well as Vintage Sell Value.'
      : `Consumes up to ${count} Gold whenever played, if available. This Gold feeds Grease the Engine, Furnace, deliberately pending Bribery, and other relevant Gold-based effects, as well as Vintage Sell Value.`)],
    hollow: [text(count === 1
      ? 'Contributes no natural scoring pips. Halves the Temper cost of any Forge operation involving this Die, to a minimum of 1 Temper.'
      : `Contributes no natural scoring Pips. Divides the Temper cost of any Forge operation involving this die by ${count < 53 ? 2 ** count : `2^${count}`}, rounding up, to a minimum of 1 Temper.`)],
    pandora: [text(`Expands the available rank pool to include ranks 1 through ${6 + count}. When combined with Diminished, the highest available ranks are retained.`)],
    diminished: [text(count === 1
      ? "Reduces the number of available ranks to five. When combined with Pandora's, retains the highest available ranks."
      : `Reduces the number of available ranks to ${6 - count}. When combined with Pandora's, retains the highest available ranks.`)],
  };
  return descriptions[type];
}

export const CURSED_ROSTER_RESTRICTION_SENTENCE = 'This die cannot be removed from the Roster.';

/** Complete mechanics copy; the whole-die Roster restriction is appended exactly once. */
export function completeDieEffectDescription(effects: readonly Pick<DieEffectInstance, 'type' | 'level'>[]): RichText {
  const copy = effects.flatMap((effect, index) => [
    ...(index ? [text(' ')] : []),
    ...specialDieVerboseDescription(effect.type, effect.level),
  ]);
  return effects.some(effect => ['jealous', 'brittle', 'greedy', 'hollow', 'pandora', 'diminished'].includes(effect.type))
    ? [...copy, ...(copy.length ? [text(' ')] : []), text(CURSED_ROSTER_RESTRICTION_SENTENCE)] : copy;
}

export const chameleonTieDetail: RichText = [text('If multiple faces are tied for most common, one of those tied faces is chosen at random.')];

export function flameVerboseDescription(id: Flame): RichText {
  const descriptions: Record<Flame, RichText> = {
    ultimate: [text('When you '), term('play'), text(' your highest-level '), term('hand'), text(', that Hand gains extra '), term('xMult'), text('. Ties favor the Hand lower on the scorecard. The bonus increases as this Flame gets stronger, up to ×5 XMult.')],
    minigun: [text('Consecutive '), term('leftHand', 'Left Hand'), text(' Plays spin this Flame up through six steps, increasing their '), term('xMult'), text(' up to ×5. Playing a Right Hand resets the chain.')],
    hailMary: [text('If you '), term('play'), text(' a '), term('hand'), text(' after using all of your normal '), term('manualReroll', 'Manual Rerolls'), text(', that Hand gains extra '), term('xMult'), text(', up to ×5.')],
    fullOfGrace: [term('lastPlay', 'Last Plays'), text(' and Plays that risk leaving no playable Hands gain extra '), term('xMult'), text(', up to ×5.')],
    momentum: [text('Each time you '), term('play'), text(' a '), term('hand'), text(', this Flame multiplies your current '), term('charge'), text(', up to ×1.25.')],
    thirdRail: [text('Whenever a die is '), term('roll', 'Rolled'), text(' and its '), term('exposedFace'), text(' is a 3, this Flame multiplies your current '), term('charge'), text(', up to ×1.25 per die.')],
    jumpStart: [text('Each die participating in a '), term('manualReroll'), text(' multiplies your current '), term('charge'), text(' sequentially, up to ×1.5 per die, including dice covered by Flywheel.')],
    powerSurge: [text('When you '), term('play'), text(' your highest-level '), term('hand'), text(', multiply your current '), term('charge'), text(', up to ×5. Ties favor the Hand lower on the scorecard.')],
    speedDemon: [text('The faster you make a '), term('play'), text(', the more '), term('xMult'), text(' that Hand receives, up to ×4. The bonus fades after 1 second and expires after about 5 seconds.')],
    sixPack: [text('Each '), term('round'), text(' begins with up to ×4 '), term('xMult'), text('. Every '), term('leftHand', 'Left Hand'), text(' Play receives the current bonus, then weakens it. Right Hands preserve it.')],
    fluxCapacitor: [text('When a '), effect({ kind: 'die', id: 'magnetic' }, 'Magnetic'), text(' die activates its ability, this Flame multiplies your '), term('charge'), text(' based on how many other dice were affected.')],
    fatCat: [text('Playing more dice with an active '), effect({ kind: 'die', id: 'golden' }, 'Golden'), text(' or '), effect({ kind: 'die', id: 'jackpot' }, 'Jackpot'), text(' effect increases that Hand’s '), term('xMult'), text(', up to ×3.')],
    vineyard: [text('Playing more dice with an active '), effect({ kind: 'die', id: 'vintage' }, 'Vintage'), text(' effect increases that Hand’s '), term('xMult'), text(', up to ×3.5.')],
    fetch: [text('One specific die face is marked as FETCH. If that exact face '), term('score', 'Scores'), text(', the '), term('hand'), text(' gains extra '), term('xMult'), text(', up to ×5, and FETCH moves to another face.')],
    targetPractice: [text('When you '), term('play'), text(' your '), term('targetHand'), text(', that Hand gains extra '), term('xMult'), text(', up to ×9.')],
    hotStreak: [text('Play '), term('rightSectionHand', 'Right Section Hands'), text(' sequentially from top to bottom to build an increasingly large '), term('xMult'), text(' bonus. Completing the full sequence can reach ×9 XMult.')],
    lowball: [text('When the majority of your Played dice show 1, 2, or 3, the '), term('hand'), text(' gains extra '), term('xMult'), text(', up to ×3.5.')],
    straightShooter: [text('Play a Small Straight before a Large Straight. The following Large Straight gains extra '), term('xMult'), text(', up to ×9.')],
    doubleDown: [text('Play a Pair to set up Two Pair. The following Two Pair gains extra '), term('xMult'), text(', up to ×7.')],
    threesCompany: [text('Play Three of a Kind before Full House. The following Full House gains extra '), term('xMult'), text(', up to ×9.')],
    boxSet: [text('Play Four of a Kind to set up Five of a Kind. The following Five of a Kind gains extra '), term('xMult'), text(', up to ×12.')],
    missingPair: [text('Pair and Three of a Kind both gain extra '), term('xMult'), text('. The bonus can increase up to ×3.')],
    oneShort: [text('Small Straight and Four of a Kind both gain extra '), term('xMult'), text('. The bonus can increase up to ×6.')],
    potentialEnergy: [text('While your Ultimate Hand is playable, manually Playing a different Hand multiplies your current '), term('charge'), text(', up to ×2.')],
    allHandsOnDeck: [text('When every currently available die is Played in the same Hand, multiply your current '), term('charge'), text(' based on the number of available dice, up to ×2 with five dice.')],
    casual: [text('Your three highest-ranked Hands gain extra '), term('xMult'), text(', up to ×3, if you have not used a '), term('manualReroll'), text(' this Round. Equal-level ties favor Hands lower on the scorecard.')],
    freeRealEstate: [term('freePlay', 'Free Plays'), text(' gain extra '), term('xMult'), text(', up to ×3.')],
    heavyHitters: [text('If your Played dice contribute more scoring '), term('pips'), text(' than their visible face values, the Hand gains extra '), term('xMult'), text(', up to ×3.')],
    frankenstein: [text('If the scoring dice have more than twice as many enhancements as the number of dice you Played, the Hand gains extra '), term('xMult'), text(', up to ×5.')],
    highRoller: [text('When the majority of your Played dice show 4, 5, or 6, the Hand gains extra '), term('xMult'), text(', up to ×3.')],
    cleanSweep: [text('Playing the final '), term('possibleHand'), text(' needed to complete the scorecard gives that Hand extra '), term('xMult'), text(', up to ×12.')],
    benchWarmer: [text('Your lowest-level Hand is your Bench Warmer. Playing it gains extra '), term('xMult'), text(', up to ×6.')],
    epinephrine: [text('If you start the Round with exactly 1 Life, your first Play gains extra '), term('xMult'), text(', up to ×7.')],
    punchCard: [text('If you bought a die in the previous Shop, your first Play gains extra '), term('xMult'), text(', up to ×4.')],
    blackHole: [text('Your first Play gains more '), term('xMult'), text(' for each Roster die missing at Round start, up to ×7 with four missing dice.')],
    assemblyLine: [text('Playing more dice with an active '), effect({ kind: 'die', id: 'clockwork' }, 'Clockwork'), text(' effect increases that Hand’s '), term('xMult'), text(', up to ×3.5.')],
    gymBros: [text('Playing more dice with an active '), effect({ kind: 'die', id: 'workout' }, 'Workout'), text(' effect increases that Hand’s '), term('xMult'), text(', up to ×3.5.')],
    burnItDown: [term('onCommand'), text(', sacrifice your current Round Score to multiply your current '), term('charge'), text(' based on how much of the Round Target you gave up, up to ×4.')],
    greaseTheEngine: [term('onCommand'), text(', invest 1 Gold at a time to multiply your current '), term('charge'), text('. Each successive Gold has a smaller multiplicative return. Gold consumed by Greedy also feeds this Flame.')],
    lightningStrike: [text('Predict every die in your next '), term('manualReroll'), text('. Each prediction matching that die\'s resolved Manual Reroll outcome independently multiplies your current '), term('charge'), text(', up to ×3 per hit. Automatic follow-up Rolls do not replace that outcome.')],
    hotPotatoClock: [text('One die is the Hot Potato. Avoid Playing it to apply an increasingly large multiplier to your current '), term('charge'), text('. The Hot Potato moves after every Play.')],
    dareDevil: [text('When your Ultimate Hand is playable, use Dare Devil to Roll all available player dice. Each Dare makes your next Ultimate Hand worth more '), term('xMult'), text(', up to ×9.')],
    doubleOrNothing: [text('After manually Playing one of your three highest-level '), term('possibleHand', 'Possible Hands'),
      text(", you may give up that Play's Score to reopen its Hand until your next manual Play. Equal-level ties favor Hands lower on the scorecard. Manually replay that Hand later for up to ×9 "), term('xMult'), text('.')],
    allIn: [term('onCommand'), text(", arm your next manual Play for up to ×12 "), term('xMult'), text(". If that Play and its resulting Free Plays do not clear the Round, their Score is removed.")],
    topDown: [text('Play '), term('rightSectionHand', 'Right Section Hands'), text(' from Five of a Kind down to Pair. Each correct step gains increasingly large '), term('xMult'), text(', up to ×12. Unrelated Plays do not break the sequence.')],
    countDown: [text('Play '), term('leftHand', 'Left Hands'), text(' in order from Sixes down to Ones. Each correct step gains increasingly large '), term('xMult'), text(', up to ×12. Unrelated Plays do not break the sequence.')],
    bribery: [text('Invest 1 Gold at a time. Each Gold increases the '), term('xMult'), text(' on your next manual Play, with a larger increase as this Flame grows stronger. You can invest up to 20 Gold per Round.')],
  };
  return descriptions[id];
}

export function specialOfferVerboseDescription(type: SpecialOfferType, handName?: string): RichText {
  const descriptions: Record<SpecialOfferType, RichText> = {
    onTheHouse: [text('In the next Shop, the first die you purchase and the first individual '), term('training'), text(' you purchase will both be free.')],
    greatFairy: [text('Restore all of your missing '), term('life', 'Lives'), text('. If you already have the maximum number of Lives, gain 15 Gold instead.')],
    focus: [term('training', 'Train'), text(` ${handName ?? '[HAND]'} four times without spending any Gold.`)],
    timeTravel: [text('Return to Round 1 of the current Chapter while keeping your current '), term('build'), text('.')],
    carePackage: [text('Gain 3 additional '), term('manualReroll', 'Manual Rerolls'), text('. Unlike your normal Rerolls, any of these that you do not use will carry over into later '), term('round', 'Rounds'), text('.')],
    silence: [text('The next '), term('bossEffect'), text(' that would affect your run will be disabled.')],
    taxEvasion: [text('For the next 3 '), term('round', 'Rounds'), text(', the amount of '), term('interest'), text(' you earn will be doubled.')],
    fireKeeper: [text('A random '), term('ember'), text(' you currently hold moves halfway from its current investment toward '), term('bonfire'), text('. If the halfway point is not a whole number, it rounds up.')],
    bottledFairy: [text('For the next 3 '), term('round', 'Rounds'), text(', if you would '), term('bust'), text(', your '), term('manualReroll', 'Manual Rerolls'), text(' will refill once during that Round.')],
    badDream: [text('For the next 3 '), term('round', 'Rounds'), text(', if your run ends, you will return to the Shop after Round 3 with your current '), term('build'), text(' and 1 '), term('life'), text('.')],
    teamTraining: [text('Increase the level of every '), term('hand'), text(' by 1 for the rest of the run.')],
  };
  return descriptions[type];
}

export const plainDescription = (copy: RichText): string => richTextToPlain(copy, {
  termLabel: id => GLOSSARY[id].label,
  effectLabel: reference => reference.id,
});

export const specialOfferCopy = (offer: Extract<SpecialOffer, { type: SpecialOfferType }>, handName?: string): RichText =>
  specialOfferVerboseDescription(offer.type, handName);
