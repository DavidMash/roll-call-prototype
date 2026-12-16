# Curses & Blessings Phase 3: The Hexer

Gameplay revision 11 moves The Hexer into the Chapter character pool and retires Hexer Lure. This document describes the earlier phase. [Current encounter and compatibility rules](../chapter-hexer/README.md)


## 1. Executive summary

Phase 3 replaces the retired Hexer Boss with a persistent, post-Inferno antagonist lifecycle. The first actual Inferno Deal activates the Hexer without notifying the player. Six subsequent successful Rounds are protected; later eligible clears use an accumulated hidden chance and the completed Round's existing `roundPlayCount`. A successful check commits either a Manifestation or an Affliction atomically before a black-screen dialogue and die reveal.

The implementation does not alter scoring, Curse gameplay, Forge semantics, `.riv` assets, or Phase 4 presentation bindings.

## 2. Pre-implementation audit findings

- Successful Round rewards and currency are finalized in `Resolver.evaluate` before Round Summary and Inferno evaluation.
- `continuePostRoundFlow` was the single authoritative handoff from completed Inferno processing into Shop/reward destinations.
- `roundPlayCount` already counts genuine Play events, including Free Plays, and therefore needed no second performance counter.
- Dice ownership is authoritative in `diceInventory`; `dice` is only the active projection.
- The old Hexer Boss added a temporary owner-`boss` die, a Sevens scorecard entry, a compulsory encounter die, bespoke telemetry, and boss UI/theme rules. Those paths were independent of permanent collectible Curses.
- Existing action dispatch, run repository publication, and serialized RNG already provide the required one-transaction persistence boundary.

## 3. Hexer activation architecture

`HexerState` lives on the authoritative Board. It starts inactive. `Resolver.continueInfernoMeter` calls `activateHexer` only when it is about to show a real `infernoEvaluation` in a normal run. A dormant meter does not activate the Hexer.

Activation initializes the Curse bag and six-round cooldown, records the activating Round identity as processed, and emits no player-facing event or notification. Re-entering the same Deal cannot activate twice.

## 4. Cooldown and probability implementation

Persistent probability uses integer basis points:

- initial accumulated base: 0;
- protected successful Rounds: 6;
- miss increment: 200 basis points;
- maximum final chance: 10,000 basis points.

The activating Round is excluded. Each of the next six successful Rounds decrements the cooldown once. The first chance check is the seventh subsequent successful Round. Failure, refresh, rerender, and navigation do not advance it.

## 5. Round counter and performance modifier semantics

The temporary modifier is `max(0, 5 - roundPlayCount) × 500` basis points. It is computed only for the current eligible check and is never accumulated. `roundPlayCount` retains its existing meaning: every committed Play, including effect-generated Free Plays.

The final check chance is `min(10,000, accumulated base + temporary modifier)`. A miss adds exactly 200 basis points to the persistent base.

## 6. Post-Round sequencing

The authoritative order is:

1. complete scoring and all committed effects;
2. commit Round Gold and Temper;
3. show Round Summary and finish its deterministic currency presentation;
4. process the Inferno meter and Deal;
5. process the Hexer Round identity once;
6. show a committed Hexer encounter when generated;
7. resume the existing post-Round destination.

No canonical score, reward, or engine event is projected through the Hexer presentation.

## 7. Inferno interaction

An actual Inferno Deal defers an otherwise eligible check: it consumes no chance RNG and does not increase accumulated base. If a cooldown was already active, that successful Round may still advance it once. The first Deal activates the lifecycle and is excluded entirely through its recorded Round key.

Both accepting and rejecting the Deal use the same post-Inferno processing guard. Accepted Deals wait until Inferno rewards are complete.

## 8. Shuffle-bag implementation

The bag contains `jealous`, `brittle`, `greedy`, `hollow`, `pandora`, and `diminished`. It is shuffled once with the authoritative run RNG at activation. Manifestation and Affliction share the same bag and consume a Curse only after a successful transaction.

When all six have been consumed, a new shuffled cycle is created. If its first Curse matches the prior cycle's final Curse, it is swapped with a different entry. Shop sales, Forge operations, spent uses, and presentation mounts never affect the bag.

## 9. Manifestation transaction

Manifestation is always preferred when legal:

