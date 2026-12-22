# Phase 5B.6B.1 · Windows development resource audit

20 December 2026, local time (Eastern). Measurements are for this checkout including the existing 5B.6C work. No rule, asset, persistence, network or machine settings changed. Local samples live under ignored `artifacts/memory-performance/`. Treat process metadata and diagnostic logs as private.

## Two incidents, different resources

| Local time | Evidence | Interpretation |
|---|---|---|
| Dec 18 06:44 and Dec 19 05:49 | System resource exhaustion 2004 identified Node processes with 108,507,439,104 and 99,788,861,440 private bytes respectively | Repeated extreme process growth. Earlier project ownership unknown. |
| Dec 19 12:05 | Two Application 1001 reports for Code.exe, AppHangB1 | A hang, without a corresponding causal stack. A Dec 16 extension-host termination was also a different incident. |
| Dec 20 01:51:24 | Windows 2004 recorded 136,279,494,656 committed of 136,538,812,416 bytes (99.81%). Physical usage 27,846,365,184 of 33,459,597,312 bytes. V8 unit log failed allocating HashMap::Initialize. | System commit was practically exhausted even with about 5.2 GiB physical headroom. Allocations in unrelated applications could fail. |
| 01:52:40.410 | VS Code main.log recorded renderer gone, crashed, code -36863 | 76 seconds later. Commit pressure is the strongest explanation for this crash. No dump or direct renderer allocation failure establishes causality for every crash. |
| 08:34:51.896 | Phase 5B.6C Playwright trace shows Chrome ERR_NO_BUFFER_SPACE loading Mantine notifications CSS before the battle UI initialized. System Tcpip **4231 at 08:34:51** says global TCP ephemeral port allocation failed. | High confidence port exhaustion explains this failure. No evidence tying it to physical RAM exhaustion or the lead-change logic. |

The 01:51 event names node.exe PIDs 27544 (59.15 GiB) and 40220 (42.75 GiB), together about 80% of all commit. Earlier process observations associate these with review Vite servers 4007 and 4008 respectively. Event 2004 itself supplies names and PIDs, not full command lines. PID 40220 grew from 21.88 GB at 00:37 through 33.72 at 01:13 to 45.60 at 01:46 and 45.91 at the event. PID 27544 already held about 63.5 GB despite custom watcher exclusions. A third Node held about 1.13 GB. The historical server PIDs have exited. This is strong evidence of pathological growth, **no identification yet of the retaining allocation**. A new process on the same port is a different process.

The two exhaustion mechanisms can share workload pressure from prolonged testing, repeated clients, concurrent servers and filesystem churn. A listener alone uses very few TCP endpoints. The two events were hours apart. No evidence establishes a single leak, that sockets accounted for 102 GiB of private commit, or that VS Code caused the TCP incident. No positive evidence for a GPU crash, runaway TypeScript server, extension, Codex output or terminal scrollback as primary cause. Local logs inspected were small (largest artifact log about 219 KB), which cannot measure prior terminal buffers. Avoid expanding full state, base64, traces or large assertion diffs in terminals.

## Capacity and ownership

Windows reported 31.16 GiB usable physical memory, about 18.2 GiB available and 22.69 of 79.98 GiB committed at first inspection. Automatic page file 49,994 MiB, 766 MiB used, reported peak 14,642 MiB. The commit limit varies over time. Final cool sample 18,482 MiB available and 21,837 of 81,904 MiB committed. Use private bytes for summed process estimates. Working sets include shared pages. System commit also includes non-process allocations.

Initial inventory included 13 Node processes (~3,015 MiB private), 14 Code (~2,046 MiB, largest ~410), Codex (~111), 14 existing Chrome (~2,216, largest renderer ~743). No identifiable residual test Chromium, Vitest, detached simulation, Playwright, esbuild, workerd, Wrangler or separate tsserver workload. Some Node processes serve other checkouts or tools. Sanitized samples retain PID, parent, creation time, checkout match, coarse command tag, private and resident MiB, cumulative CPU seconds, handles and sockets by PID. CPU seconds are not instantaneous utilization.

