# Roll Call · Phase 6H.1 release verification

**READY FOR PRODUCTION PLAYTESTER RELEASE** — local candidate **686c497a95557c2d6998a56c016636e99c42a1d3** on dev, revision **23**. No known unresolved local release blocker. Production is still revision **21**. No push, merge, deployment, migration or live player operation was performed.

## Release boundary and inventory

On December 23, 2026 both origin/main and origin/dev pointed to **989988b9bb0f06e82748daf71098bfed28214e79**. main is the production source baseline. Public HTML referenced index-CqFXf6l4.js with cartel-v21 and no sustained-v23. Cloudflare reported 100% on version **0523931a-013c-47d1-b838-01f60e86b944** (December 22 at 22:21 UTC, Wrangler). The timing and content agree with main. There is no source SHA annotation on that version, so exact deployed Git provenance is inferred. Recheck both before release.

The initial clean dev tip ef21865 was 25 commits ahead. The tested candidate has 29 commits over main, 295 changed files, 14,321 additions and 1,664 deletions. The following documentation commit adds this report and removes two trailing blank lines flagged in the earlier 6A analysis script and 6B report. Use `git log --reverse --oneline 989988b..dev` and `git diff --name-status 989988b dev` for the full manifest.

| Work | Commits in order | Release content |
|---|---|---|
| [6A](../../playtesting/phase-6a/README.md) and [6B](../../playtesting/phase-6b/README.md) | 282fcad | Playtest findings, shared ordinary and battle controls, participant exhaustion, transfer completion, Royal Mint visible Die and immediate Treasury credit |
| [6C](../../playtesting/phase-6c/README.md) and [6D](../../playtesting/phase-6d/README.md) | ecc94a1 e1a0834 | Short introductions, Merchant header and exit, Camp inspection, arrival order, handover review and receipts, anonymous discovery, recognition and shared Flame investment |
| [6E](../../playtesting/phase-6e3/README.md) | b65ae18 8ca64de 3b114f1 87bce05 b83ee9a ada1e72 16b31e1 9b654a1 | Correct conquest and Curse evidence, glossary, Tips, Item and Flame copy, encounter details, responsive fixes, [watcher and account plugin lifecycle](../../audits/development-server-memory/README.md) |
| [6F](../../world-map/phase-6f2/README.md) | 6cffb2c efa2da0 | Inspector comparison, grouped scenery, 120% corner lighting, local landmark damage, unchanged six-stop routes and Chapter 1 protection |
| [6G.1](../../playtesting/phase-6g1/README.md) | f636410 85525fb cdfcbe0 7c31181 1723866 011e397 | Item prices 10/20/35/50 Gold, sustained Epinephrine ×2 and Punch Card ×1.5 maxima, shorter recurring announcements and presenter rotation when eligible |
| [6G.2](../../playtesting/phase-6g2/README.md) through [6G.4](../../playtesting/phase-6g4/README.md) | 26e4131 f6a9b09 2d066f4 2ddca2e f4b130f ef21865 | Specialty prices 8/16/28/40. Graduated Guardian equipment. Symmetric Guardian distance max(1, ceil(33 × Reference Goal / 100)), other encounters 100%. Flurry uses actual distance. Chapter 2+ crowned ordinary Hands and visible Training. No new controller, AP or initiative rules |
| 6H.1 | 3ae6039 a23d816 615bfdc 686c497 | Registration and Daily protection, failed-read protection, keyboard and card fixes, historical tests and optimized browser checks |

Severus uses Four of a Kind, Horatio Small Straight, Felix Two Pair, Molder Three of a Kind, Benedict Full House, Reginald Large Straight and Magnus Ones. Chapter 1 is unchanged and uncrowned. [Approved floors and eligibility](../../playtesting/phase-6g4/README.md) remain in force.

No new runtime dependency, lockfile, standalone production asset, D1 or SQLite migration, R2 format, deployment config or service worker. The Node server and Worker consume shared rules. The D1 store additionally owns the day boundary. Vite and its local account plugin changes concern development. Production route registration excludes labs, experiments and fixture overrides. The existing authenticated admin Dice tester is a separate restricted tool. Optimized Free Play ignored legacyCampaign=18, signature=D and zone=100. No artificial scoring or equipment switch is enabled for normal or ranked play.

## Persistence and release corrections

