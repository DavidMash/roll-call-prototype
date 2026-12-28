# Phase 7D.3D | Progressive interface and first Items

New development Free Play uses **revision 29**. The release and issued Daily defaults stay at **23**. A fixed Cartel quote changes spendable Gold and therefore command validity. A distinct ruleset lets an old run finish at its original price. Use `?legacyCampaign=28` to generate a previous-development run. No production registration, account migration or separate database is required.

## What appears when

| System | First appearance | Continuing behavior |
|---|---|---|
| Hearts, Gold, Chapter, Round and menu | First board | The title and right controls stay anchored. The wallet centers in the space available before the inventory mounts. |
| Training | Trainer after C1 R1 | Existing service authorization, including collection-only navigation before the Dealer |
| Dice | Dealer after C1 R3 | Existing purchasing and collection controls |
| Flames | Inferno at the opening of Chapter 2 | Existing first selection, investment and inspection. No empty strip in the opening Round. |
| Temper, Forge and Fusion | Smith after C2 R3 | Reveal actual accrued Temper. No reveal grant or reset. |
| Quest | Active assignment | Replaces the title, retaining progression. Includes failed obligations awaiting settlement. Disappears on conclusion. Receipts and reward selection have their own presentation. |
| Items | First occupied slot | Stays visible even with zero held. Capacity and the responsive five-indicator treatment are unchanged. |

The Camp service list and Temper gate already controlled both the tabs and action eligibility. They remain the authority. Both ordinary and competitive boards use GameplayHeader. Active Caravan, Collector, Wanderer, Hunter, Cartel and Hexer contracts use the same tracker. Merchant and campaign battle headers can now retain that access. Existing blocking and inspection rules apply. No placeholders, new tutorial or change to encounters.

## Price and retries

| Contracted Contraband levels | Arrival 1 | Arrival 2 | Arrival 3 |
|---|---:|---:|---:|
| 2 | 30 | 30 | 30 |
| 3 | 45 | 45 | 45 |
| 4 | 60 | 60 | 60 |

Assignment records the quote once. Offer, review, success payment and history use the agreed amount. Success still permits one Item selection. A short delivery pays half the proportional value rounded to nearest Gold, halves up. For example, one credited level pays 8 Gold. Each requested type is capped separately. Revision 28 keeps 7 per level per available Round. Caravan keeps 5 per level per available Round. No change to storage exposure, Contraband ownership, detection, collection, surrender, refusal, debt or Favor.

The campaign study found a second problem. A bust could restore an already consumed roadside stop into the retry Camp. RETRY_ROUND then failed validation. Revision 29 clears the consumed road marker in the checkpoint, preserving the purchase and its cost. The regression rejects a repeated purchase and accepts the retry.

## Ownership, motion and guidance

- The inventory carries an optional `discovered: true` on the surviving timeline. Successful single and bulk installations set it after validation. These cover Merchant purchases, reward choices, replacements, Pelts, special grants and Item Stockpile. Generating an offer, expanding capacity, reserving a receipt ID for a directly sold Pelt or rejecting a command installs nothing. The existing Item eligibility flags still govern the offer pool.
- A populated inventory is sufficient even without metadata. Older revisions keep their prior visible storage and do not write discovery. Normalization, portable export and the round checkpoint preserve discovery through depletion. Time Machine restores the chapter opening, independent of the monotone identifier counter. An abandoned first acquisition disappears. A previously emptied but discovered inventory survives. Starting another run reads no discovery preference.
- FirstItem uses the accepted resolution and the existing activation coordinates. Immediate purchases can omit cosmetic events, so a notice alone cannot prove possession. The animation measures the mounted desktop or compact slot and temporarily hides only its glyph. The first installed Item travels for 470 ms plus 190 ms emphasis, or 210 plus 100 ms Accelerated. Reduced motion uses stationary emphasis. Instant renders directly. An absent destination settles without a flight. Resize, backgrounding, Skip, a changed run or unmount clear the effect. There is no gameplay callback on arrival and no saved animation to replay.
- The shared Items tip points at inventory. Encounter preparation takes priority. Suspended guidance and automatic Camp handoffs cannot consume the lesson. Dialogs, busy playback and arrivals defer guidance. Got It persists through the ordinary Tips mechanism independently of possession. A player can disable Tips.

## Bounded first-acquisition study

Twelve fixed seeds in `src/dev/itemStudy.test.ts`, two policies each, 24 command-driven journeys. Both prioritize right-side Training, stop further training purchases at 50 Gold or below from global Round 12, take available Quests and select rewards. One buys the first legal Merchant offer, the other passes. The study compares installed slot identities across commands, including the real dynamic arrival and Merchant schedule. It stops at defeat or the Camp following the third Guardian. This is a Chapter 4 entry boundary, not a test of playing its first Round.