| Roll Call server | PID | Private MiB / handles | Disposition |
|---|---:|---:|---|
|4000|8396|1,180 / 47,602|Existing npm/Vite chain preserved. 847 MiB resident at idle. Reached roughly 3.4 GB private during investigation. After config reload 1,823 MiB private, 1,717 resident, 1,511 handles.|
|4002|12168|205 / 258|Stopped|
|4003|38172|210 / 258|Stopped|
|4005|44088|214 / 256|Stopped|
|4006|47596|294 / 256|Stopped|
|4007|50092|167 / 5,915|Stopped|
|4008|45000|202 / 264|Latest review server preserved, watch disabled|

Removed only five detached, inactive project review servers identified by checkout, command, earlier phase instructions, missing launcher and repeated socket checks. About 1,090 MiB private and 6,943 handles released. No observed listeners on 4001, 4004, 5173, 5174 or 8787 at baseline. 4000 and 4008 still listening after checks. No unrelated app terminated.

## TCP findings

Both Windows TCP ranges start at 49152 and cover 16,384 numbers. IPv4 exclusions observed at 50000–50059 and 54288. There were ten Tcpip 4231 events in the reviewed 14 days, including Dec 16, 17 and 18, and no 4227 found. The event does not identify who occupied the ports. There is no historical process socket census at failure.

* Idle had 211 rows (108 established, 65 listening, 33 TIME_WAIT attributed to PID 0, five CLOSE_WAIT). OVRServer_x64 37028 held 40 established, 10 listeners and one CLOSE_WAIT. RemoteDesktopCompanion 15324 held 23 established and four CLOSE_WAIT. Existing Chrome utility 17128 held 15 established. Both remaining project servers had one listener each. No continuing project CLOSE_WAIT buildup.
* 149 distinct high local TCP numbers (~0.91% of one range). This is a pressure indicator only. Families can overlap, exclusions and bound sockets matter, and connection tuples can reuse numbers. Never infer exact remaining capacity by subtracting TCP row counts.
* One focused application test raised system TIME_WAIT 35 → 45. Five repetitions raised it 73 → 113. Ten sequential fresh contexts made 2,720 requests over 70 accepted loopback sockets. TIME_WAIT went 39 → 110. Thirty made **8,160 requests over 210 sockets** (seven concurrent maximum, zero active after shutdown). TIME_WAIT 111 → 326 peak → 324, CLOSE_WAIT 7 → 8 → 7. High numbers peaked at 447 (~2.73%). Later TIME_WAIT fell to 254 and then 54 and CLOSE_WAIT was confined to the two unrelated services. These are shared system counters.
* Fresh isolation costs connections even with browser reuse. Vite module requests mostly reuse sockets. At this measured rate even 604 such single-page contexts would create ~4,228 sockets over the entire run, before retirement. Real tests can open multiple pages, workers, APIs and navigations. No evidence these probes alone would exhaust the pool. Preserve test isolation. On recurrence capture PID/state, bound ports, remote destination grouping locally, handle trends and commit **during** the spike. Avoid retry storms.
* Previous full run 603/604, then six unchanged isolated passes across two servers ([report](../../npc-battles/phase-5b6c/README.md)). Same lead-change case passed here in 1.6 s. Historical failure remains real.

## Development tooling and changes

Local files / MiB were artifacts 37,086 / 3,403, .wrangler 88 / 1,125, node_modules 85,188 / 2,419, docs 503 / 43, src 427 / 4.7, tests 95 / 1, dist 16 / 7.7, dist-server 14 / 2.8, .git 2,990 / 89. Git ignores do not configure Vite. Old review logs show generated trace HTML prompting reload. TypeScript, Vitest and Playwright already scope discovery to application and test paths.

| Same checkout, isolated Vite | Peak private MiB | Settled RSS / post-GC heap MiB | FSEventWrap |
|---|---:|---:|---:|
| Before |1,166|800 / 222|47,454|
| Filtered probe |223|176 / 58|1,248|
| Final config |227|177 / 58|1,248|

