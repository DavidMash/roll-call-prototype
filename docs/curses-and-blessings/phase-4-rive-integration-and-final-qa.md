# Curses & Blessings Phase 4: Rive Integration, Playback, and Final QA

## 1. Executive summary

Phase 4 connects all six Cursed Effects to the shared Rive die renderer without changing gameplay resolution, saved data, or the bundled `.riv` file. Permanent Curse levels now initialize every applicable live, inventory, Forge, and Hexer die before its first visible frame. Authoritative gameplay events drive Jealous, Greedy, Hollow, Pandora's, Diminished, and Brittle presentation. Broken Brittle dice remain visible but unavailable, then repair together on a dedicated beat before Round Summary.

The complete Curses & Blessings implementation is release-ready. The final validation passed 964 unit tests across 90 files, all 223 Playwright tests, TypeScript checking, and a production build. No functional blocker remains. The only export discrepancy is that the bundled asset spells the Pandora properties `pandorasLevel` and `triggerPandoras`; the application exposes the specified singular semantic names and resolves those two shipped aliases narrowly.

## 2. Pre-implementation audit findings

- `RiveDice.tsx` already owned the common Die artboard, View Model initialization, persistent binding, transient cue, delayed-update, and instance-isolation paths. A separate Cursed animation pipeline was unnecessary.
- Gameplay already emitted provenance-bearing `SPECIAL_DIE_EFFECT`, `DIE_PIPS_RESOLVED`, `BRITTLE_BROKEN`, and `BRITTLE_REPAIRED` events. Presentation could consume them without simulating scoring or rolls.
- The canonical Brittle break and repair order was correct. The dock, however, removed broken dice through `activeEncounterDice`, so the authored broken pose could not remain visible.
- Shop, Collection, Forge, details, and Hexer reveal already used the shared contained Rive renderer and therefore inherited permanent bindings once the common adapter was extended.
- Canonical `Resolution` snapshots were already reused by playback. The new projection could add small presentation metadata while leaving the source events, Board snapshots, history, and transactions untouched.
- `cursedActive` survived from the retired temporary Hexer Boss visual. It was still set for owner-`boss` dice and had to be retired independently of gameplay's Cursed classification.
- Normal, Fast, Instant, Skip, and reduced-motion behavior already converged on the same persistent binding path. Brittle repair needed only an explicit visible hold and inclusion in Instant's Rive-relevant event set.

The audit also reviewed the Phase 1–3 reports and the actual export rather than relying on the requested contract alone.

## 3. Verified Rive field contract

The browser loaded `src/assets/roll_call_dice.riv` through `@rive-app/react-canvas` 4.41.0 and `@rive-app/canvas` 2.54.0. The inspected export contains artboard `Die`, state machine `State Machine 1`, and View Model `DieVM`.

| Application contract | Exported property | Exported type |
|---|---|---|
| `jealousLevel` | `jealousLevel` | Number |
| `triggerJealous` | `triggerJealous` | Trigger |
| `brittleLevel` | `brittleLevel` | Number |
| `brittleBroken` | `brittleBroken` | Boolean |
| `greedyLevel` | `greedyLevel` | Number |
| `triggerGreedy` | `triggerGreedy` | Trigger |
| `hollowLevel` | `hollowLevel` | Number |
| `triggerHollow` | `triggerHollow` | Trigger |
| `pandoraLevel` | `pandorasLevel` | Number |
| `triggerPandora` | `triggerPandoras` | Trigger |
| `diminishedLevel` | `diminishedLevel` | Number |
| `triggerDiminished` | `triggerDiminished` | Trigger |

The expected contract validator accepts the Pandora aliases but continues to expose the registered `pandora` type and singular names to application code. Number, Boolean, Color, and Trigger lookup all use the same alias-aware binding helper. The actual property types are asserted against the running browser export.

The asset is 241,867 bytes. Its final SHA-256 is `4F529268F19A756902455F86D8F38FF697CEDF4F131EC702CF50BEEA3909A584`. It was not modified during Phase 4.

## 4. Treatment of the obsolete `cursedActive` binding

`cursedActive` remains a Boolean in the export, but the application now always sends `false`. Permanent Cursed identity comes exclusively from the six effect-level inputs. Encounter ownership no longer enables the retired Hexer vine treatment, and `cursedActive` is not used to classify gameplay state.

Browser coverage checks `cursedActive: false` on standalone, combined, Forge, Manifestation, Affliction, and encounter-die presentations. Jealous vines are driven by `jealousLevel` and `triggerJealous` only.

## 5. Persistent state synchronization

`riveDieBindings` derives all six levels from permanent `CollectibleDie.effects` data at render time. Missing effects write zero. Jealous, Brittle, Greedy, and Hollow levels are not clamped; tests exercise values above the authored visual tiers. Pandora's and Diminished retain their gameplay caps through the existing registry and resolver.

