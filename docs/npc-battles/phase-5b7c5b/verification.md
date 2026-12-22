# Phase 5B.7C.5B verification

TypeScript and production client/server builds passed. Vite retained its large bundle warning. 985 focused tests in 49 files passed, including scheduling, education, wagers, stalemates, persistence and local Daily replay. Ten focused Playwright tests passed with one worker. An earlier pressure test expected a misencoded middle dot. Correcting the literal and rerunning the full focused set verified the original status and restored progress.

All ten ordinary hashes matched teampost.log and the four controller journeys matched teamduelpost.log from Phase 5A. Compare each retained log with allyordinary.log or allyduels.log using Compare-Object on their lines. Police, Hunter and Wanderer ended by knockout in 9, 13 and 9 commands. Enforcer ended by exhaustion in 10. The repository inventory and git diff --check passed. No new tracked binary.

Across 1,260 monitored workload samples, peak process-tree private memory was 1,529 MiB. Minimum free physical memory was 12,960 MiB and minimum commit headroom 51,264 MiB. Peak high TCP port count was 340 and peak TIME_WAIT 230. The reused Vite process on port 4000 went from 2,781 to 2,846 MiB private and 1,599 to 1,607 handles, with only its listener at both endpoints. Two endpoints cannot establish a sustained leak. The test listener on 5174 was gone after verification. AlliedPlay clears pending handlers and terminates its Worker on unmount. Browser reload tests exercised teardown and reconstruction, without independent browser heap profiling.

### Local recordings

- [Mobile counterattack](../../../artifacts/phase-5b7c5b/verified/alliedPlay-mobile-human-th-597a0-y-before-the-opponent-reply/video.webm)
- [Recovery and journal restoration](../../../artifacts/phase-5b7c5b/verified/alliedPlay-step-the-ally-a-f4d46-and-resume-from-the-journal/video.webm)
- [Graduation and victory](../../../artifacts/phase-5b7c5b/verified/teaching-teach-and-restore-lessonGraduate/video.webm)
- [Defeat and solo retry](../../../artifacts/phase-5b7c5b/verified/teaching-teach-and-restore-lessonPressure/video.webm)
- [Escape and rejoin](../../../artifacts/phase-5b7c5b/verified/teaching-teach-and-restore-lessonRope/video.webm)

## Reproduction

From the repository root on Windows, run each command to completion before the next. Use the existing local server when available. Review the monitor's system and TCP samples between workloads. The npm build includes tsc, Vite and the server bundle.

```powershell
$p='docs/npc-battles/phase-5b7c5b'
$a='artifacts/phase-5b7c5b'
$mon='docs/audits/memory-performance/monitor.py'
New-Item -ItemType Directory -Force $a
python $mon allybefore
python $mon allybuild cmd.exe /d /c npm run build
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING='true';python $mon allyunit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/encounterRoutes src/game/participants src/game/npc src/game/combatProfiles src/game/equipmentGrowth src/game/goals src/game/chapters src/game/chapterContinuation src/game/charge src/game/flame src/game/handFamilyFlames src/game/score src/game/scoring src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle server/daily src/game/team src/game/teaching src/game/relationships
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING='true';$env:RECORD_LESSONS='1';python $mon allyverified node node_modules/@playwright/test/cli.js test tests/team.spec.ts tests/alliedPlay.spec.ts tests/teaching.spec.ts tests/battleLab.spec.ts tests/battlePreview.spec.ts --grep "teach and restore|step the ally|mobile human threat|team inspector|alternates ordinary|lands the two|Flurry crosses|both Rive surfaces" --workers 1 --trace off --output "$a/verified"
python $mon allybalancepack node_modules/@esbuild/win32-x64/esbuild.exe "$p/study.ts" --bundle --platform=node --outfile="$a/study.cjs";python $mon allybalance node "$a/study.cjs" 32
python $mon allyaggregate python "$p/summarize.py" artifacts/memory-performance/allybalance.log
python $mon allyordinarypack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b2/compare.ts --bundle --platform=node --outfile="$a/allyordinary.cjs";python $mon allyordinary node "$a/allyordinary.cjs"
python $mon allyduelspack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b7c5a/duels.ts --bundle --platform=node --outfile="$a/allyduels.cjs";python $mon allyduels node "$a/allyduels.cjs"
python $mon allysize python scripts/repo-size.py
git diff --check
python $mon allyafter
```

## Changed files

- Under `src/game/`, `teamBattle.ts` schedules teams and validates journal entries. `battle.ts` carries the optional personal ally total. `participants.ts` supplies the additional participant preview. `battleStalemate.ts` proves restricted team loops.
- `npcObservation.ts` and `npcController.ts` supply public turn context and tactical evaluation. `battlePersistence.ts`, `runBattle.ts` and `effects.ts` handle reconstruction, settlement, retry and retreat.
- Under `src/dev/`, `AlliedPlay.tsx`, `TeamLab.tsx`, `teamFixtures.ts`, `alliedTrial.ts`, `characters/QuestLab.tsx` and `characters/questFixtures.ts` implement development controls, scenarios and the teaching route.
- `src/game/teamSchedule.test.ts` covers scheduling, tactics, personal accounting, replay and settlement. `src/game/teaching.test.ts` keeps legacy policy checks isolated from playable resolution. `tests/alliedPlay.spec.ts` and `tests/teaching.spec.ts` exercise the actual interface.
- This directory holds README.md, verification.md, study.md, study.ts and summarize.py. Generated logs and browser media stay under ignored artifacts.

## Coverage boundaries

The local replay tests exercise trusted Daily setup, tamper rejection, journal replay, portable state and repository restoration. No live cloud writes or production Daily registration. Comprehensive application Playwright and local Worker suites are deferred to the next integration milestone. The lab covers battle decisions and ordinary scoring controls. Final presentation, full inventory targeting and three-board navigation remain separate work.
