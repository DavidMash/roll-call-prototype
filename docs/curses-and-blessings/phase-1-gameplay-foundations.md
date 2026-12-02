# Curses & Blessings Phase 1: Gameplay Foundations

> Phase 3 supersession: the temporary boss-owned Hexer die and Hexer Boss described in this historical Phase 1 report were retired in Phase 3. Rank 7–9 Free Plays remain virtual definitions, and Jealous remains a permanent collectible-effect rule.

## 1. Executive summary

Phase 1 adds six permanent, Forge-compatible Cursed Effects to the authoritative Roll Call engine: Jealous, Brittle, Greedy, Hollow, Pandora's, and Diminished. Cursed status is derived from permanent effect data. The implementation extends the existing roll, qualification, scoring, economy, Forge, inventory, event, persistence, preview, and test paths instead of creating a parallel curse resolver.

This phase intentionally does not add the future Hexer encounter, curse acquisition UI, final signed-disposal UI, or complete Rive bindings. The existing Hexer boss remains operational and distinct.

## 2. Pre-implementation audit findings

- Dice Effects already had a central `SPECIAL_DICE` registry, stable type keys, stable per-die effect IDs, permanent effect state, per-Round runtime state, shared descriptions, and a single resolver. These were extended directly.
- Ordinary, Manual, free, opening, boss, Magic, Magnetic, Clockwork, Tank, and random rolls converge on `Resolver.resolveRoll` and `rollBatch`. Rank-pool behavior belongs below those controllers, not in individual callers.
- Hand options, selection, scoreboard availability, bust detection, and authoritative Play validation already share `activeEncounterDice`, `handOptions`, and qualification planning. Jealous and Brittle therefore belong in encounter availability/required-die projection.
- Scoring already models one `ScoreOccurrence` per die activation and expands Conjoined, Double Time, and Lone Wolf before resolving stateful score effects. Jealous can safely multiply this finite branch list.
- Natural and enhancement Pips already pass through `resolvedDiePipsContributions`, which is shared by committed scoring and the canonical preview. Hollow and Brittle were added there.
- Gold spending already has separate in-Round and Shop transactions. Greedy uses the Round spend path; signed disposal uses the validated Shop spend/earn paths.
- Grease the Engine and Furnace have per-Round runtime investment, Vintage has permanent appreciation, and Bribery has an explicitly selected pending stack. These mechanisms are reused for Greedy routing.
- Forge preview and commit already share merge/rating primitives, but capped-effect compatibility and discounted cost needed to be made explicit before either path ran.
- The collection is authoritative through `DiceInventory`; `Board.dice` is a projection. Roster restrictions therefore must be validated against the complete post-action inventory, not only the dragged die.
- Round checkpoint restoration already provides the authoritative failed-attempt rollback. Brittle repair needs an event before that restore and a reset on successful Round completion.
- Save loading normalizes effect/runtime records and then validates the inventory. A storage-version invalidation was simpler and safer than a partial legacy migration.
- The old Hexer boss uses a temporary boss-owned encounter die and a boss requirement. It is not a collectible effect and must not acquire curse valuation or inventory rules.
- Existing snapshot reuse, ledger-backed event history, legal-combination search, and playback compression remain the performance-critical architecture. The curse implementation does not introduce a second Board or scoring pipeline.

## 3. Architecture and implementation decisions

- `SpecialDieDefinition` now owns `cursed` and `maxLevel`. `isCollectibleCursed` derives whole-die status from registered permanent effects.
- `Rank` supports 1–9; `StandardRank` preserves contracts that are intentionally limited to ordinary 1–6 configuration.
- `baseAvailableRanks`, `availableRankFaces`, `availableRanks`, and `reconcileDieRankPool` are the shared rank-pool layer. A physical face can retain `baseRank` so Chameleon rewrites do not erase its authored pool slot.
- Brittle availability is represented by `brittleBroken` on its existing per-effect Round runtime. No die is deleted or moved when it breaks.
- Greedy-funded Vintage value is stored on the Vintage effect as `greedyVintageInvestment`, independent of ordinary Vintage appreciation.
- Jealous adds finite score-occurrence branches after existing multiplicity branches. It does not recursively call scoring.
- Generated rank Free Plays use an explicit rank-to-scoring-definition mapping for ranks 1–9. Eights and Nines are internal definitions only, and Sevens is virtual outside a Hexer encounter; none are added to the normal or unlockable Scorecard lists.
- A virtual rank Free Play always uses Hand level 1 and the rank Hand's base multiplier. It does not add `scoreByHand`, `consumed`, `scorecardCycleConsumed`, `handLevels`, or `handPlayCounts` entries.
- Automatic single-die Free Plays ignore unrelated Jealous participation requirements. They continue to honor encounter-owned requirements such as the Hexer die, while ordinary player-selected Hands still require every available Jealous die.
- Capped Pandora/Diminished merges that exceed their authored cap are rejected before preview or commit. No level or liability is silently discarded.
- Cursed Inferno sacrifice and Make Room replacement are rejected. There is no authored rule for paying the liability through those transformations, so exclusion is the conservative non-bypass behavior for Phase 1.