`brittleBroken` comes from authoritative per-Round effect runtime. Detached View Model instances are fully initialized before being attached to a visible state machine. The same complete value map is written on remount, restore, snapshot change, renderer reuse, and preview identity change, so stale Curse levels cannot leak from a prior die. Preview contexts use permanent effects and an unbroken runtime state.

The existing single-file/multiple-instance design is unchanged. A seven-die browser fixture makes one `.riv` resource request while every visible die owns independently observable applied values.

## 6. Transient animation trigger integration

The common effect-to-trigger map now includes Jealous, Greedy, Hollow, Pandora's, and Diminished. Cues are accepted only with their authoritative cause:

- Jealous: `SPECIAL_DIE_EFFECT` with `score_retrigger`;
- Greedy: `SPECIAL_DIE_EFFECT` with `play`;
- Hollow: `SPECIAL_DIE_EFFECT` with `score`;
- Pandora's and Diminished: `SPECIAL_DIE_EFFECT` with `post_roll`.

Opening a preview, rerendering, restoring a persistent level, or mounting an information surface does not fire a trigger. Existing beat identity guards prevent a rerender from replaying a cue. Disposing or remounting the renderer invalidates old callbacks through the existing instance lifecycle.

## 7. Jealous occurrence provenance and playback

Jealous is triggered from resolver-authored `score_retrigger` events, not from an occurrence index or from merely finding Jealous on the die. This preserves automatic free-play exemptions and every Phase 1 multiplicity rule.

Each legitimate occurrence remains in canonical events, score history, and the committed result. To keep unlimited levels usable, presentation shows at most eight repeated Jealous cue beats and eight per-die Pip beats for one sequence; the final displayed Pip beat aggregates the tail and settles at the canonical running total. A level-30 test proves that all 30 canonical Jealous activations remain while only decorative UI work is bounded. Gameplay is never truncated.

## 8. Brittle break sequencing

The preliminary Brittle `SPECIAL_DIE_EFFECT` break diagnostic deliberately holds `brittleBroken` false. The Boolean changes only on the later authoritative `BRITTLE_BROKEN` beat, after every committed scoring occurrence and Pip contribution. This prevents a final Board snapshot from visually breaking the die before its scoring playback has finished.

The dock now retains broken Brittle dice in their physical roster positions instead of filtering them out with active encounter dice. Their hit targets are disabled with the reason `Brittle is broken until the Round ends.` Details remain available. Boss-specific omissions, including the Magician's missing die, remain intact because only broken roster dice are added back to the active projection.

## 9. Brittle repair beat and Round transition integration

All broken Brittle dice receive one canonical `BRITTLE_REPAIRED` event with all affected die IDs. That beat is Rive-relevant in every playback mode and writes `brittleBroken: false` to each independent instance simultaneously before `ROUND_CLEARED` and Round Summary.

Normal holds the repair board for 900 ms, Fast for 360 ms, and Instant for no authored delay. Reduced motion limits the hold to 80 ms while still committing and presenting the restored state. No delay is introduced when nothing is broken. Refresh and Skip remain safe because authoritative repair is already in the event snapshot and presentation completion does not control the transaction.

## 10. Greedy expenditure presentation

`triggerGreedy` fires exactly once from the authoritative `play` activation that consumes Gold, including a qualifying free play. It does not fire for scoring retriggers, preview inspection, or a permanent level update. Existing shared Gold routing remains authoritative, so Greedy does not create duplicate deductions or an independent balance simulation. Furnace and Bribery keep their existing event ordering and semantics.

## 11. Hollow scoring presentation

`triggerHollow` fires once for each authoritative Hollow-attributable scoring event. Hollow remains a normal ranked die for Hand qualification; Rive does not change its face to zero. Natural and bonus Pip accounting stays entirely in the engine and the cue follows the resulting score occurrence. Forge preview, inventory display, and Hexer reveal set `hollowLevel` but emit no scoring trigger.

## 12. Pandora's and Diminished roll cues

Both cues use completed `post_roll` effect events and therefore follow the engine-resolved final rank, including ranks 7–9. Adjacent Pandora's and Diminished events for the same die and result are grouped into one presentation beat with `riveCueTypes`, causing both triggers to fire together without a second roll or a second gameplay activation. The two canonical events and histories remain unchanged.

Cancelled or intercepted attempts do not cue either visual. A deployed Tank test confirms an ordinary blocked attempt fires only `triggerTankBudge`. Opening rolls and ordinary rerolls continue to use the established roll presentation architecture.

## 13. Inventory and Forge rendering

The existing contained Rive surface now receives the same six permanent level fields in Shop, Roster, Storage, Collection, details, Forge ingredients, and Forge result previews. Static contexts send zero transient cues and an unbroken Brittle state.

