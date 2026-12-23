# Verification and reproduction

Use one monitored workload at a time from the repository root. The comparison extends the 6G.2 runner. G3_STUDY activates the signature branch and G2_STUDY identifies the reused scenario batch. The prior study's archived boards remain optional local evidence. Without artifacts/phase-6a/archive.json two starts per model will be missing. No private archive or action log is tracked.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-6g3'
$env:PYTHONIOENCODING='utf-8'
foreach($part in 'pilot','opening','allies','early','middle','late','casual','first','rescue'){
  $env:G3_STUDY=if($part -in 'casual','first'){$part}else{'main'}
  $env:G2_STUDY=if($part -in 'casual','first'){'sensitivity'}else{$part}
  $label=if($part -in 'opening','allies','early','middle','late'){"g3final$part"}else{"g3$part"}
  python $m $label node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/dev/pressureStudy.test.ts
  if($LASTEXITCODE -ne 0){throw $part}
}
Remove-Item Env:G3_STUDY,Env:G2_STUDY
python $m g3report python $d/summarize.py
python $m g3typeFinal node node_modules/typescript/bin/tsc --noEmit
python $m g3client node node_modules/vite/bin/vite.js build
python $m g3server node scripts/build-server.mjs
python $m g3core node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/game/guardians.test.ts src/game/battle src/game/team src/game/infernoPowers.test.ts src/game/competitive src/game/combatProfiles.test.ts src/game/npcController.test.ts src/game/chapterRewind.test.ts src/game/persistence.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts src/dev/pressureStudy.test.ts
python $m g3size python scripts/repo-size.py
```

Use the verified [watch-free setup](../../audits/development-server-memory/README.md) on 127.0.0.1:5174. Restart after application edits. Sample the server independently. Re-run recordings to a fresh output folder.

```powershell
$env:G3_CLIPS='finalopening,finalearly,rescue'
$env:G3_NAMES='clockwork-1-starter-7-D,militant-2-double-2-D,militant-2-teamTraining-0-D'
python $m g3browser node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output artifacts/phase-6g3/repeat
```

## Checks

* Production Vite and server builds passed. No signature helper token or error text in dist. The existing Team Training Item is unrelated. No production routing or Worker override. TypeScript passed.
* 506 passed across 18 focused files, five skipped including opt-in workloads. Includes arithmetic and large integers, seven Kings, solo/team restoration, recurring routes, retry, Escape Rope, Time Machine, local cloud sync, Daily verification, battle scoring, AP, competitive Flames, shared defense and settlement. The historical full-distance launch and v19–23 replay checks cover compatibility. Full application and Worker suites remain deferred to Phase 6H. No live account, physical-device or production changes.
* The first controlled test attempted to generate a second offer on an active flight and correctly failed. Check isolation against the untouched Camp clone instead. Repeated the matched batches with finalized Hand events. All five main batches, policy probes and separate allied search passed. The summary checks exact distance, score reconciliation and identical starting keys.
* Browser verification uses a Chrome test-only human input driver. It replays selected legal actions from the simulation while the normal autonomous controller acts live. It verifies reason, outcome and command sequence. No fixture sets a winner.

## Files

* Rules and preparation — src/game/battleTerms.ts and its tests, src/game/guardians.test.ts, src/components/BossEncounterScreen.tsx, EncounterDetails.tsx, RunMapTransition.tsx and ShopScreen.tsx.
* Review only — src/dev/GuardianReview.tsx, guardianFixture.ts, signatureReview.ts and pressureStudy.test.ts.
* This directory contains the seven reports, summarize.py, review.config.ts and review.spec.ts. Raw measurements, recordings, traces and simulation rows remain ignored.

## Final measurements

All three Standard journeys passed on the first run. The accompanying 320 × 568 test incorrectly selected the acting board instead of the inspected opponent. The isolated rerun passed after selecting the opponent and verifying pressed state, viewport, label, accent and right edge. Final supplemental pressure tests passed 10, with three opt-in studies skipped, including the new unmodified Felix control among the passes. Final TypeScript passed. These counts overlap the earlier core run.

The idle former watch-free server was identified by checkout, command, port and creation time and replaced after source changes. Review PID 23108 started 2026-12-23 at 17:39:02 local, on 127.0.0.1:5174, HMR disabled and zero watched entries. Verified the served helper and terms. Private memory was 240 MiB initially, 322 peak, 281 after capture and 220 after idle. Handles went from 266 to 262. Monitored workload peak was 1,397 MiB during browser capture. Available RAM stayed at or above 10,660 MiB, commit peaked at 35,669 of 81,904 MiB and high local TCP count peaked at 212. No safeguards tripped. Size and duplicate inventory found no duplicate binaries. No new binaries staged.
