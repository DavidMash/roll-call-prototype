# End Zone investigation

[Full results by Chapter, Kingdom and model](results.md) · [Equipment](guardian-progression.md) · [Interactions](interactions.md)

## Design

The review helper obtains the scheduled Reference Goal through encounterIdentity and battleTerms, then changes only the disposable offer’s endZone. Integer distance is max(1, (Goal × percent + 99) div 100). For Goal 101 the distances are 101, 76, 51, 34 and 26. The fourth option uses 33/100. This value applies in both directions. The same Camp and launch are cloned before each simulation. Changing equipment for A or D resets the opponent to the base generator first. No query parameter enters standard play, ranked inputs, replay configuration or campaign RNG.

The pilot ran seven starts. Main batches use A and D at 100%, then graduated G at all five widths. The test checks opportunity matching through the summary generator. Guard seeds use the first eligible guard-index-n, preserving Kingdom restrictions, deterministic first mover and the actual Trial. Some seeds recur with different circumstances. With a Chapter and Kingdom fixed, index identifies the search namespace. No outcome-based seed rejection.

* Chapter 1 alternates five Basic I starter and trained boards. At 2–5 rotate Training, sustained bonuses, Charge, Quicken, Flurry, specializations and wagers. Training is Chapter+2 for available Hands except starter I. Left and Right double their side and use I otherwise. From 3 use five Basic ceil(Chapter/2) with Weighted II on one and Bonus ceil(Chapter/5) on another. Seven uses two more slots with an additional component on every Die. Left includes Punch Card and Quicken II with Flurry. Extreme combines Quicken V, Flurry and three Bonfires on one Heart. See [loadouts](../../../src/dev/pressureReview.ts).
* The archived boards before actions 85 and 239 retain physical equipment and Training with revision 23 simulated rules and new decisions. The remaining primary boards are synthetic, including guaranteed and voluntary assistance. No purchase history is assumed. Later Chapters probe arithmetic, not the likelihood of reaching the castle. Even the Chapter 1 training case assumes a generous budget. The controlled Flame, secondary NPC and sparring comparisons are separate.
* Greedy human chooses the largest projected movement, opens the first Dungeon lock, uses Charge when available, rerolls with a legal recovery witness if stranded and declines optional recovery. Arm All In at first Play opportunity. Accept legal Double or Nothing. NPCs plan independently. No Item rescue or long-term Trial strategy. Stop observing at 90 commands without settling artificially. This favors front-loaded scores and can waste later opportunities.

## Reading the numbers

Turn counts include separate ally turns. A team Stand and its recovery count once per response window. A successful defense ends strictly inside the losing boundary or better. Surplus compares achieved lead to the minimum surviving lead (1 − zone), including failures. It measures realized capacity, not an exhaustive search. A counter means the reply itself demands a Stand. Comeback counts a recovering side that eventually wins. Boundary contact includes transient leads and already exhausted rivals. Peak attack is net differential movement on one command including package effects. First turn includes AP and any setup. An opening threat here means first-turn contribution at least the zone.

A lead change crosses zero ignoring ties. Late turns follow the last change or initial nonzero lead, not necessarily a foregone conclusion. Solo tail means a participant acted after the opposite side finished. Each side acting at least once is a lower bar than meaningful choice. The two-turn count catches short defenses even when both sides acted. Projected Standard seconds multiply commands by 4.47 s from two [timed duels](../phase-6g1/pacing.md). AP chains, wagers and animation density make this approximate. No human decision time is included.

## Reading the five distances

233 matched starts per distance, 1165 graduated battles plus 466 matched A and D controls at 100%. Of these starts, 133 are Chapters 1–3. Includes two archived equipment reconstructions and nine allied starts. Chapter 85, teaching and the seven-Die builds are deliberate stress examples. Repeated seeds across different builds are not independent population samples.

Zone | Human wins | King wins | Human KO | Successful defenses / Stands | ≤2 turns | Mean turns | After final lead
---|---|---|---|---|---|---|---
100% |192 (82.4%)|41|16 (6.9%)|3/19|1|23.21|17.9
75% |192 (82.4%)|41|28 (12.0%)|7/35|3|22.69|17.3
50% |192 (82.4%)|41|43 (18.5%)|9/52|4|21.96|16.7
33% |196 (84.1%)|37|61 (26.2%)|28/89|8|20.27|15.4
25% |195 (83.7%)|38|80 (34.3%)|35/115|14|19.14|14.4

Every Stand in the primary matrix belonged to a King. No counterattacks, human recoveries, exact final ties, confirmed stalemates or open cases. The 25% setting produced one Guardian comeback after recovery. At 33%, 85 battles still ended by comparison and 87 by exhaustion. Median turns moved from 24 to 22. The 90th percentile stayed at 30 at every distance. The longest fights did not get shorter. This makes zone size a way to end decisive leads sooner, with limited evidence it makes Kings more dangerous.

* 75% barely changes duration. Half distance keeps early finishes low and preserves all three opening Kingdom win counts, but only nine successful defenses in 233 fights.
* 33% produces 19 more recoveries than half, with four more very short finishes. In Chapters 1–3 it trims 4.8 turns versus full distance. At 25%, another 19 Knockouts buy only about one further turn overall, with more than twice as many 3× attacks (nine versus three). Opening pressure increasingly favors the human and can erase the King's chance to catch up.
* At 33%, Horatio and Magnus each face 18 Stand battles with nine recoveries apiece. Felix has 11 with three recoveries. Feudal had only two Stand battles in 20 starts. Feudal unlocks later and the samples have different build mixes. Kingdom comparisons cannot isolate Trial effects here.
* 39 additional untrained Chapter 2–3 starts won only twice per width. They produced four King Knockouts at 25%, one at 33%, none at 50%. These players would struggle to clear preceding ordinary Rounds. Avoid using this as a reason to soften all opponents.

## Previously recorded versus reconstructed

Historical [Phase 6A](../phase-6a/battles.md) victories took 22 turns, 386–138 versus Horatio and 751–172 versus Magnus. Holding recorded equipment while substituting the study policy already changes scores. Each cell gives human–King and turns.

Opponent | A 100 | D 100 | Graduated 100 | 75 | 50 | 33 | 25
---|---|---|---|---|---|---|---
Horatio |454–138 (22)|443–140 (18)|454–138 (22)|443–138 (18)|341–119 (12)|174–41 (6)|174–40 (6)
Magnus |989–172 (22)|989–1186 (27)|989–594 (27)|989–594 (27)|989–594 (27)|763–219 (6)|763–219 (6)

Magnus had a credible comparison at 100% and 50%. The 33% defense finished just 16 points outside the boundary, a failed recovery by 17. Felix, Chapter 1 trained index 10 at 33%, answered +144 with +111 and +146 with +90 before losing at +137. His final deficit missed safety by six. At 25% the same opening ended the fight immediately after his response. Horatio trained index 6 at 25% recovered from +106 to +34, then won by five. A strong Chapter 2 All In opening of 2070 against Magnus left the reply at +1915, already decisive at every width.

## Later progression

At 25%, only two of 30 Chapter 5 starts reached a Stand. None of the tested starts from 6 onward did. Chapter 10 human totals were 38633–155086 versus a 110 million Goal. Even a quarter of that distance is 27.5 million. Late samples are structurally poor proxies for survivors. Training and normal forged components alone would be unlikely to sustain the preceding Round requirements. Even the nominal extreme build can spend itself quickly on weak Right Hands. The archive proves arrival only in 1–2. No late-game automatic matching or Goal adjustment is justified by this study.
