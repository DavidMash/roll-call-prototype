# Guardian equipment review

[Full breakdown and individual scores](results.md) · [Current generator](../../../src/dev/king.ts) · [Soldier progression](../../../src/game/combatProfiles.ts) · [Prior numerical limits](../../npc-battles/phase-5b7c2a/README.md)

## A · current campaign

All seven Kings use disciplined Soldier, one AP, human initiative and symmetric 100% Reference Goal. Equipment follows Chapter independently of player power. Physical slots in order below. W is Weighted, C Clockwork, B Basic, U a seed-selected Magic/Flywheel/Chameleon component. Plus means forged. Focus is Fours–Sixes and available Three/Four of a Kind and Full House. One seeded focus Hand gets another level from Chapter 3. Support uses ceiling of focus /4, then /2 from 15, before the specialist increment. New Guardian filler Hands use the best Basic level if absent from the underlying profile.

Chapter | Physical equipment | Rolls / intelligence | Focus / support
---|---|---|---
1 | 4×B1 | 3 / I | 1/1
2 | 5×B1 | 3 / II | 1/1
3 | W1, 4×B1 | 4 / II | 2/1
5 | W1 W1 C1 B1 B1 | 5 / II | 3/1
10 | W2 W2 C1 B2 B2 B2 | 5 / III | 5/2
15 | W3+B3 W2 C2 B3 B3 B3 | 5 / III | 8/4
20 | W3+B5 W3+B5 C2 B5+U1 B5 B5 B5 | 6 / III | 13/7
30 | W4+B8 W4+B8 C3+Bonus3 B8+U2 B8 B8 B8 | 6 / III | 20/10

Bonus starts at 25. Numeric anchors interpolate to 250 then hold at focus 224, direct 80, secondary 24. Training safety cap 384. Seven physical Dice maximum. The generator filters size **before** padding. Rank rows, Pair, Three of a Kind, Chance and Small Straight start unlocked. Large Straight and Five of a Kind enter at 2. Four of a Kind arrives at 5 and Full House at 10 despite enough physical slots sooner.

Human-only Trials follow the [Guardian overrides](../../../src/game/kingdoms.ts). Severus locks the Roster until successive manual Plays. Horatio halves wrong-side scores. Felix hides a Die until three called Left Hands and doubles rerolls. Molder infects scoring faces (−3 PIPS and special suppression). Benedict halves accumulated Score on a missed three-Play demand unless the Zone was reached. Reginald takes floor(gross/10). Magnus turns scored faces into Ones.

All relevant rows consumed resets the card and grants Temper. A new cycle can requalify, but a complete card requires specific random formations including Straights. No authored King guarantees renewable scoring. Limited rerolls, useful recoveries and remaining legal Plays determine exhaustion. A finished participant can still lead. Failed Last Stand takes priority, comparison favors the human on ties. Stalemate requires a proof of a locked or fixed cycle. No gameplay limit added.

## Alternatives and controls

* B keeps Dice and adds Four of a Kind and Two Pair immediately, Full House at five Dice. Raise Pair, Three/Four of a Kind, Two Pair, Small Straight and available Full House by ceil(Chapter/2) starting from the existing level or I.
* C keeps Hands and increases each Basic component including forged ones by ceil(Chapter/3).
* D combines B and C. At Chapters 1/2/3/5/10/15/20/30 its highest Basic levels are 2/2/2/3/6/8/12/18 and extra focus levels are 1/1/2/3/5/8/10/15.
* E replaces D’s last Basic with one signature at I, II from 6, III from 11. Weighted for Severus (rigidity), Clockwork for Horatio, Mirror for Felix, Vintage for Molder (age), Team Player for Benedict (service), Workout for Reginald (labor), Magnetic for Magnus (formation). No controller, AP, Zone or score adjustments.

Run the [matched study](../../../src/dev/guardianStudy.test.ts) on isolated Camp clones. The two archive rows preserve actual revision 21 pre-battle assets and Training at actions 85 and 239, with simulated decisions. All others are synthetic, using five starting Dice, Training I for starter/solo/aided, otherwise Chapter+2. Left/right specialize at twice that level with the other side I. From 3, developed Dice are Basic ceil(Chapter/2), first forged with Weighted II and second with Bonus ceil(Chapter/5). Charge uses Third Rail, heart uses final-Heart Epinephrine, left uses Punch Card with Quicken II and Flurry. Extreme combines all three Bonfires and Quicken V with Flurry. Same-seed Wanderer comparison removes volunteering by setting neutral Favor for the control.

