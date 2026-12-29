# Phase 7C · Responsive interface and visual consistency

Branch dev, baseline 2d646f8, gameplay revision 23. Presentation only. No save, RNG, offer, progression, encounter or reward rules changed. This work covers [Phase 7A](../phase-7a/README.md) observations and retains [7B.3](../phase-7b3/README.md) diagnostics. No public rollout.

## 7C.1 · Screen ownership

The viewport contains the HUD, a flexible scrolling middle and a separate action row. Merchant checkout now uses the same portal and safe bottom inset as Camp. In short landscape (up to 500 CSS px high), CSS Grid puts the Scorecard beside the Dice and action area. Portrait keeps the vertical order. Below 701 px, Hand rows can scroll at a useful height instead of sharing the remaining space equally. A 56 px battle dock at portrait heights up to 630 px gives the dense 320 px Blight fixture 75 px of Scorecard instead of 37 px. The HUD and Trial still take substantial space. The viewport requests resize on virtual keyboard display in supporting browsers.

The same mounted board and Rive surfaces survive rotations. There is no second landscape board, artificial settling timer, canvas replacement or new listener per Die. Inventory measures only its allocated track and disconnects its observer on unmount. Existing 7B.3 feedback measurements remain available. No new telemetry.

### Feedback disposition

P7 ID | Evidence and action
---|---
N001 | No oversized or stacked settled Dice reproduced. Tested delayed WASM, rotating while preserving the first canvas, participant navigation, reload and different Rosters. Physical suspension remains open.
N005 | Retain the stationary 7B Skip interaction. Regression coverage includes cancellation and the next input.
N014 | Merchant now uses the shared bottom action row, existing header, inventory, details and transaction feedback. Exit still goes directly to Camp.
N022 | Both investment screens share the new card. A disappearing tip moved the Camp target up 111.39 px even after the initial card change. Guidance now follows the cards.
N036 | Missing navigation did not recur at R5 A1003. Preserve a separate footer and test its actual activation.
N042 | Missing Continue did not recur at R5 A2231. Test activation at 320 × 568. The historical trigger remains unknown.
N043 | Confirmed off-screen PLAY in landscape. The new layout fits both action types, including the subsequent R5 A2261 state.
N027 | Confirmed overlapping current and next MULT at R5 A520. Current Level and MULT wrap within the name area. Next MULT moves to inspection.
N028 | Removed the extra TRAINED badge. The changed MULT highlights briefly unless motion is reduced.
N035 | Replace the compressed impossible marker with the required Dice count. Exempt the requirement from the competitive result width cap that clipped the text twice.
N039, N040 | Shared large-number display across ordinary and competitive play. Exact differences and inspection distinguish close scores.
N002 | Remove duplicate effect prose from Dice offers. The information action retains the full description.
N016 | Retain the upper Dungeon release action. Locked Dice below cannot issue UNLOCK_WARDEN_DIE. Show the Roster position in the release label.
N019 | Removed slider. Retain quick purchases, a precise numeric amount and Max.
N025 | Expand Police detection under the Camp tabs on the purchasing stage when relevant. Show Roster, Storage, Tax Evasion and relevant effects. No internal Die ID in the disclosure.
N045 | Up to five indicators on the existing inventory button. Reserve the final position for + only if occupied Items overflow. Wallet, Hearts and navigation take priority.
N047 | Kingpin description and value label now refer to the running PIPS bonus. Lighten its dark text accent only, preserving the actual Die.

All other open observations retain their dispositions in the [original register](../phase-7a/README.md) and [forward design investigation](../phase-7b1/README.md). A failure to reproduce an incident does not close it.

### Measurements

Unscaled Chrome CSS pixels from matched viewport captures. Bottom coordinates include button height. At 844 × 390 the visible area ends at y = 390.

Screen | Before | After
---|---:|---:
Starting ordinary | 578 | 380
R5 A2261 ordinary | 672 | 380
R5 A1814 allied | 656 | 381
R5 A2334 Horatio | 608 | 381
Controlled solo / allied / Police | 552 / 560 / 528 | 381 / 381 / 381

Ordinary and allied sweep at 320 × 568, 360 × 800, 375 × 667, 390 × 844, 412 × 915, 430 × 932, 667 × 375, 844 × 390, 932 × 430, 768 × 1024, 1280 × 800 and 1920 × 1080. Other paired screens use the first, fourth and eighth sizes. Some Rosters have status strips, direct actions or both. Vertical scrolling remains intentional for the Scorecard, Camp, long receipts and exact values.

## 7C.2 · Numbers and Training