## 4. Files modified

Core data and rules:

- `src/game/types.ts`
- `src/game/specialDice.ts`
- `src/game/dice.ts`
- `src/game/bosses.ts`
- `src/game/hands.ts` consumers through shared rank/availability inputs
- `src/game/effects.ts`
- `src/game/scoring.ts`
- `src/game/playPreview.ts`
- `src/game/resolution.ts`
- `src/game/engine.ts`

Economy, Forge, inventory, and persistence:

- `src/game/forge.ts`
- `src/game/inventory.ts`
- `src/game/diceEconomy.ts`
- `src/game/engulfment.ts`
- `src/game/persistence.ts`
- `src/game/telemetry.ts`
- `src/game/runHistoryV2Summary.ts`

Presentation and development fixtures:

- `src/game/effectDescriptions.ts`
- `src/game/specialDiePresentation.ts`
- `src/game/dieFinish.ts`
- `src/game/fetchTarget.ts`
- `src/game/scenarios.ts`
- `src/game/diceAnimationTester.ts`
- `src/DiceAnimationTester.tsx`
- `src/components/FaceDetailsModal.tsx`
- `src/components/PipFace.tsx`
- `src/components/ShopScreen.tsx`
- `src/components/DieNumberSelector.tsx`
- `src/styles.css`

Tests:

- `src/game/cursedEffects.test.ts`
- `src/game/freePlayCursedInteractions.test.ts`
- `src/game/specialDice.test.ts`

## 5. Complete Cursed Effect behavior

### Jealous

Every available Jealous player die is included in `requiredEncounterDieIds`. All required player dice and the old Hexer boss die are enforced together by selection projection, hand options, scoreboard availability, bust detection, free/forced Play planning, public action validation, and `Resolver.resolvePlay`. Broken Brittle dice are removed from encounter availability, so their Jealous requirement is suspended.

Each Jealous level multiplies that die's existing score-occurrence count by `level + 1`. Hand consumption, Play counters, hand-level Flame work, and Greedy spending still happen once per committed Hand.

### Brittle

A participating Brittle die completes every committed score occurrence and stateful effect, then changes `brittleBroken` from false to true exactly once. Broken dice remain in their Roster slots but are excluded from hand evaluation, selection, Manual and automatic rolls, Hitchhiker/Chameleon targeting, boss extra rolls, and direct die actions.

At successful Round end, all broken Brittle dice repair in one `BRITTLE_REPAIRED` event. A continuing failed attempt emits the same simultaneous repair beat before checkpoint restoration. No repair occurs on reroll, scorecard refresh, Sustainable restoration, or ordinary use restoration.

### Greedy

Before any participant scores, Greedy spends `min(level, currently spendable Gold)` once for that die, in encounter order. Zero Gold never blocks the Play and invalid Plays never commit a spend. Jealous and other score retriggers do not spend again.

The same actual spend can feed Grease the Engine and Furnace, add permanent Vintage value, and extend a deliberately pending Bribery stack, subject to each system's existing cap. Greedy never reads future Round payout Gold.

### Hollow

Hollow changes only the natural/base Pips contribution to zero. Rank, hand qualification, Straights, matching groups, face-dependent effects, and bonus Pips remain intact.

Every Hollow level across both Forge ingredients contributes another halving after normal cost calculation: `max(1, ceil(normalCost / 2^combinedLevel))`. The implementation uses BigInt bit operations and a bit-length early exit.

### Pandora's

Pandora's I/II/III establishes upper ranks 7/8/9 and is capped at III. Expanded outcomes participate in ordinary rolls, matching groups, Straights, natural Pips, previews, predictions, and eligible physical-face systems.

### Diminished

Diminished I–V retains 5/4/3/2/1 ranks and is capped at V. Without Pandora's it retains the lowest base ranks; with Pandora's it retains the highest ranks under Pandora's ceiling. Diminished V ordinary rolls are deterministic, including Manual Rerolls where excluding the previous face would otherwise leave no candidate.

