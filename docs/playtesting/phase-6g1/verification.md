# Phase 6G.1 verification

Windows, local only. From the repository root with the local Phase 6A archive for historical cases, run sequentially in PowerShell. Use unique labels per invocation. For Chrome, first run the [watch-free Vite workflow](../../audits/development-server-memory/README.md) on 127.0.0.1:5174 with VITE_LOCAL_GUEST_PLAY=true and independently check private bytes and handles by creation time and PID. Restart after source edits.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-6g1'
python $m g1core node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/game/merchant.test.ts src/game/itemSelling.test.ts src/game/flame src/game/infernoPowers.test.ts src/game/quests.test.ts src/game/guardians.test.ts src/game/battle src/game/team src/game/chapterRewind.test.ts src/game/persistence.test.ts src/dev/battleScoring.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts
$env:G1_STUDY='all'
python $m g1study node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/dev/guardianStudy.test.ts
Remove-Item Env:G1_STUDY
$env:PYTHONIOENCODING='utf-8'
python $m g1results python $d/results.py artifacts/memory-performance/g1study.log
python $m g1tsFinal node node_modules/typescript/bin/tsc --noEmit
python $m g1client node node_modules/vite/bin/vite.js build
python $m g1server node scripts/build-server.mjs
python $m g1review node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output artifacts/phase-6g1/review review.spec.ts
python $m g1timed node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output artifacts/phase-6g1/timed pacing.spec.ts
python $m g1size python scripts/repo-size.py
git diff efa2da0 --check
~~~

## Results

* Final core batch passed 29 files, 628 tests, 2 skips, 57.46 seconds. Includes pricing at and below cost, specialty prices, replacement, transaction rejection, Flame investment steps, live Heart changes, consecutive Plays, Jealous retrigger, card refresh, Curtain Call Free Play, allied ownership, Last Stand, preview agreement, local save, cloud round trip, rewind, rotation and Daily replay. The new ordinary scoring replay starts from a supplied revision 23 state. Historical Treasury checks cover 21–23. Existing recovery tests cover interrupted actions. No live submission, cross-device account exercise or forced interruption at every new Flame animation frame.
* Isolated Guardian pilot then 255 matched outcomes plus 14 Silence controls passed in the 69.27 s full study. Initial simulation needed a legal recovery reroll witness. The final policy uses the engine helper. Raw logs stay ignored. The summary generator checks matching and exact score differences.
* Chrome passed eight archive replays in 9.4 min after pilot corrections to encounter entry and driver timing. [Recordings and times](pacing.md). Two additional Chrome journeys passed in 22 s after restarting and checking served source markers. [Enrollment, purchase and rotation](../../../artifacts/phase-6g1/review/review-development-enrollment-matched-shelf-and-rotation/video.webm) · [Sustained scoring](../../../artifacts/phase-6g1/review/review-scoring-sustained-p-8a1d7-n-in-the-alternative-review/video.webm). Single worker, local guest, no production changes.
* Final TypeScript, Vite client and server builds passed. Vite emitted nonfatal build diagnostics. Size inventory found no duplicate binaries or large additions. Git whitespace checks passed. All video, raw JSON and diagnostics are ignored.
* Peak monitored workload private memory 1535.35 MiB (timed browser). Minimum physical available 10595 MiB. Maximum system commit 36335/81904 MiB, 224 distinct high ports peak. Final snapshot 74 TIME_WAIT system-wide. Independently sampled Roll Call Vite PID 29604 (16:06:51 local) peaked at 334 MiB. Replacement PID 47504 (16:22:37, Dec 23) reported zero watched directories, peaked at 301 MiB and settled at 211 MiB, 262 handles. The development server remains available for review.
* Defer full Playwright and Worker suites to integration. Check readability on physical phones and repeat realistic late campaigns before selecting equipment. No production activation.

## File inventory relative to efa2da0

* src/game — rulesRevision, merchant, quests, effects, flames, flameScaling, effectDescriptions, engulfment, battle and teamBattle. Corresponding Merchant, Quest, Flame update, Guardian and Inferno power tests.
* src/useGame.ts and src/components — enrollment, MerchantScreen, FlameDetailsModal, FlameInvestment, FlameSelectionScreen and flameCopy.
* src/dev — battlePresentation, AlliedStage, battleScoring test, MerchantLab, QuestLab, GuardianReview, guardianFixture, guardianModels and opt-in guardianStudy test.
* Server Daily verifier tests, cloudSync tests, tests/cartel.spec.ts enrollment expectation. This directory contains the browser specs, config, study aggregation script and reports.