Group integers through 999,999. Truncate the absolute digit string to three significant digits for M, B and T, trimming insignificant fractional zeros. At 10¹⁵ switch to superscript scientific form. Examples include 1.25M, 12.5M, −8.91B, 999T and 1 × 10⁴⁰⁵. Truncation prevents a near miss rounding up. Use exact bigint comparisons and an explicit shortfall or excess when labels coincide. Tap a shortened ordinary Score to inspect full current, target, remaining and available projected values. Battle results retain the exact outcome margin and expandable totals. Preserve decimals for ordinary MULT and XMULT, abbreviating large display values while retaining exact inspection, Training quotes, history and replay.

Training uses a single column through 640 px. Inspect the name for requirements, next MULT and any shortfall. The separate purchase action shows LOW GOLD when unaffordable. Million-plus prices show an approximation with the exact quote in inspection and the accessible name. A price beyond the supported limit shows an unavailable dash. A cost-dependent tint would compete with strength colors, so prices use text. This exchanges simultaneous Left and Right visibility on small screens for room to read and tap.

## 7C.3 · Purchasing

The shared Ember card puts 1G and 5G above the exact input and changing benefits. The second quick amount reduces to remaining capacity near 100. Max fills the input. Exact investment matters because acquisition may end after one purchase. Existing busy guards and currency transfers still own transaction timing. With tips enabled at 390 × 844 both quick targets stayed at y = 267.39 from 87 to 100 invested. The three Training taps stayed at y = 233.59.

Kingpin counts its own PIPS first. With 12 already accumulated and a contribution of 4, Level I adds 16 for 32, Level II adds 32 for 48. With a Forged extra 4 included before the same Level II effect, the running 20 earns 40 for 60. These examples assume no other modifiers. Existing Brittleness resolution and scoring order are unchanged.

## Review and reproduction

[Bookmarked PDF](../../../artifacts/phase-7c/Roll-Call-7C.pdf) · [ZIP with originals and recordings](../../../artifacts/phase-7c/Roll-Call-7C.zip). These are optional local files. The original captures are preserved separately. The ZIP uses an explicit media list and excludes archive inputs, journals, traces, measurement JSON and raw videos.

From the checkout root in PowerShell, use one monitored command at a time. Close the interactive server with Ctrl+C before browser tests. Playwright owns a fresh watch-free server on 5174 per invocation. Never reuse a watch-free server after edits.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m c7local node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
~~~