## 6. Scoring retrigger semantics

The resolver creates a root score occurrence, then expands Conjoined, Double Time, Lone Wolf, and Jealous in sequence. Each expansion maps every existing branch to its copies, so multiplicities combine multiplicatively without recursion. For example, two existing occurrences and Jealous III produce eight total occurrences.

Every occurrence receives the established per-score behavior: Golden, Workout growth, Vintage appreciation, Furnace Pips, and other score hooks. Tank remains a once-per-participating-die Hand bonus under its existing contract. Greedy remains once per participating die per Hand. Brittle breaks only after the participant's complete branch list has resolved.

The canonical Play preview uses the same Pip contribution helper, simulates Greedy-funded Grease and Furnace before scoring, includes pending Bribery sharing, and advances cloned Workout runtime between deterministic score occurrences. An armed Charge therefore previews the Grease value funded by that Play's Greedy spend. Double Time's chance-only branch remains probabilistic and therefore is not promised by the deterministic preview, matching prior behavior.

## 7. Natural versus bonus Pip classification

The `base` contribution is natural Pips. Hollow sets only this amount to zero. Brittle leaves `base` unchanged and multiplies every non-base contribution by `level + 1`.

Non-base contributions currently include Basic's enhancement Pips, Bonus, Furnace, Workout, deployed Tank, Curtain Call's additional contribution, and Team Player's copied contribution. Hand Mult, XMult, Inferno, boss factors, and other Hand-level multipliers are outside this Pip classification and are not multiplied by Brittle.

## 8. Rank-pool architecture

The base table is generated rather than hardcoded per combination:

- upper boundary = `6 + Pandora level`
- retained count = full upper range without Diminished, otherwise `6 - Diminished level`
- start = 1 without Pandora's, otherwise the highest contiguous suffix

All 24 Pandora/Diminished combinations are tested. Chameleon rewrites the displayed rank of an authored base slot after this pool is established. Reconciliation runs after creation, normalization, Scenario/test fixture construction, Forge preview construction, Forge commit, and before authoritative rolling.

Weighted targets the highest effective rank. Jumping Bean compares against the lowest effective rank. Magic and Lightning Strike use distinct effective outcomes up to nine. Magnetic only controls a subject that can represent the anchor rank. Mirror/matching and Straight qualification use ranks through nine. Fetch can target every effective physical face. Tank and boss overrides retain their established controller priority.

Clockwork uses the next authored rank-pool slot for Pandora/Diminished dice and wraps at the end. Standard dice retain the established numeric-next and missing-rank fallthrough behavior, which is important when a boss or malformed custom face removes the expected next rank.

Jumping Bean and Curtain Call map every effective rank from 1 through 9 to a rank-specific scoring definition. Ranks with an encounter Scorecard Hand retain the existing path, including trained Hand level, category attribution, encounter legality, multipliers, retriggers, and playback. When no such Hand exists, the resolver runs the same scoring pipeline with a virtual level-1 rank Hand. The virtual path is never listed, unlocked, consumed, refreshed, trained, or written into Scorecard score/history state.

Jumping Bean still spends one Use on the qualifying landing, then resolves its complete Free Play before requesting the follow-up Roll. Diminished V therefore guarantees the lowest available outcome; with Pandora's III that outcome is rank 9. The chain remains finite because each landing spends a Use before queuing another trigger. If Brittle breaks during the Free Play, encounter availability rejects the follow-up without rolling the die. Curtain Call likewise commits its score and the already-paid Manual Reroll resource, then records an empty authoritative roll batch if Brittle made the die unavailable; no resource is refunded and no broken die is rolled.

The Cursed interaction audit confirmed that Greedy already commits once before score occurrences, Jealous already expands eligible Free Play occurrences, and Hollow/Brittle already share the canonical contribution path for both natural and bonus Pips. Brittle's break remains after the participant's full occurrence list. The only legality change is the requested Jealous exception for effect-generated single-die plays; boss-owned compulsory dice remain enforced.

## 9. Greedy's supported Gold-based interactions

Supported shared routing:

- **Grease the Engine:** receives Greedy spend from manual and automatic Plays without another deduction. Each accepted Gold advances Grease's diminishing per-Round curve and immediately multiplies stored Charge; routing stops when Charge is full.
- **Furnace:** receives the actual Greedy spend before scoring, up to Furnace's existing per-Round feed cap, without another Gold deduction.
- **Vintage:** receives the full actual spend as permanent `greedyVintageInvestment`. It survives Rounds, Chapters, refresh, and Forge merging.
- **Bribery:** receives the actual spend only when Bribery was deliberately selected and already has a pending stack for the manual Hand. The shared amount respects Bribery's Round cap and is consumed once by that Hand.

