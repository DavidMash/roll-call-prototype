# Phase 7B.2 · Gameplay correctness and save continuity

Local work on dev, starting at b821b0e. The release rules remain revision 23. No production account, deployment, database migration, balance change or new gameplay action is involved. See [7B.1](../phase-7b1/README.md) for the original traces and [deferred design](../phase-7b1/forward-design.md).

## Changes and ownership

|Issue|Cause and correction|Evidence|
|---|---|---|
|A · P7-N050/051|A separate localStorage entry was the only association between the active Daily slot and its owner. The hook now binds IndexedDB before reconciling. See below.|Disposable Chromium, actual React hook, independent database reads and local Worker. The historical cause of R6 progress loss remains unknown.|
|B · N044/N048|The Rive script keeps its own displayed rank. Changing targetFace can leave the original pips visible. RiveDice tracks initialization and actual roll signals per loaded instance. On a settled mismatch it reseeds only that surface in preview mode. Encounter, participant, attempt where supplied, physical ID and repair generation scope the instance. No new roll or asset.|A2334 → PLAY Ones A2335, Horatio, physical 132. Previously 4/6/3/4/1, now 4/6/3/4/4. Police A452 Full House now visibly 6/2/5/4/6.|
|C · N041|BattlePreview now renders DieDirectActions on the human board with the competitive validator. The menu uses visible positions and the command retains the physical ID. Magic stays in the reroll chooser. Chameleon, Furnace and Tank share the row.|A1814 shows DEPLOY TANK · D3. Synthetic Forged D3 on ordinary, solo, allied and Police boards fed once with 1G, showed four feeds left, then disabled at zero Gold. Deployment persisted through reload.|
|D · N023|Consumption and validity were conflated. The ordinary and campaign paths normalize remaining physical selections after non-consuming actions. Competitive qualification choices follow claims instead of index. A new owner or turn clears intent. Play and Manual Reroll consume selection.|A408 Four of a Kind and A2342 Full House stayed selected through both toggles. Ordinary Chance checked separately.|
|E · Speed Demon|The competitive command omitted the duration used in preview. useDecisionClock accumulates eligible time using performance.now, pauses on blocking UI and page lifecycle events, and resets on board, turn, Play or Manual Reroll boundaries. Preview samples every 100 ms through the bonus window. Commit samples again, so crossing a threshold between frames may legitimately change the Score.|Controlled 750 ms gives 15 instead of 6. Absent historical duration still awards 6. Menu time excluded in campaign. No new duration validation or replay default.|
|F · Firewood|The direct history writer and translated presentation event both report a single investment. The projection requires the resolved Firewood target and matching adjacent sequence, action, timeline, attempt, participant, instance, slot, Flame and numerical transition. It removes the second Bonfire only for a matching capped pair.|5 → 35 and 80 → 100, one Bonfire and 10 Temper. The text export separates wallet expenditure and Item credit. Raw JSON, achievements, Inferno evidence and command reconstruction retain original sequences. Defer removing redundant writer emissions to a later revision.|
|G · N005|The account store previously collapsed fast to sequenced. Campaign menus now use the same setting. The ordinary Skip button is anchored in the score header with reserved space, no flashing background. Playback callbacks check the current event or frame batch and Skip preserves barriers.|Cross-menu reload, saved account preferences, Standard Charge and Skip, Instant and Standard chained Free Plays, exact-target results and manual rolls.|
|G · N004|A DOM observer records formula insertion, merge and removal across a Charge award, subsequent resource change and Skip. It saw merge → gone, with no second tile phase.|Unresolved outside this case. A new Free Play can legitimately start a new formula. No speculative hiding rule added.|

Standard retains sequenced storage. Legacy normal means Standard, fast means Accelerated. A previously collapsed sequenced value cannot establish Accelerated intent, so stays Standard. Instant remains instant. A request override does not rewrite the saved preference. Account sync keeps its existing precedence. Reduced motion remains independent. Accelerated uses the existing 0.42 ratio for ordinary scoring beats. Instant jumps to mandatory barriers or the final board. Skip and speed changes never dispatch a second action.

## Daily preservation

The local owner stamp records the account, challenge and attempt only in browser storage. A matching legacy binding can establish it once. The active record and all chunks are read and moved together in one read/write transaction. Bound histories are parked by owner for a matching return. Unattributed histories go to a private random key with no restore or upload path. If the transaction fails the original slot survives. This protects against application-level replacement, not clearing browser data. There is no account-facing quarantine browser.

Seed and ruleset checks precede normal prefix comparison. A longer owned journal is uploaded, an equal journal stays put, a longer compatible remote journal imports with an expected-local guard and a fork requires explicit resolution. Account generation checks reject stale responses. Completion and expiry block continuation. Daily status and start now include server time so an incorrect device date does not overrule the issuing clock. Server cutoff, replay, ranking and submission idempotence remain authoritative.

The synthetic hook fixture builds 24 accepted toggles with an 11-action prefix. Matching and failed binding writes kept 24. Missing, malformed and denied reads retained 25 chunks including initialization across reload while the verified account saw only its cloud prefix. Account, attempt and challenge changes, stale response and completion also retained separate histories. Quota failure left the active 24 intact. Other cases exercised equal and longer cloud histories, a fork, expired status, interrupted upload, sign-out and re-entry, and a racing write. Fixtures are isolated and never contact player services.

## Review and reproduction

