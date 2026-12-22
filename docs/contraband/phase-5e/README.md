# Phase 5E · Special Delivery

Fresh development Free Play uses revision 21. Registration changes the seeded opening pool and adds committed interception decisions, so older journals keep their original revision. No save schema bump or production campaign change. The historical mandatory inspection fixture has no shipment and remains mandatory.

## Playtest

With the development server on port 4000, [dispatch-147](http://localhost:4000/?seed=dispatch-147&speed=instant) reaches the Cartel at Chapter 5 under the decisions in `src/game/cartelJourney.test.ts`. That test plays four Guardians from a fresh run, declines earlier requests, trains seven Right Hands and frees two slots at the fourth final Camp. Other decisions may change the journey.

The isolated review page stages Chapter 5. Use Restore snapshot to round-trip the current decision. Reloading the lab starts its fixture again. Normal Free Play uses the run repository.

- [Two](http://localhost:4000/contraband?size=2), [three](http://localhost:4000/contraband?size=3) or [four](http://localhost:4000/contraband?size=4) Dice. Accept or decline. [Rewind from Camp](http://localhost:4000/contraband?scene=rewind).
- [Forged Roster and protected Storage](http://localhost:4000/contraband?scene=police) supports Run success, surrender, attack, defeat and Escape Rope. [Failed Run](http://localhost:4000/contraband?scene=failed), [Tax only](http://localhost:4000/contraband?scene=tax), [Police win for player](http://localhost:4000/contraband?scene=win), [Hunter intervention](http://localhost:4000/contraband?scene=ally).
- [Handover](http://localhost:4000/contraband?scene=delivery) after staged Guardian victory. Deselect one Die for partial payment or refuse for retaliation. [Surplus with 90 appreciation](http://localhost:4000/contraband?scene=extra).
- [Enforcer](http://localhost:4000/contraband?scene=debt) or [keep withheld goods by winning](http://localhost:4000/contraband?scene=debtWin). Both win fixtures use oversized player Bonus Dice solely for outcome review. Add `&instant` to speed combat.

## Rules and transactions

`src/game/cartel.ts` owns the provisional configuration. One rare optional offer from Chapter 5 uses the normal opening opportunity. Declining costs one Cartel Favor. Acceptance uses Caravan capacity checks and explicit make-room sales. The shipment freezes requirements by type. Level I Black Market, Bootleg and Kingpin have equal weights with replacement. Size weights for 2/3/4 are 50/35/15, 15/45/40 at +2 or higher and 100/0/0 at −2 or lower.

The reviewed handover removes selected whole Dice from either location. Permanent levels from clones and Forges count by type. Temporary copies, unrelated effects and appreciation pay nothing. Complete delivery pays twice permanent Contraband component value, partial pays once. At 5 Gold per level a two-Die order pays 20 versus 10 component sale value, three delivered levels pay 30 if complete, one missing its counterpart pays 5. A prized Black Market Die can still sell for more. Success grants the normal high-risk allowance (two picks, three when favored), +1 Cartel and one quarter of future Enforcer Growth, once. Surplus only increases Gold.

Incomplete delivery costs one Cartel Favor, explicit refusal costs three. Only an accepted, failed contract ending at −2 or worse parks the post-Guardian continuation. The Enforcer opens at the Chapter Trial goal without its restriction. Defeat costs one protected Heart and removes remaining Contraband including Storage. Victory or Rope retains it. All three retire the debt without new rewards. This first version treats all remaining permanent Contraband as withheld, including surplus.

`src/game/patrol.ts` commits one addressed check before each ordinary Round (1, 2, 4, 5). Each active permanent component adds 10 + 10 × level percentage points. Active Tax Evasion adds 25. With a source, subtract five points per Police Favor then clamp to 0–100. Storage is exempt. Police use the incoming marker and unmodified Round goal. Run succeeds 75% of the time (Police −1), otherwise Police open. Attack opens for the player. Victory settles the Round and suppresses patrols for the Chapter (Police −2). Rope returns to Camp with the Round still owed. Defeat costs one protected Heart and resumes that Round if alive, preserving the obligation.

Surrender and Police defeat both deactivate Tax Evasion and seize entire affected Roster Dice without compensation. The existing removal helper promotes a spare or supplies a Basic if needed. Only surrender ends the contract without debt, grants Police +1 and applies Cartel −3 if goods or a contract were involved. Tax alone has no Cartel consequence.

Quest epochs, route tokens, Chapter patrol checks, physical selections and battle receipts travel with existing save and journal state. Time Machine restores the opening opportunity and removes abandoned consequences. No geography or additional map nodes are generated.


## Bounded checks

The paired sample uses `route-0` through `route-999` for each row. For convenience each organization's Favor was set to the same value independently. The detection sample uses one active level I component, then accounts for the loss of Police Favor on successful escape.

| Favor | Shipments of 2 / 3 / 4 | Detected | Evaded | Detected again next Round after evasion |
|---|---|---:|---:|---:|
| −2 | 1000 / 0 / 0 | 303 | 242 | 86 |
| 0 | 501 / 328 / 171 | 209 | 166 | 48 |
| +2 | 149 / 442 / 409 | 102 | 89 | 19 |

Neutral shipments contained 861 Kingpin, 917 Black Market and 892 Bootleg components. Storage alone gave zero risk. A retained level V at Police +3 returned to 45% after Chapter suppression expired. Surplus of one type could not cover a missing Kingpin. A partial handover from −1 triggered debt, while one from neutral did not.

The bounded Chance-first review player lost 128–156 against Police in 22 turns and 75–4,328 against the Enforcer in 24. The latter was a score comparison below the 100,000 End Zone. Hunter assistance won the Police fixture in 27 turns. The amplified test loadouts won in two and nine turns respectively. These are branch checks, not win-rate estimates. Watch the cost of losing an entire Forge and the incentive to store goods until delivery.

## Verification and handoff

Run from the checkout in PowerShell with unique monitor labels and one workload at a time.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m eBuild cmd.exe /d /c npm run build
python $m eFinalSuite node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/cartel.test.ts src/game/cartelJourney.test.ts src/game/contraband.test.ts src/game/caravan.test.ts src/game/collector.test.ts src/game/quests.test.ts src/game/diceInventory.test.ts src/game/temperForge.test.ts src/game/runBattle.test.ts src/game/teamBattle.test.ts src/game/intervention.test.ts src/game/encounterRoutes.test.ts src/game/guardians.test.ts src/game/chapterContinuation.test.ts src/game/chapterRewind.test.ts src/game/worldMap.test.ts src/game/battlePersistence.test.ts src/game/runRepository.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts
python $m eDaily4 node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/cartel.test.ts
python $m eFinalUI node node_modules/@playwright/test/cli.js test tests/cartel.spec.ts tests/worldMap.spec.ts --workers 1 --trace off --output artifacts/phase-5e/eFinalUI --timeout 28000 --grep-invert "seven landscapes"
python $m eSize python scripts/repo-size.py
git diff --check
~~~

- TypeScript and client/server builds passed. Vite reports a large bundle warning. The 20-file run passed 502 tests with one optional study skipped. A subsequent run passed all 28 Cartel tests including two added local Daily checks for Police and debt journals. TypeScript passed again.
- Eight browser checks passed, including IndexedDB reload during interception, restored delivery, the historical revision 20 map and Time Machine. Portable repository transfers, local cloud sync regressions and trusted local Daily reconstruction passed. A state-only JSON copy omits the external command ledger, so Daily verification uses the attached journal.
- Peak monitored tree private memory 1,657 MiB, minimum available RAM 10,636 MiB, minimum commit headroom 43,290 MiB. Peak 219 distinct high local ports and 95 TIME_WAIT. Existing Vite PID 8396 measured 3,800 → 4,249 → 3,920 MiB private with only its listener at snapshots. No sustained increase established. The managed browser server exited. Repository size inventory and whitespace checks passed. No new tracked binaries.
- Before release, enable revision 21 in the production campaign and trusted server encounter selection together, then run full application and Worker suites plus staging sync and ranked verification. These remain deferred. There were no live account changes.

Local evidence from `tests/cartel.spec.ts` includes [proposal](../../../artifacts/phase-5e/screenshots/proposal.png), [surrender](../../../artifacts/phase-5e/screenshots/surrender.png), [handover](../../../artifacts/phase-5e/screenshots/delivery.png), [Enforcer](../../../artifacts/phase-5e/screenshots/debt.png), [Police](../../../artifacts/phase-5e/screenshots/police.png) and the [transaction recording](../../../artifacts/phase-5e/recordings/transactions.webm). Media stays ignored.

