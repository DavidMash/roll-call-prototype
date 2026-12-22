# Phase 5B.7A · Human competitive Flames

## Scope and ordering

Reviewed the AP and archetype diagnostics from 5B.4B–D, shared projection and choreography in 5B.5, ownership, settlement, recovery and routing in 5B.6, and the [5B.7B proof](../phase-5b7b/README.md). The ordinary resolver already groups a Play and its descendants. The gaps were the participant command allowlist, the ordinary Goal check, a blanket exclusion of participants from Last Play danger and the lack of a decision boundary in battles.

1. The coordinator derives the human target from the opponent's exact Score plus the End Zone. A finished opponent only requires a tie. During Adrenaline the recovery floor is opponent Score minus the End Zone plus one. The opponent is fixed throughout a Play chain. No NPC receives this context or a Flame.
2. Full of Grace uses the ordinary Hand-start snapshot. Existing Last Play danger or being below the recovery floor qualifies once. Each Free Play gets its own snapshot. Retriggers share the current Hand. Additional AP does not control eligibility.
3. Arming All In is free. Only the next manual Play uses it, once per battle. Ordinary XMULT and Charge resolve before any Quicken adjustment. The package includes genuine descendant contributions, not earlier opening points. All In compares the complete result with the target. Failure debits only that package and its Hand/effect totals. Later opponent recovery cannot reverse success.
4. Double or Nothing keeps the existing three-Hand ranking, tie order, scaling and structural restrictions. Suppress on reaching the target, All In or redemption. A Pelt decision has priority. An unanswered offer then blocks AP transfer and settlement. Keep Score dismisses that offer. Accept debits the package and reopens the row under ordinary restrictions. Both choices cost zero AP. Only a matching manual replay redeems the accepted factor. Other Hands, a refresh, Free Plays and the opponent's turn do not redeem it. A replay costs normal AP. An armed All In can coincide with redemption.
5. Before acceptance, compare the exact surviving lead, AP after Flurry and legal actions on a disposable accepted board, including recovery Items. Warn for renewed Last Stand danger. Refuse immediate Knockout or exhaustion behind. A chance to act does not promise a successful recovery.
6. Keep non-Score consequences. Flurry checks the final manual contribution before removal. Hot Iron still checks taking the lead at the individual award, even if later surrendered. Consumption, appreciation, Temper, Charge, rerolls and effects stand. Battle consequences use the settled score. The ordinary history removal records exclude surrendered packages from Inferno evidence. Failed and additional battles retain their existing exclusion. For Quickened Right Hands the history now records an optional level so a Flame's counterfactual baseline receives the same integer shift and positive minimum as the actual award.

The existing Flame strip and Hand preview supply the factors. The battle header previews retained points, with a conservative uncertainty label when other effects, Items or Flames can complicate the calculation. This can label deterministic combinations uncertain. No hidden roll is sampled. The PLAY number still shows the Hand before wager removal. The rollback event drives a reverse meter transfer and a signed debit without a second score burst. Instant and reduced motion can snap to the result. The offer appears after playback, with no additional confirmation.

## Compatibility

Revision 17. No migration or new save version. Replay derives pressure and rebuilds the offer from the existing command journal. The compact position check additionally covers the wager state and Charge for participating loadouts. Old unfinished development battles with these previously unsupported Flames can diverge and require a fresh fixture. The optional history field is absent for ordinary scoring. No scheduling or reward tables changed.

The stalemate certificate already rejects owned Flames, armed bets, pending decisions and redeemable wagers. No rule was relaxed. Even an exhausted one-use Flame on an otherwise renewable board may keep a loop unclassified. Live tests escape the alternating cycle separately with each Flame and retain the existing no-Flame certificates and extended counterattack test.

## Review on the local Vite server

Use a fresh tab to reset a saved preview. Select Sixes except where indicated. All examples use full investment.

