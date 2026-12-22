# Phase 5B.7C.2A · How far can recurring opponents scale?

**Recommendation for 5B.7C.2B — approve character-specific milestones with separate numerical budgets for Training and direct PIPS (model D), subject to a decision about the intended threat horizon.** Use this for bounded recurring-rival growth. It cannot sustain a constant fraction of Chapter Goals. No tested approach can do that indefinitely within the current representation and cost model. If late-game End Zone pressure is mandatory, approve a separate exact-number and Training performance design before setting equipment values.

The important choice is whether a recurring rival should still threaten a knockout against a build capable of clearing its kingdom, or mainly challenge less developed builds through scorecard pressure. A rival can win by exhaustion while scoring a vanishing fraction of the Reference Goal. Counting those wins as proof of successful scaling would give the wrong answer.

- [Numerical evidence and 32 example loadouts](numbers.md) covers every requested Chapter, Training multiplier family, next-level increments, inverse Training costs in levels and all four characters.
- [Effect matrix](effects.md) covers every permanent component, including copying, retriggers, utility and curses.
- [Competitive comparisons](battles.md) covers players, opponents, AP and controlled formation probes.
- [Model comparisons](models.md) covers four attack curves, independent growth histories and the developed opponent benchmark.
- [Reproduction and measurement notes](method.md) and [offline diagnostic](audit.ts) record sample design, resource use, verification and limits.

## The scoring gap starts before level 30

At revision 17, src/game/goals.ts and config.ts give raw Chapter base B(c) = 100 × 1.26^(6(c−1)) for standard runs. This is ×4.001504141376 per Chapter approximately. Local factors are 1, 1.5, 2, 2.5, 3 and 4. The tables use ordinary R1/R4/R5 and neutral R6. Scenario starts may differ. Coarse rounding takes the nearest power-of-ten unit at the current magnitude if deviation ≤7.5% and no distinct neighbor collides. Otherwise use nearest 25 below 1,000 or nearest 10^(magnitude−1) above, half up. Adjacent encounter modifiers can affect collisions. The tables assume neutral neighbors. Modifiers apply before rounding.

Bank and Vault at R3 use ×0.75 instead of neutral, while the other five Treasuries retain the normal R3 curve. Bank quarters later Right Hands. Vault restricts rerolls, Mine restricts post-Play rolls, Foundry rewards distinct manual Hands, Mint uses its face payout, Archive rewards marked Hands and Tax Office spends the reserve per Right Hand. These rewards do not multiply the Goal. Base Treasury 15G and 2 Temper with 25G reserve where applicable. Endless Harvest uses ×1.25 at R6. Other kingdoms retain the neutral numerical target with different restrictions. Silence uses neutral calculation. runBattle.ts uses the actual scheduled encounter Goal, defaulting the End Zone to that value unless overridden. Study battles use neutral R6 throughout. No production encounter schedule is implied.

| Chapter | Neutral R6 | Five deployed Tank III sixes, Training for 10% | For 100% |
| --- | --- | --- | --- |
| 1 | 400 | 1 | 1 |
| 5 | 100,000 | 4 | 14 |
| 10 | 110,000,000 | 70 | 146 |
| 20 | 1.1 × 10¹⁴ | 4,930 | 9,910 |
| 30 | 1.2 × 10²⁰ | ~333,000 | ~670,000 |
| 50 | 1.3 × 10³² | ~148 million | ~297 million |
| 100 | 1.7 × 10⁶² | ~1.98 × 10¹⁸ | ~3.97 × 10¹⁸ |

A 10% hit is an illustrative reference, never a prescribed target. The fixed 330-PIP attack assumes every Tank has already deployed. Estimates beyond the search horizon ignore quarter rounding, solving T ≈ 6 × (share × G / (PIPS × starting MULT))^(1/3.3) − 5. This constant-PIPS approach needs roughly ×1.52 Training per Chapter. Merely keeping up from L30 preserves an already tiny fraction.

## Scoring and player progression

In hands.ts, starting MULT 1 covers all rank Hands and Chance, 2 covers Odds, Evens, Pair and Two Pair. Subsequent table columns 2.5, 3, 4, 5, 6, 7, 8, 10 and 12 represent Mini Straight, Three of a Kind, Small Straight, Full House, Four of a Kind, Large Straight, Five of a Kind, XL Straight and Six of a Kind. Equal starting factors produce identical Training curves, including advanced Hands. Left ranks select matching Dice. Right patterns use their qualification rules. Chance has a one-Die minimum. Actual scoring uses the selected physical contributions, so equal Training does not imply equal output.

For starting factor s, M₁=s, initial increment 0.25. Each step sets Mₜ to the greater of nearest-quarter s((t+5)/6)^3.3 and previous M plus previous increment. Marginal gains therefore never decrease within normal precision. Asymptotically ΔM/M ≈ 3.3/(T+5). The nearest-quarter expression alone is not an exact replacement. training.ts freezes the rounded available family mean at Camp entry. Price is 2 × 2^max(0,T−mean) Gold, unavailable above relative tier 51 except applicable waivers. Free Training can waive price. NPC profiles assign levels directly. Gold is no NPC constraint.