- an empty Roster slot receives a new level-I Cursed die directly;
- with a full Roster and an open Storage slot, the Roster is scanned backward for the final non-Cursed die;
- that exact die is moved to the first open Storage slot and the new Cursed die takes its vacated Roster slot.

The displaced die retains its ID, effects, persistent investments, faces, and valuation. The new die uses `nextDieId`, `createCollectibleDie`, standard effect construction, and an initialized per-Round runtime.

## 10. Affliction transaction

Affliction is used only when Manifestation has no legal destination. Bag entries are scanned in bag order for eligible Roster targets. The selected target is chosen through the authoritative RNG, then receives one level of the Curse while preserving its identity and all unrelated state.

Pandora's is capped at III and Diminished at V. Jealous, Brittle, Greedy, and Hollow remain uncapped. A capped bag entry is left in place while the resolver searches later bag entries; only the applied Curse is consumed.

## 11. Target eligibility and exceptional cases

- A full all-Cursed Roster cannot displace a die even if Storage has room, so it falls back to Affliction.
- An ordinary full Roster with an open Storage slot uses Manifestation, never Affliction.
- Rank pools are reconciled after Affliction, preserving Chameleon rewrites where the existing rank infrastructure permits.
- Current authored uncapped Curses mean a legal Affliction target always exists for any valid non-empty Roster. The resolver nevertheless retains a no-legal-target deferral path for future registry changes; it does not consume the bag, reset cooldown, or increment encounter count.
- Negative Curse liability remains additive through the existing valuation calculation.

## 12. Dialogue and presentation architecture

Dialogue is centralized in `hexer.ts`. Manifestation encounters 1–10 use the authored exact progression. Later encounters use a deterministic frustrated pool with no immediate repeat at its cycle boundary. Affliction retains the encounter-index first line and substitutes a deterministic Affliction-specific second line. Presentation never consumes gameplay RNG.

`HexerEncounterScreen` is a fixed black overlay with a first line, second line, then final reveal. Click/tap, Enter, and Space advance; Escape or the visible Skip control settles at reveal. Timers approximate 600 ms black arrival, 400 ms line fades with 2.5/1.5 second holds, and a 600 ms reveal. Reduced motion shortens the holds and removes decorative animation without omitting dialogue or result.

## 13. Drawback-only descriptions

Reveal copy is separate from ordinary complete effect descriptions. It reports:

- compulsory Jealous participation;
- Brittle's break/unusable rule;
- Greedy's actual level-scaled Gold consumption;
- Hollow's natural-Pip suppression;
- the exact effective Pandora/Diminished rank set.

Every combined description ends exactly once with `This die cannot be removed from the Roster.` Beneficial multipliers, Forge discounts, investment routing, and other secret benefits remain available only in normal details surfaces.

## 14. Boss retirement

`hexer` was removed from `BigBossType`, `BOSS_TYPES`, chapter unlock pools, boss metadata, runtime construction, themes, HUD status, selection requirements, encounter-die creation, special Sevens exposure, roll/scoring telemetry, and old browser/unit fixtures. Boss schedules cannot generate it.

The permanent Jealous rule remains in `requiredEncounterDieIds`; Pandora/Diminished ranks 7–9 and virtual rank Free Plays remain unchanged.

## 15. Persistence and refresh safety

The committed encounter stores a stable ID, Round/attempt, count, kind, Curse, target/result die ID, displaced die ID, prior/resulting level, valuation, exact dialogue, and presentation state. The inventory mutation, bag consumption, cooldown reset, count increment, pending reveal, and RNG state are published in one action resolution.

The first presentation mount dispatches `START_HEXER_PRESENTATION`, flipping the persisted flag. A refresh then returns through the normal title-screen Continue flow directly to the final reveal. Continue clears the pending encounter and resumes the post-Round destination exactly once.

Save schema version 35 intentionally invalidates older active-run payloads; no compatibility migration was added.

## 16. Deterministic RNG behavior

Bag shuffle, chance check, and Affliction target selection use the existing resolver RNG stream. Dialogue selection uses encounter count only. Duplicate Round transitions are rejected before any RNG call. Inferno-deferred checks use no chance RNG. Identical state/RNG tests produce byte-equivalent Hexer and inventory outcomes.

## 17. Development fixtures

