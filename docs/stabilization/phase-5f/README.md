# Phase 5F · Player testing readiness

**READY FOR DEVELOPMENT PLAYTESTING** for isolated, unranked development Free Play. Keep public campaign, account rollout and ranked Daily on their existing release gates. No save schema, gameplay revision, content, economy or balance change in stabilization.

## Integration audit

| Ordinary dev Free Play, revision 21 | Registration and evidence |
|---|---|
| Contraband and permanent components | Black Market, Bootleg and Kingpin enter through Cartel shipments. Forge, clone, sale, Storage, handover and whole-Die confiscation use physical inventory. Exclusion from ordinary shops and Collector requests is intentional. |
| Competitive core | Round 6, Police and debt encounters use competitive scoring, AP, Adrenaline, symmetric End Zones, Last Stand, exhaustion, stalemate, Flames and wagers. Human-only scoring, wallet, Quest evidence and personal records remain separate from combined victory. |
| Progression and relationships | Background quarter-level Growth, Favor and relationship memory feed encounter eligibility, equipment and settlement. Wanderer lessons, guaranteed help, voluntary Wanderer/Hunter intervention, solo retry and Escape Rope use the existing battle journal. |
| Guardians and human Trial rules | Severus / Dungeon, Horatio / Pendulum, Felix / Grand Illusion, Molder / Blight, Benedict / Royal Decree, Reginald / King's Share and Magnus / Snake Eyes. All seven covered by controller-driven tests. |
| Chapter and Inferno | No Chapter 1 opener. One eligible interaction from Chapter 2, including mandatory Hexer. Caravan, Collector, Hunter, Wanderer, Merchant visits, settlement, final Camp, evaluation, Quicken tiers and Flurry are registered. Battle powers are human-only. |
| Geography and restoration | Six destinations, seeded routes and outskirts, committed contribution damage from Chapter 2, Chapter-opening Time Machine with consumption and Inferno acknowledgment. |
| Street encounters | Optional rare Cartel from Chapter 5, Police before eligible ordinary Rounds independent of contract, Enforcer after qualifying unresolved debt. Natural command journey below. |

No unintended Free Play registration gap found. Forced allies, hostile Hunter ambush comparisons, controlled decks, exact rolls and debug maps remain lab tools. Ranked revision 21 and public competitive play are gated. See [5E](../../contraband/phase-5e/README.md), [5D](../../world-map/phase-5d/README.md) and [rewind](../../npc-battles/phase-5b8/README.md).

## Defects corrected

- A map-wide Ember animation selector leaked onto Camp cards. Scoped to the atlas. Both previously timing-out Stoke tests pass, with an explicit stationary control check.
- Die inspection still used The First Legion for current Snake Eyes. Corrected all three surfaces while keeping historical names. Battle guidance now follows the viewed campaign revision and explains shared recovery. AP, End Zones and Last Stand stay in optional Battle Tips. Legacy Endless Harvest and First Legion definitions still serve old runs.
- Repeated Skip input could restart the final-score hold indefinitely. Ignore repeated requests during that hold. The UI Chapter driver repeatedly presses Skip and now finishes. Normal timing is unchanged.
- Reduced transient duplication in the oversized Daily test and in-memory portable repository. See measurements below. IndexedDB format unchanged.

## Reproduce campaigns