High confidence, development only. The final source watcher still lists src/game/engine.ts and three batches of 40 generated file writes produced zero observed churn callbacks. Changed vite.config.ts and .vscode/settings.json to omit generated captures, runtime data, test reports, coverage and builds from watches or search. No global settings. This removes ~939 MiB of measured cold peak, not proof of fixing the earlier multi-hour growth. Repeating 30 contexts with watch off kept the module graph at 277 and server + driver post-GC heap at 137 → 130 → 131 MiB (loads 5/10/30), RSS 489 → 487 → 488. A standalone production preview plus driver used 240 MiB idle RSS and 258 developed. Neither belongs in player memory.

## Browser and graphics

390 × 844 headless Chrome, one clean context, actual built client from Vite preview with local API stubs, then separate development sessions. Developed seed uses seven Forged Dice including Cargo, Kingpin, Bootleg, Black Market and Vintage, two Flames and three Items. Values in MiB, nearest process sample to stage, renderer and GPU process included in Chrome total. JS columns are before forced GC, used after GC and allocated after GC. These are Windows desktop figures, not mobile budgets or VRAM.

| State | Chrome private | Renderers | GPU process | JS before / after / allocated | DOM nodes / listeners |
|---|---:|---:|---:|---:|---:|
|Production landing|292|124|104|7.3 / 6.4 / 6.8|110 / 333|
|Five Basic|388|151|169|14 / 10.9 / 11.8|616 / 617|
|Seven Forged|402|170|164|32.7 / 11.3 / 14.1|808 / 659|
|Five Basic DPR 3|495|155|272|15.1 / 10.9 / 12.3|616 / 617|
|Seven Forged DPR 3|517|179|269|29.5 / 11.4 / 14.6|808 / 659|
|Dev ordinary five / seven|505 / 546|243 / 287|170 / 160|25.7 / 27.4 used|638 / 830 nodes|
|Dev Hunter nine Dice|552|288|164|50.4 / 24.1 / 26.9|2,285 / 573|
|After eight inspection and Details cycles|588|320|167|26.6 / 26.1 / 27.7|2,303 / 574|
|Forged Hunter|619|354|162|52.1 / 24.1 / 27.9|2,432 / 566|
|Ten Dice equal|650|356|189|48.6 / 23.5 / 26.1|2,242 / 576|
|Twelve Dice Enforcer, loads 1–3|603 → 625 → 654|317 → 339 → 362|182 → 181 → 187|25.6 → 25.5 → 25.5 used|2,686 / 624 each|
|NPC planning fixture|638|345|189|29 / 25.5 / 26.6|2,315 / 563|
|Integration → settlement|627 → 613|333 → 327|187 → 180|23.4 → 22 used|1,901 → 232 nodes|

Production Chrome peaks 458 / 605 MiB (DPR 1 / 3), dev dense route session 740 MiB. Returning to landing reduced used heap to 7.2 production and 20 dev (19.1 initially), dev Chrome still 626 vs 399 at entry. Full document navigation can retain browser caches. No persistent post-GC JS staircase demonstrated. The 45 MiB renderer rise across three dense navigations merits a longer same-process GC/native test. Do not assume a leak or full release.