Forge uses its canonical `previewForge` result. Combined levels, including same-type increases, appear on the result without altering either ingredient instance. Cancelling or changing ingredients remounts through the existing presentation signature, clearing obsolete levels. The browser capture verifies a Jealous II plus Brittle I result and independent ingredient visuals.

## 14. Hexer encounter rendering

Manifestation and Affliction continue to reveal the already committed collectible through the shared Rive renderer. Manifestation shows the exact level-I Curse stored in the encounter. Affliction retains the die's prior effects and shows the committed increased Curse level. Both are persistent previews: no scoring or roll trigger is fired, no hidden benefit is demonstrated, and the reveal does not consume RNG or mutate inventory.

Browser coverage verifies a committed Jealous I Manifestation and a committed Brittle II Affliction. Refresh safety remains supplied by Phase 3's persisted encounter transaction and presentation state.

## 15. Playback-speed and interruption behavior

- Normal and Fast preserve the existing Rive-aware scheduler and cue order.
- Instant includes `BRITTLE_BROKEN` and `BRITTLE_REPAIRED` among the Rive-relevant settlement beats, so final Boolean state is not skipped.
- Reduced motion shortens the repair hold without omitting the persistent transition.
- Skip and navigation settle from committed event snapshots; they do not wait on an animation callback to apply gameplay.
- High Jealous multiplicity uses bounded decorative playback while preserving every canonical activation.
- Existing beat keys, instance references, and cleanup prevent obsolete callbacks from triggering a reused die.

The intentional doubled Normal cadence for Animated dice remains unchanged. One pre-existing timing assertion was widened to 15 seconds so its complete eight-event sequence remains stable under the full two-worker browser suite.

## 16. Persistence and exploit regression testing

No save schema changed. Curse fields are derived from the existing permanent effects and Round runtime, and presentation-only `riveCueTypes` never enters canonical history. Tests cover restored high levels, restored broken Brittle state, simultaneous committed repair, saved-run renderer behavior, asset-failure fallback, and the existing Phase 1–3 refresh suites.

Refresh, renderer switching, opening details, skipping playback, and replaying React renders cannot duplicate Gold spend, scoring occurrences, Hexer inventory mutation, Forge output, break events, or repair events. Rive never chooses a rank, score, payment, target, or mutation.

## 17. Full end-to-end Curses & Blessings validation

The final 223-case browser suite exercises the Phase 1 free-play and Cursed gameplay rules, Phase 2 Shop/Forge/management paths, Phase 3 Hexer lifecycle and refresh behavior, and Phase 4 Rive presentation together with all existing Roll Call systems. Focused Phase 4 cases additionally verify:

- seven simultaneous Cursed dice and mixed effect stacking;
- Pips and Numerals;
- permanent levels above ordinary authored tiers;
- authoritative Greedy, Jealous, and Hollow cue counts;
- Brittle scoring, unavailability, break, and synchronized repair;
- rank-nine Pandora's plus Diminished on one beat;
- Forge combined identity without transient cues;
- committed Manifestation and Affliction reveals;
- desktop and 390 px mobile layouts without horizontal overflow.

No gameplay formula, Curse registry, scorecard definition, transaction, RNG stream, or Hexer rule was revised in Phase 4.

## 18. Performance measurements and observations

Measured on the local Playwright/Chromium and Vitest environment:

- complete unit suite: 964 tests in 6.93 seconds;
- complete Playwright suite: 223 tests in 435.5 seconds;
- focused 18-case Rive/Phase 4 browser set: 70.2 seconds;
- production transform: 7,186 modules in 0.883 seconds;
- representative Phase 4 end-to-end cases: persistent seven-die mount 3.1 seconds, scoring/break playback 4.8 seconds, simultaneous roll cues 2.7 seconds, two-die repair and Round transition 12.9 seconds, Forge plus two Hexer reveals 5.7 seconds, and mobile roster 1.9 seconds.

These are end-to-end test durations, not action microbenchmarks, and no comparable pre-change per-action trace was available; no before/after speed improvement is claimed. Existing snapshot reuse and transaction publication remain intact. The projection clones only affected event metadata and does not clone Boards. Persistent bindings continue to avoid writes when values have not changed. One Rive asset request serves seven independent instances. The level-30 Jealous scenario retains 30 canonical activations but caps decorative repeated beats at eight. Existing test infrastructure does not provide representative mobile CPU throttling, so that remains recommended manual QA.

Vite still reports the existing greater-than-500 kB chunk advisory. The produced JavaScript is 1,613.82 kB (466.50 kB gzip) and the unchanged Rive asset is 241.86 kB. No Phase 4 loading regression was detected.

## 19. Desktop and mobile screenshots