| Population | Observation |
|---|---|
| Before Chapter 3 | 2/24 ended early. 0/22 survivors had an Item before Chapter 3. |
| Entered Chapter 3 | 9/22 (40.9%) acquired an Item there. 19/22 lost in that Chapter, including 13 without an Item. |
| Reached the next opening Camp | 0/3 without an Item. Only three survivors, two from the same seed. |
| First sources | Merchant 5/9 (55.6%), Quest selection 2/9 (22.2%), Hunter Pelt 2/9 (22.2%). Counting Pelts with Quest rewards gives 4/9. |
| Timing | Merchant after C3 R2 twice, R3 once and R4 twice. Pelts during R3 twice. First Quest selections after R5 twice. |
| All 11 installs | 5 purchases, 4 selections and 2 Pelts. Peak 2 of 3 slots. No immediate replacement or sale. |
| Competing presentations | 4/9 first receipts overlapped a scoring or settlement context, 6/11 including later receipts. This is a phase proxy, not measured animation overlap. |

On castle-87 the purchase came after R4 and the Caravan reward after R5. Passing deferred first discovery to that same reward. Both histories reproduced inventory under the local authoritative Daily verifier with an explicit synthetic revision 29 challenge. No issued Daily was changed. The sample cannot estimate human acquisition rates. No Stockpile or late Cartel assignment arose naturally by this stop. Separate controlled trials cover those cases. Keep discovery tied to possession and review later capacity pressure in longer playtests. No balance tuning follows from these numbers.

## Local review

Use a disposable guest browser on the loopback server. Choose **Continue Free Play**. Each reset URL replaces only its named development save. Reload the resulting address without reset to resume. Use a new context for fresh Tips acknowledgment.

