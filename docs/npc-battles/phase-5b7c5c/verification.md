# Measurements and verification

## Standard playback

The two local WebM journeys use real autonomous decisions, no pause, no playback speed change and no edits. They include an initial interaction to advance each speaker and finish by inspecting the result and restoring. Timings use DOM mutations in the first uninterrupted playthrough. The clock starts when the first speaker yields, excluding page load and player-controlled reading of the opponent's line. It ends when results become actionable.

| Journey | Total | Interjection through rolls | Banners, in order | Visible action frames | Reaction and title |
|---|---:|---:|---|---:|---:|
| Mobile combined recovery | 29.68 s | 5.97 s | Police 1540, human 1786, ally 2040 ms | 11.35 s | 2.21 s |
| Desktop learned Pair | 27.95 s | 6.38 s | human 1295, ally 1547, Police 2039 ms | 10.29 s | 2.22 s |

These are observed render intervals. Scheduling still uses 1250 / 1500 ms for human / NPC turns, 1750 / 2000 ms for human / NPC danger, 2000 ms for counterattacks and 40% of those durations in Accelerated. Frame totals include the final score flight. Remaining time includes player selection, Worker intent, energy transfers and initial outcome impact. The measurement script times the result from first observed reaction because mounting the dialog does not produce an attribute mutation. No change to the approved timing constants.

## Rendering

The focused Chrome test visited 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 1280 × 720, 1440 × 900 and 1920 × 1080. It checked selection retention, non-overlapping Die centers, rendered canvas ink, one active board and horizontal overflow. Additional tests use touch, keyboard, synthetic horizontal gestures, repeated remounts, reduced motion and actual pip counting. The dense board has seven physical Dice, a mixture of Forged and single-effect Dice, five Flames, Charge, occupied Items, six starting AP and a 121-digit deficit. Small fixed boards cover exact Last Stand status independently.

In a 390 × 844 diagnostic, 12 manual switches retained all 13 bound Rive instance IDs, 13 physical canvases and two observed WebGL contexts. The script intercepts canvas context creation, so the count is a creation measure for this document. It does not measure GPU memory. No sampled visible Die was empty at roughly 105 ms into the transitions. Stable views additionally check central pixel coverage. The Surfaces fixture reads one, three and six pips from the three different owners of local Die 0. Active AP canvases, contribution ink and final score flights were observed on all three owners.

Initial and final measurements were 1,911 DOM nodes and 643 listeners, with JS heap 29.59 → 30.21 MB after requested collection. The 210 ms manual animation took 249–314 ms from dispatch to observed idle, including sampling and rendering overhead. The 238 frame sample included startup and instrumentation. Median was 16.7 ms, p95 66.7 ms, with 14 long tasks, maximum 548 ms. Both restarts returned to one document and the same node, canvas, WebGL and listener counts. A higher 49.27 MB heap on the second restart motivated a separate settled-heap check.

The separate review-server follow-up measured settled heap at 29.51, 29.26, 48.80, 48.81, 48.80 and 48.79 MB across initial load and five restarts. Each had one document, 1,900 nodes and 641 listeners. The step persisted but did not continue growing. Its allocator or cache origin is unconfirmed. A seven-Die Standard Chance took 14.93 s from selection commit to idle. Over 855 frames the median interval was 16.7 ms and p95 was 16.8 ms. Two long tasks reached a maximum 337 ms. The observed sequence included Die effects, PIPS, MULT, XMULT, finalization, Item expiry and reroll. Desktop Chrome emulation cannot establish thermal, GPU or background-tab reliability on real phones. Validate low-end Android and iOS, especially maximum density, readable signed numbers, transition stutter, gesture conflicts, WebGL context loss and sustained heap after long sessions.

## Verification result

- TypeScript, production client and server passed. Existing Vite chunk-size warning remains. 985 tests in 49 focused files passed. All ten ordinary comparisons and four duel hashes matched the retained Phase 5B.7C.5B logs. Whitespace and read-only repository size checks passed. No added tracked binaries.
- 25 distinct browser checks passed across sequential single-worker runs. The monitored aggregate run stopped after five passes when free physical memory crossed the 8192 MiB guard. Its final system reading was 7820 MiB. Descendants were checked, port 5174 closed and a new 10821 MiB reading allowed smaller batches. The remaining cases passed in nav (3), combo (1), Learned from replay (1), duel (7), quests (5) and old (3). Reproduce the filtered set below in subsets with separate labels when headroom is limited. No comprehensive Playwright or Worker suite was run. Both remain deferred to the next major integration milestone.
- The browser pilot caught a touch overlap on YOU, a stale teaching coordinator after a repository write, and a fixture where a recovering Police opponent needed another human action. These were corrected. Two blank page loads in an intermediate mixed run did not recur in focused reruns. No confirmed cause. A short accelerated roll escaped ordinary assertion polling, so the interruption test synchronizes to the animation frame. No presentation timing was changed.
- Both Standard journeys passed with uninterrupted recording. The two unrecorded comparisons also replayed with Accelerated and Instant and checked serialized configuration and accepted commands byte for byte, plus restored results. No extra human command or repeated historical opening was required. Combined recovery was reloaded during committed ally scoring. Full repository tests cover the underlying settlement and persistence policies within the focused selection. Browser tests sample interruptions, including the introduction, each roll, selection and results. They do not forcibly interrupt every individual particle or Worker callback. The three cinematic teaching tests use Instant and reduced motion to cover actual settlements. The two recordings cover standalone Standard battles.
- Across 2,066 samples the peak monitored process tree was 1,867 MiB private. The largest observed single Chrome renderer was 709 MiB private. Minimum sampled commit headroom was 42,957 MiB. Maximum high TCP ports 344, TIME_WAIT 233. Reused local review server on port 4000, PID 8396, process start epoch 1797773580, private MiB 2860 → 2886 → 3046 and handles 1608 → 1615 → 1616. Only a listening socket for this PID at each snapshot. Continue monitoring Vite growth. The temporary test listener closed. No network or machine settings changed.