Human policy takes maximum projected movement, spends available Charge promptly, unlocks the first Die in Dungeon, rerolls when stranded and declines optional recovery. It ignores long-term plans, Items and most Trial strategy. NPCs plan with their normal controllers. Stop observation at 90 commands and report any unresolved case. Lead changes cross zero ignoring ties. A standing turn that ends back inside the Zone counts as recovery. Counter counts consecutive opposing Stand turns in duels. No weighting for real-world frequency. Late builds are mechanical probes and may never reach these Chapters naturally.

## What changed the contest

51 matched starts × five models plus 14 silenced controls. These are frequencies under the study policy. A single start contributes 1.96 percentage points. Seeds and builds recur.

Model | Human / King win % | Battles with lead swings | Mean turns | Turns after final lead | King wins with play after exhaustion
---|---|---:|---:|---:|---:
A |94.1 / 5.9|9|23.1|88.9%|0
B |82.4 / 17.6|19|24.4|81.3%|5
C |86.3 / 13.7|16|23.2|82.7%|3
D |56.9 / 43.1|31|23.3|68.2%|10
E |56.9 / 43.1|29|24.2|72.1%|10

Model A won only once as Horatio and twice as Magnus against the same weak Chapter 3 build with and without help. The Wanderer added 15 to 91 and five turns against 307. All seven lost both balanced Chapter 3 starts. Five Kings never won in A, but exposure differs by Kingdom. Even Magnus lost 172 to 989 against the archived equipment. B raised him to 594, C to 344, D to 1186 and E to 1071. Against the Chapter 1 archive B actually reduced Horatio from 138 to 70. Adding options can redirect planning and rolls.

Only A produced a Stand and knockout (1/51). No recoveries, counters, stalemates or unfinished cases. Just five of 255 battles refreshed either card. Two King wins (B and E) included both refresh and solo continuation. Association alone cannot attribute either win to renewable scoring. D had zero refreshes and 12 King wins without any solo continuation. It trimmed the maximum from 45 to 29 turns, though the median rose from 23 to 24. A lead established early is not proof of an inevitable win. D lost all five left-specialist cases yet beat three extreme builds. High AP can exhaust easy Plays quickly. Builds faced different Kings, so that contrast does not isolate AP.

With A held fixed, Felix reduced Chapter 3 human margins by 1231 and 1611 versus Silence. Horatio varied widely (170–1464), Magnus cost 563–969. Severus actually improved both margins, plausibly from changed roll paths and concentrated unlocked Dice. Two pairs per Trial justify watching Felix closely, not ranking the entire roster. D still scored only a median 1.90% of Goal at Chapter 5 and 0.0158% at 10. Synthetic late gear falls dramatically behind exponential Goals on both sides. Relative pressure and knockout viability are separate questions.

## Proposed progression for discussion only

Keep A's physical counts, special components, AP, intelligence, rerolls, caps and Trial assignment. The table proposes changes to Basic components and B's focus Hands only. This hybrid has **not** been simulated as a sixth model.

Chapter | Basic level | Added focus levels | Hand access
---|---:|---:|---
1 |1|0|Keep four Basic I and current Hands
2 |1|1|Add Two Pair, Four of a Kind and Full House
3 |2|2|Same additions where absent
5 |3|3|As D
10 |6|5|As D
15 |8|8|As D
20 |10|8|Hold extra Basic at five and focus at eight for review
30 |13|8|Same extra levels pending realistic late builds

C and D each won four of seven openings versus A's one. D swept the three Chapter 2 Militant cases versus B's one. Use B there, then test D from 3. Review the proposed taper before adopting it (D won seven of ten at 20–30). Avoid stacking Magnetic or Team Player on top of D automatically. E won 8/13 Militant and 4/5 Vassalized, took longer overall and supplied no extra lead changes. Keep signature substitutions optional for later matched testing. Approve the ramp, late taper and whether to pursue signatures separately. There is no evidence here requiring new intelligence tiers or greater AP.
