# Equipment audit · revision 17

Sources in src/game include specialDice.ts, effectDescriptions.ts, dice.ts, cargo.ts, contraband.ts, scoring.ts, config.ts and Resolver in effects.ts. L is effective component level after copying. “Uses” means per battle unless replenished. Guidelines below are provisional content constraints for recurring NPCs only. None change validation or player equipment.

Normal faces score exposed rank r. Ordinary components sum on the physical Die. A Forge preserves the individual effects, it has no independent MULT. Same-type copied levels add to permanent levels subject to the component maximum. Qualifying effects, suppressions, selected order, board state and Play source still matter. A larger amount in one branch is much cheaper than another branch. “Flat” below refers to event count as L increases for fixed actions, not constant byte size or unlimited integer precision.

| Component | Engine relationship | Cost, risks and suggested treatment |
| --- | --- | --- |
| Basic | +r(L−1), total rL on a plain face | Flat. Good with Weighted and Tank. Trial range 1–1,000 after checking products. |
| Bonus | +4L | Flat. Good for Hunter's low faces, works even where natural PIPS are zero. Same test range. |
| Workout | Builds +2L temporary PIPS per Score for subsequent use | Flat per trigger, grows with prior Scores. Strong with retriggers, weak opener. Start ≤5, test long renewals. |
| Vintage | Adds up to L appreciation per qualifying trigger, maximum 90L | Wallet bookkeeping, no standalone offensive scaling. Avoid on NPCs. |
| Golden | +1 Gold per eligible Score through 3L | Economic events, can feed Furnace via spending. Avoid. |
| Weighted | Relative weight 1 + 4L/(L+2) × normalized rank above minimum, then exclusions | Flat bounded pool. Top/bottom ratio approaches 5, never deterministic. Keep ≤4 with Basic or Clockwork. |
| Clockwork | First 3L eligible advances follow the face cycle | Bounded per roll, counter and tactical state. Keep ≤3, can disturb a deployed formation. |
| Hitchhiker | L attached scoring opportunities when outside selected Hand | Extra involvement including own effects. Limit to I, avoid Kingpin. |
| Magnetic | L pulls of next other roll toward exposed face | More reliable matching and control, interacts with Tank. Test I before allowing. |
| Jackpot | +3L Gold on applicable Goal-reaching Play | Flat conditional payout, ordinary settlement context. Omit. |
| Chameleon | L on-command majority face changes | Changes later probabilities and legal branches. Keep ≤3 for Hunter. |
| Flywheel | Covers own Manual Reroll cost L times | Can extend planning, distinct from battle AP. Keep ≤2. |
| Team Player | Other selected Dice get ×(1 + sum of other Team Player levels) on eligible manual subtotal | Flat per combination, scans peers. Strong with Tank, Basic and Kingpin. Trial I on one slot, avoid chains. |
| Lone Wolf | ×(1+L) Score occurrences for sole manual selection | Linear branches, multiplicative with Jealous and Double Time. Avoid stacked repeats. |
| Curtain Call (freePlay) | Before manual reroll, genuine rank Free Play with ×L Die PIPS | Extra Hand per eligible reroll. Avoid on large reroll pools, test I. |
| Tank | +20L once per deployed scoring Die per Hand, holds face subject to overrides | Flat. Scalable primary, preserve deployment cost in time and risk of mismatch. Keep copied levels ≤1,000 for first study. |
| Mirror | L matching substitutions during qualification | Broadens legal choices, no innate PIPS change. I only if character requires. |
| Missing Link | L Straight substitutions | As Mirror, little value on matching builds. Omit. |
| Jumping Bean | 3L available lowest-face Free Plays followed by rolls | Chain length can grow with L. Exclude, especially with reduced rank pools. |
| Furnace | +3L per Gold fed, up to 5 Gold per Round | Bounded numerical gain but spending and planning dependency. Avoid economy-dependent loadouts. |
| Sustainable | L eligible Plays retain the Hand | Extends opportunities, alters exhaustion. Avoid renewable formations. |
| Double Time | L additional Scores per qualifying root in revision 17 | Arrays and feedback proportional to L. At most I in isolation for future probes. |
| Magic | L chosen available outcomes on manual rerolls | Branching by legal ranks, no direct MULT. Keep ≤3. |
| Conjoined | L qualifications as two copies | Two contributions when used, can double other repeats. Omit from Tank builds. |
| Black Market | +10L sale appreciation per Play, maximum 100L subject to safe integer cap | Economic, no NPC offensive benefit. Omit. |
| Bootleg | At opening, right neighbor's effective non-Bootleg effects ×L, clamped where capped | Right-to-left chain multiplies levels. Keep I per link, four links maximum for Enforcer. Validate expanded effects. |
| Kingpin | Adds L times accumulated PIPS including own contribution | Ordered compounding, exact half-PIPS path. Avoid copying, reserve singleton I for an isolated study. |
| Live Cargo | Automatic roll after first 3L Hands | Extra rolls and interactions. Omit. |
| Heavy Cargo | L reroll payments before normal rerolling | Can immobilize a roster. Omit. |
| Fragile Cargo | min(1,L/20) break probability on applicable Left Play, converts to Basic | Permanent mutation, random risk. Omit. |
| Jealous | Forced selection when applicable, 1+L Scores | Multiplies branch count. Avoid, especially with Double Time. |
| Brittle | ×(1+L) bonus PIPS then breaks after use | Burst and exhaustion, compounds Kingpin bonus. Omit. |
| Greedy | Spends min(L,Gold) on play | May feed Furnace. Avoid. |
| Hollow | Natural PIPS = 0, Forge Temper cost divided by 2^L rounded up with minimum one | Zero-score renewals possible. No NPC benefit. |
| Pandora's | Adds ranks through 6+L, maximum L=3 | Bounded, changes legal ranks. Avoid on standard six-face profiles. |
| Diminished | Retains 6−L ranks, high end with Pandora's, maximum L=5 | Degenerate deterministic rolls possible. Avoid with automatic renewals. |

## Expansion and precision

For compatible conditions, occurrences per root can reach (1+D)(1+S)(1+J) for Double Time, Lone Wolf and Jealous. Three level-5 effects already imply 216 occurrences before other events. A Conjoined qualification can introduce a second root where eligible. The contraband preflight estimates work for copied and Kingpin Dice. It is not a universal event-count guarantee. The 1,000-event engine guard is a failure boundary, never a design budget. Preflight proposals before materializing branch arrays. Start with no stacked repeat families and compare complete traces to authored controls.

Four equal Bootlegs of level b behind Tank t produce levels tb⁴, tb³, tb², tb, t. For five deployed sixes, Training I and no other effects, Score = 8 × (30 + 20t × Σ bⁱ), i=0…4. Copying Kingpin k too changes each step to (previous + current) × (1+k bⁱ) in actual scoring order, giving polynomial degree ten in b in the multiplier product alone. Retriggers can compound again. Validate each multiply and merge before conversion to Number, including any counters, amounts and totals. For example b=1,000 and t=1,000 put the first Tank at 10¹⁵ and its 20L term outside safe integer precision even though the level fits.

See [controlled attacks](battles.md). At t=3,b=1, Basic II gives 2,880, Bonus II 2,960 and Workout II the unchanged first 2,640 with five extra events. Team Player II gives 23,760. Kingpin II gives 191,664 and raising b to 2 takes that to 594,485,424. This tests damage conditional on formation, not its likelihood. Limit copying to linear components. No existing numeric effect is safe at literally unlimited levels.
