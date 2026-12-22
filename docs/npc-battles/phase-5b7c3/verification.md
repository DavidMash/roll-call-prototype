# Verification and reproduction

Run these from the checkout in PowerShell. Give subsequent runs fresh monitor labels. Each invocation finishes before the next starts. Monitor logs live in the ignored artifacts/memory-performance directory.

```powershell
$p='docs/npc-battles/phase-5b7c3'
$a='artifacts/phase-5b7c3'
$mon='docs/audits/memory-performance/monitor.py'
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING='true'
New-Item -ItemType Directory -Force $a | Out-Null
python $mon c3before
python $mon c3bundle node_modules/@esbuild/win32-x64/esbuild.exe "$p/study.ts" --bundle --platform=node --outfile="$a/study.cjs"
python $mon c3pilot node "$a/study.cjs" pilot
python $mon c3pairs node "$a/study.cjs"
python $mon c3opening node "$a/study.cjs" opening
python $mon c3stats3 python "$p/summary.py"
python $mon c3statsOpen3 python "$p/summary.py" opening
python $mon c3ordinary node "$p/ordinary.mjs"
python $mon c3finalunit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/encounterRoutes src/game/participants src/game/npc src/game/combatProfiles src/game/equipmentGrowth src/game/goals src/game/chapters src/game/chapterContinuation src/game/charge src/game/flame src/game/handFamilyFlames src/game/score src/game/scoring src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle server/daily
python $mon c3build cmd.exe /d /c npm run build
python $mon c3playback node node_modules/@playwright/test/cli.js test tests/battleTerms.spec.ts tests/battlePresentation.spec.ts tests/battleRecovery.spec.ts tests/npcProgression.spec.ts -g "initiative after|restore Police|scoped sequential|resume committed hunterAP|resume committed formation|run-backed Hunter|matched NPC turn|NPC playback restores" --workers 1 --trace off --output "$a/finalbrowser"
$env:RECORD_OPENINGS='1'
python $mon c3record node node_modules/@playwright/test/cli.js test tests/battleTerms.spec.ts --workers 1 --trace off --output "$a/openings" -g 'initiative after'
Remove-Item Env:RECORD_OPENINGS
python $mon c3size python scripts/repo-size.py
git diff --check
python $mon c3after
```

The summary logs reproduce matrix.md and opening.md. The videos are under openings/battleTerms-*-initiative-after-both-rolls/video.webm. The ordinary comparison builds two isolated bundles with the previous inline lookup and the extracted lookup against the same local gameplay code. It reads the old function fragment from d2a29f0 without changing the working tree.

## File inventory

- src/game/goals.ts and effects.ts share scheduled Goal calculation.
- src/game/battleTerms.ts, encounterRoutes.ts, runBattle.ts and battlePersistence.ts resolve, capture and restore origin and initiative.
- src/dev/campaign.ts, battleRecovery.ts and worker/battleVerification.ts share local scenario selection. Only the fixture verifier changed in the Worker.
- src/dev/BattleIntegration.tsx, BattleLab.tsx and kingdoms/KingdomLab.tsx expose diagnostics, first-actor copy and the existing opening cursor.
- src/game/battleTerms.test.ts and tests/battleTerms.spec.ts exercise policy, ownership, serialization, replay, retries and both visible openings.
- This directory contains the README, findings, verification notes, two result tables and the study.ts, summary.py and ordinary.mjs reproduction scripts.

## Checks

904 tests passed across 45 files with one worker. The suite exercises battle outcomes, AP, upgrades, Flames, wagers, stalemates, projections, equipment and progression, route continuations, local cloud doubles, portable restoration and the Daily verifier. Ten ordinary comparisons agreed including four journeys through two Chapter transitions, Forged openings, Items, retriggers, Free Plays, retreat and Time Machine. No production services were used.

An initial local Daily replay picked up a new campaign using the old intercept name. The new route is now routeIntercept. A regression checks uniqueness across the three fixture catalogs. Playwright also exposed an invalid UTF-8 separator in the new inspector. It interrupted Vite dependency discovery and caused a reload before the first greeting. The source was corrected without changing the existing assertion.

The full application browser and full Worker suites are deferred to the major integration milestone under the repository resource policy.

The corrected focused Playwright run passed 13/13 in 111 seconds with a single Chrome worker. It includes Standard openings at 390 and 1280 px, keyboard and touch, five 320 px interruptions, committed formation and partial Hunter AP recovery, and matched Standard, Accelerated, Instant, reduced and skipped playback. Separate Standard recordings passed both opening checks. The recorded entry screens precede the inspector encoding fix. Gameplay and turn order are unchanged. TypeScript and production client and server builds passed with the existing Vite large-chunk warning. Git whitespace and the read-only repository inventory passed. No binary is proposed for tracking.

Across 1,365 monitor samples, peak workload private memory was 1,586.86 MiB. Final Chrome peaked at 1,493 MiB, focused Vitest 801 MiB and build 786 MiB. The main and opening simulations took 62.8 and 10.8 seconds at 218 and 206 MiB. Minimum available memory was 16,560 MiB, minimum commit headroom 56,666 MiB, maximum high TCP ports 276 and TIME_WAIT 201. No guard fired. Port 5174 closed. The pre-existing Vite process on localhost port 4000 (PID 8396, start epoch 1797773580) retained one listener and grew from 2,237.40 to 2,483.38 MiB private and from 1,554 to 1,567 handles. Two endpoints cannot establish a sustained leak. Continue sampling on future work.
