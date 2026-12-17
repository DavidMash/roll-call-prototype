# Contraband Dice · Phase 5A

## Playing the development fixture

Run `npm run dev` from the repository root and open [the Contraband Dice lab](http://localhost:5173/contraband-dice). Choose a loadout, edit its effects or levels, and select **Start Test Round**. Select a Hand on the scorecard, play it, and open Die Details to inspect the resulting counters and sale value. **Edit Loadout** sets up a new Round. **Restart Round** repeats the same seed and opening arrangement. The lab uses the actual resolver and supplied Rive file in an isolated session. The ordinary Camp pool and Collector request generator use the same explicit eligibility filter. Cargo grants, Curses, scenarios and starting Dice retain their existing sources.

## Economy and scoring

| Permanent component | Starting Forge weight | Provisional component value per level | Gameplay at level L |
| --- | ---: | ---: | --- |
| Black Market | 5 | 5G | Adds 10L Gold to this Die’s sale value per genuine Hand participation, up to 100L appreciation. |
| Bootleg | 7 | 5G | At Round opening, snapshots the immediately adjacent Roster Die to the right and multiplies its effective levels by L. |
| Kingpin | 7 | 5G | On each Score, adds L copies of the running Pips total after this occurrence’s ordinary contributions. |

A Black Market Die appreciates on manual Hands, genuine Free Plays, Hitchhiker participation and a clearing Hand. Its value changes once per play, even if the Die scores repeatedly. The wallet changes only on sale. Suppressed ordinary effects follow the existing infection rule. Appreciation stays with the earning physical Die when an opening copy expires. A lower effective cap preserves an earlier gain and blocks further gains until there is room. Forge and Fusion combine earned balances once. Clone Machine creates a fresh Black Market balance. Existing Vintage cloning behavior continues.

Ten qualifying plays maximize a fresh Black Market at every level. A single Black Market I is worth 105G when full, including 5G salvage. Black Market I + Vintage I can earn 100G and 90G respectively, plus normal salvage and Forge premium. Jealous I doubles the number of Vintage scoring gains per participation. Bootleg II copying Black Market I can earn 200G on that physical Bootleg. Reopening the same arrangement in another Round does not refill its appreciation headroom. Multiple physical Bootleg Dice can legitimately earn independent balances.

Forge weight grows by one per additional permanent level. Black Market I with Kingpin I costs 35 Temper. Bootleg I with Kingpin I costs 49. Two Kingpin I ingredients fuse for 2 Temper. Permanent Hollow applies the usual discount. Cargo-only, Contraband-only and whole-Die valuation have separate entry points. `contrabandComponentValue` excludes premiums, appreciation, unrelated effects, and Curse liability. The 5G provisional value follows Cargo’s base sale convention and lives in `specialDice.ts`.

For two Dice each showing Two, Kingpin I before a plain Die produces 6 Pips. Putting Kingpin last produces 8. Two Kingpin I Dice produce 12. Each additional Score recalculates the running total. With Bootleg II immediately left of Kingpin I + Jealous II, the first Die has Kingpin II and five Scores, followed by three Kingpin I Scores. At face Two this produces 5,836 Pips and 11,672 points on an unmodified Pair. Bootleg II → Bootleg II → Kingpin II supplies effective Kingpin levels VIII, IV and II. These gains require physical positions and genuine scoring events.

Kingpin uses integer half-Pips through the accumulator, final decimal calculation, save and Run History. An exact-score regression exceeds 400 decimal digits. Numeric projections support existing meters and threshold-based Flame telemetry. Score size and the number of operations are separate concerns. A play expanding copied abilities beyond the engine’s 1,000-event work budget is rejected before allocating its occurrence lists. The existing general resolution-event guard also applies to compound effects and Free Play cascades. Extreme editor builds can still exhaust that broader guard. Effect levels use the existing positive safe-integer representation, with genuine rank-pool limits of Pandora III and Diminished V. These are engineering limits to revisit before distributing high-level Contraband.

## Ownership, opening and recovery

The permanent `effects` array remains authoritative for Forge, Fusion, ownership, collection objectives, sale components and Clone Machine. `permanentEffectOf` reads it directly. `effectOf` and `effectiveEffects` supply a physical Die’s effective Round abilities. A separate opening snapshot stores the source’s stable ID and freshly constructed effects keyed to the holder. Effect levels of the same kind add together under the ordinary caps. Counters initialize after this pass and before the opening roll.

The snapshot pass visits actual Roster slots from right to left. Empty slots break the chain, a normal neighbor grants no abilities, Storage is outside the pass, and the last slot never wraps. Bootleg itself acts only as a copy instruction. An adjacent Bootleg contributes its other permanent effects and its resolved snapshot. Physical identity, attachments, spent counters, and the source’s wallet or face are never transferred. Copying rank-pool Curses can remove unavailable ranks or add legal outcomes on the holder. The holder keeps eligible physical face rewrites. Its previous permanent rank pool is restored at Round exit.

The six Curses, three Cargo types, and ordinary effects use the same effective lookups. Bootleg has no dedicated roll RNG. The existing controller and scoring pipelines continue to use the holder’s ID. A purchased, copied or generated effect introduces no new ordinary acquisition opportunity. The ordinary run generation comparison covers 12 matched seeds across revisions 16 and 17.

Revision 17 extends the ruleset chain and leaves revision 16 addressable. The existing portable-state schema carries optional physical balances and the opening snapshot. Reload reuses stored counters and faces, and emits no opening activation. The Round checkpoint follows the existing Vintage precedent for gains from a rolled-back attempt. A committed permanent Fragile loss still updates the checkpoint. Time Machine keeps the current earned value and opens a genuine destination Round. Run History distinguishes the opening copy, source, physical earner and resolved scoring components.

## Bootleg compatibility

The following table covers every current catalog entry. All copied counters, targets and uses belong to the holder. Effects that inspect a face operate on the holder’s own face.

| Effect | Behavior on the copying Die |
| --- | --- |
| Basic | Multiplies its own raw face Pips. |
| Bonus | Adds a level-scaled contribution on each Score. |
| Workout | Builds an independent Round Pips bonus on each Score. |
| Vintage | Earns its own appreciation per Score. Gains beyond a permanent Vintage component’s capacity are accounted on the physical holder. |
| Golden | Earns spendable Gold up to its own Round allowance. |
| Weighted | Biases its own roll distribution over its available rank pool. |
| Clockwork | Initializes independent controlled Rolls. Rewinder restores spent uses. |
| Hitchhiker | Can join a genuine Hand with its own remaining uses. |
| Magnetic | Becomes a controller using its own face and available uses. |
| Jackpot | Checks the holder’s participation in the winning play. |
| Chameleon | Uses the ordinary command to rewrite its own exposed face. Edits to retained rank slots survive the copy. |
| Flywheel | Covers the holder’s own Manual Reroll price while uses remain. |
| Team Player | Supplies the existing other-Die bonus to the selected group. |
| Lone Wolf | Adds Scores when the holder is the sole player-selected Die. |
| Curtain Call | The holder can Free Play before its own Manual Reroll. |
| Tank | Starts with independent deployment state. Uses the ordinary controller precedence and per-Hand bonus. |
| Mirror | Uses the holder’s qualification claims and charges. |
| Missing Link | Supplies the holder’s straight qualification with its own uses. |
| Jumping Bean | The holder’s lowest available rank can start a genuine Free Play and follow-up roll. |
| Furnace | Initializes an independent fuel reserve and Round funding allowance. |
| Sustainable | Spends the holder’s uses to preserve an eligible Hand. |
| Double Time | Adds Scores to this physical Die using its effective level. |
| Magic | Arms the holder’s next eligible roll and spends its charges. |
| Conjoined | Adds virtual participation and an additional Score under the existing qualification rules. |
| Live Cargo | Supplies 3 automatic rolls per effective level. The holder consumes its own counter. |
| Heavy Cargo | Supplies one restraint per effective level. Releasing it preserves the holder’s face. |
| Fragile Cargo | Performs one check per participating physical Die on a genuine Left Hand. Copied levels become temporary Basic. Only a real loss of permanent Cargo can fail the delivery. |
| Jealous | Adds the mandatory-selection restriction and extra Scores to the holder. Automatic single-die Free Plays keep their exemption. |
| Brittle | Tracks independent breakage and multiplies the holder’s bonus Pips, including Kingpin’s bonus. |
| Greedy | Spends the ordinary available Gold. The holder’s eligible Furnace and Vintage benefits resolve normally. |
| Hollow | Suppresses natural Pips. Forge discounts and removal pricing read permanent components. |
| Pandora’s | Expands the holder’s own rank pool within its authored cap. |
| Diminished | Restricts the holder’s own rank pool. Combined Pandora’s retains the upper ranks. |
| Black Market | Earns physical appreciation once per genuine participating Hand, independent of the source balance. |
| Bootleg | Resolves the source first and passes along its resolved non-Bootleg abilities. |
| Kingpin | Recalculates the holder’s running-Pips bonus on each occurrence, including retriggers. |

## Rive, review and Phase 5B

The existing DieVM asset supplies the artwork. The renderer writes `blackMarketLevel`, `bootlegLevel`, `kingpinLevel` and `showBootlegArrows`, as well as existing inputs for each copied ability. Management previews show the arrows. Round and restored Round trays hide them. The permanent composition determines the base finish, gradient and foil. Effective attachment inputs describe the temporary abilities. The game emits the appreciation and opening-copy effects and drives Kingpin’s cue from each resolved Pips component. The existing playback projection groups long decorative sequences. A saved board does not replay past cues.

The next architecture audit should trace who owns the Roster, available Hands, wallet, runtime counters and RNG stream in each resolver. The copy pass and valuation helpers already operate on supplied inventories. Current Round resolution still reads one run-level Gold balance, one score accumulator and one human selection. Stable die IDs are scoped to that inventory. Before adding a second participant, define how IDs, resource spending, effect targets, scoring order and event playback identify the acting board. In particular, decide whether another participant’s Dice can ever be neighbors or Magnetic targets.

## Verification

Run `npm run typecheck`, `npm run build`, `npm test`, `npx playwright test` and the local Worker suite. Focused entry points are `src/game/contraband.test.ts`, `tests/contraband.spec.ts` and the Contraband cross-device case in `tests-worker/cloudflareWorker.spec.ts`. The existing multi-Chapter journeys are in `src/game/chapterContinuation.test.ts` and `tests/chapterContinuation.spec.ts`. Review outputs belong under ignored `artifacts/phase-5a/`.


## Changed files

| Directory | Files |
| --- | --- |
| `docs/contraband/phase-5a` | `README.md` |
| `src` | `RiveDice.tsx`, `main.tsx`, `useDiceTesterGame.ts` |
| `src/components` | `DieManagementPresentation.tsx`, `FaceDetailsModal.tsx`, `HandList.tsx`, `RoundScreen.tsx`, `ScoreResolution.tsx`, `ShopScreen.tsx` |
| `src/dev` | `ContrabandLab.tsx` |
| `src/game` | `bosses.ts`, `cargo.ts`, `collector.ts`, `contraband.test.ts`, `contraband.ts`, `copy.ts`, `diceAnimationTester.ts`, `diceEconomy.ts`, `dieFinish.ts`, `effectDescriptions.ts`, `effects.ts`, `engine.ts`, `engulfment.ts`, `flames.ts`, `forge.ts`, `items.ts`, `playPreview.ts`, `riveDicePresentation.ts`, `rulesRevision.ts`, `runHistoryV2.ts`, `runHistoryV2Renderer.ts`, `runRepository.test.ts`, `scenarios.ts`, `scoreMath.ts`, `scorePresentation.ts`, `scoring.ts`, `selection.ts`, `specialDice.test.ts`, `specialDice.ts`, `specialDiePresentation.ts`, `types.ts` |
| `tests` | `browser.spec.ts`, `contraband.spec.ts`, `itemSelling.spec.ts` |
| `tests-worker` | `cloudflareWorker.spec.ts` |

The local review set includes [mobile Round](../../../artifacts/phase-5a/review/contraband-390.png), [desktop Round](../../../artifacts/phase-5a/review/contraband-1280.png), [mobile copied-effect details](../../../artifacts/phase-5a/review/die-details-390.png), [Forge](../../../artifacts/phase-5a/review/contraband-forge.png), [the chain fixture](../../../artifacts/phase-5a/review/kingpin-chain.png) and [score playback](../../../artifacts/phase-5a/review/score-playback.webm).

## Verification record

| Check | Result |
| --- | --- |
| Fresh unit/integration baseline | 1,599 passed before implementation |
| Final unit/integration suite | 1,666 passed in 132 files with three workers. Includes 66 dedicated Contraband cases. |
| Dedicated multi-Chapter suites | 19 engine cases and three browser journeys passed. |
| Git and artifact checks | Working tree and staged whitespace checks passed. No current or staged file above 5 MB. Review media is ignored. |
| TypeScript and production build | Typecheck and both client and server builds passed. |
| Full application Playwright suite | 474 passed and two Camp timing tests failed in the full run. Both passed together after the test corrections below. All 476 cases have passing results across the full run and targeted verification. |
| Focused browser tests | 8 passed. Covered 320, 390, 430, 768 and 1280 px, actual canvas output, Numbers Mode, cue targeting, Camp, Forge and restored Rounds. |
| Local Worker, cloud and Daily suite | 36 passed, including cross-device restoration of a partially used Bootleg copy. |

During development a downsampled 64 px canvas made the new pixel-count assertion fail at all five widths. The final check samples 128 px using the existing Cargo rendering-test convention. Two unit cases crossed their default wall-clock timeout during concurrent builds and browser runs. The bounded-worker full pass used the same assertions and timeouts. An exploratory Worker run overlapped a source reload during a mocked Daily transaction. The production-build Worker run passed on a stable tree.

The full browser run also exercised two previously intermittent Camp tests. For native Roster drag, a DOM event trace showed the highlight persisting while Chrome's drag scrolling moved the Storage slot away from the pointer. The test now waits for a stable origin, checks the actual element under the pointer before releasing, and captures the result after the drop. It passed 15 consecutive isolated runs. At 390 px the Item-sale trace showed the confirmation still open when the test expected Gold in flight. This Camp fixture has a timed exit-unlock command. Waiting for its authoritative commit before starting the sale gave 12 consecutive passes. Both cases then passed together using the repository's standard two-worker browser configuration. Their inventory, economic and actual-input assertions remain in place.