## Changed files

- `src/dev/AlliedStage.tsx`, `TeamLab.tsx`, `teamFixtures.ts` and `characters/QuestLab.tsx` bind the playable lab and teaching flight.
- `src/dev/BattlePreview.tsx`, `battlePreview.css`, `battlePresentation.ts`, `battleEnergy.ts`, `battleScoring.tsx`, `BattleFinish.tsx` and `battleClimax.ts` adapt the shared interface.
- `src/game/teamBattle.ts` reports the Flurry preview and remaining temporary AP for presentation.
- `tests/alliedStage.spec.ts`, `alliedMotion.spec.ts` and `alliedTeaching.spec.ts` cover the new interface. `tests/alliedPlay.spec.ts` and `teaching.spec.ts` target the retained technical view with their existing assertions.
- This directory contains README.md, verification.md, dense.cjs and pacing.py. Generated media and telemetry are local only.

## Reproduction on Windows

Run sequentially, observing AGENTS.md. The desktop probe expects the existing review server at localhost port 4000. Playwright owns a watch-free test server on 5174 and closes it on teardown. Use fresh monitoring labels for later runs.

```powershell
$a='artifacts/phase-5b7c5c'
$p='docs/npc-battles/phase-5b7c5c'
$mon='docs/audits/memory-performance/monitor.py'
New-Item -ItemType Directory -Force $a
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING='true'
python $mon cinebefore
python $mon cinebuild cmd.exe /d /c npm run build
$unit=((gc docs/npc-battles/phase-5b7c5b/verification.md |select-string 'python \$mon allyunit').Line.Split('run --maxWorkers=1 ')[-1]).Split(' ');python $mon cineunit node node_modules/vitest/vitest.mjs run --maxWorkers=1 @unit
python $mon cinefinalweb node node_modules/@playwright/test/cli.js test tests/alliedMotion.spec.ts tests/alliedStage.spec.ts tests/alliedTeaching.spec.ts tests/alliedPlay.spec.ts tests/teaching.spec.ts tests/battlePresentation.spec.ts tests/battlePreview.spec.ts tests/battleFinish.spec.ts tests/battleEnergy.spec.ts tests/battleScoring.spec.ts --grep "alliedMotion|alliedStage|alliedTeaching|alliedPlay|teach and restore|character entry|matched NPC turn|both Rive surfaces|Flurry crosses|Knockout fracture|A paid Hand|visible scoring flights|Burn It Down fills" --workers 1 --trace off --output "$a/finalweb"
$env:ALLIED_MOVIES='1';python $mon cinemovies node node_modules/@playwright/test/cli.js test tests/alliedStage.spec.ts --grep "standard" --workers 1 --trace off --output "$a/movies"
Remove-Item Env:ALLIED_MOVIES
python "$p/pacing.py" artifacts/memory-performance/cinemovies.log
python $mon cinedense node "$p/dense.cjs"
python $mon cinerestarts node "$p/dense.cjs" --restarts
foreach($job in @('ordinary','duels')){
$source=if($job -eq 'ordinary'){'docs/npc-battles/phase-5b2/compare.ts'}else{'docs/npc-battles/phase-5b7c5a/duels.ts'}
python $mon "cine${job}pack" node_modules/@esbuild/win32-x64/esbuild.exe $source --bundle --platform=node --outfile="$a/$job.cjs"
python $mon "cine$job" node "$a/$job.cjs"
$logs='artifacts/memory-performance'
$old=Get-Content "$logs/ally$job.log"
$new=Get-Content "$logs/cine$job.log"
Write-Output "$job $($new.Length)"
Compare-Object $old $new -SyncWindow 0
}
python $mon cinesize python scripts/repo-size.py
git diff --check 2>$null
Write-Output $LASTEXITCODE
python $mon cineafter
git status --short --untracked-files=all -- $a $p
Get-NetTCPConnection -LocalPort 4000,5174 -State Listen -ErrorAction SilentlyContinue|Select-Object LocalPort,OwningProcess
```