- [First board](http://127.0.0.1:5174/camp-review?reset&pockets&stop=fresh), [Trainer](http://127.0.0.1:5174/camp-review?reset&pockets&stop=trainer), [Dealer](http://127.0.0.1:5174/camp-review?reset&pockets&stop=dealer), [Inferno](http://127.0.0.1:5174/camp-review?reset&pockets&stop=inferno), [Smith](http://127.0.0.1:5174/camp-review?reset&pockets&stop=smith) use clock-22 checkpoints. [Before the third Chapter's Quest](http://127.0.0.1:5174/camp-review?reset&pockets&stop=later) uses castle-44.
- [Active contract](http://127.0.0.1:5174/camp-review?reset&pockets&until=onroad), [buy](http://127.0.0.1:5174/camp-review?reset&pockets&until=merchant) and [take a reward](http://127.0.0.1:5174/camp-review?reset&pockets&until=reward) use castle-87 command histories. The reward link passes the Merchant.
- Controlled snapshots use [Chance for a Pelt](http://127.0.0.1:5174/camp-review?reset&pockets&demo=pelt), [use the early Whistle](http://127.0.0.1:5174/camp-review?reset&pockets&demo=early), [replacement](http://127.0.0.1:5174/camp-review?reset&pockets&demo=replacement), [developed board](http://127.0.0.1:5174/camp-review?reset&pockets&demo=full), [teaching ally](http://127.0.0.1:5174/camp-review?reset&pockets&demo=ally) and [Cartel](http://127.0.0.1:5174/camp-review?reset&pockets&assignment=cartel&leg=2&scene=offer).

Recordings are continuous browser captures per case. Progression navigates between seeded checkpoints rather than playing every intervening Round. Motion comparisons, early depletion, the Pelt, large wallets, seven Dice and allied inspection use controlled fixtures with real interface actions. Header-progression.png compares independent states. Use the original PNGs to inspect individual pixels.

## Verification | 28 December 2026

| Check | Evidence |
|---|---|
| TypeScript and production builds | Passed noEmit, client and server builds. Existing native config import warnings and chunk-size advisory. No pocket review repository or early fixture marker in client assets. |
| Rules and restoration | 371 focused passes in 19 files. One opt-in ROAD_STUDY skipped. Expanded matrix plus acquisition and sale tests passed 224, including 99 repeated cases. Separate acquisition study passed with 24/24 recorded. |
| Assignment compatibility | 6 presenters × 3 approaches × 5 states in both 28 and 29. Includes portable normalization, frozen quotes, full, partial and failed outcomes, stale settlement and reward rejection. Other tests cover storage export/import, stockpile failure, depletion, prior versus abandoned discovery after normalized rewind, historical saves, authored Scenarios and Daily replay. |
| Chrome | 28 checkpoint and transaction journeys, five resize journeys and two interruption/tracker checks passed. Verified all six trackers open and close. All four playback treatments, Tips off, Got It across reload, new run reset, Hunter scoring, empty inventory, allied and enemy inspection. |
| Refresh boundaries | Reload before purchase and after acceptance while in flight, cancel at first paint by resize then reload, reload during guidance and after use, pending replacement and Quest reward before and after claim. The uncommitted chooser closes without replacing anything. Timelines tested by portable normalization after rewind. No orphaned receiving attribute or repeated installation. |
| Responsive | 60 state/viewport pairs. Minimal, seven Dice with large wallet and five Items, Flames only, active Quest without Items, depleted storage. Checked header columns, Die separation, menu and action bounds, horizontal overflow. Chrome freeze/resume plus 115% root text at 412. Separate portrait allied and opponent captures. |
| Local Worker | Three passed. Newer Free Play and Daily across sessions, resume/finish/rank with ownership and cutoff, conflict and lost-response idempotence. Local signed-in coverage uses the registered rules. Portable revision 29 import and synthetic challenge replay were separate checks. No live account or ranked data used. |
| Package | 19 bookmarked pages, header comparison sheet, 57 browser screenshots, 12 WebM recordings, study rows and report. Generator checks server start against captures, decodes every recording with FFmpeg and tests the ZIP. |

Viewports in CSS pixels were 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Compact headers can show fewer indicators than held Items. Open the shared inventory for the entire collection. Physical touch targets, OS suspension and system text scaling remain device checks. The comprehensive Playwright and Worker suites remain with Phase 7H.

The first study exposed the retry dead end and a harness that counted cosmetic events instead of possession. Early browser runs also exposed the automatic Camp handoff retiring guidance and test timing around encounter preparation. Corrected and rerun with the same expected single receipt. The controlled tests supplement seeded paths for less common conditions.

### Resources and reproduction

One monitored workload at a time, one test worker. Observed peak private memory 2,151 MiB, available physical memory at least 10,184 MiB, commit headroom at least 44,917 MiB, peak system commit 45.16%, peak sampled high TCP ports 499. No safety limit increase. Final independent server PID 35540 had zero watched directories and HMR off. Sampled peak 349.71 MiB private, about 220 MiB idle. Confirmed served FirstItem and tip handoff code after restart.

From the checkout root, use the existing monitor. For browser runs start a separately monitored Vite instance only if the port is free. Use watch null, HMR false and strict loopback port 5174. The local external.ts imports ../../playwright.config and exports its options with globalSetup undefined and testDir '../../tests'. Capture into empty screenshots, raw and recordings directories with server.json containing the server start in Unix seconds. On this machine the local watch.py checks headroom and a 1,500 MiB server cap every five seconds. Create artifacts/phase-7d3d/stop to terminate that review instance.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
$v = 'node_modules/vitest/vitest.mjs'
python $m iptypes node node_modules/typescript/bin/tsc --noEmit
python $m iprules node node_modules/vitest/vitest.mjs run --maxWorkers=1 flatShipment.test assignmentReview.test cartel.test itemDiscovery.test pocketReview.test items.test itemRewards.test merchant.test hunter.test chapterRewind.test ItemInventory.test catalog.test campProgress.test roadside.test runRepository.test src/game/persistence.test.ts dailyRunVerifier.test cloudSync.test itemAcquisition.test itemSelling.test
$env:POCKET_STUDY='12'
python $m ipstudy node $v run --maxWorkers=1 itemStudy.test
Remove-Item Env:POCKET_STUDY
python $m ipchrome node node_modules/@playwright/test/cli.js test phase7d3d.spec --workers=1 --config artifacts/phase-7d3d/external.ts
python $m ipworker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g "older devices silently resume|Daily sync preserves local|plays, resumes, finishes, ranks"
python $m ipclient node node_modules/vite/bin/vite.js build
python $m ipserver node scripts/build-server.mjs
python $m ipcatalog python docs/playtesting/phase-7d3d/review.py
python $m ipsize python scripts/repo-size.py
~~~

The rules boundary is in rulesRevision and useGame. Assignment, Quest, battle and encounter guards carry forward the revision 28 behavior. Items, engine normalization, Board types and effects own possession and checkpoint changes. App, TopHud, ItemInventory, FirstItem, BattlePreview, styles and Tips own presentation. Development journey, assignment and pocket fixtures, game tests and tests/phase7d3d.spec.ts reproduce the evidence. Review outputs stay under ignored artifacts/phase-7d3d. No dependency, migration or binary asset additions.
