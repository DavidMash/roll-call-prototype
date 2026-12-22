# Verification · local only

* TypeScript, production Vite build and server bundle passed. The large chunk and future native config warnings remain.
* 1,167 tests in 57 files passed in 81.85 seconds with one Vitest worker. Includes Quest, Merchant, Hunter delivery tiers, Hexer, Chapter Inferno, relationship receipts, NPC equipment, ownership, AP, wagers, stalemate, restoration, account synchronization and local Daily verification. Old one-Die and five-slot witness fixtures now use the correct physical counts. The teaching tests exercise real commands with normalization, funded lab snapshots, duplicate acknowledgment rejection, Trial continuation and the shared Free Play resolver.
* Six Playwright checks passed in 49.2 seconds. The editor checks two physical Dice at 320 px. Other checks exercise progression, duplicates and touch checkpoint branching. Teaching at 390 and 1280 px exercises risk, keyboard advancement, reduced motion, IndexedDB reload, loss and graduation with rewards. The raw test captures are under artifacts/phase-5b7c4b/webfinal. The review script uses normal motion and adds reading time.
* The offer and learning snapshots are portable. Mock account synchronization covers knowledge in the NPC payload. Development-only scenarios have no live Daily registration. Existing Daily resolution was tested locally. The simulated Free Play and ally choices require their lab harness, so do not submit them as real Daily traces.
* Full application Playwright and full Worker suites remain deferred to the major integration milestone per resource policy. No live service, physical device, three-way combat, automatic intervention or full Time Machine test was attempted.

## Reproduce in PowerShell

Use fresh labels per invocation and wait for each command. The recording script expects the existing localhost port 4000 Vite server. Automated tests manage a separate temporary watch-free server.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$p='docs/npc-battles/phase-5b7c4b'
$a='artifacts/phase-5b7c4b'
New-Item -ItemType Directory -Force $a
python $m lesson-before
python $m lesson-build cmd.exe /d /c npm run build
python $m lesson-unit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/encounterRoutes src/game/participants src/game/npc src/game/combatProfiles src/game/equipmentGrowth src/game/goals src/game/chapters src/game/chapterContinuation src/game/charge src/game/flame src/game/handFamilyFlames src/game/score src/game/scoring src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle server/daily src/game/relationships src/game/merchant src/game/quests src/game/hunter src/game/caravan src/game/collector src/game/hexer src/game/chapterHexer src/game/chapterInferno src/game/encounterDialogue src/game/rollback src/game/teaching src/game/items.test.ts
$env:RECORD_LESSONS='1'
python $m lesson-web node node_modules/@playwright/test/cli.js test tests/teaching.spec.ts tests/npcProgression.spec.ts tests/relationships.spec.ts tests/combatProfiles.spec.ts --grep "teach and restore|mobile growth|cross-character receipt|mobile opening|Combat profile editor at 320" --workers 1 --trace off --output "$a/webfinal"
python $m lesson-pack node_modules/@esbuild/win32-x64/esbuild.exe "$p/study.ts" --bundle --platform=node --outfile="$a/study.cjs"
python $m lesson-study node "$a/study.cjs"
python $m lesson-record node "$p/record.mjs"
python $m lesson-size python scripts/repo-size.py
git diff --check
python $m lesson-after
```

## Phase file inventory

* src/game/teaching.ts, combatProfiles.ts, npcProgression.ts, quests.ts, effects.ts, config.ts and engine.ts under src/game handle selection, progression, receipt guards, continuation, loss cost and command dispatch.
* src/components/characters/QuestEncounter.tsx renders the compact indicator, terms and learning scene.
* src/dev/characters/QuestLab.tsx, questFixtures.ts and LessonReview.tsx under that directory host the teaching lab. src/dev/NpcProgressionLab.tsx, educationFixtures.ts, relationshipFixtures.ts, BattleLab.tsx, battleFixtures.ts and npcEquipment.ts under src/dev provide education inspection and launch paths.
* src/game/teaching.test.ts, combatProfiles.test.ts, equipmentGrowth.test.ts, hunter.test.ts, src/cloud/cloudSync.test.ts, tests/combatProfiles.spec.ts and tests/teaching.spec.ts cover the changes.
* This folder contains README.md, study.md, study.ts, record.mjs and verification.md. Generated output is ignored. Unrelated working-tree changes were retained.


## Monitoring and review

Across 791 samples including pilot checks, monitored process trees peaked at 1,518 MiB private. Available RAM stayed above 14,984 MiB and commit headroom was at least 54,618 MiB. Peak high local TCP ports were 240, peak TIME_WAIT 118. Existing Vite on localhost port 4000 (PID 8396, start 1797773580) went from 2,548 to 2,704 MiB private and 1,577 to 1,588 handles, one listener at both endpoints. That net increase alone cannot establish sustained growth. No stop threshold was reached. Browser contexts and the temporary test server closed. The original review server remains available.

Git whitespace check and read-only size inventory passed. No new tracked binaries. Optional local recordings under artifacts/phase-5b7c4b/review are lesson.webm (390 × 844, 24.28 s) and lessonGraduate.webm (1120 × 800, 28.76 s). They show the lab controls and simulated outcomes. The separate screenshots in webfinal show the mobile offer and desktop graduation.