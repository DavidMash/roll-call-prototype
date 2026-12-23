# Verification and reproduction

## Results

* TypeScript noEmit passed including the final Daily test. Production Vite client and server builds passed. Existing extension warnings during config loading remain. A text scan of dist found none of the sampled inspector strings. The experimental launch is supplied only by the development review.
* Single-worker core run passed 487 tests across 20 files, five skipped including opt-in studies. Coverage included specialty pricing, sales, Guardian identity and retries, combat, Flame powers, NPC progression, Chapter rewind, persistence, local cloud sync and Daily replay. A subsequent Daily verifier and NPC controller run passed 50 including the added specialty transaction replay. These counts overlap.
* Price checks include all tiers, historical prices, insufficient funds, replacement, save restoration and duplicate protection. The first test setup had one inventory slot and was corrected to the required three. The corrected pricing batch passed 22. Guardian batch passed 38 with two skipped.
* Pilot then sequential study batches passed. Corrected an invalid three-Die lesson on a two-Die ally before collecting the allied sample. The defense probe exceeded Vitest's five-second default and passed with a bounded 90-second test timeout. System guards stayed unchanged. The aggregate checks include exact distance, score reconciliation and matching.
* Chrome passed six journeys in 193 seconds, including shelf purchase, Police and Enforcer entry and the four [Standard recordings](review.md). The watch-free server was restarted and served source checked before capture. Run History and particle frames were traced through shared price sources without separate frame-level assertions. No live accounts, physical devices, comprehensive application or Worker runs. Full suites remain for 6H.

## Resources

Peak monitored workload private memory was 1,423 MiB during videos. Minimum available physical memory was 10,566 MiB. Peak commit was 35,875 of 81,904 MiB (43.8%). High local TCP count peaked at 200. Separately sampled Vite PID 43880, created Dec 23 2026 at 17:07:23 local, used 243 / 371 / 209 MiB private at first / peak / last capture. No safeguard trips. No new binaries. Repository size inventory found no duplicate binaries. Logs, videos and private archive stay under ignored artifacts.

## Reproduce from repository root

Use PowerShell, one workload at a time. Check each exit before proceeding. Preserve the optional private Phase 6A archive locally for the two historical boards. Its absence changes sample totals.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-6g2'
python $m g2type node node_modules/typescript/bin/tsc --noEmit
python $m g2client node node_modules/vite/bin/vite.js build
python $m g2server node scripts/build-server.mjs
python $m g2core node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/game/merchant.test.ts src/game/itemSelling.test.ts src/game/guardians.test.ts src/game/battle src/game/team src/game/infernoPowers.test.ts src/game/competitive src/game/combatProfiles.test.ts src/game/npcProgression.test.ts src/game/chapterRewind.test.ts src/game/persistence.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts src/game/npcController.test.ts src/dev/pressureStudy.test.ts
foreach($mode in 'pilot','opening','early','middle','late','allies','thin','other','effects','defense','spar','clips'){
  $env:G2_STUDY=$mode
  $env:G2_PCT=if($mode -eq 'clips'){'33'}else{'25'}
  $label=if($mode -eq 'clips'){'g2short'}else{"g2$mode"}
  python $m $label node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/dev/pressureStudy.test.ts
  if($LASTEXITCODE -ne 0){throw $mode}
}
Remove-Item Env:G2_STUDY,Env:G2_PCT
$env:PYTHONIOENCODING='utf-8'
python $m g2summary python $d/summarize.py
```

For video, reuse a verified watch-free server on 5174 following [the lifecycle guide](../../audits/development-server-memory/README.md). Monitor that process separately. Restart after source edits. Use a fresh output directory when retaining earlier recordings.

```powershell
$env:G2_CLIPS='spar,short'
$env:G2_NAMES='spar-7-25,lesson-0-33,training-10-33,allIn-3-33'
python $m g2videos node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output artifacts/phase-6g2/videos --max-failures=1
```

## Changed files

* Pricing and replay — src/game/merchant.ts, merchant.test.ts and server/dailyRunVerifier.test.ts.
* Progression — src/dev/king.ts, guardianStudy.test.ts and src/game/guardians.test.ts.
* Comparison — src/components/EncounterArrival.tsx accepts the prepared launch, src/dev/GuardianReview.tsx, guardianFixture.ts, pressureReview.ts and pressureStudy.test.ts.
* This folder contains the reports, summary generator, review configuration and browser journeys.
