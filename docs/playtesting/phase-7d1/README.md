# Phase 7D.1 · Optional Treasury objectives

Revision 24 replaces the midpoint boss restrictions and guaranteed 15 Gold and 2 Temper with ordinary scoring and a conditional Gold pot. The Vault is the most generous in this sample. The Archive is the least generous. No secondary balance changes were made. This is local development work based on 61d9104.

## Rules and player copy

|Treasury|New text|Previously|Revision 24 qualification|
|---|---|---|---|
|Royal Mint|Score the highlighted Die to earn 5 Gold.|Extra roll after a manual Left, face table|0–25. One hit per Hand, including Free Plays. No added roll.|
|Gold Mine|Earn 1 Gold for every Die you score.|5 per two, restricted rerolls|0–25. Distinct physical participants per Hand, including Free Plays. At 23 only two more pay.|
|Archive|Earn 5 Gold for each highlighted Hand you play.|Unused Hands, including Free Plays, up to 25|Five per distinct marked manual Hand, normally 0–20. The marker disappears on earning.|
|Royal Vault|Each Manual Reroll removes 5 Gold from the Vault.|Reduced Goal, no ordinary rolls, sold emergency rolls|25–0. Once per accepted manual action regardless of Die count. Rerolls remain available at zero.|
|Tax Office|Each Right Hand removes 5 Gold from your reward.|Reserve reduced by Rights with historical suppression rules|25–0. Manual Rights including the winning Hand. Left and automatic Plays are exempt.|
|Royal Bank|Earn up to 25 Gold based on your first Right Hand's Score.|Reduced Goal, thresholds and later Right penalty|0–25. First manual Right only. Floor of 25 times that Hand's final Score divided by Goal, clamped, using bigint. No later penalty.|
|Foundry|Historical only|Distinct manual Hands earned Temper|Excluded from the new six-entry bag.|

The Chapter planner, schedule and route share the revision-aware Treasury draw. The bag shuffles all six independently of the Kingdom, with the existing boundary guard. Older revisions still use their own catalog, goal modifiers, boss runtime, immediate credits and settlement. The new scheduled identity remains available for map, history, goal and arrival. No detrimental runtime is created. Silence is preserved. The Silencer has no harmful Treasury rule to suppress.

## Ownership and accounting

- The resolver owns the pot inside the existing Treasury snapshot. Presentation reads event snapshots. Neither animation callbacks nor reloads dispatch awards. Ordinary clear base, unused rerolls and interest use the normal wallet before payment. Overkill and refresh Temper continue. Zero receipts stay visible.
- Mint chooses among sorted active physical IDs using a separate seed, Round and hit index. A hit excludes the previous target where possible. The last eligible Die can repeat. Missing targets are rechecked on evaluation and the highlight stops at cap. Face changes, rearrangement, Magic, Clockwork, Chameleon and copies do not transfer ownership. Mine uses the resolved shape and hitchhikers, deduplicated. Forging, copied effects and retriggers never add a second occurrence. A real Curtain Call or other Free Play can contribute through its own participants.
- Archive uses available Scorecard types and structural Roster size, independent of current rolls. Manual occurrences from the preceding two Rounds count with repeats, including attempts that return to Camp. Seeded per-Hand tie breaks select up to four. Each is worth five. Chapter lifecycle captures identities before the checkpoint. Retry retains targets and restores the opening pot. Refresh cannot requalify a paid target. Chapter rewind restores opening history, removing abandoned targets, usage and receipts.
- Participation and action objectives count the accepted action even if a wager subsequently removes its Score. The Bank alone waits on the qualifying package. A zero or removed first Right consumes it at zero. A declined Double or Nothing keeps the Hand. A failed All In or accepted reversal cannot reclaim the opportunity. The Bank excludes previous Round Score and separate Free Plays. Burn It Down sacrifices accumulated Round Score without retroactively changing a finalized Hand. The preview uses the ordinary canonical Score, including armed Charge, and is labeled as an estimate.
- Golden, Jackpot and other wallet gains are independent. Tank, Furnace, Kingpin, transformations, Quest progress, recovery, Inferno evaluation, Bad Dream and Chapter settlement use the existing gameplay paths. The pot never finances spending. A Bust restores the checkpoint and loses the attempt pot. Tests below distinguish direct coverage from unchanged paths reviewed by inspection.
- The shared SVG uses three coin columns, a dark body and a full-pot glint. The same tracker opens details and pauses the decision clock. Gold travels directly from the scoring source, with overlapping short flights. Deductions disperse outward. The playback projection holds the final winning contribution behind the green cue, retaining the cleared board. Existing wallet transfers use the pot as the source and ordinary Results use one line. Accelerated shortens beats. Instant, reduced motion, interruption and Skip do not own settlement. No new scoring accumulators or Rive assets.