* [Grace](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=grace&steps=chance) recovers 30 points from the boundary.
* [All In success](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=allin&humanAP=2) and [one short](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=allin&humanAP=2&zone=73) show the same 72-point Hand. Arm before PLAY.
* [Uncertain Chance](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=uncertain&humanAP=2) starts with 5 points. Arm and play Chance. A 144-point preview and one Jumping Bean point reach 150.
* [All In counterattack](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=lastbet&zone=36&rivalScore=30&steps=chance) needs exactly 72.
* [Double or Nothing](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=wager) holds a zero-AP decision. [Renewed danger](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=danger&steps=chance) lets you surrender recovery and replay Sixes. [Final AP](http://127.0.0.1:4000/battle-preview?clean&preset=Alternating&build=basic&finish=danger&rivalScore=100&steps=chance,sixes) requires keeping Sixes then playing Ones to see disabled acceptance.
* Run-backed fixtures use [battle integration](http://127.0.0.1:4000/battle-integration?case=doubleOrNothing) with case allIn, allInMiss, fullOfGrace or doubleOrNothing.

## Bounded comparison

[study.ts](study.ts) runs 192 short deterministic opening sequences. Alternating preset, fixed Six and One, fixed rival Six, no rerolls, no controller planning. These are boundary samples, not expected live frequencies. For recovery the deficit exceeds a 100-point End Zone by 0 through 31 points. In the other arms the End Zone ranges from 12 to 105 in steps of three. Last Stand starts exactly at the boundary.

| Measurement | Result |
|---|---|
| First Sixes recovers | 6/32 ordinary, 30/32 with Grace |
| All In from level scores | 21/32 succeed, 11 fail |
| All In counterattacks | 9/32 succeed, 23 fail |
| Double or Nothing with 1 AP | 32/32 redeem after a rival Six, 13 threaten Last Stand |
| Double or Nothing with 2 AP | 32/32 redeem immediately, 15 threaten Last Stand |

The policy always accepts and replays guaranteed Sixes. It measures opportunity cost, not how often random faces allow redemption. Extra AP avoids the rival's six points. No repeat redemption or duplicate payout was observed. Renewable scorecards can still earn repeated Temper and lead-trigger rewards can outlive a failed wager. Monitor those interactions in human playtests. No balance changes.

## Changed files

* Engine and evidence under src/game — battle.ts, battleAvailability.ts, battlePersistence.ts, battleUpgrades.ts, bosses.ts, effects.ts, engine.ts, engulfment.ts, participantScope.ts, participants.ts, runHistoryV2.ts, types.ts and effectDescriptions.ts.
* Presentation and fixtures — src/components/HandList.tsx and src/dev/{BattleLab.tsx, BattlePreview.tsx, battleFixtures.ts, battleScoring.tsx, integratedFixtures.ts}.
* Tests — src/game/{battleFlames.test.ts, battlePersistence.test.ts} and tests/battleFlames.spec.ts. This report, study.ts and the 5B.7B compatibility note accompany them.

## Verification commands

Run sequentially from the repository root in PowerShell. The browser harness owns its watch-free server on 5174 and closes it after the run. Preserve the existing review server on 4000.

```powershell
$d='artifacts/memory-performance'
$mon='docs/audits/memory-performance/monitor.py'
python $mon a7release cmd.exe /d /c npm run build
python $mon a7regression node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/participants src/game/npcController src/game/combatProfiles src/game/encounterRoutes src/game/chargeFamily src/game/flame src/game/handFamilyFlames src/game/scoring src/game/scorecardCycle src/game/persistence src/game/runRepository src/game/runHistoryV2 src/dev/battle src/game/engulfment src/game/inferno src/game/playPreview src/components/FlamePass2Ui src/game/participant src/game/multiChapter
$env:RECORD_BATTLE_FLAMES='1'
python $mon a7captures node node_modules/@playwright/test/cli.js test tests/battleFlames.spec.ts --workers 1 --trace off --output artifacts/phase-5b7a/clips
Remove-Item Env:RECORD_BATTLE_FLAMES
python $mon a7related node node_modules/@playwright/test/cli.js test tests/flamePass3B.spec.ts tests/battleScoring.spec.ts tests/battleEnergy.spec.ts tests/battleFinish.spec.ts -g "Double or Nothing|scorecard wager|All In|Burn It Down|Curtain Calls|paid Hand spends|zero loop|visible scoring flights" --workers 1 --trace off --output "$d/a7related"
node -e "require('esbuild').buildSync({entryPoints:['docs/npc-battles/phase-5b7a/study.ts'],bundle:true,platform:'node',format:'esm',outfile:'artifacts/memory-performance/a7study.mjs'})"
python $mon a7study node "$d/a7study.mjs";Get-Content "$d/a7study.log" -Tail 12
git diff --check
python scripts/repo-size.py
```

### Local recordings

Optional ignored files under `artifacts/phase-5b7a/clips/`. The three All In examples show a hit, a miss and the final extra point.

* [Grace](../../../artifacts/phase-5b7a/clips/battleFlames-Desktop-Grace-scores-through-Last-Stand/video.webm)
* [All In hit](../../../artifacts/phase-5b7a/clips/battleFlames-Mobile-wagers-All-In-allin-72/video.webm)
* [All In miss](../../../artifacts/phase-5b7a/clips/battleFlames-Mobile-wagers-All-In-allin-73/video.webm)
* [Jumping Bean](../../../artifacts/phase-5b7a/clips/battleFlames-Mobile-wagers-All-In-uncertain-150/video.webm)
* [Counterattack](../../../artifacts/phase-5b7a/clips/battleFlames-Touch-a-Last--f542e-attack-meets-All-In-exactly/video.webm)
* [Renewed danger and redemption](../../../artifacts/phase-5b7a/clips/battleFlames-Recovery-Doub-6b658-s-and-redeems-in-Last-Stand/video.webm)
* [Disabled acceptance](../../../artifacts/phase-5b7a/clips/battleFlames-Recovery-a-wa-116ec-ly-recovery-on-the-final-AP/video.webm)
* [Keyboard restoration](../../../artifacts/phase-5b7a/clips/battleFlames-restores-pend-e1c34-and-keeps-Score-by-keyboard/video.webm)

### Results

* TypeScript, client and server passed. Vite emitted a chunk size advisory. The focused Vitest run passed 767 tests across 39 files, including 19 dedicated competitive Flame tests, existing stalemate and extended counterattack tests, local storage, portable cross-repository restore, duplicate commands, settlement and the Worker Daily fixture verifier. Cloud compatibility was checked locally, with no live account access.
* All eight new Playwright cases and eleven related browser regressions passed with one Chrome worker. Viewports included 320×568, 360×800, 390×844, 430×932 and 1280×800. Includes touch emulation, keyboard reload, reduced motion, AP and Charge flights, ordinary and both participant scoring, Free Plays, original wagers and stalemate defeat. Full application Playwright and Worker suites are deferred to the next integration milestone under the memory policy.
* Fixture investigation distinguished opening points from wager points. A fixed Jumping Bean spent its uses at opening. The final seeded example has a genuine deciding Free Play. Its exhausted human board correctly passes to the opponent despite spare AP. Portable settlement tests use a finite rival so they exercise completion within the replay budget.
* Monitored private-memory peaks in MiB were 737 for build, 751 for final Vitest, 1212 for recordings, 1336 for related browser tests and 110 for the study. Highest across all development runs was 1553. System samples had at least 16427 MiB available RAM and 57644 MiB commit headroom. Maximum distinct high TCP ports 264, TIME_WAIT 151 and CLOSE_WAIT 14. No safety threshold crossed. Monitored descendants exited and port 5174 closed.
* Pre-existing review Vite PID 8396 on 4000 (start 08:33 local) rose from 1911 to 2068 MiB private and 1521 to 1528 handles. PID 45000 on 4008 (08:38:52) stayed at 202 MiB and 264 handles. Both had only their listening socket in both endpoint samples. Two readings do not establish a sustained leak. Continue tracking PID and start time at the next milestone.
* Git whitespace and repository inventory checks passed. Media and runner output are ignored. No new tracked binaries.
