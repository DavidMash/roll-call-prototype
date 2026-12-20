# Battle scoring and cinematic timing

## Review

The timing table, paired movies and complete battles below were captured with AP transfers enabled. The matching build, Charge and Flame recordings use the same opening conditions in both modes. Complete battles use a real controller and scripted human inputs without cuts, pauses or speed changes. The Enforcer plays Five of a Kind after deploying five Tanks. The Hand transfers 2,386 points before the human Last Stand. The final differential after the response is −2,367.

Use a fresh tab at [the local client](http://127.0.0.1:4008/battle-preview?character=Hunter&build=flames&select=chance). Playback defaults to Standard in these links with normal motion preferences. Use the review controls to check the speed. The ordinary comparison uses Sequenced. Refresh resumes accepted battle actions, so restart or open a fresh tab to repeat. Play Chance unless indicated.

| Build | Ordinary Round | Competitive |
|---|---|---|
| Basic | [Round](http://127.0.0.1:4008/score-preview?match=basic) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=basic&humanAP=3) |
| High PIPS, Training and Double Time | [Round](http://127.0.0.1:4008/score-preview?match=tally) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=tally&humanAP=3) |
| Golden, Vintage, Fat Cat and Vineyard | [Round](http://127.0.0.1:4008/score-preview?match=flames) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=flames&humanAP=3) |
| Burn It Down, then arm Charge and play | [Round](http://127.0.0.1:4008/score-preview?match=charge) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=charge&humanAP=3) |
| Income and appreciation | [Round](http://127.0.0.1:4008/score-preview?match=income) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=income&humanAP=3) |
| Last unused Hand and Temper | [Round](http://127.0.0.1:4008/score-preview?match=completion) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=completion&humanAP=3) |
| Forged retriggers, Bootleg and Kingpin | [Round](http://127.0.0.1:4008/score-preview?match=forged) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=forged&humanAP=3) |
| Reroll the first two Curtain Calls for two Free Plays | [Round](http://127.0.0.1:4008/score-preview?match=free) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=free&humanAP=3) |
| Kingpin 100 and Bootlegs, play Six of a Kind | [Round](http://127.0.0.1:4008/score-preview?match=extreme) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=extreme&humanAP=3) |
| Developed seven-Die tray | [Round](http://127.0.0.1:4008/score-preview?match=density) | [Battle](http://127.0.0.1:4008/battle-preview?character=Hunter&build=density&humanAP=3) |

The comparison loads a real opening board from the same seeded fixture. The ordinary tester copies the build and relevant starting counters into an isolated run. It retains ordinary Goal, random stream and Round settlement semantics. Follow-up random rolls can diverge. The extreme fixture exercises a very large Hand. [Huge starting differential](http://127.0.0.1:4008/battle-preview?preset=Extreme%20scoring&select=chance) separately exercises hundreds of digits.

- [Enforcer formation](http://127.0.0.1:4008/battle-preview?intro=1&character=Enforcer&first=opponent&seed=lab86&zone=25) uses five actual deployments and Five of a Kind.
- [Hunter](http://127.0.0.1:4008/battle-preview?character=Hunter&zone=1&select=chance) starts the four-action reply after PLAY.
- [Enforcer reaction](http://127.0.0.1:4008/battle-preview?character=Enforcer&banner=opponent&stand) and [Police](http://127.0.0.1:4008/battle-preview?character=Police&banner=opponent) isolate the announcements.
- [Charge from rerolling](http://127.0.0.1:4008/battle-preview?character=Hunter&flame=lightningStrike&humanAP=3) uses the shared prediction dialog. Select a Die first. The flame query accepts one catalog key for testing and excludes the two wager Flames.

## Trace and compatibility matrix

Ordinary PLAY enters useGame, then projectHandPlayback, Rive expansion, composition of simultaneous cues, playbackBoard and the event clock. RoundScreen presents the running accumulator and DiceDock presents physical effects. RoundScoreTransfer holds the pre-award score during the equation merge, then animates the bar. App owns the currency controller.

The battle coordinator already resolved real participant commands. Its preview passed raw events to a 65 ms diagnostic queue (16 ms accelerated). A pre-change Chrome Chance trace spent about 494 ms on five PIPS events together. The preview jumped from the final calculation to SCORE_ADDED, without the ordinary flight components. Instant settings could hide more, and a basic fixture has no Flames, but the bypass also occurred at Standard. The diagnostic battle lab retains its short queue.

| Surface | Previous gap | Current behavior |
|---|---|---|
| Natural and bonus PIPS, retriggers | Raw combined values flashed by | Shared Rive component expansion and running snapshots, 400 ms per PIPS beat |
| MULT, XMULT, exact running equation and result | ScoreResolution mounted too briefly | Ordinary accumulator, tile flash, operators, merge and final award, normally 600 ms per beat |
| Contribution particles | Missing on both sides | Same painted cluster and Web Animations path. Die or resolving row to the corresponding box. Human Flame badge or meter to XMULT |
| Free Plays, automatic rolls, scorecard | Raw stream, no resolving row | Follow each genuine Hand and award. Coalesce the ordinary roll and group silent results. Retain intervening effects and shared refresh celebration |
| Rive | Physical scopes already separate. Selection poses and Flame targets missing | Each side gets its own event, pose set, physical IDs and round counters. Fetch and Hot Potato use board targets. The roll inside an award reaches DiceRow |
| Tank, Clockwork, Chameleon, Magic, Kingpin, Bootleg, Cargo, Cursed and attachments | Raw cues could compete or finish off-screen | Ordinary ordering and repeat compression. No new triggers or altered artwork. Bootleg is also visible during opening. Deployment and scoring stay separate |
| Final transfer | No burst, header read settled score early | Shared 12-particle burst to the clamped needle destination. BigInt interpolation between the actual award endpoints for the acting side. Signed human minus opponent stays fixed |
| Flame effects and Charge | Header had partial information, no meter or bolt | Human badge status, activations, ChargeMeter and bolt, armed state, discharge to XMULT and reset. No opponent Flame targets |
| Gold, Temper, appreciation | No currency player in battle or comparison | Visible human event deltas use the existing controller. Golden and Jackpot originate on their physical Die. Spend goes to the action region. Refresh Temper originates on the card. Vintage and Black Market stay local. NPC effects never animate into the human wallet |
| Round Goal, ordinary or Treasury payout, outcome pulse | Encounter specific | Ordinary-only. Battle keeps its projection and End Zone instead. No artificial contributions or victory animation |
| Instant, reduced motion and restore | Presentation may be skipped | Instant drains the visual queue. Reduced motion suppresses flights. Restoration starts settled. Skip abandons cosmetics and snaps to the accepted board |

A returned NPC intention still precedes commitment. The accepted journal is saved immediately. One action stays locked for scoring, resource feedback and post-Hand effects. A later action, board switch or banner waits for the queue. The award holds the original differential during merge and retains the projection until the signed score catches up. The 600 ms flight interpolates the exact before and after values, with only the ratio quantized to 10,000 steps. The existing scorePosition clamps the visual endpoint. No UI PIPS reconstruction, RNG, decision timing input, gameplay revision or persistence changes.

Viewport overlays live outside the sliding container. Local selectors exclude the away board. A missing anchor skips decorative travel without blocking advancement. The meter destination is sampled at launch, so resizing mid-flight can move the target. Pausing at a stage boundary may allow already launched cosmetic animations to finish. The scorecard can scroll on short screens to keep the resolving MULT source visible.

## Flame evidence

The browser catalog sweep equips one Flame per fixture and acts through the actual board. It records visible badges, rendered Charge paths, multiplier boxes and transfers separately. It uses level-specific fixed face fixtures for consistent qualification and Accelerated for coverage. Full-speed matched movies cover the two-Flame sequence and Burn It Down. The catalog is divided by observed behavior below.

- Charge paths appeared for Momentum, Third Rail, Jump Start, Power Surge, Flux Capacitor, Potential Energy, All Hands on Deck, Burn It Down, Grease the Engine, Lightning Strike and Hot Potato Clock. The latter must be avoided. The legal sacrifice fixture starts at 75 of a 100 reference Goal, builds ×2.125, arms, fires on Chance and returns to ×1.
- Multiplier feedback appeared for Ultimate, Minigun, Hail Mary, Six Pack, Fat Cat, Vineyard, Fetch, Target Practice, Hot Streak, Lowball, Straight Shooter, Double Down, Three’s Company, Box Set, Missing Pair, One Short, Casual, Free Real Estate, Heavy Hitters, Frankenstein, High Roller, Clean Sweep, Bench Warmer, Epinephrine, Black Hole, Assembly Line, Gym Bros, Dare Devil, Top Down, Count Down and Bribery. Family cases use both setup and payoff. Free Real Estate uses a Curtain Call reroll.
- The final catalog sweep found 44 visible activations in 45 non-wager fixtures. [Speed Demon](http://127.0.0.1:4008/battle-preview?character=Hunter&build=quickDecision&humanAP=3&select=chance) records a controlled 750 ms decision on human PLAY. [Punch Card](http://127.0.0.1:4008/battle-preview?character=Hunter&build=previousCampPurchase&humanAP=3&select=chance) provides a prior Camp Die purchase in the human loadout. Both use ordinary activation checks, actual Hand resolution, painted XMULT flights and reload verification. These are explicit fixture inputs. Normal battle previews have no live decision timer or Camp history.
- Full of Grace has no qualifying condition. The shared lastPlayDanger helper in src/game/bosses.ts explicitly returns none for participant boards even with no rerolls and only Chance left. Do not manufacture a bonus to demonstrate a visual.
- All In and Double or Nothing remain excluded. NPCs have no Flames. No additional NPC XMULT factor is invented. When a real factor exists the equation follows it. The Inferno and player Flame origins do not belong on an NPC tray.

## Reproduction

From the repository root, use npm run dev -- --port 4008. Use the local Chrome channel and run the following PowerShell commands. All output stays under ignored artifacts/phase-5b5b3b. The comparison and coverage scripts use the seeded standard Hunter fixture. The Enforcer replay uses lab86.

~~~powershell
$lab = 'docs/npc-battles/phase-5b5b3b'
$env:OUTPUT = 'artifacts/phase-5b5b3b/final'
node "$lab/matched.mjs"
node "$lab/flames.mjs"
node "$lab/banners.mjs"
$env:FILM = '1'
node "$lab/review.mjs"
node "$lab/measure.mjs"
~~~

## Changed files

- src/game/handPlayback.ts and riveDicePresentation.ts expose the existing projection to event-only callers.
- src/components/RoundScoreTransfer.tsx, ScoreContributionFlight.tsx, CurrencyTransfers.tsx and RoundScreen.tsx share the burst, scoped flight, event-wallet adapter and board refresh.
- src/dev/BattleLab.tsx, BattlePreview.tsx, battleScoring.tsx, battlePresentation.ts and battlePreview.css coordinate the visible stages. src/dev/battleFixtures.ts, ScorePreview.tsx and src/DiceAnimationTester.tsx host matched fixtures.
- src/dev/battleScoring.test.ts and tests/battleScoring.spec.ts cover ordering, ownership, durations, painted flights, transfer holds, Charge and Temper. This directory holds the review scripts and report.

## Timing and visual review

Standard has no fatigue shortening. Manual inspection still takes 210 ms. The yellow rim and the turn slide share the announcement interval. The expression delay is 235 ms at Standard. The observed Hunter change was 238–241 ms. Enforcer retains his neutral start and widened stressed eyes. Wanderer uses an open engaged pose and narrow confident pose. Hunter and Police keep their prior geometry. Instant skips banners. Reduced motion retains static information when a cinematic entry is requested.

| Announcement | Standard budget ms | Observed ms | Accelerated budget ms | Observed ms |
|---|---:|---:|---:|---:|
| Human | 1250 | 1272–1314 | 500 | 489–575 |
| NPC | 1500 | 1533–1561 | 600 | 610–661 |
| Human Last Stand | 1750 | 1770 | 700 | 714 |
| NPC Last Stand | 2000 | 2038–2053 | 800 | 837–861 |
| Counterattack | 2000 | 2019–2026 | 800 | 830–837 |

Observed durations use DOM mutations from banner entry to exit in the six live journeys, including browser scheduling and rendering variance. Accelerated banner budgets are 40% of Standard. Other Accelerated beats retain the existing 42% factor. Incoming counterattacks use the longer interval even on the human side.

The script plays the last available enabled row against a real controller. Six matched command journals, outcomes and signed scores agreed across three speeds. Times below are seconds except summed NPC planning in milliseconds. Prior values are from the earlier phase. Intent is committed selection time. Scoring includes transfer, automatic effects within PLAY and any in-action holds. The gap column bounds time on the NPC side without reported movement, banner, intention, resolving flag or event. It can include controller work and UI updates. The capture is not a measure of perceptual inactivity. Totals include entry and human selection, including a 420 ms observation beat before pressing PLAY in recordings. No scoring was paused.

| Case | Prior Standard | Standard | Accelerated | Instant | Banners | Intent | Scoring | Score flights | NPC gap | Plan ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Police | 19.35 | 32.47 | 13.77 | .95 | 6.69 | 2.90 | 15.08 | 3.03 | .28 | 10 |
| Hunter | 22.05 | 42.29 | 18.03 | 1.41 | 5.36 | 3.09 | 26.12 | 4.17 | .33 | 19 |
| Enforcer | 17.91 | 37.47 | 16.17 | .97 | 3.33 | 2.80 | 20.46 | 1.80 | .39 | 33 |
| Repeated pressure | 13.09 | 22.83 | 9.05 | .89 | 5.36 | 1.49 | 10.01 | 2.47 | .31 | 4 |
| Extended, 22 actions | 43.49 | 93.20 | 43.02 | 2.83 | 15.48 | 6.59 | 60.40 | 11.10 | .51 | 39 |
| Human Flames | — | 37.95 | 16.02 | .99 | 6.69 | 2.91 | 20.28 | 3.03 | .29 | 10 |

The Flame battle showed Gold particles for 1.05 s total. In the 390 px comparison the visible Charge bolt lasted 615 ms in battle and 626 ms in the ordinary Round. The large increase in total time comes mostly from restoring the component beats. For further work, measure overlapping nonblocking coin travel with the next component while retaining the final transfer lock. Keep explicit speed choice and full Standard banners.

| Matched Chance | Final displayed equation | Ordinary recording | Competitive recording |
|---|---|---|---|
| Mobile | 25 × 1 = 25 | [Basic](../../../artifacts/phase-5b5b3b/final/recordings/round-basic-390.webm) | [Basic](../../../artifacts/phase-5b5b3b/final/recordings/battle-basic-390.webm) |
| Desktop | 69 × 5.5 → 380 | [Retrigger](../../../artifacts/phase-5b5b3b/final/recordings/round-tally-1280.webm) | [Retrigger](../../../artifacts/phase-5b5b3b/final/recordings/battle-tally-1280.webm) |
| Mobile | 25 × 1 × 2.125 → 53 | [Charge](../../../artifacts/phase-5b5b3b/final/recordings/round-charge-390.webm) | [Charge](../../../artifacts/phase-5b5b3b/final/recordings/battle-charge-390.webm) |
| Desktop | 25 × 1 × 1.5 → 38 | [Flames](../../../artifacts/phase-5b5b3b/final/recordings/round-flames-1280.webm) | [Flames](../../../artifacts/phase-5b5b3b/final/recordings/battle-flames-1280.webm) |

[Enforcer](../../../artifacts/phase-5b5b3b/final/recordings/formation-Standard.webm) · [Hunter four-action reply](../../../artifacts/phase-5b5b3b/final/recordings/hunter-Standard.webm) · [Police full battle](../../../artifacts/phase-5b5b3b/final/recordings/police-Standard.webm) · [Counterattack](../../../artifacts/phase-5b5b3b/final/recordings/pressure-Standard.webm) · [Flame battle](../../../artifacts/phase-5b5b3b/final/recordings/flames-Standard.webm) · [Expressions](../../../artifacts/phase-5b5b3b/recordings/announcements.webm)

The seven-Die fixture showed 27,084 at 320 × 568, 360 × 800, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 800 and 1440 × 900. These are Chrome viewport tests. Check actual touch devices, frame drops on slower GPUs and mid-flight rotation before final signoff. Canvas ink samples and videos cover representative combinations, not frame-by-frame assertions for every possible forged skin.

## Earlier verification before AP transfers

The starting checkout passed 1,939 unit and integration tests. The previous report supplied the 553 browser and 36 Worker baselines. The new tests add ten unit and five browser cases.

The dense opening sometimes failed before the first throw. Reproducing it in isolation ruled out concurrent capture as the sole cause. The preview recomputed legal Hand candidates for Flame hints during the opening, blocking the animation thread for over eleven seconds on the seven-Die build. BattlePreview now uses the ordinary candidate playback gate with memoized hints. The original character entry test passed three consecutive runs in 12.3, 11.9 and 12.0 seconds, with its original assertions and timeout.

~~~powershell
npm run build
npx vitest run --maxWorkers 4
npx playwright test tests/battlePresentation.spec.ts -g "character entry" --workers=1 --repeat-each=3
npx playwright test
npx playwright test --config playwright.worker.config.ts --timeout 180000
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
git diff --check
python scripts/repo-size.py
~~~

TypeScript and both production builds passed. Vitest passed 1,949 tests, including a separately repeated subset of 306 engine and presentation cases. All ten ordinary traces matched 1e727b7. Worker, cloud and Daily passed 36 of 36. Git whitespace checks passed with Windows line ending notices. The repository inventory found no large new binaries or duplicate binaries. Existing staged files were left alone.

The full application run passed 557 of 558 in 26.2 minutes, including all five new browser tests. The Collector Chapter journey timed out at tests/uiHelpers.ts line 146. The trace showed a TRAIN click on an enabled tab about one second after Camp entry, immediately after a purchase and tip dismissal. CAMP stayed selected. The automatic exit unlock runs around the same time, but command overlap is unconfirmed. The unchanged test passed three focused repetitions (35.6, 33.8 and 33.8 seconds). Reproduce with npx playwright test tests/caravanChapter.spec.ts -g "ordinary Collector" --repeat-each=3 --workers=1. Retain the [original trace](../../../artifacts/phase-5b5b3b/app/caravanChapter-plays-an-or-af9bb-to-Shop-through-the-game-UI/trace.zip) for Camp command tracing. No changes to Camp or its tests.

The final review below supersedes these earlier measurements.

## AP energy transfer refinement

BattleLab starts a 210 ms presentation step only after battle.submit accepts an action that actionCost prices at one AP. The journal and snapshot are already committed. The old board holds the physical Item until arrival, including mobile inventory compaction and its overflow indicator. The queue remains locked and skip clears the step. Restoration loads the committed state directly. No animation callback submits gameplay. The existing scoring canvas painter draws the spark. The destination briefly lights in the source color.

BattlePreview and battleEnergy.ts read the outgoing participant's prior budget. The last lit temporary diamond goes first, then Adrenaline, then recurring. The spent slot keeps its geometry. The compact layout uses the counter's diamond. Manual Lightning Strike uses the reroll target. NPC Hands use the action label and rerolls use their own reroll readout. Only accepted commands enter the step, so retriggers and Free Plays add no spend.

A confirmed Flurry travels from the manual Hand result during the existing award hold. Red Adrenaline particles travel from the revealed Last Stand text after board movement and light the added AP within the banner interval. Compact counters group very large grants into at most twelve decorative sparks, without limiting AP. Accelerated spends take about 88 ms. Instant and reduced motion omit travel. The final pacing table includes AP transfers. Grants add no separate hold.

| Standard fixture | Local recording |
|---|---|
| [Play Chance twice for green, Flurry and yellow](http://127.0.0.1:4008/battle-preview?build=cycle&q=2&flurry=1) | [Mobile](../../../artifacts/phase-5b5b3b/recordings/energy-flurry.webm) |
| [Select Die 1 and reroll](http://127.0.0.1:4008/battle-preview?build=stand&q=1&steps=chance) | [Red reroll](../../../artifacts/phase-5b5b3b/recordings/energy-reroll.webm) |
| [Use Cherry Bomb from inventory](http://127.0.0.1:4008/battle-preview?build=density&q=5) | [Compact AP to Item](../../../artifacts/phase-5b5b3b/recordings/energy-item.webm) |
| [Play the selected Hand against Hunter](http://127.0.0.1:4008/battle-preview?character=Hunter&zone=1&select=chance) | [Two grants and NPC spending](../../../artifacts/phase-5b5b3b/recordings/energy-hunter.webm) |
| [Enforcer attack](http://127.0.0.1:4008/battle-preview?character=Enforcer&first=opponent&seed=lab86&zone=25) | [Opponent action label](../../../artifacts/phase-5b5b3b/recordings/energy-enemy.webm) |

Reproduce with `node docs/npc-battles/phase-5b5b3b/energy.mjs` against port 4008. The new tests/battleEnergy.spec.ts checks painted canvases, action order, participant, speed, restoration, cancellation and free abilities.

After the AP change, typecheck, client and server builds, 1,949 unit and integration tests, and all 34 focused Playwright tests passed. The older refill test now explicitly observes the opponent Last Stand banner before asserting the original grant and recurring refill animations. Run `npx playwright test tests/battleEnergy.spec.ts tests/battlePresentation.spec.ts tests/battlePreview.spec.ts tests/battleScoring.spec.ts`. The full application and Worker counts above precede this refinement. No gameplay or persistence code changed for AP energy.

## Final parity review with AP transfers

The original battle queue already carried participant identities, legal actions, genuine Die cues, AP and score projections. It bypassed the ordinary component timing and could settle the header before visible scoring. Sharing the event projection, rendered flights, award hold and human currency controller resolved those presentation gaps. Standard samples now include the paid action prelude. Individual Rive animations still use the loaded asset and the acting participant's physical IDs.

The final pass added two opt-in review contexts in battleFixtures.ts and BattleLab.tsx. The human-only loadout in participants.ts can now carry the existing precedingShopDiePurchase flag. No new Flame, scoring formula, live clock, NPC privilege, save migration or gameplay revision was introduced. tests/battleScoring.spec.ts verifies both painted XMULT flows through restoration and verifies exactly two score flights for a single paid Curtain Call reroll. The matched and flames scripts support the updated review inputs and output location.

The first complete browser run reproduced the Collector Chapter timeout. In the two recorded traces the TRAIN click started 977 and 973 ms after Continue, alongside Camp's one-second automatic unlock. tests/caravanChapter.spec.ts now observes the persisted exitUnlocked flag before navigating from Camp. This avoids submitting tab navigation across that automatic command. The production Camp implementation and existing assertions are unchanged.

The corrected Collector journey passed three focused repetitions and the final two-worker application run (33.5 seconds for the journey). The complete rerun passed **566 of 566** in 25.6 minutes with AP transfers, Speed Demon, Punch Card and the two-Free-Play test included. Typecheck, client build, server build, 1,949 unit and integration tests, 306 repeated focused tests, 36 Worker/cloud/Daily tests, ten matched ordinary traces and six competitive scenarios at three speeds all passed. Both Git whitespace checks passed. The repository inspection found no large new tracked or proposed binaries. Local videos and logs remain optional ignored review evidence.

Use the commands above for reproduction. Final logs are in artifacts/phase-5b5b3b/final, including complete.log, worker.log, measure.log, flames.log, matched.log and traces.log. The earlier app.log contains the original Collector failure.