## Compatibility

Only fresh development Free Play defaults to 24. Explicit older saves, Scenarios and public production and Daily defaults retain existing registration (23 for current runs). Trusted replay can explicitly select POT_RULESET. A development client can still open a 23 campaign using ?legacyCampaign=23 with a fresh seed. Do not promote experimental saves or assume future unreleased 24 journals remain compatible after further authoritative changes. Freeze and verify a canonical 24 before future activation. No database change here. Carry forward SQLite 0013 and D1 0016 from 7B.3 before future deployment. Neither was applied to production.

## Economic study

Four seeds (gold-0 through gold-3), seven synthetic profiles, three policies and six destinations give 504 attempts. Matched starting conditions within each profile and seed. Ordinary and Treasury parity checks separately remove the scheduled encounter and replay matching decisions on Basic and Charge/Forged boards for every Treasury. Compared target, phase, Dice, both random states, rerolls, consumed Hands, legal combinations, Score, Training, Charge, Die runtime, Lives, Temper and Gold net of settlement through termination.

A selects the highest projected fraction of Goal. B and C add 25 or 250 thousandths of Goal per projected Gold to the ranking. They consider one preferred combination per legal Hand. A weak nonwinning Play below 4% prompts a weakest-Die reroll when possible. B and C avoid that discretionary reroll while Vault Gold remains. No lookahead. Archive uses a fixed preceding usage sample. Basic and trained are Chapter 1, intermediate and seven Dice Chapter 2, Forged and Charge Chapter 3, exceptional Chapter 5. See treasuryStudy.test.ts for exact multipliers. These are stress fixtures, not estimated human outcomes.

Every row has 28 attempts. Mean and median include forfeitures. Zero, cap and Bust are counts. Plays and Rolls are mean manual actions. Changes counts mean selected Plays differing from A on the same board. C1 and C3+ show mean Gold for the earliest eight and latest twelve attempts.

|Treasury|Policy|Mean|Median|Range|Zero|Cap|Plays|Rolls|Bust|Changes|C1|C3+|
|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
|mint|A|10.71|7.5|0–25|4|6|4|0.71|1|0|18.12|4.58|
|mint|B|10.54|5.0|0–25|6|6|3.86|0.86|3|0.39|15|4.58|
|mint|C|9.82|5.0|0–25|7|5|3.75|1.11|5|0.86|10|5.83|
|mine|A|12.82|12.0|0–25|1|2|4|0.71|1|0|17.25|6.83|
|mine|B|13|12.0|0–25|1|2|4|0.75|1|0.11|17.38|6.83|
|mine|C|13.04|12.5|0–25|1|2|3.93|0.79|1|0.25|17.25|7.17|
|archive|A|5.54|5.0|0–15|11|0|4|0.71|1|0|8.75|1.25|
|archive|B|5.54|5.0|0–15|11|0|3.61|0.96|2|0.61|6.88|1.25|
|archive|C|6.07|5.0|0–15|12|0|3.93|1.18|5|1.04|6.25|2.92|
|vault|A|21.07|25.0|0–25|1|20|4|0.71|1|0|20.62|25|
|vault|B|20.18|25.0|0–25|5|22|4.25|0.61|5|0.86|20.62|25|
|vault|C|20.18|25.0|0–25|5|22|4.25|0.61|5|0.86|20.62|25|
|tax|A|15.18|15.0|0–25|1|3|4|0.71|1|0|13.12|20.83|
|tax|B|16.43|15.0|0–25|2|3|3.61|0.79|2|1.46|14.38|20.83|
|tax|C|13.75|20.0|0–25|8|3|5.64|1.71|8|3.75|4.38|21.25|
|bank|A|12.25|11.0|0–25|4|8|4|0.71|1|0|8.62|17.58|
|bank|B|11.07|6.0|0–25|4|7|4|0.64|1|0.21|8.62|15.83|
|bank|C|11.96|8.5|0–25|3|8|4|0.64|1|0.25|8.62|17.92|

### Interpretation and affordability

The equal-weight A mean across objectives is 12.93 Gold per attempt. Even before comparing legacy bonuses it falls below the old guaranteed 15 per clear. B protects Tax income in this sample. C often overvalues the next coin, with eight Tax Busts compared with one under A. No Archive cap occurred. Strong one-Play wins tend to favor Bank and Vault, leaving fewer chances to fill Mint, Archive and Mine. Vault can give 25 for no deliberate effort. Extra Plays can farm participation until cap, but neither repeat scoring nor a refresh bypasses the cap and no pot can fund a Furnace or other mid-Round purchase.

