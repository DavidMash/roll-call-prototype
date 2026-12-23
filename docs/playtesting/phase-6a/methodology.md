# Evidence and reproducibility

## Identity and preservation

- Normal Free Play snapshot v1. Run `roll-1ulvv9w-1gxjgop:489b101e-5471-47e8-a37b-6002185f7dd6`. Seed `roll-1ulvv9w-1gxjgop`. Gameplay 21, tag ending cartel-v21. Recorded game version 0.1.0. Release and inspected checkout `989988b9bb0f06e82748daf71098bfed28214e79`. The save does not attest a bundle hash. Release timing and exact gameplay replay strongly support the match.
- One matching post-release run in the configured owner's recent archive, 19 mid-run notes and one overall submission joined by run ID. No other player’s feedback was used. Last completed R16, ended lost at R17 on attempt two. D1 creation 2026-12-22 18:55:02.717 EST, last activity 20:03:41.580, final feedback 20:05:01.570. Archive times are server observations, not guaranteed input timestamps.
- Production access used only owner-filtered D1 SELECTs against run_summary, playtest_note and account ownership, and a single R2 GET of the corresponding immutable archive. No live session, writes, save import, submission or account changes. Raw materials under ignored artifacts/phase-6a (summary.json, notes.json, archive.json, trace.jsonl and report.html). Monitor logs under ignored artifacts/memory-performance. No credentials or personal account identifiers in the report.
- Exact archived bytes 1,141,950. SHA-256 matched D1 archive_hash, 70e9b055ef418715aefcf405185dc89e96f6fca1644c054016034e44c184bb31. The original submissions are reproduced verbatim in notes.md. Their anchor is the latest accepted action at submission. No reliable device, preview, click or dwell trace. See worker/r2RunArchiveStore.ts and worker/migrations/0003_run_explorer_and_playtest_notes.sql.

## Evidence classes

1. **Observed** means stored feedback, timestamps, action inputs, history awards, receipts and terminal save. Chapter-local numbering is paired with global Round and attempt. The last snapshot is rolled back, so use the attempt-finished events for Bust scores.
2. **Reconstructed** means the release engine's newRun and dispatch, guardianLaunch, replayBattleStep, restoreBattle and compactCore. Restore the recorded ledger owner ID before battle. Compare encoded accepted actions and every event chunk. Compare final compact state excluding only debugTrace. The live bounded buffer recorded truncation at A148 versus A147 offline, with different dropped counts. No explanation assumed. The original is preserved. NPC commands are replayed from the archive, not a new tactical search or an independent certification of controller optimality.
3. **Matched engine tests** replay the same selected Hand from a clone with one factor removed at a time. Explicit R17 command branches stop on the first transition out of the Round. The alternative Pair is drawn from a bounded scan of exact legal selections, up to 64 combinations per Hand and 100 legal candidates per decision. It is not a globally optimal policy. Card and Flame contrasts are isolated. No synthetic outcomes added to observed totals.
4. **Arithmetic estimates** use exact integer awards, decimal ratios rounded for presentation and engine raw decimal strings for the ×3 illustration. Timing budgets use configured banner values. Logarithms in the chart affect pixels only. Round denominators exclude Treasuries and battles unless explicitly indicated. All Hand statistics include failed attempts and personal battle events once. Team receipts are not added again. Percentages are rounded for readability only.
5. **Design judgments** and confidence are separate from the measured data. First-play losses, ally outcomes and long-run stability cannot be inferred from one experienced player. No player-device performance measurement was attempted.

## Offline reproduction

From the repository root with the owner's preserved files and installed dependencies. Use fresh monitor labels. Commands below make no production requests. The TypeScript file is an offline executable bundled with esbuild, excluded from the application.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
$d = 'docs/playtesting/phase-6a'
$a = 'artifacts/phase-6a'
python $m reviewBundle node_modules/@esbuild/win32-x64/esbuild.exe $d/replay.ts --bundle --platform=node --format=esm --outfile=$a/replay.mjs
python $m reviewReplay node $a/replay.mjs
Get-Content artifacts/memory-performance/reviewReplay.log
python $m reviewTables python -X utf8 $d/analyze.py
```

The table script regenerates measured appendices, the original feedback register with its authored interpretations, and HTML from the Markdown. Keep raw evidence private. No production credentials needed for reconstruction. The seed alone cannot reproduce decisions.

## Verification scope

Sequential monitored archive retrieval, bundle, replay, scoring alternatives, geography and report checks. The final replay used about 241 MiB private process-tree peak in 10.5 seconds, including diagnostic overhead. No Vite, browser, external test account or Worker server was launched. Full application and Worker suites were outside this read-only design review. Revisit them for implementation and integration. Original visuals, animation frames, accessibility settings, button failures and cross-device latency require a targeted observed retest.