* The client default and trusted snapshot tag are 23 and sustained-v23. The registry retains 1–23, including cartel-v21 and treasury-credit-v22. Six authored Scenarios stay on their historical setup. IndexedDB v1 and session format 3 remain unchanged. A signed-out guest uses the isolated guest database. No data conversion, blanket retirement, account change, backfill or award revocation.
* Earlier private revision 23 commands have the same tag as final 23. The tag cannot date a build. Restore valid captured opponents as recorded, including those without a signature. Use the final generator for new encounters and authoritative command-only reconstruction. Do not promote private pre-final traces that diverge on replay. Quarantine the original for diagnosis and regenerate disposable fixtures. No prior public 23 Daily exists. No production save purge or cloud tombstone is required. Do not clear only local state as a migration.
* **Confirmed data-loss defect.** A synthetic Chapter 2 fixture created a revision 19 checkpoint then relabeled the game 23. Validation correctly failed. The write retry formerly saved the dormant Round 1 placeholder about one second later. Read failures now leave the affected mode unavailable, explain the retained data and offer reload. Its write retry and initial sync stay blocked. Other readable modes remain available. The guard regression compares the entire stored state after 1.6 s and another reload. Actual review Camps now originate at 23. A persistently unreadable slot still requires diagnosis or restoration from a known-good copy. Preserve the original before intervention.
* Corrected Escape closing both Item Details and inventory, Escape being swallowed after closing a definition, and the focus trap taking focus from encounter headings. A desktop Bonfire transition shrank the investment card 14 px. Reserving the space fixes it without changing spending. No balance changes.
* Chapter achievement evidence requires the conquest, including the correct Chapter and attempt. Treasury, Bust and unrelated battle events do not count. Gift from the Hexer requires an equipped Curse on the winning attempt, including Trial-hidden Dice. Existing awards stand.

## Verification record

All heavy runs used the Windows monitor sequentially, one worker, isolated local storage and local Wrangler. Test counts below exclude retries. No unexplained failure remains.

| Check | Initial result | Final disposition |
|---|---|---|
| TypeScript and client/server builds | Passed initially. A test edit later referenced the wrong Collector locator and failed typechecking | Fixed scope. npm run build passed again. Vite warning for large entry chunk, 2,227.45 kB / 668.21 kB gzip. Local Worker dry bundle and Node smoke passed (health ok, configured, HTTP 200) |
| Unit and integration | 2,469 passed, 11 failed, 4 opt-in skips | **2,489 passed, 4 skipped** across 169 files after adding coverage. Updated defaults in old shipment, Clockwork, first-use Flame and Merchant tests, pinned old behavior explicitly and checked new prices too. Updated Forge and Hot Iron text. |
| Application Playwright | 642 passed, 70 failed | **712 passed, 0 skipped** in a complete fresh run. Batch counts 72, 124, 66, 79, 91, 98, 95, 51, 36. No automatic retries. |
| Local Worker including Cloud and Daily | Large upload passed separately. First serial remainder had 27 passes, 1 timeout at old Vault label and 25 blocked | Fixed reserve selector. All 26 resumed cases passed. Full rerun **1 + 53 passed**. Oversized run measured 6,741,606 raw bytes, 290,778 first gzip bytes, 401,270 incremental request bytes and 18,279,035 final bytes |
| Optimized Chrome on local Worker | First 8/11 passed. Short landscape required scrolling and two invalid controlled saves exposed the read/write defect | Scroll and activation verified, valid solo and allied saves passed, deliberately invalid input now stays intact. Expanded checks include repeated restarts and the ordinary campaign. See below. |

Initial app failures by batch were 0/7/17/2/3/30/10/0/1. Reruns of failed IDs left 29, then one Firewood preview label. Fixed the last expectation to include exact investment and cap. Besides the application fixes, obsolete checks expected pre-Camp reveals, persistent dialogue, old Quest dialog roles, legacy inventory and sale controls, older item text, life terminology, Quicken totals, All In copy, Flywheel spelling, Conjoined copy and older direct glossary controls. Tests now inspect both concise and expanded descriptions. A historical map alignment assertion passed on rerun without a tolerance change. Explicit input after a skipped cinematic respects its double-tap guard. The old full-wallet purchase, pre-Guardian routes, repeat presenter and earlier Flame snapshots retain revision-specific coverage.