Start a clean local guest slot from the title, use Free Play and the seed query (for example [Clockwork](http://localhost:4000/?seed=clock-22&speed=instant)). Resume uses the saved seed. These are routes through gameplay, not guarantees for different decisions.

- **Browser, no injected boards** — clock-22, castle-3 and castle-44 start Clockwork, Hypnotized and Militant. Five Dice, first Chance Play and reload preserve the action journal. Separate clock-22 UI run through all six positions, Camp, retry, Merchant, Guardian victory, first Inferno and Chapter 2 Hunter took 72.2 s with instant playback. The driver reads the saved board for legal choices and clicks controls.
- **Fresh engine commands** — guardians.test.ts uses strongest immediate Hand, no Camp shopping, first Die reroll and Vault emergency purchase. castle-87 lost 109–215 then won 189–89 and met Hexer. castle-3 opened Caravan and castle-44 Wanderer. Includes alternate acceptance/refusal branches. Of 16 deliberately selected starts, five reached Chapter 2 and eleven ended in Rounds 2–5. Watch early difficulty without upgrades. This sample includes known winning seeds.
- **Fresh multi-Chapter commands** — cartelJourney.test.ts, dispatch-147. Train, shop, move and sell Dice, restore Lives, take Flames and decline intervening requests. Four Guardians, Chapter 5 two-Die shipment, equip at Camp, defeat Police, defeat Reginald, refuse delivery, defeat Enforcer and reach Chapter 6. Local trusted Daily and portable replay checked through shipment acceptance. Reproduce decisions with the tests, since changing purchases changes outcomes.
- **Staged coverage** — focused browser/engine fixtures cover Collector, teaching success/failure, intervention, confiscation, Escape Rope, rewind, terminal loss/restart, dense Forging, Items and interrupted rewards. These were not all organically acquired in one landing-to-end run. Rewind cases cover inventory, resources, previous lessons, NPC state, Quest replay and alternate choices, seeded geography, damage, encounters, patrol, consumption and natural Inferno preface across distinct fixtures.

## Balance review

The matched Guardian study used six starts with each of 2/3/4/5 opponent Dice. Human wins were 6/5/3/3 respectively. One pair per Kingdom with and without early assistance kept the same winners (four of seven), but aided battles reached 32 turns. Draconian, Feudal and Vassalized were losses in both. The fresh dispatch route's Police and debt fights lasted 18 and 5 turns. No arbitrary resolution cap added.

Earlier controlled evidence informs design review. [Team study](../../npc-battles/phase-5b7c5b/study.md) found early help rescued 2/32 with total Hearts lost rising from 14 to 24 at Quest cost. Developed help is much stronger. [Initiative study](../../npc-battles/phase-5b7c3/findings.md) traced the 1,937,560,320 Police peak to high Training and Basic stacking. Hunter's two actions and completed Enforcer formations remain threats. Quicken V gives six actions at 1/32 Right Hand Score and Flurry may add another, extending turns. Check pacing and teaching risk with people. Stored goods avoid detection. Complete payout doubles eligible component sale value excluding appreciation, so holding an appreciated Black Market Die can be preferable. These are diagnostic observations, not population estimates.


Additional diagnostics on this checkout yielded 1,942 Wanderer and 1,064 Hunter volunteers across 5,000 joint opportunities at 40% and 20%, with 405 overlaps and 1,794 / 807 selections. In 40 sequences of up to 16 reward screens, Quicken I–V reach counts were 40/40/34/21/4 and Flurry 34. No tuning applied.

## Reliability, performance and compatibility

- Revision 17 adds Contraband rules, 18 Chapter restoration, 19 competitive Guardians and integrated assistance/education/powers, 20 geography and guaranteed eligible openers, 21 Cartel routing. Fresh normal dev selects 21. Historical tags and journals stay pinned. Run History, projections, checkpoint, portable, guest IndexedDB, account/cloud conflict, partial settlement, Worker and local replay tests cover separate boundaries. No live account data used.
- **Daily upload** — previous 4,097 MiB tree included ~2,617 MiB Playwright Node alongside esbuild and workerd. Keep all 35 initial rerolls, interrupted part, restored RNG and chunk, lost acknowledgment, retry, rank and three further 20-action batches. Scope the preliminary copies to the first transfer, count UTF-8 bytes without an encoded array, avoid cloning a newly encoded independent chunk twice and collect earlier via process-local V8 old space. The stress case has a 240 s test timeout. The 4,096 MiB tree limit stays in force. Initial JSON 6,741,606 bytes, gzip 290,809, update 401,270, final snapshot 18,279,035. Test Node heap/external/RSS MiB at generation 284/4/552, first upload 324/11/601, verified delta 425/4/621, last measurement 731/21/1194. Large materialized journals and harness overlap are the measured pressure. No comparable growth in retained external buffers, no single isolated cause established. A first upload with no shared base beyond the 16 MiB update limit remains a real sync risk. Incremental uploads succeeded beyond that cumulative size.
- **Local Chromium** — from navigation to intro / first board 2,849/3,334 ms first sample, 549/1,033 and 557/1,044 ms warm. Dev server timings include test actions. Browser suite exercises all eight target viewports on ordinary play and targeted mobile/desktop journeys elsewhere. Includes inventory, Forge, map, Quest, Trial, result, account and history controls. No claim of every screen at every size.
- **Rendering** — 12 dense allied switches with painted surface sampling, 13 canvases, two WebGL contexts, 246–314 ms switches. Frame median 16.7 ms, p95 50 ms, 14 long tasks up to 505 ms including startup. Fifty duel switches took 3,883 ms, two contexts before/after. Eight dense restarts with 1.8 s settling and CDP collection reproduced heap growth from 28.5 MB at restart one to 48.05 MB at two, then 48.04–48.08 through eight. One document, 1,901 nodes, 630 listeners, 13 canvases and one Worker. Backing storage ~36.8 MB, not an isolated Rive/WASM measurement. No sustained leak shown.
- **Persistence** — between-encounter integration sample 94 commits, 182,415/193,753 peak active/settled bytes, ~0.35 ms per in-memory write and ~176 ms replay. Local Daily 71-command replay ~137 ms versus ~25 ms from checkpoint. These are host diagnostics, not mobile storage guarantees.

## Release gates and follow-up

1. Keep public revision 18 until client and authoritative services can switch together. Update supported snapshot gates and current challenge rules in rulesRevision.ts, normal/Daily entry in useGame.ts, App.tsx battle routing and DEV-only encounter construction. Verify production bundling includes the required adapters and artwork.
2. Register trusted Guardian, intervention, Police and debt setup for standardDailySetup in server/dailyRunVerifier.ts and Worker authority. Validate controller versions, initiative, issued equipment, NPC and human commands, Chapter/rewind choices and settlement against the server journal. Local injected setup and battleVerification fixtures do not activate ranked play. Verify the D1 placement path against validated personal records before enabling ranked 21.
3. Stage fresh and historical account sync, interrupted uploads, previous challenges and rollover, duplicate submissions, leaderboard and profile attribution. Preserve historical challenge IDs and rules. No public activation performed.
4. On low-memory Android Chrome and iPhone Safari check cold load, 320/375 safe areas, keyboard and touch, modal focus, map skip, seven Forged Dice, background/resume during allies, long scoring and repeated restarts. Check GPU loss, frame pacing, audio, offline recovery and delayed cloud reconnect. Desktop automation cannot clear these release gates.


## Verification matrix

| Batch | Result |
|---|---|
| TypeScript, client, server | Passed. Large chunk advisory remains. |
| Unit/integration | Initial 2,367 passed with optional study off. Final 163 files, 2,379 passed including enabled studies. Study drivers needed normalized Camp state and emergency Vault purchase. Subsequent timing-only recheck passed, 64 Guardian decisions median 1.56 ms, p95 6.05, max 9.87 including observation, excluding Worker transport. |
| Application Playwright, local Chromium | All 676 cases accounted for. 670 first passes in nine batches. Both Camp failures passed after the CSS correction. The new full Chapter driver passed after the Skip fix, handling manual rerolls and retry buttons, and extending its polling window. Two further playback regressions passed. |
| Isolated reruns | Second-device Quest resume, Tank tester and Instant first decision failed on blank pages in bulk and passed unchanged in isolation. Cause unconfirmed. Treat as a harness or load flake to watch. No unresolved application case, no claim of a single clean run. |
| Worker, cloud, Daily | 53/53 in 175 s, including oversized interruption/retry. Corrected a test-local variable after extracting the large setup, then ran the whole local suite. No live submissions. |
| Equivalence | Full suites cover historical interpretation, revision 1–21 portable round trips and relabel rejection, ordinary, duel, team playback, settlement and deterministic restoration. Rev 21 local replay uses explicit trusted encounter setup. |
| Deferred | Physical devices, staging and actual ranked/public cutover only. No local suite deferred. |

At Police Favor −2/0/+2 with a single Level I source, 303/209/102 detections per 1,000 matched the expected direction. Configured odds, established payouts and combat rules unchanged.

Peak monitored private process tree **3,419 MiB** (Worker) vs 4,096 ceiling. Minimum available RAM 8,508 MiB, commit headroom 40,935 MiB. Peak individual renderer 997 MiB. Across browser batches, listening Node processes peaked at 887 MiB and 15 PID-attributed TCP entries. System peaks 869 dynamic ports and 733 TIME_WAIT entries. Existing :4000 PID 8396 was already large at 3,920 MiB and stayed at 3,956 after first batch, one listener. Isolated guest server used no watcher and closed between batches. No repeated TCP exhaustion or sustained Vite growth observed. Avoid piling workloads onto that resident server.

## Reproduction and files

From checkout in PowerShell, run sequentially. Set NODE_OPTIONS only in the disposable Worker shell. Logs and samples are local in artifacts/memory-performance and artifacts/phase-5f.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
python $m fBuildFinal cmd.exe /d /c npm run build
$env:GUARDIAN_STUDY='1'
python $m fComplete node node_modules/vitest/vitest.mjs run --maxWorkers=1 --silent=false
./docs/stabilization/phase-5f/browser.ps1
$env:WRANGLER_SEND_METRICS='false'
$env:NODE_OPTIONS='--max-old-space-size=1408'
python $m fWorker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers 1 --trace off --output artifacts/phase-5f/worker
python scripts/repo-size.py
git diff --check
~~~

5F files relative to the existing local 5E work

- src/components/{Die,DieManagementPresentation,FaceDetailsModal}.tsx, src/components/worldMap.css, src/dev/BattlePreview.tsx, src/useGame.ts
- src/game/runRepository.ts and {runRepository,guardians,cartelJourney}.test.ts
- tests/{currencyTransfers,cursesPhase2,readiness}.spec.ts, tests-worker/cloudflareWorker.spec.ts
- This README and browser.ps1

Repository audit including pending 5E work — 9,793,727 indexed bytes and approximately 9.96 MB projected. Largest files effects.ts 304,668 bytes, roll_call_dice.riv 300,669 and matched.csv 289,914. No large additions, duplicate binaries or unexpected environment files surfaced. Only example credentials files listed. Local media, traces, simulations and databases stay ignored. No new binary needed. No deployment or version promotion.