[Start](http://127.0.0.1:5174/) · [The Dungeon](http://127.0.0.1:5174/guardian?kingdom=draconian&chapter=2&build=punch&index=0&instant) · [Allied](http://127.0.0.1:5174/guardian?kingdom=vassalized&chapter=2&build=grace&index=10&ally=Wanderer&instant) · [Last Stand](http://127.0.0.1:5174/battle-preview?clean&build=stand&q=5&flurry=1&steps=chance&speed=Instant) · [Police](http://127.0.0.1:5174/guardian?street=police&instant). For Severus release the first Die, then play Ones, Chance, Pair and Sixes.

~~~powershell
$pw = 'node_modules/@playwright/test/cli.js'
python $m c7check node $pw test phase7c.spec phase7cReview.spec --workers=1
$env:ROLL_REVIEW='after'
python $m c7capture node $pw test phase7c.spec phase7cReview.spec --workers=1
Remove-Item Env:ROLL_REVIEW
python $m c7package python docs/playtesting/phase-7c/review.py
~~~

Use fresh labels. The optional capture pass needs authorized local Phase 7A snapshots, the R4 command archive and PyMuPDF for packaging. The ordinary regression pass does not require private files. Before frames were captured against 2d646f8. Never recapture them from the current build. The controlled seed is display-check. Recorded Merchant and Caravan states use the Phase 6A command fixture, including its historical pricing. Pressure and extreme numerical examples are controlled demonstrations. No playtest data is sent to production.

## Verification notes

- The first attempt at playing back archives without their required ledger chunks stalled. Stopped that owned test, included the chunks in the disposable database and retained 57 matched baseline PNGs. No archive data belongs in Git.
- The early delayed-load rotation test hit a five-second visibility timeout. The final readiness allowance is 12 seconds. One later A1814 navigation timed out loading the landing page before replay. Navigation has a separate 15-second allowance. Geometry, activation and pixel assertions remain in force.
- The first Stoke run found tip movement. Other early capture failures came from a locked Forge fixture, an incorrect capacity helper argument, physically removing required Roster slots, playing a battle command without its coordinator, an NPC danger preview waiting for a human turn, and a still-open inspection popover intercepting another touch. Use the unlocked Forge, move unequipped Dice into Storage, stop the ordinary replay at the Treasury and toggle the open inspection before inspecting another Hand. The extreme quote fixture also revealed price clipping. Early incomplete or stale packages are rejected by the generator.
- Gameplay checks cover direct gameplay, Level and MULT, ordinary Charge, Speed Demon, shared playback, opening throw, refresh and Skip, Foundry merge at all three speeds, signed extreme results and visible pip counts for ordinary, solo, allied, Police and five Kingdom boards. Browser tests include the campaign component used in live play. The two controlled pressure results supplement campaign coverage.
- Feedback uses a stub account. Open the note, focus the field, contract to 390 × 420, dismiss the keyboard-sized viewport, cancel, simulate freeze and restore in Chrome, then select Chance. No note is submitted. The 7B.3 SQLite 0013 and D1 0016 additive feedback migrations remain prerequisites for a future deployment. No live migration or production access here.
- The full application and Worker suites remain deferred to Phase 7H. Existing Vite configuration import warnings and the optimized client chunk warning remain. No Rive asset, new binary, account database, diagnostic log or generated media added.

### Device follow-up and Phase 7D.1

Verify on actual iOS Safari and Android Chrome with collapsing bars, home indicator insets, portrait and short landscape, font scaling, keyboard dismissal, app switch, long suspension and OS eviction. Tap the final visible Hand, both gameplay actions, exact inspection, Merchant checkout and Continue before and after resumption. Check for overlapping physical hit targets separately from artwork misplaced inside otherwise distinct canvases. If N001, N036 or N042 recur, submit the existing diagnostic feedback immediately. A later snapshot cannot establish earlier occlusion. The simulations do not duplicate a mobile compositor or a real OS keyboard.

Review the single-column Training trade-off and the amount field during the next playtest. Phase 7D.1 can reuse the flexible middle for a conditional Round 3 reward tracker. Keep footer and Dice geometry independent and retest both orientations. No empty tracker space, Treasury change, Camp progression change or new encounter is included here.


## Final record · 27 December 2026

TypeScript, Vite production client and server builds passed. The optimized local Worker served index-Cxey0k0d.js (200). Coverage counts distinct focused checks once, excluding retries and earlier overlapping batches.

Checks | Passed | Scope
---|---:|---
Vitest | 363 | 18 files including compactScore, scoreProjection, equipmentGrowth, ItemInventory, contraband, cartel, ShopPresentation, runRepository, cloudSync, legacyTutorialCompatibility, battlePersistence, selectionBoard, playback, firewoodHistory, dailyRunVerifier, items and chapterInferno
Application Playwright | 62 | 28 Phase 7C checks including opt-in captures, 18 gameplay regressions, 11 investment, 3 opening, 1 competitive entry and 1 Merchant arrival and departure
Local Worker | 5 | Older devices, Daily ownership and ranking, conflict and lost reply, retry-safe notes and archive, authoritative replay and cutoff

The refreshed capture pass passed 26/27 with the landing navigation timeout above. The separate archived A1814 retry passed in 5.3 seconds. The extra Enforcer entry check timed out waiting for the introductory eyes on first launch and passed unchanged in isolation, including sequential throws, reload and Skip. These are timing sensitivities to monitor. No failed case left without a passing run. One monitor label was inadvertently reused for a retry, replacing the earlier short Training-only log. The final capture batch still contains its successful Training result. For repeat checks use new labels. The enlarged-text case changes the root font to 125%, emulates DPR 2, 3 and 1 and restores a 1.25 visual scale before playing with reduced motion. It does not emulate every platform text setting.

The paired sweep checked document width and action bounds. The repeated seven-Die resize sample held at 1 document, 2,086 DOM nodes, 669 JS listeners and 7 canvases after GC on all three passes. This is a bounded observation. It cannot exclude leaks in longer sessions. Three different boards and the return to the human board were also checked with visible-pip regressions. The acquisition and purchase recording batch peaked at 2,109 MiB for the entire monitored tree including Chrome. No isolated per-purchase allocation claim.

All monitored runs used a single worker. Across retained c7 samples the peak workload was 2,166 MiB private, minimum available RAM 10,114 MiB, minimum commit headroom 43,243 MiB, maximum system commit 47.21% and peak distinct high ports 496. No safety interruption. The watch-free capture server was embedded in Playwright PID 42004 on 127.0.0.1 port 5174 from 23:46:43 UTC. First, peak and last private samples were 5, 575 and 407 MiB with 165, 271 and 262 handles. Worker checks ran separately on 8787. Neither port had a listener at teardown. The repository inventory showed no duplicate binaries or staged large files.

The validated 38-page PDF contains nine bookmarked sections, matched before and after views plus controlled after-only examples. All pages rendered, the first was visually checked, image dimensions and source freshness passed and the ZIP verified all 90 entries including 82 PNGs and seven WebMs. Recordings under artifacts/phase-7c/recordings cover values, training, investment, merchant-tour, delivery, navigation and severus. The package contains no saved game inputs.

Source ownership by commit: 44f07c7 layout and navigation, 007b7ed numerical presentation, d3b907e Training, d0c32ae Camp and inventory, 1f707d1 shared Flame investment, b99179a review corrections and journeys, 32925bb viewport stress coverage. Inspect the exact inventory with git diff --name-status 2d646f8..32925bb. This directory adds the report and local packaging script.