Four intentional skips are the matched Guardian model study and three pressure studies (main, secondary, controlled recovery). No additional balance study was commissioned. The original local playtest archive was present for these runs. Private historical replay tests can skip on machines without that file.

### Campaign evidence

* Optimized, normal guest entry from the landing page, actual Play and reload were checked at 320×568, 390×844, 430×932, 768×1024, 1440×900 and 844×390. The last uses the existing vertical scroll to expose the action row. Real Rive faces were ready and five separate Dice were visible. clock-22 also ran through ordinary controls, Treasury, first King, first Inferno and Chapter 2 Hunter. This journey reads the local slot to select legal actions but only clicks game controls.
* Separate deterministic engine journeys used fresh revision 23 commands and compared Daily reconstruction, NPCs, contracts, resources, receipts and portable saves. The policy trains and buys equipment, declines Quests and declines recovery. This is a regression policy, not a predicted player win rate. The original shipping route is still covered separately at 21 through Round 31, Police and Enforcer.
* The first new dispatch-147 assertion incorrectly expected Round 12. Its actual loss is pinned. The original playtest seed also lost early. At castle-87 the old helper tried a Full House without valid qualification. The driver now checks authoritative availability and tries a legal Reroll when needed. No gameplay rule changed.

| Seed | Last tested state | Accepted commands |
|---|---|---:|
| roll-1ulvv9w-1gxjgop | Round 8, terminal defeat | 164 |
| dispatch-147 | Round 9, terminal defeat | 171 |
| clock-22 | Round 25, opening Quest | 554 |
| castle-87 | Round 25, opening Quest | 498 |
| castle-44 | Round 25, opening Quest | 490 |

* Controlled optimized saves additionally covered specialty purchase and reload, Mint wallet credit, acquisition and investment, Caravan acceptance, later damage, Chapter 2 solo and Wanderer navigation, 528-point End Zone, Horatio's crowned Small Straight and seven developed Forged Dice. Authenticated tests use local Worker identities. Google account consent was not exercised live.
* Full suites supplied the remaining branches. These include all Kingdom Trials, equipment, AP, Magic, Items, shared controls, wagers, Quicken/Flurry, Adrenaline, Last Stand, shared recovery, counterattacks, exhaustion, ties, Knockouts, stalemate, mandatory retries, Escape Rope, two-Heart teaching, voluntary assistance, terminal loss and reload. Matched Police commands produced identical snapshots at Standard, Accelerated and Instant. Scoring checks cover PIPS, MULT, XMULT, Charge, retriggers, Free Plays, movement, transfers and Scorecard refresh.
* Quest and relationship tests cover eligibility and fallback, introduction and Skip, Favor, Growth, education, Hunter and Pelt, Collector, Cargo and Forged/Fragile delivery, partial selection, Hexer, Cartel, Police options and debt. Economy coverage includes selling, Training, Forge/Fusion, Furnace, Jackpot, Golden effects, Interest, duplicate protection, Bust, Bad Dream and Time Machine. Royal Bank still defers unsafe provisional awards as [documented](../../playtesting/phase-6b/README.md).
* The 47-Flame registry, previews, scoring families, Bonfire, sustained effects, All In, Double or Nothing, Burn It Down and Full of Grace were exercised through the existing suites. Inferno checks include contribution evidence, anonymous and recognized visits, no Deal, rewards, rejection cooldown and rewind. Coverage is representative across intersections, not exhaustive for every combination.
* Local account, profile, record, display name, settings, history, reconciliation, cross-device, interrupted save, offline recovery, duplicate, oversized upload, archive, Scenario, Daily issuance, forged action rejection, accepted prefix, cutoff, leaderboard and award checks use test data. Live identity and storage confirmation belongs to rollout.


## Optimized presentation and performance

Final combined run h1ship passed **16/16** in 139.2 s including 67.758 s for clock-22. These are elapsed test times with automation. Local [19 screenshots](../../../artifacts/phase-6h1/images/) include [320 px](../../../artifacts/phase-6h1/images/round-320.png), [landscape](../../../artifacts/phase-6h1/images/round-844.png), [allied inspection](../../../artifacts/phase-6h1/images/allied.png), [Mint](../../../artifacts/phase-6h1/images/mint.png), [investment](../../../artifacts/phase-6h1/images/invest.png) and [landmark damage](../../../artifacts/phase-6h1/images/damage.png). The shared header, linked definitions, short cards, Quest and Trial details, lighting, receipt and signature were readable. No blocking clipping or stacked Dice found. Landscape users may need to scroll. The redundant article before KING HORATIO in board inspection is a minor copy issue.

