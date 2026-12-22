# Phase 5B.7C.5D · Automatic ally intervention

The trusted encounter factory opts in through `interventionLaunch` before `openEncounter`. Production scheduling and Quest registration remain disabled. Revision 17 and existing saves remain compatible. Absent optional fields mean no recorded use. Existing flights and mandatory retries bypass new selection.

## Rules and ownership

- `teaching.ts` holds the rates. At Favor 0 or below, +1, +2 and +3 the Wanderer has 0/10/25/40% and the Hunter 0/0/10/20%. Graduation overrides the Wanderer to 60%. Exactly one Heart doubles each weight up to 100%. No odds appear in gameplay.
- `intervention.ts` checks hostility, solo restrictions, opponent identity, explicit organization owner and Chapter usage. Friendly and challenge routes exclude volunteers. A reserved teacher cannot volunteer. A guaranteed Trial selects him before any draw. An incompatible guaranteed Trial definition fails before battle creation.
- Each roll uses the run seed, stable opportunity from `runBattle.ts`, and a distinct address per character or weighted choice. The attempt number, cosmetic state and gameplay RNG streams are independent. At 100% a graduate always volunteers. If both volunteer, both still enter the approved weighted choice, so help is guaranteed but the Hunter can win the slot.
- The offer freezes the eligible weights, volunteers, winner and source. Successful entry publishes only the winner's opportunity key in `npcProgression.volunteered`. Both the parked run and working board own that change. A new Chapter starts empty and the existing detached opening checkpoint predates the use. One-time encounters spend the opportunity at entry.
- `battlePersistence.ts` reconstructs the saved team and checks usage. Settlement copies the decision to the receipt. Mandatory retries retain the original voluntary team, controller and equipment even after defeat or Rope. Solo stays solo. A teaching defeat pays the existing protected two-Heart total, retains education and locks the retry to solo. Rope keeps the teacher. Voluntary defeats use ordinary costs. Victory follows existing Quest and Chapter settlement.

## Local review

Use the existing localhost server on port 4000 or run `npm run dev -- --port 4000`. The Team Lab uses a separate session save per case. Reload resumes play. For outstanding Trials, Continue shortcuts Camp to the preserved retry. The Quest Lab exercises the full Camp and reward journey.

- [Both volunteer, Hunter selected, opponent first](http://localhost:4000/team-lab?intervention=both) · [Final Heart graduate against Hunter](http://localhost:4000/team-lab?intervention=graduate) · [Wanderer and Escape Rope](http://localhost:4000/team-lab?intervention=rope)
- [Police interception](http://localhost:4000/team-lab?intervention=police) · [Debt collection](http://localhost:4000/team-lab?intervention=debt) · [Hunter ambush](http://localhost:4000/team-lab?intervention=ambush)
- [Teaching and solo retry](http://localhost:4000/quest-lab?lesson=lessonPressure) · [Teaching and Rope](http://localhost:4000/quest-lab?lesson=lessonRope) · [Graduation and reward](http://localhost:4000/quest-lab?lesson=lessonGraduate)

## Verification

291 distinct engine tests passed across 13 files (290 in the combined run, then 11 intervention tests with one additional portable import case). Five Chrome journeys passed. Local Daily reconstruction covered three hostile entries. All ten ordinary hashes matched the Phase 5B.7C.5C presentation baseline (`cineordinary.log`). Typecheck and client/server production builds passed with Vite's large chunk warning. Whitespace and size inventory passed, no duplicate binaries or new tracked media. Full application Playwright and Worker suites remain deferred to the major integration milestone.

With seed `volunteer`, opportunities 0–4999, three Hearts, both at +3 and Police opposing, observed volunteer rates were 38.84% and 21.28% (expected 40% and 20%). Both volunteered 8.10% (expected 8%). Weighted selections were 35.88% Wanderer and 16.14% Hunter (expected 37.33% and 14.67%). All deviations were within the preset 2.5 percentage point tolerance.

Peak monitored private memory was 1,487 MiB, minimum free RAM 9,607 MiB and minimum commit headroom 46,880 MiB. Peak high local ports 259, TIME_WAIT 135. Reused Vite PID 8396 on port 4000, start 1797773580, measured 3046 → 3232 → 3060 MiB private and 1617 → 1622 → 1622 handles with only the listener at sampling. No safeguard stop. Generated evidence stays in ignored artifacts.

Run sequentially in PowerShell with fresh monitor labels.

```powershell
$m='docs/audits/memory-performance/monitor.py'
python $m joinbuild cmd.exe /d /c npm run build
python $m joinengine node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/intervention.test.ts src/game/teamSchedule.test.ts --silent=false src/game/teamBattle.test.ts src/game/battlePersistence.test.ts src/game/runBattle.test.ts src/game/battleTerms.test.ts src/game/encounterRoutes.test.ts src/game/teaching.test.ts src/game/npcProgression.test.ts src/game/relationships.test.ts src/game/battleStalemate.test.ts src/game/battleFlames.test.ts src/game/persistence.test.ts
python $m joinbrowser node node_modules/@playwright/test/cli.js test tests/intervention.spec.ts tests/alliedTeaching.spec.ts --workers 1 --trace off --output "artifacts/phase-5b7c5d/browser"
python $m joinordinarypack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b2/compare.ts --bundle --platform=node --outfile=artifacts/phase-5b7c5d/ordinary.cjs
python $m joinordinary node artifacts/phase-5b7c5d/ordinary.cjs
python $m joinsize python scripts/repo-size.py
git diff --check
```

## Remaining registration

1. Register actual competitive Guardian and hostile Chapter routes with identity, initiative, hostility, solo and organization metadata. Supply the authored loadout factory to the shared launch path in both the client and trusted Daily scenario.
2. Route the returned flight through the existing duel or allied stage and Camp/settlement continuation. Keep retries on the saved offer and team.
3. Once competitive Trials are available, register `teacher` under `pilgrim` in the matching Chapter 2+ Quest registry and replay ruleset. Use the real Guardian in place of the Police placeholder and run the integration milestone suites before release.

Files touched under `src/game` include intervention and its tests, teaching, npcProgression, runBattle, teamBattle, battlePersistence and teamSchedule tests. Development changes cover alliedTrial, teamFixtures, integratedFixtures, interventionFixtures, InterventionReview, TeamLab, AlliedStage and BattleFinish. Browser coverage lives in `tests/intervention.spec.ts`.