* src/RiveDice.tsx uses useRiveFile and per-Die useRive with intersection handling and hook cleanup. One production .riv request per game navigation. Two matching URL paths in development may include module loading. No demonstrated duplicate runtime or per-Die binary download. One observed exported WASM memory of 17,498,112 bytes stayed level in sampled gameplay. CDP backing storage ~2.3 MiB production vs ~33 MiB dev is a separate metric, not additive to private memory.
* Five visible 380 × 220 backing stores became 1140 × 660 at DPR 3. Nominal single RGBA layer 1.6 → 14.4 MiB across five. The GPU process increased by ~100 MiB. Both battle boards can stay mounted. Live canvas counts matched Dice. Nine initial 2D contexts became 17 cumulative creations after eight Details cycles, still nine mounted, two cumulative WebGL2 contexts, one outstanding animation frame and three tracked timers. At settlement zero mounted Dice, zero outstanding page frames and one timer. Production basic had five timers and one frame. No claim about all offscreen contexts, native artboards, visibility-specific frame work, decoded file count, detached nodes, framebuffers or texture ownership from these proxies.
* One NPC Worker observed and zero on the subsequent equal fixture. src/dev/NpcControls.tsx lazily creates the Worker, terminates on disposal or abandoned planning, and keeps 12 inspector entries. No evidence of accumulating Workers. Navigation probes were document loads, not extended in-place resets. Physical-device GPU, long Free Play chains, repeated same-document Camp cycles and 50 Chapters of actual browser rendering remain unmeasured.

## Engine, history and replay

engine.ts here uses route-15 with synthetic 10^80 Inferno multiplier for short hands, campaign suggestions, legal selection fallback, ledger commit/compaction every action and export/import into a fresh MemoryRunRepository. This measures retention of an in-memory repository as well as runtime, not just the live board or actual IndexedDB RAM. MB and KB decimal below. V8 serialized sizes approximate payloads, not object heap sizes. Columns overlap.

| Chapters | Commands | Portable JSON MB | State / checkpoint KB | Runtime actions / events KB | Post-GC heap MB | Export heap delta MB |
|---|---:|---:|---:|---:|---:|---:|
|1|39|0.089|24 / 7|1.6 / 55|28.5|1.7|
|5|194|0.424|60 / 9|8.1 / 115|30.7|7.0|
|10|387|0.859|64 / 11|8.5 / 119|32.8|11.3|
|25|987|2.225|82 / 16|8.4 / 119|36.9|14.6|
|50|1,985|4.677|111 / 24|8.5 / 123|48.4|24.3|

At 50 Chapters import/load added a sampled 36 MB before collection. Process peak 164 MiB. Restoration checked action cursor at each milestone. No nested roundCheckpoint on checkpoint boards. src/game/rollback.ts projects a board. ledger.ts keeps history outside structuredClone via separate ledger references, copies arrays and clones new chunks. compactRuntimeLedger keeps recent actions (200 or required flight suffix), recent events plus rollback and evidence anchors, and prunes runtime stats. Archival ledger chunks still grow. src/useGame.ts queues pending writes with failure trimming. src/cloud/cloudSync.ts has queued, pending and remote references, so simultaneous portable copies, wire strings and conflict handling can be expensive without an unbounded queue. Daily verification and full history reads may materialize the archive. Browser React retainers, cloud conflicts and remote upload memory were not independently profiled.

| Fixture | Wire bytes | V8 event KB | Export / restore heap delta MB | Post-GC delta MB | Max observed replay delta MB / ms |
|---|---:|---:|---:|---:|---:|
|Trial|35,920|13|0.70 / 1.74|0.32|3.31 / 6.9|
|Forged|151,803|83|2.72 / 4.65|0.81|9.29 / 48.8|
|Extreme Kingpin|2,091,746|1,565|14.18 / 9.08|8.73|37.86 / 316.6|

src/game/battlePersistence.ts restores from the parked origin and command suffix. Probes restored before every action (2 / 8 / 12 commands). Total process peak 305 MiB. Replaying a growing prefix on every action is a stress case. Journals after settlement were 0.8–1.9 KB. Contribution history dominates the extreme case. Before/after deltas can miss transient peaks or include GC. No recursive archive chain found. Full snapshots, exact score strings, participant copies, event fan-out on retriggers and save conversion are real player costs. Profile high-effect runs and progressive archive encoding before changing compatibility or history semantics.

### NPC and simulations