Windows headless Chrome, CDP after forced GC, decimal MB. Counts are observed samples. GC perturbs timing. Ready Dice surfaces are a proxy for rendering, not counts of WASM allocations or active WebGL contexts.

| Surface | JS heap MB | Nodes / listeners | Observation |
|---|---:|---:|---|
| Landing | 7.15 | 93 / 330 | 1,861,468 transferred resource bytes excluding document, p95 frame interval 33.3 ms |
| Ordinary Play | 12.60–13.05 | 643 / 611 | Five ready canvases, 648 / 624 in landscape. Gameplay p95 16.8 ms, longest task 71 ms |
| Camp | 9.80–10.07 | 650 / 554 | No missing controls |
| Damaged map | 12.69 | 335 / 601 | p95 16.8 ms, longest task 66 ms |
| Solo inspection ×12 | 13.99 → 14.39 | 1,218 / 610 | 12 ready surfaces |
| Allied inspection ×12 | 14.73 → 15.13 | 1,442 / 654 | 14 ready surfaces |
| Fresh replacements 0 / 2 / 8 | 11.78 → 13.70 → 14.93 | 599 / 610 | One document, five ready surfaces, origin estimate stable at 81,920 bytes |

After Play the origin estimate was 163,840 bytes. Longest observed IndexedDB read/write transaction at 320 px was 75.3 ms, including transaction lifetime. Origin estimates include overhead. Longer histories reached 554 commands in replay verification. We did not separately time every transition or long-history write. A separate optimized pass sampled 705.75 MiB aggregate Chrome private memory. The dense development allied restart check repeated the second jump (29.08 → 48.39 MB) then held at 48.36–48.40 through eight with one document, 1,909 nodes, 634 listeners, 13 canvases and one Worker. Optimized restart growth slowed with stable counts. No major sustained leak established in these bounds. An eight-restart sample cannot prove a long-term ceiling.

**Device follow-up.** On iOS Safari and Android Chrome check cold load and slow networks, orientation, safe areas, touch scroll and Play, seven moving Dice, all three boards, Skip and reduced motion. Repeat Chapter transitions and restarts, background during transfer, resume offline, reconnect and verify the same wallet and Daily prefix. Check heat, frame pacing and context recovery on lower-memory devices.

## Resource and repository checks

Peak monitored workload private memory was **2,873 MiB** during initial oversized upload. Final oversized and remaining Worker peaks were 2,744 and 2,611 MiB. Unit 776, application 2,078, optimized 2,071 and build 994 MiB. Watch-free browser batches restarted with current sources. Vite and runner observation peaked at 609 MiB on the final pass and 652 earlier. No runaway growth or port exhaustion observed. No workload server left running.

Minimum free RAM 8,655 MiB, maximum committed 41,555 / 81,904 MiB (50.7%), minimum remaining commit 40,349 MiB and maximum 741 distinct high TCP ports. Guards remained 4,096 MiB workload, 8,192 MiB free RAM, 80% system commit, 16,384 MiB remaining commit and 8,192 high ports. No threshold breach. Retain sequential batches given the small free RAM margin.

Tracked-file export built with the installed parent dependencies in 6.3 s at 963 MiB. The entry bundle index-qyalTWcR.js matched the candidate byte for byte by SHA-256. This checks tracked completeness with existing dependencies. Use npm ci at release. The size inventory found no duplicates. Candidate tracked bytes 10,902,786. Largest files effects.ts (301,727) and existing required roll_call_dice.riv (300,669). No new binaries, credentials, private environments, local DBs, generated reports, recordings or diagnostic logs in the release diff. Only the environment example is tracked. Generated evidence remains ignored.

### Reproduction

