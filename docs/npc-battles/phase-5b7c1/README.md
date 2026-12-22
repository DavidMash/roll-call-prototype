# Phase 5B.7C.1 · Recurring NPC progression

## Ownership and timing

The run owns a compact NPC record alongside its Quest journal. The recurring catalog defines four independent starting levels and rates. Equipment, tactical policy, Chapter scheduling and eligibility remain separate. Quest-only characters need no combat record. A future Chapter-specific opponent can skip this catalog entirely.

| Character | Initial level | Growth per Chapter | Existing Favor key |
|---|---:|---:|---|
| Wanderer | 1 | 0.75 | pilgrim |
| Police | 1 | 1.00 | — |
| Hunter | 1 | 1.00 | hunter |
| Enforcer | 2 | 1.00 | — |

Chapter 1 starts with no increments. Resolver.enterChapterIfNeeded advances every configured character for the positive difference between destination Chapter and the last credited Chapter. The same hook handles immediate, optional, absent and routed openings. Reopening a Chapter, replaying a Round or returning to an earlier position cannot collect another increment. Isolated participant boards do not advance the run. No encounter, RNG draw, dialogue, Inferno evaluation, favor change or extra gameplay action is produced.

Progress and rates use safe integer quarters. Rate adjustments clamp immediately to 2–6 quarters. The next change starts from the clamped value. The level is the floor of quarters divided by four. Addition, projection and interaction sequence numbers reject unsafe integers. The representational limit is 9,007,199,254,740,991 quarters (2,251,799,813,685,247.75 levels), subject to earlier limits on other run counters. There is no gameplay level cap. Advancing any number of Chapters with unchanged rates takes one pass over the four rows.

The Quest journal remains the only live source for Favor. The adapter also accepts Collector, Caravan and Merchant relationships without assigning them growth. Existing Quest settlement and Merchant policies were left alone. A future trusted interaction resolver can pass a stable source, destination, current Chapter, next consecutive interaction sequence and independent signed growth or Favor steps. The resolver explicitly authorizes the destination, which can differ from the source. Validation precedes either write. Old sequences and gaps fail. Callers must reuse the original sequence on redelivery and derive it from the same journaled action during replay. No production actions issue new adjustments in this phase.

## Persistence and equipment

The record stays outside Board snapshots and Round rollback. Only one detached Chapter-opening copy is kept, including Favor and the most recent interaction and sequence. The inspector can compare this copy without changing the run. It is a progression view, not a replacement for a complete Quest journal. Existing Time Machine and Bad Dream behavior is unchanged. Revision 17 and the portable envelope stay unchanged. On load, missing progression is initialized from the saved Round's Chapter at natural rates. Current Favor is retained as the best available opening baseline. Earlier changes cannot be reconstructed, so no prior assistance or rejection is inferred.

The development adapter addresses equipment with run seed, Chapter, encounter kind, source and character. The combat generator retains its existing equipment namespace and stage definitions. The adapter passes at most level 30 to that generator while the attempt and receipt retain the actual level. The flight freezes the loadout, AP and controller. A mandatory retry pins the original opponent and controller. Isolated battle lab overrides are still available. No player strength, Flame, hidden bonus or production schedule is involved.

## Review

