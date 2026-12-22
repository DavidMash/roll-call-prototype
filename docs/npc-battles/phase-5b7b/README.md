# Phase 5B.7B · Confirmed competitive stalemates

A confirmed stalemate ends in **player defeat**, even if the player leads a board that can never finish. Ordinary exhaustion, including exact ties in the player's favor, retains priority. Development-only battle paths, revision 17. No encounter generation, reward, scoring, AP, controller, save schema or ordinary gameplay changes.

## Context and review

* [AP diagnostics](../phase-5b4b/README.md) established the zero-scoring Hollow farm and alternating six-point counterattacks. [The formation study](../phase-5b4c/README.md) describes Tank deployment and the effect of Bootleg on subset choice. [Exhaustion](../phase-5b5a/README.md) already closes the opposite case when the opponent is finished and the player has at least tied.
* Reviewed [settlement](../phase-5b6a/README.md), [recovery](../phase-5b6b/README.md) and [routing](../phase-5b6c/README.md). The subsequent [competitive Flame integration](../phase-5b7a/README.md) exercises live All In, Double or Nothing and Full of Grace on the alternating board. Each can escape it. An unanswered wager holds the turn before the proof runs. The existing Flame and wager exclusions remain conservative even after a one-use Flame is spent.
* [Zero-loop outcome](http://127.0.0.1:4000/battle-preview?clean&finish=stalemate&speed=Instant) — play Chance. [Alternating](http://127.0.0.1:4000/battle-lab?preset=Alternating) — play the available Sixes and Chance on each board. [Run-backed Trial](http://127.0.0.1:4000/battle-integration?case=stalemate&speed=Instant) — enter and exhaust the player's available Hands. Use manual or Step NPC control for renewable diagnostics where the existing lab pauses automation. Automation pauses do not settle games.

## Proof at the turn boundary

The coordinator reuses its participant availability check, which already accounts for legal play, compulsory decisions, rerolls and optional recovery. A successful command first resolves every effect and AP refund. Only at a genuine turn end, after Last Stand failure, comparison and ordinary exhaustion checks, can the proof close the battle. No clock, repetition count, reward count, automation guard, exception or simulation budget enters the decision.

The whitelist accepts only a pure lone Hollow with Chance, one plain or Basic Die with every face a Six and a card drawn from Sixes and Chance, or five pure deployed Tanks of matching face and level with only Three/Four/Five of a Kind rows. Hollow suppresses natural PIPS on every face. Fixed Sixes cannot reroll into another rank. Deployment holds the Tank faces and every qualifying subset for a given row scores alike. These Dice cannot spend Temper during battle. Training is reflected in observed exact contributions. A partial initial card cannot certify unplayed rows.

A certificate requires a completed natural refresh with one genuine manual score per observed action, no other Hand contributions, and the same supported class before and after. The detector excludes available rerolls, Items, Flames, stored or armed Charge, live wagers, incomplete packages, encounter modifiers, PREY, other effects and synthetic AP grants. For bilateral proofs it also excludes asymmetric AP, Quicken and Flurry. A finished board has no remaining action. Controller choices cannot escape the certified set, regardless of strategy or seed.

| Classification | Sufficient condition |
|---|---|
| zero-loop | The other board finished, and the sole remaining pure Hollow Chance card refreshed at zero. No scoring choice remains. |
| matched-turns | All rows on both boards yield the same exact score. With equal normal turn output T, incoming signed deficit D and End Zone Z, both D and T − D lie strictly between −Z and Z. Two turns repeat the differential. |
| counterattack-cycle | Same constant output. D ≥ Z and 2T − D ≥ Z. Every doubled reply recovers and forces the reverse Last Stand. Two replies restore D. |
| locked-formations | Both matching-size Tank cards just refreshed, equal full-card sum S, one AP each. Require absolute differential + S strictly below Z. After any future paired turns completed cycles cancel. Even with one extra Hand, nonnegative partial sums differ by at most S, including across a refresh. No ordering can reach either zone. |

The last bound is deliberately conservative. A boundary equality, unequal Tank levels, Bootleg chains, nonconstant card order near a threat, random future scoring, repeated zeroes with an Item, or long strings of counterattacks alone cannot justify defeat. Some genuinely endless unsupported battles can therefore remain open. No general graph search or new gameplay limits.

The added pass is linear in current command events and equipped faces. At most three per-row bigint contributions per side, two refresh counters and constant-size summaries survive. No copied board, RNG call, preview search or historical scan is needed. Arithmetic scales with score digits. Restoring accepted commands reconstructs the evidence. Existing journals remain authoritative. Old unreleased diagnostic recordings continuing past a newly terminal command may no longer replay.

## Settlement and coverage

The ordinary defeat path closes participants once and uses settleRunBattle and the existing acknowledgment boundary. The receipt includes opponent, encounter and attempt IDs, turn, scores, outcome, Life changes and destination. The new optional result field holds classification, explanation, accepted action count, per-side completed-card refresh counts and signed bigint differential. Run History displays these fields. The outcome card shows STALEMATE above DEFEAT, never a misleading margin, tie win or Knockout. No new award or action.

Regressions cover protected and terminal losses, mandatory retry and attempt two, one-time consumption, interception return, high-risk Caravan failure, duplicate commands and settlement, local save, portable repository round trips, restored acknowledgment and pinned local Daily replay. The former unending Hollow test now preserves its twelve-refresh reward assertion inside a 13-AP turn and checks defeat on resolution. The original eight-reply chain retains an Escape Rope and uses it. A separate 33-reply chain resolves by reroll expenditure and normal Knockout. Tests also exercise Charge recovery, temporary zeroes followed by Cherry Bomb, asymmetric rates, exact thresholds and alternative Tank subsets.

## Bounded study

[study.ts](study.ts) uses actual authored Wanderer, Police, Hunter and Enforcer equipment, levels 1 and 10, and all eight existing human builds. Same seed per opponent and level across builds, human first at zone 100 and opponent first at 5,000 respectively. Tier 2 Hunter planning stands in for human decisions, Rogue receives Quicken III and Flurry. Synthetic diagnostic comparison only. A 96-command probe budget records unresolved cases without changing the engine. JSON lines stay local.

All 64 finished. 38 Knockouts, 15 exhaustions, 11 comparisons, zero stalemates and zero unresolved. Mean 13 commands, maximum 27. No unexpected positive to investigate. Restricted fixtures separately confirmed all four classifications. The sample does not establish that every unsupported renewable build will terminate.

## Verification and resources

20 December 2026. Sequential monitored workloads, one concurrent worker. 683 focused tests in 32 files passed (861 MiB peak private), including 22 dedicated cases. Both focused Playwright files passed (19 tests, 1,578 MiB). Typecheck and production client and server builds passed (717 MiB). Final study used 225 MiB. Full application Playwright and Worker suites deferred to the next major integration milestone per AGENTS.md. Daily fixture verification ran locally in Vitest. No live cloud traffic or deployment.

Vite PID 8396 measured 1,843 → 1,896 → 1,896 MiB private and 1,512 → 1,520 → 1,520 handles. PID 45000 stayed at 202 MiB and 264 handles. Both retained one listener each. Focused browser high local port count peaked at 267 and TIME_WAIT at 177. Minimum available RAM during that run was 16,940 MiB. No safety threshold reached or sampled workload descendants remaining. Existing review servers left alone. The browser harness owns its temporary watch-free server.

From the checkout in PowerShell, use new labels when retaining previous samples.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING='true'
python $m b7focused node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/participants src/game/npcController src/game/combatProfiles src/game/encounterRoutes src/game/chargeFamily src/game/flame src/game/handFamilyFlames src/game/scoring src/game/scorecardCycle src/game/persistence src/game/runRepository src/game/runHistoryV2 src/dev/battle
python $m b7browser node node_modules/@playwright/test/cli.js test tests/battleFinish.spec.ts tests/battleRecovery.spec.ts --workers 1 --trace off --output artifacts/memory-performance/b7browser
python $m b7build cmd.exe /d /c npm run build
node -e "require('esbuild').buildSync({entryPoints:['docs/npc-battles/phase-5b7b/study.ts'],bundle:true,platform:'node',format:'esm',outfile:'artifacts/memory-performance/b7study.mjs'})"
python $m b7study node artifacts/memory-performance/b7study.mjs
```

## Changed files

* Engine and history under src/game — battle.ts, battleStalemate.ts, runHistoryV2Renderer.ts.
* Development under src/dev — BattleFinish.tsx, BattlePreview.tsx, battleClimax.ts, battleFixtures.ts, integratedFixtures.ts.
* Tests under src/game — battleStalemate.test.ts, battlePersistence.test.ts, battlePressure.test.ts, npcController.test.ts. Browser coverage in tests/battleFinish.spec.ts.
* This report and study.ts. Pre-existing resource audit changes remain separate.