Explicitly not routed:

- Golden and Jackpot produce Gold; they are not investment sinks.
- Shop spending, training, Flame stoking, life restoration, offer rerolls, and Capital Return's Shop-spend tracking are separate economy domains.
- Deferred Round rewards, interest, and boss payouts do not exist as spendable balance at Greedy timing.

## 10. Forge and valuation rules

Every permanent Cursed Effect subtracts exactly 40 Gold per level after existing component salvage, complexity premium, Vintage appreciation, and Greedy-funded Vintage value are calculated. Final value can be negative, zero, or positive without changing Cursed classification.

Signed disposal is authoritative:

- positive total adds Gold;
- zero removes for free;
- negative total validates affordability and spends exactly the magnitude before the transaction is accepted.

Normal × Cursed, Cursed × Normal, Cursed × Cursed, and Roster × Storage inputs use the normal merge pipeline. Shared unlimited curses add levels. Hollow levels from both ingredients discount the operation. Vintage appreciation and Greedy investment merge. Pandora/Diminished over-cap fusions are rejected. A Cursed result is required to use a Roster destination, and default placement succeeds because consuming a Cursed ingredient necessarily frees a Roster slot.

## 11. Roster restriction enforcement

Movement validation projects the entire post-move Roster and rejects the action if any owned Cursed die would be outside it. This blocks direct movement, swaps with Storage, and indirect displacement while still permitting Roster-to-Roster reordering.

Inventory assertions reject persisted or constructed Cursed dice in Storage. Forge validates explicit destinations and the resulting inventory. Inferno offering eligibility excludes Cursed dice, `ENGULF_NOW` rechecks the frozen request, and Inferno Make Room cannot replace a Cursed die. Ordinary signed disposal remains legal and preserves the minimum-Roster rule.

## 12. Persistence and save invalidation behavior

Run storage version is 34 and only version 34 is accepted. Older saved runs are intentionally invalidated as allowed by the specification.

New saves include permanent Cursed Effects, expanded/reconciled faces, Greedy-funded Vintage value, and per-Round Brittle state. Runtime normalization preserves `brittleBroken`; loading does not repair it. Inventory validation prevents a save from restoring a Cursed die into Storage. The action/ledger architecture continues to commit Greedy, Forge, score retriggers, and disposal exactly once.

Free Play chains remain synchronous authoritative transactions. Saving while their UI playback is still presenting stores the fully committed score, Gold, Uses, die availability, and V2 history. Refresh restores that state without resolving the Free Play or its costs again.

## 13. Future Rive integration contracts

No `.riv` asset or React binding contract is changed in Phase 1. Authoritative inputs/events are ready for later wiring:

- levels come from permanent effects (`jealous`, `brittle`, `greedy`, `hollow`, `pandora`, `diminished`), with zero inferred when absent;
- Jealous emits `SPECIAL_DIE_EFFECT` with `score_retrigger` for every Jealous-attributable additional score;
- Brittle emits `BRITTLE_BROKEN` after complete participation and one simultaneous `BRITTLE_REPAIRED` event at Round end;
- Greedy emits only after a positive Gold consumption;
- Hollow emits during every score occurrence where natural Pips are suppressed;
- Pandora's emits after a completed roll resolving above six;
- Diminished emits after each non-intercepted completed roll.

The gameplay state remains authoritative; these records are presentation cues only.

## 14. Automated test results

`src/game/cursedEffects.test.ts` contains the original focused Phase 1 coverage for registry metadata, caps, exact descriptions, all 24 rank-table combinations, deterministic pools, Chameleon ordering, Magic, Lightning Strike, Weighted, Clockwork, ranks 7–9 in matching/Straights, single and multiple Jealous requirements, legacy Hexer separation, multiplicative/stateful scoring, Brittle break/repair/persistence, Infected-face interaction, Greedy routing/order/shortfall/zero/invalid Plays, Hollow scoring/cost safety, signed disposal, Roster restrictions, Inferno exclusion, Forge order, investment preservation, consolidation, placement, and cap overflow.

