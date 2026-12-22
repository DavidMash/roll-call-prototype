# Phase 5G release

The default snapshot tag ends in `cartel-v21`. Free Play and ranked Daily follow the run's pinned rules. Historical tags 1–20 still decode. Scenarios keep their authored setups. No schema change, save retirement, backfill or data deletion is required. Signed-out guest saves use a separate local IndexedDB. Sign in from the regular landing page for cross-device play.

The shipped campaign includes the seven Guardian Trials, map travel, Chapter interactions, teaching and intervention, battle powers, rewind, and Cartel encounters. Development routes, lab loadouts and debugging overrides stay gated. The existing restricted admin animation tool retains its account check.

## Ranked reset

The D1 challenge row owns the seed and revision for the whole leaderboard. Existing rows win. The first new revision 21 day starts December 23, 2026 at 02:00 Eastern. Saves for competitive revisions are checked before publication by replaying from the issued setup or an exact previously verified prefix, including controller choices, events and final state. No production test scores were submitted.

## Reproduction

Use one process tree at a time with `python docs/audits/memory-performance/monitor.py LABEL COMMAND ...`. Use unique labels. Logs are local under `artifacts/memory-performance`.

- `cmd.exe /d /c npm run build` includes TypeScript, client and server. Run `node scripts/smoke-production.mjs` and `node node_modules/wrangler/bin/wrangler.js deploy --dry-run --outdir dist-worker`.
- Set GUARDIAN_STUDY=1 for `node node_modules/vitest/vitest.mjs run --maxWorkers=1`. Includes dispatch-147 across five Chapters.
- Run `./docs/stabilization/phase-5f/browser.ps1 -Prefix gApp -OutputRoot artifacts/phase-5g` for monitored browser batches.
- Use `node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers 1 --trace off` with process-local NODE_OPTIONS=--max-old-space-size=1408. Run separately with `-g "oversized Daily upload"` then `--grep-invert "oversized Daily upload"`.
- Use `node node_modules/@playwright/test/cli.js test --config playwright.release.config.ts --workers 1` for the optimized guest journey. Set ROLL_CALL_LIVE_GUEST=1 only for the signed-out production check. Seed clock-22 plays through the first Guardian and Inferno to the Hunter.

## Operations

The existing Cloudflare service named roll-call-staging serves rollcallinferno.com. Publish the built assets and Worker together with Wrangler deploy --keep-vars. Confirm the entry asset and session endpoint. Check Google sign-in, save and resume on a second device, Daily entry and profile with an authorized test account. Leave existing records intact.

For emergencies use `npx wrangler rollback 0c00bcdf-bb84-4e0b-9d0a-f378e5074857 --message "Revert campaign release"` and verify the public entry asset. This reverts code and assets only. Older code may reject newer snapshots and challenges. Prefer a forward fix once new runs exist. Do not overwrite saves, reissue the current Daily or delete results.

## Preflight results

All 2,379 Vitest cases passed on the final run. The 676 application checks had 13 initial failures. Focused reruns passed all affected cases and an additional revision 21 case. Three timing-sensitive cases passed unchanged. Fixed an interrupted Camp currency display and separated historical fixture expectations from current campaign coverage. The optimized guest journey also passed locally.

All 54 local platform cases passed in two batches. An earlier combined run stopped at 8,187 MiB free system memory with 3,081 MiB process-tree peak. Separate runs peaked at 2,760 and 2,438 MiB. An interrupted 6,741,606-byte upload resumed and grew incrementally to 18,279,035 bytes. A single update over 16 MiB still fails with 413. Sync regularly to preserve an incremental base.