`hexerFixtures.ts` provides inactive, activated, cooldown-six, cooldown-one, eligible, forced-success, forced-miss, open-Roster Manifestation, displacement, Affliction, first/later dialogue, and pending-refresh states. A Curse parameter allows all six effect results to be exercised without a long natural run.

## 18. Run logging and diagnostics

The compact `stats.hexerEvents` audit records activation, cooldown changes, checks, base/bonus/final basis points, check results, Inferno/no-target deferrals, transaction kind, Curse, target, displacement, bag state, count, and cooldown reset context. These records are retained for the full run because they are not duplicated in V2 gameplay events. No probability is rendered in ordinary UI.

## 19. Responsive and accessibility validation

The encounter overlay uses viewport-safe fixed positioning, responsive type and die sizing, vertical scrolling for short screens, safe-area-aware Skip placement, semantic headings, a polite live region, keyboard advancement, and reduced-motion timing. The 390 × 844 Affliction capture has no horizontal overflow and keeps Continue in the viewport.

## 20. Screenshots

- [First dialogue, desktop](screenshots/phase-3/01-first-dialogue-desktop.png)
- [Second dialogue, desktop](screenshots/phase-3/02-second-dialogue-desktop.png)
- [Manifestation reveal, desktop](screenshots/phase-3/03-manifestation-reveal-desktop.png)
- [Affliction reveal, mobile](screenshots/phase-3/04-affliction-reveal-mobile.png)

## 21. Files modified

Primary Phase 3 files are `src/game/hexer.ts`, `src/game/hexerFixtures.ts`, `src/components/HexerEncounterScreen.tsx`, `src/game/types.ts`, `src/game/effects.ts`, `src/game/engine.ts`, `src/game/bosses.ts`, `src/game/persistence.ts`, `src/game/telemetry.ts`, `src/game/ledger.ts`, `src/App.tsx`, and `src/styles.css`. Boss and Curse regression fixtures were updated to remove the old encounter. Tests live in `src/game/hexer.test.ts` and `tests/hexerPhase3.spec.ts`.

## 22. Automated test results

Final verification for this implementation:

- focused Phase 3 Vitest: 17 passed;
- full Vitest suite: 89 files, 955 tests passed;
- focused/adjacent Playwright: 39 distinct tests passed across Hexer, Curses, Inferno, persistence, and Boss progression; the final dedicated Phase 3 rerun passed all 3 Hexer cases;
- TypeScript `tsc --noEmit`: passed;
- production Vite build: passed.

The build retains the pre-existing large-chunk advisory for the main bundle; it is not a Phase 3 regression.

## 23. Performance observations

Eligible processing performs one small chance check and at most six bag eligibility scans over a maximum seven-die Roster. It creates no Board clones and no presentation snapshots. Dialogue updates are local React state; the authoritative app changes only on presentation start and Continue. The retained diagnostic stream grows by approximately one record per protected/eligible successful Round plus one transaction record on success.

## 24. Decisions made without explicit design guidance

- The lifecycle is limited to natural `normal` runs; tutorial and Scenario runs remain authored/deterministic.
- Existing post-Boss Special Offer and Flame Selection rewards remain intact. After Hexer Continue, the resolver resumes that established destination rather than bypassing it; ordinary Rounds continue directly to Shop.
- New Cursed dice begin on the constructor's deterministic face, avoiding an unrequested roll during the committed transaction.
- A repeated existing Curse uses “increased to [level]”; a newly added Curse names the pre-existing non-Curse identity, avoiding redundant text such as “Brittle II added to Brittle II.”

## 25. Remaining issues or blockers

There is no Phase 3 gameplay blocker. The temporary reveal uses the existing die presentation system, so it communicates Curse identity through finish color, name, level, drawback, and value rather than new Curse-specific Rive artwork. That is the intentional Phase 4 boundary.

## 26. Phase 4 integration requirements

The `.riv` asset was not modified. The former owner-`boss` Hexer die path no longer exists, so any old asset behavior that assumed `cursedActive` meant the temporary Hexer encounter die is obsolete. Phase 4 should derive Cursed appearance from permanent collectible effects, define bindings for all six Curse levels/states, and decide whether `cursedActive` is repurposed as a general collectible-Curse flag or removed. It should consume the already committed `HexerEncounter` result for reveal animation only and must not move Curse selection, target selection, level changes, or bag logic into Rive/React.