`src/game/freePlayCursedInteractions.test.ts` adds 14 focused follow-up cases: Jumping Bean ranks 7/8/9, Curtain Call ranks 7/8/9, ordinary-rank regression behavior, Pandora's III + Diminished V + Jumping Bean, Jumping Bean + Brittle, Curtain Call + Brittle, Jumping Bean + Greedy + Jealous, the unrelated-Jealous automatic-play exemption, Round completion during a Brittle Free Play, and save/refresh after a committed chain. The existing boss fairness test also locks the distinction between the Jealous exemption and Hexer encounter legality.

Final acceptance results:

- `npm test`: 88 files, 935 tests passed.
- `npm run typecheck`: passed.
- `npm run build`: passed (Vite production bundle; the existing large-chunk advisory remains).
- Relevant Playwright coverage: 51 checks across action-row/roll batching, boss progression/Hexer legality, Dice Animation Tester, collection/Forge, dice-effect controls, and Manual Rerolls passed.

## 15. Performance observations

- Rank pools contain at most nine slots and are calculated from the existing die object; no second Board is introduced.
- Active-die filtering and required-die collection are linear in the encounter roster (normally 1–8 dice).
- The canonical preview clones only per-die Round runtime needed for simulation, not the whole game.
- Hollow discount uses BigInt and returns immediately when the exponent exceeds the normal cost's bit length.
- Jealous expansion is finite and iterative. It preserves every legitimate scoring event rather than truncating or compressing rules output.
- Virtual rank qualification uses the existing constant-size rank planner and never inserts options into normal Scorecard searches, so the existing combination and snapshot optimizations are unchanged.
- Existing snapshot reuse, ledger chunks, combination short-circuiting, and playback event structure remain in place.

Extreme unlimited Jealous/Double Time levels can intentionally generate very large event sequences, and extreme Brittle/Pip levels can exceed JavaScript's finite `number` Pip intermediate before exact score conversion. No arbitrary balance cap was introduced. If such levels become realistically attainable, the recommended mitigation is a lazy/repeated occurrence representation plus exact Pip arithmetic, not silent truncation.

## 16. Remaining edge cases and balance concerns

- Pandora's natural Pips can make ranks 7–9 materially stronger while also enabling new Straight windows; no balance tuning is included.
- Jealous combined with qualification constraints can create a legitimate dead board sooner than ordinary dice. The same canonical hand/bust search handles it.
- Cursed complexity premium can partially offset negative liability even before Vintage investment. This follows the instruction to preserve all existing positive valuation components.
- Greedy consumes Gold on free/Hitchhiker participation because those dice are participating in a played Hand. Grease receives that spend on every Play source; Bribery sharing remains manual-Play-only because that Flame applies to the next manual Play.
- Infected faces continue suppressing ordinary whole-die effects. Permanent curse mechanics remain active so an encounter mutation cannot temporarily bypass their drawbacks, benefits, liability, or Roster lock.

## 17. Decisions made without explicit design guidance

- All six Cursed Effects use the existing Rare presentation tier with zero Shop price/salvage metadata because they are not generated by Shops; Forge weight still contributes to normal complexity/rating.
- Cursed Inferno consumption and Make Room replacement are disallowed rather than inventing a liability payment for those transformations.
- Paid removal counts as normal Shop spending for lifetime Shop-spend telemetry; Greedy does not.
- Greedy shares its full actual spend independently with every compatible sink. Grease stops accepting Gold at full Charge, Furnace's own cap can accept less, and Vintage and pending Bribery still receive their independently applicable amounts.
- Curses remain fully active through infected-face encounters. Existing non-Cursed effects on that die remain suppressed, including Furnace/Vintage routing destinations, while Greedy itself still consumes Gold and Hollow/Brittle/Jealous continue to resolve.
- A free zero-value removal emits a zero-amount removal transaction for auditability.

## 18. Recommendations for Phase 2

- Add explicit Sell/Remove labels, signed confirmation copy, affordability display, and negative/zero/positive transaction feedback.
- Add the future Hexer acquisition/reveal flow using drawback-only descriptions while keeping full detail copy in Die Details.
- Bind the six documented Rive level/cue fields from the new state/events, including a simultaneous Brittle repair playback barrier.
- Keep Eights/Nines virtual definitions out of Scorecard, Training, unlock, and cycle-refresh UI when adding Phase 2 presentation.
- Add curse-specific Forge destination messaging and make negative liability visible in the preview breakdown.
- Consider exact/lazy score-occurrence infrastructure before enabling realistically obtainable extreme unlimited levels.
- Keep curse acquisition out of Shop/start/reward pools; use the development Scenario/Tester fixture for arbitrary legal levels until the authored Hexer flow exists.