[Phase 7A economy](../phase-7a/economy.md) recorded R3 losing 25 provisional Mint Gold then earning 19 on retry. R4 lost ten provisional Foundry Temper at 199 and earned six on retry plus two guaranteed. R5 lost 15 Archive Gold and three independent Golden Gold on a Bust. Only the independent Gold would be spendable under the new timing. R5 also capped two Banks and retained two full Vault reserves. These are historical comparisons. A new draw or different rerolls prevent treating those journals as revision 24 outcomes.

Starting the Treasury flat broke, policy A gave 46/48 Chapter 1 boards at least 10 Gold and 36/48 at least 15 after clear. Bonus and Workout cost 10, Golden and Clockwork cost 15. This supports an early Dealer on most boards, without guaranteeing the offered Die will be affordable. The model omits prior wallet carry, spending and actual shop draws.

None of those 48 boards made two Temper in the first Treasury. For Round 9 alone, 24/48 intermediate and seven-Die boards finished with at least two Temper and none with four. Two guaranteed Treasury clears previously supplied four Temper even without Foundry. First Guardian conquest normally supplies three before spending. Two identical level I effects fuse for two, two different weight-two effects require four, and two effect-bearing Dice plus positive Temper gate discovery. The Smith could arrive with insufficient stock or Temper. This is a marginal income study, not a full nine-Round economy forecast. Check actual retained Temper, eligible pairs and affordable quotes on arrival before deciding on any guarantee. Review Archive attainability and the incentive to hoard Vault rolls separately. No prices, grants, slot unlocks or introduction timing changed.

## Local review

From the checkout run `python docs/audits/memory-performance/monitor.py potlocal node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort`. Stop with Ctrl+C. Choose Continue Free Play. Each review ID and mode has a separate development IndexedDB database and account lookup is disabled there. Reload resumes. Add `&reset` to reset only that review slot. The parameter is removed before play. No review code or fixture database names were found in the optimized client.