scoring.ts and effects.ts resolve PIPS by occurrence and add effects in authored order. MULT starts at M, applied factors multiply with 12-place quantization. scoreMath.ts combines exact Inferno, PIPS, MULT and XMULT including applicable encounter factors through Decimal then rounds half up once to bigint. Numeric inputs may already be imprecise. Subsequent Quicken q adds q AP, floors positive Right Hand Scores divided by 2^q with minimum 1, preserves zero and Left Hands and classifies each Free Play independently. Flurry awards one AP once per turn if the adjusted manual contribution is positive and 10×Score < End Zone. Adrenaline doubles starting AP before that grant. None are assigned to NPCs.

Player Flame progress u = clamp(investment,0,100)/100. Standard factors are 1+4u, Target Practice 1+8u. Conditional, sequence and Charge effects use their own curves in flameScaling.ts and flames.ts. Eligible factors multiply. Five simultaneous ×5 factors would mathematically give ×3,125, with no assumption that every condition is jointly achievable. In engulfment.ts, observed joint power uses counterfactual Score weights within Rounds and geometric averaging between Rounds. At least three evidence Rounds and perceived power ≥15 are required. Flame Interest = 30 ln(power/15), with eligible Die Interest able to improve tier. Tier = clamp(1+floor(interest/15),1,6). Accepted factors 15, 20, 25, 32, 40 or 50 multiply the existing exact Inferno. The 25^level helper alone does not describe current Deal history. A single ×25 can offset about 2.32 Chapters of raw growth if other factors are held constant. Sacrifices, actual offers and participation make this a sensitivity estimate. No fixtures assume a stream of free Deals.

## Candidate scaling decisions

A–D in models.md isolate a Five of a Kind on five deployed sixes without seeded extras. Let x=L/30. Each model uses actual handMultiplier and finalizeExactScore. These are controlled attack calculations, not full combat simulations except where separately labeled.

| Candidate | Post-30 experiment | Tradeoff |
| --- | --- | --- |
| A · Training | T=round(7x), Tank III | Approximately L^3.3. No extra events, increasingly expensive previews. |
| B · Dice | T=7, Tank=round(3x) | Linear. Cheap and readable but rapidly outgrown. |
| C · Both | Apply A and B | Approximately L^4.3. A useful smooth comparator, still loses to exponential Goals. |
| D · Profiles | Numerical step v=2^min(4,floor((L−30)/20)), T=profile focus ×v, gear below | Character identity, bounded work, significant step discontinuities. Study envelope stops increasing at L110. |
| Goal-linked stress case | Solve inverse Training for raw G(L)/G(30) times the L30 attack | Exponential, beyond practical runtime well before safe integer failure. No player information required. |

D is a provisional measured envelope, not an argument for a permanent L110 equipment cap. For implementation test a smoother alternative between anchors, v = 2^((L−30)/20) through the reviewed range with integer-rounded components. Preserve L30 signature and seeded variants at the boundary. Introduce new Forge slots explicitly at reviewed milestones. Avoid a sudden replacement at L31 or simultaneous Training and gear jumps. Require fresh profiling before extending beyond v=16. Never truncate the stored NPC level. Do not continue a formula outside validated component ranges silently.

### Character recommendations

combatProfiles.ts uses stages 1, 3, 5, 10, 15, 20, 30. It filters by roster size, gives preferred Hands stage T, others ceil(T/4), and one seeded preferred +1 from L3. Support variation starts at L15 for Wanderer, seeded Forging at L20 with level II from L30. See numbers.md for actual seed c2a. D uses fixed prototype layouts above 30 without the +1, leaving existing tactics, available Hands, rerolls and AP intact. These are manually constructed lab loadouts outside the current production allowlist.

- **Wanderer** · Beginner, 1 AP, 4 late rerolls. T=9v for ranks, existing quarter support for Pair and Three Kind. Three Basic 4v, one with Weighted II, plus Weighted II and Clockwork I. A fifth Die supplies simple reliability. Compare additional balanced support Training before raising utility. Natural 0.75 growth already places him at L37 in C50.
- **Police** · Soldier, 1 AP, 7 rerolls. T=14v on Fours through Sixes, Three/Four Kind and Full House. Two Basic 4v + Weighted IV, Clockwork III, Basic 4v + Magic II and Basic 4v. Prefer raising weaker Hands toward half focus in a separate test over more rerolls. Weighted has diminishing returns.
- **Hunter** · Rogue, 2 AP, 7 rerolls. Rank T=24v. Magic III and Clockwork III each pair with Bonus v. Chameleon III and Weighted III each pair with Basic 4v. This rewards small selections without repeat chains. Compare T=384 before allowing thousands. More manipulation uses may crowd out actual Plays.
- **Enforcer** · Heavy Hitter, 1 AP, 14 rerolls. T=7v on Three/Four/Five Kind. Four Bootleg I, primary Tank 3v + Basic v. Retain formation risk. Avoid automatic matching, copied Kingpin, additional AP and more rerolls. Test Workout only with long chase evidence. The primary can grow without multiplying copy levels.

### Growth divergence

Use only accumulated whole level for generating gear. The current Chapter sets the encounter context and Reference Goal, independent of progression. The study compares constant minimum, natural and maximum quarter rates, with L=floor(start+(C−1)g). Changing rates would replace that product with a sum of earned quarters. At C50 a starting-1 character ranges from L25 to L74. A raw Goal-based curve then spans about 10^29.6 between them. Even one extra level implies roughly ×4 output. At C100 a natural Wanderer reaches L75 while Enforcer reaches L101. Their differing identities would be overwhelmed by strict Goal matching. D compresses the divergence, but those same levels imply v=4 versus 8 and can still produce a sharp step. Never retune opponents using the current player's strength.