From the checkout with installed dependencies and Chrome, run these separately in PowerShell. Use fresh labels and output paths on repetition. Use the Worker settings only in the local verification shell. Review monitor logs under artifacts/memory-performance before advancing.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m rcBuild cmd.exe /d /c npm run build
python $m rcSmoke node scripts/smoke-production.mjs
python $m rcSize python scripts/repo-size.py
$env:GUARDIAN_STUDY='1'
python $m rcUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1 --reporter=verbose
Remove-Item Env:GUARDIAN_STUDY
./docs/stabilization/phase-5f/browser.ps1 -Prefix rcApp -OutputRoot artifacts/phase-6h1
$env:NODE_OPTIONS='--max-old-space-size=1408'
$env:WRANGLER_SEND_METRICS='false'
$pw='node_modules/@playwright/test/cli.js'
python $m rcLarge node $pw test -c playwright.worker.config.ts --workers 1 --trace off --output artifacts/phase-6h1/rcLarge -g 'oversized Daily upload'
python $m rcWorker node $pw test -c playwright.worker.config.ts --workers 1 --trace off --output artifacts/phase-6h1/rcWorker --grep-invert 'oversized Daily upload'
python $m rcShip node $pw test -c docs/releases/phase-6h1/check.config.ts --workers 1 --trace off --output artifacts/phase-6h1/rcShip
git diff --check 989988b..HEAD
```

## Deployment runbook · future approval only

1. Reconfirm main, dev and the current Cloudflare version. No GitHub Actions workflows were reported and the repository defines no automatic deployment pipeline. Check Cloudflare Workers Builds, branch filters and any external Git hooks **before pushing**. The previous deployment used Wrangler. Read access does not establish publish permission.
2. Target [rollcallinferno.com](https://rollcallinferno.com). Despite its name, **roll-call-staging** is the existing production Worker. Confirm wrangler.jsonc and dashboard bindings DB → D1 roll-call-staging, SNAPSHOTS → R2 roll-call-staging-snapshots and ASSETS → dist with SPA routing. Confirm hourly cron `17 * * * *` for maintenance and Daily processing. Check D1 migration history through 0015_active_scenario_save.sql and backup availability. No migration, new bucket, storage rewrite or job registration required.
3. Verify ROLL_CALL_BASE_URL, ROLL_CALL_ADMIN_EMAILS, ROLL_CALL_DIAGNOSTICS and existing secrets ROLL_CALL_BETTER_AUTH_SECRET, ROLL_CALL_GOOGLE_CLIENT_ID and ROLL_CALL_GOOGLE_CLIENT_SECRET. Check Google callback https://rollcallinferno.com/api/auth/callback/google. Keep credentials in provider settings. Confirm Wrangler authorization and the intended account.
4. From a clean candidate checkout run `npm ci`, `npm run build`, `node scripts/smoke-production.mjs` and `npx wrangler deploy --dry-run --outdir dist-worker` under monitoring. Confirm no unreviewed changes. The standalone Node/SQLite build is an alternative server. No separate production Node host was identified.
5. **Protect the active Daily before switching.** Confirm the old service has issued today's challenge via the normal authorized Daily read. Record ID, seed, ruleset, start and cutoff. Avoid the rollover window. D1 inserts on conflict do nothing and reads back the stored row. Prior historical gates remain, December 23 uses 21, and the earliest eligible start for 23 is **2026-12-24 07:00 UTC** (02:00 Eastern). If deployment is later, an already issued day still wins. The first eligible unissued day gets 23. Never edit an existing leaderboard row to force activation.
6. Only after separate authorization, publish reviewed dev, integrate into main and push main in the established workflow. If an automatic build is attached, let that single pipeline publish. Otherwise run `npx wrangler deploy --keep-vars` once from the verified tree. Ship Worker, authoritative rules and static client together. Do not upload the frontend ahead of the verifier. Record the new version and traffic allocation.
7. Check fresh HTML and hashed assets, refresh old tabs and invalidate stale HTML only if necessary. No service worker update required. Verify guest entry at 23 and recovery at 21, unchanged active Daily and accepted prefix, next rollover at 23, leaderboard and historical records. The owner should verify Google sign-in, profile, cloud write, second-device continuation and logout with a dedicated account. Check error rates, storage and scheduled execution. None of these live write checks were performed here.

### Rollback

Before any 23 writes or issuance, reconfirm the previous version then use `npx wrangler rollback 0523931a-013c-47d1-b838-01f60e86b944` to return code and assets together. Verify HTML, bindings, auth and current Daily again. Reconcile main against 989988b via reviewed revert before any later automatic publish. No reverse migration. **After 23 saves, submissions or challenge issuance, retain 23 readers and verification.** Fix forward with the last good compatible bundle, preserving the issued ruleset and disabling new entry if necessary. A blind downgrade can strand new saves or reject legitimate commands. Never roll back player data or rewrite the Daily to match older code.
