import * as power from '../game/flames';
import type { Flame } from '../game/types';

export const triggers: Record<Flame,string> = {
  ultimate: 'Play your highest-level Hand.',
  minigun: 'Chain Left Hands. Builds through the sixth. A Right Hand resets it.',
  hailMary: 'Play after spending all normal Manual Rerolls.',
  fullOfGrace: 'On a Last Play, when you risk running out of Hands, or while in Last Stand danger.',
  momentum: 'Each Play.',
  thirdRail: 'Each Die Rolled to a 3.',
  jumpStart: 'Each Die in a Manual Reroll, including Flywheel.',
  powerSurge: 'Play your highest-level Hand.',
  speedDemon: 'Play within 1 second. Fades to ×1 over the next 4 seconds.',
  sixPack: 'Starts each Round at full power. Each Left Hand reduces it after scoring.',
  fluxCapacitor: 'Magnetic pulls Dice. Scales with the number pulled.',
  fatCat: 'Each Played Die with active Golden or Jackpot.',
  vineyard: 'Each Played Die with active Vintage.',
  assemblyLine: 'Each Played Die with active Clockwork.',
  gymBros: 'Each Played Die with active Workout.',
  fetch: 'Score the face marked FETCH. The mark then moves.',
  targetPractice: 'Play your Target Hand.',
  hotStreak: 'Play Right Hands in scorecard order, top to bottom. Each step grows stronger.',
  lowball: 'Most Played Dice show 1–3.',
  highRoller: 'Most Played Dice show 4–6.',
  straightShooter: 'Play Small Straight to boost the following Large Straight.',
  doubleDown: 'Play Pair to boost the following Two Pair.',
  threesCompany: 'Play Three of a Kind to boost the following Full House.',
  boxSet: 'Play Four of a Kind to boost the following Five of a Kind.',
  missingPair: 'Play Pair or Three of a Kind.',
  oneShort: 'Play Small Straight or Four of a Kind.',
  potentialEnergy: 'Manually Play another Hand while your Ultimate Hand is playable.',
  allHandsOnDeck: 'Play every available Die together. Scales with Dice played.',
  casual: 'Your three highest-ranked Hands before your first Manual Reroll.',
  freeRealEstate: 'Free Plays only.',
  heavyHitters: 'Played Dice score more PIPS than their face values.',
  frankenstein: 'Scoring Dice have more than two enhancements per Played Die on average.',
  cleanSweep: 'Play the last possible Hand needed to finish your scorecard.',
  benchWarmer: 'Play your lowest-level Hand.',
  epinephrine: 'First Play only, if you started the Round with exactly one Heart.',
  punchCard: 'First Play only, after buying a Die at the previous Camp.',
  blackHole: 'Each Play, per Die short of five at Round start.',
  burnItDown: 'Sacrifice your own Score. Scales up to the Goal or battle End Zone.',
  greaseTheEngine: 'Feed 1 Gold at a time. Greedy counts too. Later payments give smaller factors.',
  lightningStrike: 'Predict every Die in a Manual Reroll. Each correct guess counts.',
  hotPotatoClock: 'Avoid the moving Hot Potato Die. Builds each Play until you use it.',
  dareDevil: 'Reroll all available Dice while your Ultimate Hand is playable to boost its next Play.',
  doubleOrNothing: 'Give up a manual Play’s Score on a top-three Possible Hand. Replay it next manually. In battle, only before victory or the enemy End Zone.',
  allIn: 'Arm a manual Play. Lose its Score and Free Plays’ Score unless they clear the Round, reach the enemy End Zone or beat a finished opponent.',
  topDown: 'Play Five of a Kind down to Pair in order. Other Plays do not break the chain.',
  countDown: 'Play Sixes down to Ones in order. Other Plays do not break the chain.',
  bribery: 'Pay Gold to boost your next manual Play. Limit ' + power.BRIBERY_ROUND_GOLD_CAP + ' Gold per Round.',
};

const number = (n:number) => String(Number(n.toFixed(4)));
export function triggerFor(id: Flame, revision = 1, offer = false): string {
  if (revision >= 23) {
    if (id === 'epinephrine') return offer ? 'While on your final Heart, gain up to ×2 XMULT.' : 'While on your final Heart.';
    if (id === 'punchCard') return 'Every Hand after buying a Die at the previous Camp.';
  }
  return triggers[id];
}

export function flameBenefit(id: Flame, gold: number, revision = 1): string {
  if (!gold) return 'Inactive';
  const factor = (n:number) => '×' + number(n);
  const extra = (n:number) => '+' + number(n - 1);
  const charge = (n:number) => factor(n) + ' Charge';
  switch (id) {
    case 'momentum': return charge(power.momentumChargeGain(gold));
    case 'thirdRail': return charge(power.thirdRailChargeGain(gold));
    case 'jumpStart': return charge(power.jumpStartChargeGain(gold));
    case 'powerSurge': return charge(power.powerSurgeChargeMultiplier(gold));
    case 'potentialEnergy': return charge(power.potentialEnergyChargeGain(gold));
    case 'burnItDown': return 'Up to ' + charge(power.burnItDownChargeGain(gold,1));
    case 'lightningStrike': return charge(power.lightningStrikeChargeGain(gold));
    case 'hotPotatoClock': return charge(power.hotPotatoClockChargeGain(gold,1)) + ' first';
    case 'greaseTheEngine': return charge(power.greaseTheEngineChargeGain(gold,0)) + ' first';
    case 'fluxCapacitor': return charge(power.fluxCapacitorChargeMultiplier(gold,1)) + ' for 1 Die';
    case 'allHandsOnDeck': return charge(power.allHandsOnDeckChargeGain(gold,5)) + ' for 5 Dice';
    case 'bribery': return '+' + number(power.briberyXMultPerGold(gold)) + ' XMULT per Gold';
    case 'blackHole': return extra(power.blackHoleMultiplier(gold,1)) + ' XMULT per missing Die';
    case 'dareDevil': return extra(power.dareDevilMultiplier(gold,1)) + ' XMULT per Dare';
    case 'fatCat': case 'assemblyLine': case 'vineyard': case 'gymBros':
      return extra(power[({fatCat:'fatCatMultiplier',assemblyLine:'assemblyLineMultiplier',vineyard:'vineyardMultiplier',gymBros:'gymBrosMultiplier'} as const)[id]](gold,1)) + ' XMULT per match';
    case 'minigun': return factor(power.minigunMultiplier(gold,1)) + ' to ' + factor(power.minigunMultiplier(gold,6));
    case 'hotStreak': return factor(power.hotStreakMultiplier(gold,1)) + ' to ' + factor(power.flameBaseMultiplier(id,gold,revision));
    case 'topDown': case 'countDown': return factor(power.progressiveSequenceMultiplier(id,gold,0)) + ' to ' + factor(power.flameBaseMultiplier(id,gold,revision));
    case 'sixPack': return factor(power.sixPackStartingMultiplier(gold)) + ' at start';
    default: return factor(power.flameBaseMultiplier(id,gold,revision)) + ' XMULT';
  }
}