Open [local review index](../../../artifacts/phase-7b2/index.html), [early Skip](../../../artifacts/phase-7b2/2334-seqcut.webm), [Tank](../../../artifacts/phase-7b2/1814-menu.webm) or [Firewood receipt](../../../artifacts/phase-7b2/firewood.txt) on the original workstation. These are intentionally ignored. No server is required for review. The browser fixtures install campaign saves and drive the actual game. The historical probe serves dist by local request interception with guest API stubs and observes binding writes. Original checkpoints are private, optional and absent from Git. Do not upload them.

Use fresh monitor labels for each run. The browser harness starts its own watch-free server. Run the optimized probe only after building the latest client. The permanent synthetic tests do not depend on the original archive.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-7b2'
python $m review-daily node $d/daily.cjs
python $m review-tests node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/selectionBoard.test.ts src/game/battle.test.ts src/game/battleStalemate.test.ts src/game/chargeFamily.test.ts src/game/legacyTutorialCompatibility.test.ts src/game/teamBattle.test.ts src/game/specialDice.test.ts src/game/openingThrow.test.ts src/game/runHistoryV2Pass3.test.ts src/game/tankDeployment.test.ts src/game/RiveDice.test.ts src/game/riveFaceDiagnostics.test.ts server/accountApi.test.ts src/game/playback.test.ts src/game/uiSettings.test.ts src/game/battleFlames.test.ts src/game/firewoodHistory.test.ts src/game/flameMagneticUpdate.test.ts src/game/runRepository.test.ts src/cloud/cloudSync.test.ts src/game/battlePersistence.test.ts src/game/chapterRewind.test.ts server/dailyRunVerifier.test.ts src/game/useGamePersistence.test.ts
python $m review-ui node node_modules/@playwright/test/cli.js test phase7b2.spec settledFace.spec roundOpeningThrow.spec handPlayback.spec --workers=1
python $m review-worker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g 'game preferences follow|Daily sync preserves|replays Daily Run actions'
python $m review-client node node_modules/vite/bin/vite.js build
python $m review-server node scripts/build-server.mjs
# Optional offline archive verification
python $m review-opt node $d/probe.cjs 2334 2337 452-act 408 2342 1814-menu 2334-reduce 2334-resume 2334-seqcut 2334-seqchange 2334-seq 2334-seqfast 2261-act 1814-act
python $m review-pixels python $d/pixels.py --require-four
python $m review-history node $d/history.cjs
```

### Interpretation and limits

* The original pixel assertion failed for Instant, reduced motion, resume and early Skip. The final seven paths include Standard, Accelerated and a speed switch. Across all seven the five sample patches differed from a fresh four by zero and from one by 38,815. The fixed crop is specific to this viewport and artwork. The synthetic test counts visible pip components on plain faces. A barred Police Die with five visible pips initially counted as one because the detector requires a light background. The test uses plain D3 in that fixture. The historical Police screenshot was inspected directly.
* The offline journey restores real gameplay states. It does not recreate the entire run or log in to any account. The allied A1814 finish overlay is unsuitable for reading settled pips. The separate allied campaign reroll test reads the unobscured canvas.
* Standard opening, reloading mid-throw, fallback and Skip passed. The intentional blocked Rive request emits fetch errors in the fallback test. The two Standard Large Straight cases retained their 6,400 ms sequences. The tests that require an animated throw now explicitly use Standard. Instant has direct settlement assertions.
* Campaign tests cover representative transitions. There is no exhaustive pixel matrix for every Magic, Trial mutation, automatic reroll, Free Play, Time Machine and suspension combination. Controller, recovery and historical tests supplement the browser runs. No physical-device or live cloud test was conducted. No claim of bitwise cross-speed equivalence for every battle sequence. Full application and Worker suites remain deferred.
* For 7B.3 prioritize safe recovery of unattributed histories only with independent ownership proof, browser restart during an in-flight account change, and wider cross-tab fault injection. Capture N004 with action, Free Play and animation identities if it recurs. Keep balance proposals separate.

## Final verification

|Gate|Result|
|---|---|
|TypeScript, optimized Vite and server|Passed. Client build 3.2 s, server build wrapper 1.4 s. Existing bundler size and native import warnings.|
|Focused Vitest|389 passed in 24 files in a single sequential rerun, 35.5 s monitored. Includes persistence, historical compatibility, cloud sync, Daily replay, team battle, Rive, selection, stalling and scoring.|
|Application Playwright|41 distinct passing cases across b2ui, b2follow, b2opening, b2pip, b2pips2 and b2beats, counting repeated successes once. Includes campaign plus supplemental battle preview checks.|
|Local Worker|3 passed on rerun. First run passed preferences, failed opening the simulated Daily and did not reach replay. The status clock correction fixed the December 4 challenge versus December 27 browser mismatch. Conflict recovery, lost response retry and authoritative cutoff replay all passed.|
|Offline checks|17 Daily cases, 14 optimized checkpoint paths with 7 fixed pixel comparisons, one archived Firewood projection. Optimized browser workload 128.7 s, peak 1,401 MiB.|
|Repository|Whitespace and repo-size inventory checked. No duplicate binaries or new tracked media. No listeners on verification ports 5174 or 8787 at teardown.|

Earlier setup failures included a missing React provider, an invalid fixture initialization, an obsolete Disarm label and a non-unique Tank locator after direct controls were added. Corrected before final runs. The original failed Horatio assertion is retained in the ignored monitor evidence. No unresolved failures in the selected cases.

Sequential Windows monitoring with one worker. Peak aggregate private memory 2,077 MiB against 4,096, minimum available RAM 10,917 MiB, minimum commit headroom 46,327 MiB, highest commit usage 43.44%, maximum observed distinct high TCP ports 362. No safeguard interruption. Review media and raw measurements are local only.