src/game/npcObservation.ts projects public board information, not the full run ledger. npcController.ts builds temporary evaluations, hypothetical states and exact Hand previews. Worker messaging clones the observation. One hundred simple and ten synthetic seven-Die Forged Hunter battles ran sequentially, opponent first, zone 10, simple Chance-first reply. V8 observation maxima 4,750 / 11,514 bytes. Average nonnegative decision heap delta 3.89 / 8.90 MB, maximum sampled 12.58 / 14.10 MB (127 / 23 nonnegative samples, including observation and measurement). These overselect allocations, exclude negative GC deltas and cannot bound instantaneous peak. Process peak 130 MiB. Simple post-GC heap 27.2 / 28.0 / 28.4 / 28.8 MB after 1 / 10 / 50 / 100, complex 28.4 → 28.9 after 1 → 10. No large retained battle population. This does not establish a long-session bound.

Phase 5B.4C and 4D study.mjs append one result at a time with per-battle decision arrays. No need to keep every full board. Continue streaming, including downstream reducers. Keep paired replay comparisons bounded to one pair. No parallel 10,600-run recreation or complete census of every historical script.

## Focused verification

Sampled simultaneous private MiB of each launched tree. Seconds include setup and cleanup. Independent component maxima need not coincide. All probes finished with zero observed remaining descendants after guarded teardown. Sampling can miss short-lived processes. No retained recording process observed.

| Workload | Seconds | Peak MiB | Result |
|---|---:|---:|---|
| npm run build, initial / final |19.6 / 5.3|731 / 764|Typecheck, Vite client and server passed|
| Vitest one / two workers |25.4 / 22.8|800 / 792|Same 75 tests passed twice|
| Playwright one / five repetitions |6.6 / 17.9|1,140 / 1,147|Battle restore passed, no trace|
| Exact historical lead-change case |5.8|1,204|Passed|
| Local Worker cross-device parent |22.5|1,580|Passed|
| Production client probe DPR 1 / 3 |15.4 / 15.1|712 / 865|Includes driver and server|
| Dev dense play / 30 isolated contexts |34.6 / 44.2|1,266 / 1,184|Separate browser workloads|
| Simulation / history / replay |3.9 / 9.4 / 4.3|130 / 164 / 305|Completed|

Vitest uses scoped includes, no coverage in probe. Two-worker run largest Vitest process 576 MiB, next 269. Heavy replay fixtures dominate this focused pair. No clear two-worker penalty in this pair, little time saved. No inference about all files, global mocks or cumulative module duplication. Playwright normally two workers, per-test contexts, retain-on-failure traces (collection can still cost resources), failure screenshots. tests/setup.ts owns in-process watch-free Vite and closes it. In five repetitions combined Node peak 621 (runner including Vite up to 460, worker ~172), Chrome 587, individual renderer up to 295. Local Wrangler/Miniflare test peaked at 835 Node combined, 215 workerd, 496 esbuild, with local storage. No persistent optimizer or test listener found. No full-suite peak extrapolation. Full suites withheld given repeated OS exhaustion and lack of a long-duration upper bound. No assertions, retries or default suite sizes changed.

## Reproduction and safeguards

Windows PowerShell from checkout with dependencies, Chrome, Python and psutil (7.2.2 here). Start with inventory. Run one command at a time, inspect headroom and logs before escalating. Use fresh labels to preserve previous data. The monitor samples roughly every 350 ms plus collection time and terminates only processes observed in its own launch tree at cleanup. Do not wrap long-lived user services. It is a sampled guard, not a hard memory limit. It checks available RAM ≥8 GiB, spare commit ≥16 GiB, commit below 80%, fewer than 8,192 distinct local high ports and controlled tree ≤4 GiB. These leave substantial room above the largest 1.58 GiB sample. Recheck dynamic ranges on other hosts.

