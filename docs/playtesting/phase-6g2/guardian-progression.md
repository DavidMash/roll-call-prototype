# Graduated Guardian equipment

Fresh development revision 23 uses graduatedKing in [king.ts](../../../src/dev/king.ts). The base generator retains the independent Soldier seed and the King's own slot, reroll and intelligence schedules. The launch stores the resolved loadout. A retry reuses its recorded terms and equipment. Older revisions keep A. No recurring character profile changed.

* Chapter 1 uses A. Chapter 2 keeps five Basic I and uses B. From Chapter 2, add Four of a Kind, Two Pair and Full House if absent. Raise Pair, Three of a Kind, Four of a Kind, Two Pair, Small Straight and Full House by ceil(Chapter/2), at most eight extra levels. Newly added rows start at I. Keep the existing seeded specialist and 384 Training ceiling.
* From Chapter 3, raise each Basic component by ceil(Chapter/3), at most five extra levels. Cap at the authored Basic ceiling of 80. This reproduces D through 15. At 16 the extra increments hold. The underlying Soldier curve continues interpolating to Chapter 250. No change in AP (one), human initiative, Trials, rerolls, controllers, Scorecard rules, Life costs or settlement.

## Observed generator output

Clockwork, first eligible guard-0 seed per Chapter. B Basic, W Weighted, C Clockwork, M Magic, F Flywheel, H Chameleon, + attached component, P Bonus. Utility types vary by seed. Rolls means Manual Rerolls. Training columns give the exact levels in this order.

* Low = Ones, Twos, Threes. High = Fours / Fives / Sixes.
* P/S = Pair and Small Straight. K/F/H = Three of a Kind / Four of a Kind / Full House. 2P = Two Pair.
* C/L/5 = Chance / Large Straight / Five of a Kind. Dash indicates locked. No other Hands.

Chapter | Ordered Dice | Rolls / intelligence | Low | High | P/S | K/F/H | 2P | C/L/5
---|---|---|---|---|---|---|---|---
1 | 4×B1 | 3/I |1|1/1/1|1|1/–/–|–|1/–/–
2 | 5×B1 | 3/II |1|1/1/1|2|2/2/2|2|1/1/1
3 | W1 4×B2 | 4/II |1|2/2/3|3|4/3/3|3|1/1/1
5 | W1 W1 C1 B3 B3 |5/II|1|3/3/3|4|6/7/4|4|1/1/1
10 | W2 W2 C1 3×B6 |5/III|2|5/5/6|7|10/10/10|6|2/2/2
15 | W3+B8 W2 C2 3×B8 |5/III|4|8/9/8|12|16/16/16|9|4/3/3
16 | W3+B8 W2 C2 3×B8 |5/III|5|9/9/10|13|17/17/17|9|5/3/3
20 | W3+B10 W3+B10 C2 B10+M1 3×B10 |6/III|7|13/13/13|15|21/22/21|9|7/7/7
25 | W3+B11 W3+B11 C2+P2 B11+H1 3×B11 |6/III|8|16/16/17|16|24/24/24|9|8/8/8
30 | W4+B13 W4+B13 C3+P3 B13+F2 3×B13 |6/III|10|20/21/20|18|28/28/28|9|10/10/10
50 | W4+B18 W4+B18 C3+P5 B18+F2 3×B18 |6/III|17|34/34/34|25|42/42/43|9|17/17/17
100 | W4+B41 W4+B41 C3+P12 B41+M2 3×B41 |6/III|53|105/106/105|61|113/113/113|9|53/53/53
250+ | W4+B80 W4+B80 C3+P24 B80+H2 3×B80 |6/III|112|224/224/224|120|232/232/233|9|112/112/112

The 15→16 transition holds Dice constant while base focus rises from 8 to 9. Chapter 20 retains the previous seventh Die and second Weighted forge milestone. Additional Hands can require more formations before refresh. The model adds no fixed face lock or renewable reroll. See [comparison tables](results.md) for refreshes, lead changes, exhaustion margins and durations.

## Matched evaluation at full distance

Model | Human wins | King wins | Battles with lead changes | Mean turns | Median final human lead | Median lead on exhaustion
---|---:|---:|---:|---:|---:|---:
A |220|13|42|22.1|1752|1313.5
D |154|79|130|23.0|451|119.5
Graduated |192|41|87|23.2|831|130

* Chapter 1 stayed identical to A. Of 24 starter boards, 18 won. Of 24 trained boards, 22 won. The archive equipment also won. Applying D immediately would have produced 28 King wins in 49 starts against eight with A. Keep the current opening.
* Chapter 2 improved from two King wins to seven out of 40. Lead reversals appeared in 17 battles versus nine. D would have won 19. With the recorded build the King put up 594 against 989. B retained risk without requiring an immediate equipment leap.
* Chapters 3–5 moved from one King win in 102 to 19, with 42 lead-changing battles versus 11. Chapter 6 and 10 were human sweeps in five probes each. The sample does not establish durable midgame pressure. Chapter 15 produced two King wins. Keep the tested ramp while collecting actual Camp builds.
* The fixed extra increments avoid an equipment drop at 16. In 20/25/30 the King won 2/1/0 of five per Chapter versus 2/2/2 under continuing D. Keep the moderated version provisionally. These are different seeds and builds between Chapters. Even the high-Training probes are unlikely to arrive this far. Neither ideal difficulty nor a smooth player experience follows from continuity of the equipment table alone.

The graduate and NPC equipment generators retain their own physical Hand restrictions. An initial synthetic two-Die Wanderer was incorrectly assigned Three of a Kind by the study, rejected by validation and replaced with the existing Pair lesson. No validation rules relaxed.
