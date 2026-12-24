# Why the player never had to answer

## Direct evidence

The 208 matched baseline fights reproduce the previous absence of human Last Stands. Across 1,809 finalized Guardian Hands, **zero** exceeded the boundary, only nine exceeded half, and 63 exceeded a quarter. Humans had 46, 104 and 238 respectively from 1,802 Hands. More importantly, the Kings took a lead at some point in 73 fights, but only five leads reached half the distance. A first strike exceeding the entire distance is unnecessary. The problem was sustaining even a modest advantage.

Chapter | King mean / median Hand | King p90 / p95 / max | Human mean / median | Median best attack as % of zone, K / H | Average opening turn K / H | Largest lead K / H
---|---|---|---|---|---|---
1 | 13.84 / 9 | 27 / 54 / 72 | 26.92 / 13 | 30.30 / 54.55 | 13.86 / 52 | 72 / 376
2 | 40.58 / 20 | 95 / 124 / 240 | 289.59 / 38 | 20.93 / 66.38 | 61.45 / 1507.42 | 264 / 50,594
3 | 124.54 / 42 | 328 / 488 / 744 | 360.45 / 110 | 16.90 / 56.61 | 163.32 / 682.16 | 1,299 / 6,107
4 | 174.01 / 63 | 465 / 621 / 936 | 532.89 / 180 | 6.79 / 21.47 | 180.71 / 828.96 | 1,594 / 12,760
5 | 221.20 / 60 | 620 / 885 / 2,832 | 1118.62 / 241 | 2.59 / 12.35 | 136.07 / 1903.43 | 2,057 / 38,569

See [distribution tables and per-fight peaks](results.md). Finalized Hand events separate individual Scores from net changes across a turn, including tribute, reversals, multiple Plays and setup actions. Lead includes the whole home team. First turn means that actor's first turn, including zeros. P90/p95 use nearest rank. The two Chapter 85 graduate probes dominate pooled raw points. The Chapter 2 guaranteed lesson has artificially high Training. Compare within Chapters and inspect medians before interpreting means.

Across Chapters 1–5, Three of a Kind, Four of a Kind and Full House supplied 54.7% of baseline King Hand points. Small Straight supplied another 16.9%. Chance was used 177 times for 2.3%, Ones 107 times for 0.2%, Large Straight 19 times for 2.3% and Five of a Kind just once for 40 points. Access alone rarely translates into a five-Die finish.

## Timing and policy

* The human team was already ahead on 200/208 baseline starts before the first King action. The human greedily optimizes projected differential, with early Charge, legal wagers, first Dungeon release, no Item rescue and limited strategic planning. This favors the stronger opening equipment. The King's single recurring AP makes a preparation reroll expensive.
* On the same 30 Chapter 1 boards the baseline King won three times under the main policy, eight when the human alternated second-best and best legal Plays, and six when the King opened instead. All three samples had zero human Stands. Alternative choice can be a different subset of the same Hand. The initiative override was confined to the test. Initiative and policy bias the outcome, but neither explains the entire absence.
* The King receives no help from the human's Trial. Snake Eyes never converts his faces to Ones. The Dungeon can hold down human starts. King's Share can transfer points without a King attack. No independent Trial-off experiment was used, so differences by Kingdom include different starting boards, restrictions and seeds.
* At Chapter 1, four fair Dice can make a Small Straight on 72/1296 initial rolls. A 72-point maximum observed Hand against 132 leaves the King needing a sustained lead. In later Chapters additional Dice and higher MULT help, but the zone rises faster than the largest attacks. Even D forced no human responses from Chapter 4 onward in these starts. The study supports concentrated early threats, not permanent matching.

## Controller

[The planner](../../../src/game/npcController.ts) estimates PIPS and current MULT, reserves shortlist space for different Hands and evaluates canonical previews with tier budgets 8/16/25. It accounts for remaining AP, unused rows, forced recovery, pressure, rerolls and the rival finishing. Tier III considers retained disjoint Dice. Group rerolls evaluate held matches and runs with seven projected samples. It has no knowledge of future rolls and no persistent plan to reserve a particular signature.

Across Chapters 1–5 baseline Kings rerolled 353 times with a legal Play available across 180 fights. A delay can be rational. No baseline selected scoring Play fell short of the best immediate preview in the audited play-stage choices. No observed King passed an available immediate boundary crossing in any model. The audit enumerates legal public Plays, not future branches or recovery-stage alternatives.

Under D, the six non-Magnus Kings used all 95 recorded signature opportunities. Magnus took 47/76. In Chapter 3, All In index 2, he rerolled three times with 615 available on Ones, then used it on defense. The human went from tied to +2,122 before that reply. The rerolls did not increase the eventual Ones attack. This is a missed timing opportunity, not proof that an earlier Play guarantees victory. If repeated with players, test a narrow tie-break favoring a made high-value Hand when the last AP would otherwise go to marginal preparation. Keep the current controller for now.

## Trigger and recovery checks

1. **Unmodified graduated King.** A separate negative control on [Felix index 4](http://127.0.0.1:5174/guardian?kingdom=hypnotized&chapter=1&build=starter&index=4&signature=A) deliberately plays the lowest projected legal movement and declines optional recovery. With ordinary starting Dice, no custom levels and no injected scores, Felix forced a human Stand and won 181 to 47. The final lead was 134 against 132. This demonstrates reachability, not normal play frequency.
2. Controlled regression using the naturally sampled Horatio D starter index 7. Chance scored 15. The live controller selected Small Straight for 301. The human at −286 needed 155 to survive the 132 boundary. Three of a Kind scored 54 and Fives 10. At −222 the coordinator awarded the King a Knockout.
3. Magnus D, Chapter 2 Double or Nothing index 2. The player recovered from −669 to −410, then −639 to −506. A third response went from −532 to +879, forcing a counterattack. The King ended at a deficit of 850 and lost. All actions went through existing command validation.
4. Shared recovery was checked separately with an allied fixture. [Reproduction](review.md) distinguishes the participant contributions and the extra sample from the main study.

## Sampling

The seven-start pilot preceded five main batches. We reused opening, early, middle and allied starts from 6G.2 and limited late solo probes to Chapters 6, 10 and 16. Each key contains Kingdom, Chapter, build, index, seed and zone. Cloned launch and run state precede each model. The generator checks matching and exact arithmetic. Each fight stops observation at 90 accepted commands with no invented result. Archive actions 85 and 239 supply actual boards, with new decisions. Other builds are synthetic. See [loadouts](../phase-6g2/end-zones.md) and [study code](../../../src/dev/pressureStudy.test.ts). No campaign survival probability is implied. A generous Training budget, scripted teaching fixture and later boards unlikely to survive preceding Goals limit generalization.
