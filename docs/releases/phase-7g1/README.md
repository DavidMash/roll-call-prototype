# Phase 7G.1 • Human playtesting release

[Production](https://rollcallinferno.com) uses the Cloudflare Worker named `roll-call-staging`, its static assets, D1 binding DB, R2 binding SNAPSHOTS and hourly cron at minute 17. The name predates the custom domain. The Node/SQLite server is local and has no separate live host. SQLite 0013 belongs only to that runtime.

## Activation

New campaigns use revision 34, including the approved POWER profiles and economic rules. No new commands or save fields. Existing runs keep their registered revision. Daily registration pins the December 29 Eastern window to 23. The first unissued window starting December 30 at 07:00 UTC (02:00 EST) or later uses 34. Registration reads back the stored row after insert-on-conflict, including for overlapping requests. Never replace an issued row or manually regenerate a competition.

The production client mounts Hybrid artwork and uses campaign presentation for new Daily runs as well as Free Play. Scenario presentation remains separate. The Smith says “You can now Forge Dice at Camp.” Short screens retain menu access and keep the highest Camp watcher below the moon. The build marker uses the first twelve hexadecimal Git characters from Workers Builds, Pages or ROLL_CALL_BUILD_SHA, falling back to 7g1. It appears in the root data-build attribute and bounded feedback diagnostics. D1 0016 adds a nullable diagnostics column to playtest_note. Existing records need no rewrite.

## Reproduction

Use one worker and the [resource monitor](../../audits/memory-performance/monitor.py) for each workload. Run TypeScript, both builds, Worker dry run, Vitest with --maxWorkers=1, and Playwright with --workers=1 --trace off in file batches. Use playwright.worker.config.ts for local Worker verification and isolate the oversized request with NODE_OPTIONS=--max-old-space-size=1200. The application suite includes explicitly versioned historical fixtures. Optional media and analysis generators stay opt-in.

After building dist, run `node node_modules/@playwright/test/cli.js test -c docs/releases/phase-7g1/check.config.ts --output artifacts/phase-7g1/optimized`. The test host serves only optimized assets. Fresh guest entry and reload use the normal application. The test host also seeds IndexedDB with journey stops (clock-22) and controlled battle, settlement, Engulfment and conquest fixtures. Review selectors and pilots must never be needed by the production bundle.

Three fresh Chrome processes at 390 × 844 recorded maximum cold opening frame gaps of 316.8, 317.0 and 350.3 ms. Warm maxima were 16.8, 16.9 and 16.8 ms. A trial using a readback-oriented canvas gave cold maxima of 316.9, 350.3 and 300.3 ms and warm maxima of 33.4, 33.3 and 16.8 ms. Reverted the trial. The early interruption during the dim clearing fade remains a device check. No artificial wait or choreography change. See [opening.cjs](opening.cjs).

## Operations

Before changing production, check current deployments, remote D1 migration status, Time Travel bookmark and previous Worker version. Preserve binding and secret configuration. Apply additive D1 changes before publishing main. Push verified dev and merge with both parents. Publishing main triggers Workers Builds and Pages. Check both GitHub integrations and the Worker version serving the custom domain. Avoid a duplicate manual publish.

Run `node docs/releases/phase-7g1/live.cjs MAIN_SHA` in the checkout for the isolated public guest smoke. Never issue a ranked result for this check. Verify Google sign-in, authenticated save and note retrieval with the designated tester. Guest gameplay stays local. Check the feedback build and revision against the active session, then compare accepted, locally durable, queued, acknowledged and archived action positions separately.

Before new writes the previous Worker can restore service with the additive column present. After revision 34 writes, protect those saves and issued Dailies. Prefer containment and a forward fix. Do not roll back the database over subsequent player activity. Keep recovery bookmarks outside Git.

## Preflight record

Started on dev at 5c987c0. Application, server and Worker type checking, production client/server builds and Wrangler dry run passed. Vitest passed 3,065 tests with 21 skipped. Reconciliation by file and test title against the final 1,285-test Playwright list found 1,131 passes and 154 configured skips, including optional captures. All 54 local Worker cases passed across the initial run and targeted reruns. All nine optimized journeys passed together. The guest test uses real new game creation. Controlled IndexedDB checkpoints include a seeded path through the Smith and independent fixtures for POWER, settlement and Item selection, conquest and Engulfment. The oversized Daily case passed separately with a 1,200 MiB Node heap limit.

Available memory guards stopped the first oversized upload, a video batch, a geometry rerun and a redundant Worker repeat. The stopped processes were cleaned up. Split browser runs passed. The Worker repeat stopped after the earlier suite had already been covered. Preflight peak workload private memory was 2,960 MiB rounded up, minimum available 8,100 MiB at interruption, maximum commit 59.85%, minimum headroom 32,887 MiB and peak distinct high ports 652. No tracked generated media or new binary dependencies. Full hardware and final certification remain separate.