[Mint](http://127.0.0.1:5174/treasury-review?id=mint) · [Mine](http://127.0.0.1:5174/treasury-review?id=mine) · [Archive after two real Rounds](http://127.0.0.1:5174/treasury-review?id=archive) · [Vault](http://127.0.0.1:5174/treasury-review?id=vault) · [Tax](http://127.0.0.1:5174/treasury-review?id=tax) · [Bank with Charge](http://127.0.0.1:5174/treasury-review?id=bank&mode=charge)

[Camp](http://127.0.0.1:5174/treasury-review?id=mint&mode=camp) · [Near clear](http://127.0.0.1:5174/treasury-review?id=mine&mode=win) · [Bust and retry](http://127.0.0.1:5174/treasury-review?id=vault&mode=retry) · [Independent Golden and seven Dice](http://127.0.0.1:5174/treasury-review?id=mine&mode=dense&speed=instant). Other synthetic modes include low, maximum, zero and golden. Select Pair in the Bank example and toggle Charge. Use player preferences or OS reduced motion. The original Kingdom Lab accepts the pot flag for instant inspection.

The [PDF](../../../artifacts/phase-7d1/Roll-Call-7D1.pdf) and [ZIP](../../../artifacts/phase-7d1/Roll-Call-7D1.zip) stay local. The 22-page book has eight bookmarks. The ZIP includes 46 original PNGs and six uninterrupted Standard WebMs. Arrival and layout views use campaign Camp checkpoints. Settlement clips use synthetic faces and increased Inferno strength to isolate each effect. They do not represent typical player scores. The Bank records 120 to 240 against 200. PDF validation reopens and renders every page, checks text and bookmarks, compares media freshness to application source and capture script, and checks ZIP membership and CRC.


## Verification and reproduction

- TypeScript, Vite production client (index-dgwZST3K.js) and production server build passed. Existing Vite import diagnostics and client bundle-size warnings remain.
- 220 passed across 13 focused test files. One opt-in economic study skipped during that run and passed separately. Includes historical selection, Foundry restoration and immediate credit, arithmetic, wager outcomes, Time Machine, retry, portable snapshot roundtrip, duplicate settlement rejection, matching gameplay and accumulator checks. The trusted verifier replayed a fresh 24 Chapter through the first Archive Play. Public Daily registration remained 23.
- 19 browser checks passed. Ten cover the six arrivals and Standard payouts, Bust, a reload with independent Golden earnings and a genuine Archive journey. Four compare Skip, Accelerated, Instant and reload mid-payment, including a second reload and exact persisted Gold. Three test historical Foundry accumulator closure across speeds. Two cover rotation, larger text, density and reduced motion. Revision 24 projected events separately assert that completed PIPS and MULT never reopen at contribution or payout.
- Twelve representative layouts passed bounds checks on the pot, first Hand row, first physical Die, PLAY and REROLL. Width by height in CSS pixels was 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Short layouts retain the scrolling Scorecard. Real device GPU, OS suspension and every effect combination were not tested.
- Five local Worker checks passed with disposable accounts. Covered older-device continuation, Daily ownership/ranking/cutoff, conflict and lost-response retry, notes/archive and authoritative replay. These use registered rules. Explicit 24 verification was local engine, trusted Daily verifier, browser and portable repository coverage, not a live service test. No private archive or production account used.
- First passes found an optional-history TypeScript mismatch, an unused test import, an untrained Double or Nothing fixture outside the eligible set, and long browser polling that missed two short particle bursts. Corrected missing history handling, fixture Training and frame-based observation. The initial opt-in console output was suppressed, so the final study writes ignored JSON and includes weak-Hand rerolls and seeded prior usage. No assertion removed. No resource stop. Full application and Worker sweeps deferred to Phase 7H.

Run each command separately from the repository root, prefixing with `python docs/audits/memory-performance/monitor.py <unique-label>`. Use the existing lockfile and Playwright Chromium.

~~~powershell
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
node scripts/build-server.mjs
node node_modules/vitest/vitest.mjs run --maxWorkers=1 treasuryPot.test treasuries.test chapterRewind.test scorePresentation.test playback.test goals.test cloudSync.test runRepository.test dailyRunVerifier.test chapters.test scorecardCycle.test treasuryStudy.test
# In PowerShell set $env:POT_STUDY='1' for the next monitored test alone
node node_modules/vitest/vitest.mjs run --maxWorkers=1 treasuryStudy.test
# Remove-Item Env:POT_STUDY
python -X utf8 docs/playtesting/phase-7d1/study.py
node node_modules/@playwright/test/cli.js test phase7d1.spec --workers=1
node node_modules/@playwright/test/cli.js test treasurySettlement.spec phase7c.spec scoreTrace.spec --workers=1 -g "revision 24 pays|Foundry tiles stay merged|rotation and settled centers ordinary|larger text"
node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g 'playtest notes are retry-safe|Daily sync preserves|replays Daily Run actions|older devices silently|plays, resumes, finishes'
python docs/playtesting/phase-7d1/review.py
python scripts/repo-size.py
~~~

### Resource envelope and inventory

Sequential monitored runs, one worker. Across local d1 samples, private process-tree peak 1,978 MiB, minimum free physical 9,809 MiB, minimum commitment headroom 42,872 MiB, peak utilization 47.66%, peak distinct high ports 433. Standard capture tree peaked at 1,662 MiB. Watch-free Vite was embedded in Playwright PID 29392 starting 02:30:03 UTC Dec 28 (Dec 27 Eastern). First/peak/last private samples were 5/503/343 MiB with 164/281/277 handles. Final independent cancellation pass PID 5768 started 02:32:41 UTC, 5/610/368 MiB. Existing unrelated Vite PIDs 43972 and 52352 stayed at 208 and 100 MiB with 910 and 260 handles. No test listeners remained on 5174 or 8787. No generated media, database, new binary or private data staged. Repository size audit found no duplicate binaries.

Changed areas relative to 61d9104, grouped by ownership

- Registration and routing in rulesRevision, chapters, progression, bosses, goals and useGame.
- Rules and accounting in treasuries, treasuryPot, types, effects and engine. Item and glossary copy in items and glossary.
- Rendering in TreasuryPot, treasuryPot.css, RoundScreen, HandList, DiceDock, DiceRow, Die, CurrencyTransfers, RoundSummaryScreen, App, handPlayback and playback. Inspection in EncounterBonus, EncounterDetails, HelpModal, ShopScreen, BossEncounterScreen, BossPanel and RunMapTransition.
- Review isolation in main, App, useCloudAccount, dev/treasuryReview and dev/kingdoms fixtures and KingdomLab. Tests in treasuryPot.test, treasuryStudy.test, phase7d1.spec and treasurySettlement.spec. This report, study.py and review.py are the retained review sources.

No Chapter restructuring, economy edits outside the Treasury, encounter introductions or Phase 7D.2 implementation. Review the distribution, timing of Smith affordability, and first-Right wager semantics before freezing the next public revision.