Screenshots are static evidence of the settled canvas and layout. Trigger timing and actual canvas changes were verified separately through browser mutation traces, cue counts, state transitions, and before/after canvas data.

- [Seven-die Cursed roster, desktop](screenshots/phase-4/01-cursed-roster-desktop.png)
- [Hollow and mixed Curses in Numerals mode](screenshots/phase-4/02-hollow-numerals-desktop.png)
- [Brittle broken and unavailable after scoring](screenshots/phase-4/03-brittle-broken-desktop.png)
- [Simultaneous Brittle repair beat](screenshots/phase-4/04-brittle-repair-beat-desktop.png)
- [Combined Cursed Forge preview](screenshots/phase-4/05-cursed-forge-preview-desktop.png)
- [Hexer Manifestation reveal](screenshots/phase-4/06-hexer-manifestation-desktop.png)
- [Hexer Affliction reveal](screenshots/phase-4/07-hexer-affliction-desktop.png)
- [Seven-die Cursed roster at 390 px](screenshots/phase-4/08-cursed-roster-mobile.png)

## 20. Files modified

Production integration:

- `src/RiveDice.tsx`
- `src/components/DiceDock.tsx`
- `src/components/DiceRow.tsx`
- `src/game/riveDicePresentation.ts`
- `src/game/types.ts`

Focused fixtures and tests:

- `src/game/cursesPhase4Fixtures.ts`
- `src/game/cursedRiveIntegration.test.ts`
- `src/game/RiveDice.test.ts`
- `src/game/diceTesterPlayback.test.ts`
- `tests/cursesPhase4.spec.ts`
- `tests/riveMainGame.spec.ts`
- `tests/flamePass3B.spec.ts`

Documentation:

- `docs/curses-and-blessings/phase-4-rive-integration-and-final-qa.md`
- `docs/curses-and-blessings/screenshots/phase-4/*`

`src/assets/roll_call_dice.riv` was inspected and fingerprinted but not modified.

## 21. Automated test results

- `npm run typecheck`: passed.
- `npm test`: 90 files passed, 964 tests passed.
- Focused unit integration/playback run: 4 files passed, 26 tests passed.
- Focused Phase 4/main Rive/tester Playwright run: 18 tests passed.
- `npm run test:browser`: 223 tests passed in 7.2 minutes.
- `npm run build`: passed; only the existing Vite large-chunk advisory remains.

The asset-failure fallback tests intentionally log Rive `Failed to fetch` rejections. A transient Vite React-preamble diagnostic was logged during the full run, but no test failed or skipped and the production build passed.

## 22. Rive asset limitations

The requested Pandora fields are not present under their singular names. The export supplies `pandorasLevel` and `triggerPandoras`. A narrow application alias resolves `pandoraLevel` and `triggerPandora` to those actual properties for validation, value writes, and trigger dispatch. A future export should rename the two View Model properties to the singular contract; the alias can then be removed.

The pre-existing Tank export typo `triggerTankBudget` instead of `triggerTankBudge` remains handled by the same alias mechanism and was not introduced by this phase. `cursedActive` remains exported but is safely held false. No missing Cursed binding, type mismatch beyond Pandora naming, or unconnected trigger was observed.

## 23. Decisions made without explicit design guidance

- Repeated decorative Jealous/Pip presentation is capped at eight beats, with the tail aggregated into the final visual beat. This keeps unlimited levels bounded without changing canonical occurrences.
- Simultaneous Pandora's and Diminished cues use a small optional `riveCueTypes` presentation field on a cloned UI event rather than inventing an engine event or duplicating a Board.
- Brittle repair remains visible for 900 ms in Normal and 360 ms in Fast; Instant has no delay and reduced motion uses 80 ms.
- Broken Brittle dice remain in the dock and disabled rather than disappearing. Only broken roster dice bypass the normal active-die filter, preserving Boss omissions.
- Static previews show permanent level identity, never transient scoring cues or a broken Round state.

## 24. Remaining bugs, blockers, and recommended manual QA

There are no known functional blockers. The Pandora property naming discrepancy is the only Cursed export limitation and is fully covered by the runtime alias and browser contract test.

Recommended final manual QA is qualitative rather than correctness-blocking: watch very high Jealous levels at all three playback speeds, inspect simultaneous Brittle repair on a low-powered mobile device, and review the authored animation aesthetics for multi-attachment seven-die rosters. Automated tests verify cue timing, state, canvas changes, independence, and layout, but a static capture cannot judge every motion nuance. Mobile-equivalent CPU throttling was not available in the existing test infrastructure.

Overall release readiness: all four Curses & Blessings phases are implemented, persistent and refresh-safe, covered end to end, and ready for release. Phase 4 introduces no additional gameplay feature or save migration.
