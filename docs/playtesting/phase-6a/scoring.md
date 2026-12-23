# What actually powered the run

[Usage and exact Hand totals](tables.md) · [Matched replays for every Chapter 3 Hand](contrasts.md) · [Physical loadouts](loadouts.md)

155 human Plays awarded 27,347 points across all attempts, including the two human battle boards. Cherry Bomb added 2,000 separately. No allied or enemy points. The 370 selected Dice correspond to 370 score occurrences. No extra retrigger chain, Free Play, wager removal or card refresh appears. The human ledger records 1,363 natural PIPS and 446 special PIPS. No Play had a final MULT different from the recorded Hand MULT. Failed attempts account for 8,674 of the Hand points plus the Bomb. The 16 clears account for 18,673 points. These are sums across separate boards, not a persistent run Score. PIPS cannot be added to awarded Score as another source of points.

## A build that looked broad but scored narrowly

97 Left Plays contributed 1,219 points, 4.46%. The 58 Right Plays contributed 26,128, or 95.54%. Full House alone did 12,008 over 17 Plays. It appeared in 17 of 19 attempts, missing only R1 and the failed R14. Twos, Ones and Full House tied for frequency at 17 each. Ones produced 46 total. Five of a Kind, trained to IV, never scored. These figures include setup plays. Cheap rank Hands cycle faces, let the player hold key Dice and triggered the Mint. A low direct score does not establish low utility.

The first major power source was broad Training before a single Die purchase. Next came Golden, Basic fusion and roll control. Recorded special activations include 45 Golden, 18 Magnetic and 12 Flywheel. Physical #16 alone has 14 Magnetic and six Flywheel events. Its importance is conditional on future faces and saved rerolls. No causal points assigned to those events. The final Jackpot I only pays on a qualifying clear. It yielded nothing across the last two failures. The sale of standalone Flywheel for that swap traded an option for post-win income.

## Exact scoring examples

- A471 Full House VI used faces 5,6,6,6,5. Natural 28 plus Basic V's 20 gave 48 PIPS. Hand MULT 37, final MULT 37, XMULT 1, Inferno 1. Award 1,776. Replaying with Basic stripped gives 1,036. Training I with the original Dice gives 240. Those two losses overlap. The high Training magnified the extra PIPS.
- A419 Four of a Kind V used 12 PIPS and MULT 32.5 with no Basic contribution. Uncharged 390 became 1,488 at ×3.814697265625 after engine rounding. The preceding 2,961 plus 390 would be 3,351 versus a 4,000 target at that point. The realized clear relied on spending Charge there.
- A358 Full House V at 36 PIPS ×27 went from 972 to 1,519. Without that use alone the attempt would stand at 2,000/2,400. An additional action might still have been possible. A301's local Charge increment was 275 against a 15-point winning margin.

## Inferno

Chapter 1 had no opening Flame or active Inferno scoring. After Horatio, A118–122 offered Minigun, Box Set and Full of Grace. Box Set began at 5 Gold, then reached 13 before Magnus and 18 by death. The setup asks for Four of a Kind followed by Five of a Kind. No payoff or awarded boost occurred despite seven Four of a Kind Plays across the run. The first of those predated acquisition. Being invested is distinct from being useful.

At A290–295, the Chapter 2 meter recorded power 1. No qualifying Deal, rejection, multiplier increase, Quicken or Flurry. The second gift was Third Rail over Jump Start and Epinephrine. Its investment went 45→66→100, the last step after Bust. At 100 each Rolled 3 compounds stored Charge by 1.25 up to five. Forty generation records, 17 toggle commands and 11 charged awards. These 11 total 9,848 versus 5,591 if each is locally disarmed, a 4,257-point difference across wins and failures. This does not estimate a complete run without Third Rail. Charge could have been spent later. The next natural evaluation never arrived, so the player experienced the power but did not see its next narrative payoff.

The existing chapterDamage evaluator returns [0,0,0,0,0,0] twice, then [1,1,1,1,0,0]. This matches qualifying successful use rather than Gold invested. Thresholds are above one, at least two and at least fifteen on the weighted realized measure. R17 failures give no scar. No evidence of whether the player noticed the four light effects. See src/game/engulfment.ts 285–313, flameScaling.ts and flames.ts 477–529.

## The 34-point miss

A430–452 is an unusually useful decision trace. Full House was armed at A431 then disarmed A432. Small Straight was armed A437 then disarmed A438. The eventual choice was to use ×3.814697265625 on a base 97.5 Three of a Kind, worth 372. The Bomb had just raised 2,594 to 4,594. Total 4,966. The log shows the switches, not the player's intent.

| Matched engine branch | Immediate award | First terminal transition |
| --- | --- | --- |
| Recorded | Full House 1,554, Small Straight 731 | A452 Bust, 4,966 |
| Omit only disarm A432 | Full House 2,428 | Original A451 Bomb clears at 5,468 |
| Omit only disarm A438 | Small Straight 1,785 | Original A451 Bomb clears at 5,648 |
| A444 use Pair #16 and #22 | 387 instead of 65 | A447 Bust at 2,864 before Bomb |

Each branch reuses subsequent commands until the attempt ends. The bigger Pair rerolled different Dice and removed later options. It is incorrect to add 322 to the recorded final total. The two winning branches retained both Hearts. Timing mattered more than the largest possible factor. This is a good reason to preserve Charge choice and review how the immediate gain is communicated.

## Epinephrine sensitivity

At the actual offer there were three Hearts. One of the remaining seven attempts began at exactly one Heart, the final retry. The recorded opening Ones had raw 3.5 and awarded 4. Swapping an 18G slot to Epinephrine for this Play yields 7. Replacing 100G Third Rail with 100G Epinephrine yields 25 (×7 before rounding). These are isolated equipment tests, not acquisitions. The existing trigger can still be strong on a different opener.

For the suggested ×3 on every Hand at one Heart, remove Charge from each recorded final-attempt Play and triple the resulting raw value before rounding each. On this fixed sequence it crosses 5,000 on the eighth Hand at 5,353, before the best Full House. The full twelve hypothetical awards sum to 11,060, which could not be collected after the early clear. This is a sensitivity calculation only. It assumes full investment, no Charge, no change of Hand choice and no other effects. Keeping the final Heart condition makes it situational but still changes the incentive to restore Lives. Discuss the target role first.