```powershell
$p='docs/audits/memory-performance'
$d='artifacts/memory-performance'
python "$p/monitor.py" before
netsh int ipv4 show dynamicport tcp
netsh int ipv6 show dynamicport tcp
netsh int ipv4 show excludedportrange protocol=tcp
Get-NetTCPConnection | Group-Object OwningProcess,State | Sort-Object Count -Descending
Get-WinEvent -FilterHashtable @{LogName='System';Id=2004,4227,4231;StartTime=(Get-Date).AddDays(-14)} | Select-Object TimeCreated,ProviderName,Id
python "$p/monitor.py" watchFinal node --expose-gc "$p/watch.mjs"
python "$p/monitor.py" build cmd.exe /d /c npm run build
node -e "for(const [src,out] of [['developed','seed'],['engine','engine']]) require('esbuild').buildSync({entryPoints:['docs/audits/memory-performance/'+src+'.ts'],bundle:true,platform:'node',format:'esm',outfile:'artifacts/memory-performance/'+out+'.mjs'})"
python "$p/monitor.py" prod node "$p/client.mjs" prod
python "$p/monitor.py" prod3 node "$p/client.mjs" prod 3
python "$p/monitor.py" dense node "$p/client.mjs" dev
python "$p/monitor.py" network node "$p/network.mjs" 10
python "$p/monitor.py" network30 node --expose-gc "$p/network.mjs" 30
python "$p/monitor.py" sim node --expose-gc "$d/engine.mjs" sim
python "$p/monitor.py" history node --expose-gc "$d/engine.mjs" history
python "$p/monitor.py" replay node --expose-gc "$d/engine.mjs" snap
python "$p/monitor.py" vitest1 node node_modules/vitest/vitest.mjs run src/game/runBattle.test.ts src/game/battlePersistence.test.ts --maxWorkers=1
python "$p/monitor.py" lead node node_modules/@playwright/test/cli.js test tests/battleLab.spec.ts -g "records a complete lead change" --workers 1 --trace off --output "$d/lead"
python "$p/monitor.py" browser5 node node_modules/@playwright/test/cli.js test tests/battleLab.spec.ts -g "alternates ordinary" --repeat-each 5 --workers 1 --trace off --output "$d/browser5"
python "$p/monitor.py" worker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers 1 -g "campaign cross-device parent" --trace off --output "$d/worker"
python "$p/summary.py"
python scripts/repo-size.py
git diff --check
```

Compare Vitest with --maxWorkers=2 and browser with --repeat-each 1 using separate labels. watch.mjs uses current config (old baseline measured before exclusions). summary.py prints elapsed seconds, peak and remaining private MiB, Node/Chrome/workerd peaks, start/max/end high ports, TIME_WAIT and CLOSE_WAIT, minimum free and maximum commit MiB. Browser lines show Chrome, renderer, GPU, JS before/after/allocated/backing, Dice, nodes, listeners, timers, frames, workers, requests and cumulative contexts. Inspect prior trace locally and compare its wall time with the System log, Code main.log and application hang reports. Never publish raw dumps, account details or full command lines.

## Ranked next steps

1. **High confidence, low cost, local only.** Keep the watcher exclusions and AGENTS.md safeguards. Reuse one compatible review server. Close only owned temporary processes. Keep diagnostics in ignored output. Changes are AGENTS.md, vite.config.ts, .vscode/settings.json and this directory (report plus seven probes/helpers).
2. **High impact, medium effort, local only.** Before another unattended marathon, sample the long-lived server separately from the test tree. Compare watch off and filtered with the same workload, record private, heap, external, handles, module graph, commit and socket ownership every few seconds. Stop on sustained growth. Investigate native allocations if private grows with flat JS. A fresh bounded process per verification batch is safer than increasing heap limits.
3. **High confidence incident, unknown consumer, medium effort.** Add a low-frequency rolling TCP and process census around the next scheduled long suite. Keep one worker initially. Investigate connection pooling only if measured churn warrants it. No Windows tuning or weakening of context isolation.
4. **Player-facing, medium confidence, medium effort.** Profile long dense board lifetimes and real high-DPI mobile devices. Separate retained renderer/GPU resources from caches before altering Rive quality. Measure replay and save peaks on developed runs, especially extreme contribution payloads. Consider incremental archive export if supported by those measurements. No evidence currently warrants gameplay or schema changes.