Use the [inspector](http://localhost:4000/npc-progression). Each scenario has a separate tab-local session. Reset fixture restores the scenario. Pin comparison, change rates or Favor and advance one or ten Chapters. Compare Chapter start reads the opening snapshot. Individual reset returns that character to its natural development for this Chapter. The battle link opens a reproducible isolated preview with the displayed gear level.

* [Natural](http://localhost:4000/npc-progression?scenario=Natural), [absent](http://localhost:4000/npc-progression?scenario=Absent), [fractional change](http://localhost:4000/npc-progression?scenario=Fractional) and [beyond 30](http://localhost:4000/npc-progression?scenario=Beyond%2030).
* [Helped](http://localhost:4000/npc-progression?scenario=Helped), [rejected](http://localhost:4000/npc-progression?scenario=Rejected), [help then reject](http://localhost:4000/npc-progression?scenario=Help%20then%20reject), [strong friend](http://localhost:4000/npc-progression?scenario=Strong%20friend), [strong rival](http://localhost:4000/npc-progression?scenario=Strong%20rival) and [restored](http://localhost:4000/npc-progression?scenario=Restored). The adjustments are synthetic examples only.
* [Integrated Chapter 2 Hunter](http://localhost:4000/battle-integration?case=growth&seek=1&speed=Instant) steps through the development campaign to the second Trial. Continue past the map, enter battle and use Save → Inspect replay. Reload for IndexedDB restoration. Reset fixture clears that development slot.

## Files

* src/game — npcProgression.ts, types.ts, engine.ts and effects.ts own development and restoration. runBattle.ts and battlePersistence.ts pin the encounter.
* src/main.tsx and src/dev — NpcProgressionLab.tsx, npcEquipment.ts, campaign.ts, integratedFixtures.ts, BattleIntegration.tsx and battleRecovery.ts implement development access.
* Tests — src/game/{npcProgression,chapterContinuation,encounterRoutes,battlePersistence,runBattle}.test.ts, src/cloud/cloudSync.test.ts and tests/npcProgression.spec.ts.
* This report and [study.ts](study.ts).

## Bounded study

[Study code](study.ts) uses the real quarter-level operations. Each of eight policies runs 1,000 Chapters. No encounter RNG or battles are needed. The table shows accumulated levels before that Chapter's adjustments. Take the integer part for effective level.

| Chapter | Wanderer | Police | Hunter | Enforcer |
| --- | --- | --- | --- | --- |
| 1 | 1 | 1 | 1 | 2 |
| 2 | 1.75 | 2 | 2 | 3 |
| 3 | 2.5 | 3 | 3 | 4 |
| 5 | 4 | 5 | 5 | 6 |
| 10 | 7.75 | 10 | 10 | 11 |
| 15 | 11.5 | 15 | 15 | 16 |
| 20 | 15.25 | 20 | 20 | 21 |
| 30 | 22.75 | 30 | 30 | 31 |
| 50 | 37.75 | 50 | 50 | 51 |
| 100 | 75.25 | 100 | 100 | 101 |
| 1000 | 750.25 | 1000 | 1000 | 1001 |

### Growth comparisons

Each cell lists Wanderer / Police and Hunter / Enforcer. Police and Hunter are identical in this sweep. Minimum and maximum apply enough signed steps in Chapter 1 to reach the boundary. Early and late apply a single +0.25 in Chapters 1 and 10 respectively. Help and reject apply one step every Chapter. Alternating starts with +0.25 then reverses, so the time-weighted rate sits above natural. These scenarios model only the growth input.

| Chapter | minimum | maximum | early | late | help | reject | alternating |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1/1/2 | 1/1/2 | 1/1/2 | 1/1/2 | 1/1/2 | 1/1/2 | 1/1/2 |
| 2 | 1.5/1.5/2.5 | 2.5/2.5/3.5 | 2/2.25/3.25 | 1.75/2/3 | 2/2.25/3.25 | 1.5/1.75/2.75 | 2/2.25/3.25 |
| 3 | 2/2/3 | 4/4/5 | 3/3.5/4.5 | 2.5/3/4 | 3.25/3.75/4.75 | 2/2.25/3.25 | 2.75/3.25/4.25 |
| 5 | 3/3/4 | 7/7/8 | 5/6/7 | 4/5/6 | 6.25/6.75/7.75 | 3/3.25/4.25 | 4.5/5.5/6.5 |
| 10 | 5.5/5.5/6.5 | 14.5/14.5/15.5 | 10/12.25/13.25 | 7.75/10/11 | 13.75/14.25/15.25 | 5.5/5.75/6.75 | 9/11.25/12.25 |
| 15 | 8/8/9 | 22/22/23 | 15/18.5/19.5 | 12.75/16.25/17.25 | 21.25/21.75/22.75 | 8/8.25/9.25 | 13.25/16.75/17.75 |
| 20 | 10.5/10.5/11.5 | 29.5/29.5/30.5 | 20/24.75/25.75 | 17.75/22.5/23.5 | 28.75/29.25/30.25 | 10.5/10.75/11.75 | 17.75/22.5/23.5 |
| 30 | 15.5/15.5/16.5 | 44.5/44.5/45.5 | 30/37.25/38.25 | 27.75/35/36 | 43.75/44.25/45.25 | 15.5/15.75/16.75 | 26.5/33.75/34.75 |
| 50 | 25.5/25.5/26.5 | 74.5/74.5/75.5 | 50/62.25/63.25 | 47.75/60/61 | 73.75/74.25/75.25 | 25.5/25.75/26.75 | 44/56.25/57.25 |
| 100 | 50.5/50.5/51.5 | 149.5/149.5/150.5 | 100/124.75/125.75 | 97.75/122.5/123.5 | 148.75/149.25/150.25 | 50.5/50.75/51.75 | 87.75/112.5/113.5 |
| 1000 | 500.5/500.5/501.5 | 1499.5/1499.5/1500.5 | 1000/1249.75/1250.75 | 997.75/1247.5/1248.5 | 1498.75/1499.25/1500.25 | 500.5/500.75/501.75 | 875.25/1125/1126 |

### Chapters spent at each gear milestone

Counts cover Chapters 1–1,000 inclusive. The last column is the first Chapter with a whole level above 30. A level above 30 still uses the final authored stage. Police and Hunter share rows.

| Policy | Character | 1 | 3 | 5 | 10 | 15 | 20 | 30 | First >30 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| natural | Wanderer | 3 | 3 | 6 | 7 | 7 | 13 | 961 | 41 |
| natural | Police, Hunter | 2 | 2 | 5 | 5 | 5 | 10 | 971 | 31 |
| natural | Enforcer | 1 | 2 | 5 | 5 | 5 | 10 | 972 | 30 |
| minimum | Wanderer | 4 | 4 | 10 | 10 | 10 | 20 | 942 | 61 |
| minimum | Police, Hunter | 4 | 4 | 10 | 10 | 10 | 20 | 942 | 61 |
| minimum | Enforcer | 2 | 4 | 10 | 10 | 10 | 20 | 944 | 59 |
| maximum | Wanderer | 2 | 1 | 3 | 4 | 3 | 7 | 980 | 21 |
| maximum | Police, Hunter | 2 | 1 | 3 | 4 | 3 | 7 | 980 | 21 |
| maximum | Enforcer | 1 | 1 | 4 | 3 | 3 | 7 | 981 | 21 |
| early | Wanderer | 2 | 2 | 5 | 5 | 5 | 10 | 971 | 31 |
| early | Police, Hunter | 2 | 2 | 4 | 4 | 4 | 8 | 976 | 25 |
| early | Enforcer | 1 | 2 | 4 | 4 | 4 | 8 | 977 | 25 |
| late | Wanderer | 3 | 3 | 6 | 5 | 5 | 10 | 968 | 34 |
| late | Police, Hunter | 2 | 2 | 5 | 4 | 4 | 8 | 975 | 27 |
| late | Enforcer | 1 | 2 | 5 | 5 | 4 | 8 | 975 | 26 |
| help | Wanderer | 2 | 2 | 3 | 3 | 4 | 6 | 980 | 22 |
| help | Police, Hunter | 2 | 1 | 4 | 3 | 3 | 7 | 980 | 22 |
| help | Enforcer | 1 | 2 | 3 | 3 | 4 | 6 | 981 | 21 |
| reject | Wanderer | 4 | 4 | 10 | 10 | 10 | 20 | 942 | 61 |
| reject | Police, Hunter | 4 | 4 | 10 | 10 | 10 | 20 | 942 | 61 |
| reject | Enforcer | 2 | 4 | 10 | 10 | 10 | 20 | 944 | 59 |
| alternating | Wanderer | 3 | 2 | 6 | 5 | 6 | 11 | 967 | 36 |
| alternating | Police, Hunter | 2 | 2 | 4 | 5 | 4 | 9 | 974 | 28 |
| alternating | Enforcer | 1 | 2 | 4 | 5 | 4 | 9 | 975 | 27 |

At Chapter 10 the fastest and slowest histories differ by nine full levels. One early boost gives 2.25 levels more accumulated progress than the same boost delayed until Chapter 10. At maximum growth the Enforcer reaches stage 30 at Chapter 20 and everyone exceeds 30 at Chapter 21. Repeated favorable adjustments can thus compress most of the authored curve into twenty Chapters. Monitor that divergence and the long equipment plateau when designing further equipment. No changes to approved balance.

### Size and performance

JSON for the progression field alone measured 350 bytes initially and 380 bytes naturally at Chapter 1,000. The largest of the eight Chapter 1,000 records was 568 bytes. The separate timing loop warmed up for 1,000 transitions and advanced 100,000 more in 363.7 ms (3.64 microseconds per four-character transition on this machine). Final state was 400 bytes. This measures the isolated progression operation including the opening copy, excluding full run serialization and rendering. Only numeric widths change with run length.

## Verification

* TypeScript, production Vite client and server builds passed. Vite reported the existing large chunk advisory. The inspector route and controls are excluded from the client build.
* 686 tests passed in 29 focused Vitest files. Coverage includes natural progression, receipt ordering, rate clamps, legacy initialization, detached Chapter state, RNG equivalence, restored consecutive Chapters and existing Quest, AP, equipment, Flame and stalemate behavior. Integration cases include Bad Dream, Escape Rope, retry, settlement, local saves and replay from portable snapshots. The guest binding and second device test uses a local fake cloud API. The routed campaign exercises the Worker Daily fixture verifier.
* Five Playwright checks passed on one worker, including narrow-screen inspector controls, a keyboard-driven Chapter advance, level-30 preview launch, IndexedDB Hunter reload, formation restoration, pending Double or Nothing and the stalemate outcome. An initial keyboard test targeted an inner text span and left focus on the previous control. It now addresses the button by accessible role.
* No live service was contacted. Full application Playwright and Worker suites remain deferred under AGENTS.md until a major integration milestone. No new binary assets. Git whitespace and size checks included.
* Peak sampled private memory was 1,469 MiB for the final browser workload, 800 MiB for focused Vitest and 684 MiB for the combined production build. Minimum free RAM was 15,640 MiB and minimum commit headroom was 56,604 MiB. Peak distinct high TCP ports 187, TIME_WAIT 80, CLOSE_WAIT 4. No safety limit was approached. The temporary watch-free test server on 5174 shut down.
* Pre-existing Vite on localhost port 4000 (IPv6 loopback, PID 8396, 08:33 local) grew from 2,080 to 2,136 MiB private and 1,528 to 1,535 handles between samples. Port 4008 (PID 45000, 08:38:52) stayed near 202 MiB and 264 handles. Both had just the listening socket at each sample. Keep monitoring the first process. Two samples do not establish a leak.

### Reproduce in PowerShell

Use unique monitoring labels on subsequent runs. Raw output stays under ignored artifacts/memory-performance.

```powershell
$d='artifacts/memory-performance'
$mon='docs/audits/memory-performance/monitor.py'
python $mon c1start
python $mon c1build cmd.exe /d /c npm run build
python $mon c1focus node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/npc src/game/combatProfiles src/game/battle src/game/runBattle src/game/participants src/game/encounterRoutes src/game/addressedRandomness src/game/chapters src/game/chapterContinuation src/game/chapterHexer src/game/chapterInferno src/game/quests src/game/hunter src/game/collector src/game/caravan src/game/merchant src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle
python $mon c1finalbrowser node node_modules/@playwright/test/cli.js test tests/npcProgression.spec.ts tests/battleFlames.spec.ts tests/battleFinish.spec.ts tests/battleRecovery.spec.ts -g "mobile growth|run-backed Hunter|forced zero loop|restores pending offer|resume committed formation" --workers 1 --trace off --output "$d/c1finalbrowser"
node -e "require('esbuild').buildSync({entryPoints:['docs/npc-battles/phase-5b7c1/study.ts'],bundle:true,platform:'node',format:'esm',outfile:'artifacts/memory-performance/c1results.mjs'})"
python $mon c1results node "$d/c1results.mjs"
Get-Content "$d/c1results.log"
python $mon c1end
git diff --check
python scripts/repo-size.py
```
