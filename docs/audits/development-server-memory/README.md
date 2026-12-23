# Phase 6E.4 · Development server memory

## Decision

Keep HMR for interactive development. Two local problems were reproducible. Gameplay code reachable through the account verifier triggered **whole Vite server restarts inside one Node process**, even when accounts were unavailable. Separately, Vite merged away the explicit no-watch setting used for browser tests. Both are corrected. No game, player binary, rules revision (22), authentication policy, production service or dependency changes.

| Question | Finding in this sample |
|---|---|
| Repeated HMR? | React updates alone looked bounded. A different path under HMR, full configuration restart, repeatedly retained memory. |
| Watching alone? | A fixed cost, no sustained growth across 108 edits. Even with HMR off the watcher invalidates cached transforms. |
| Repeated requests? | Four batches of 16 navigations following warmup stayed in a narrow band in all configurations. |
| JavaScript heap? | Yes for part of the growth. Post-GC large-object space and heap increased across restarts. |
| Native or external? | V8 external and buffer counters stayed roughly flat. Much private growth is outside the reported heap. Native tooling, allocator retention and other runtime commitments remain possible. No native owner established. |
| Plateau? | Requests and corrected edits reached a practical plateau here. Original post-GC heap was still growing at 100 edits. No claim about a multi-day limit. |
| Project-specific defect? | Yes, two configuration interactions. The allocation behind every historical byte remains unknown. |
| Workflow? | One interactive process. Use a verified no-watch process for fixed-source automation. Fully exit Node when repeatedly restarting the config, especially with configured accounts. |

## Historical baseline

The [December 20 audit](../memory-performance/README.md) linked PIDs 27544 and 40220 to review servers holding 59.15 and 42.75 GiB when system commit hit 99.81%. The VS Code renderer failed 76 seconds later. Commit pressure is plausible, with no causal dump. The distinct TCP exhaustion event occurred hours later. Historical watcher filtering reduced a cold peak from 1,166 to 227 MiB. A server with custom exclusions also reached extreme size.

PID 8396 on port 4000 was first seen near 1,180 MiB and 47,602 handles. Following config reload its handle count dropped. [6E.1](../../playtesting/phase-6e1/README.md) later measured 4,442.84 → 4,442.81 MiB over 20m27s idle. [6E.3](../../playtesting/phase-6e3/README.md) measured PID 29356 at 233.34 / 371.91 / 294.52 MiB initial / peak / final. **Correction to the earlier interpretation** — that launch requested watch null but had about 1,737 handles. The identical merge path resolved watching on in C1. Treat 6E.3 as HMR-off evidence only. Its source timestamps and visual checks remain valid.

At entry 5174 (PID 29356, Dec 23 14:25:43 EST, 224.73 MiB) and 4008 (45000, 200.53 MiB) belonged to this checkout. 5187 (43972) and 5197 (52352) were other checkouts. Each had a listener only at inventory. Initial system free 11,299 MiB, commit 34,617 / 81,904 MiB.

## Method

Windows 11 Home 10.0.26300, Node 22.12.0, Vite 8.4.1, @vitejs/plugin-react 6.1.1 including React Refresh, roll-call-account-api. Baseline 16b31e1, 998 tracked files including 495 under src. npm run dev uses Vite on loopback, default node_modules/.vite dependency cache, normal HMR and watching with generated directories excluded. The earlier review command also enabled local guest play, selected strict port 5174 and disabled HMR. No account credentials or databases were copied.

Each experiment used git archive in a fresh temporary directory with an unlinked-on-exit dependency junction, private cold dist/probe-cache, guest flag, localhost 4194, one Chrome page and a separate Node Playwright driver. No production calls or writable shared saves. D used disposable local configuration, synthetic credentials and SQLite. Vite alone got --expose-gc. IPC, no diagnostic HTTP or debugger interface. An initial failure to resolve watch null stopped C1 before navigation. C3 used the corrected watch configuration. B and original A used the old config. All other things equal, cold optimization makes peaks higher than a previously optimized checkout.

- Eight warm visits, six seconds idle, 4 × 16 more navigations. Landing and resumed ordinary Free Play (seed review), Clockwork Camp, Police battle, Dense team, Inferno powers, Quest and map labs. Fixed URLs and repeated checks for rendered controls. Generated 36 small sentinel writes under artifacts, .roll-call, .wrangler, coverage, test-results, playwright-report and three dist directories. Zero generated callbacks or extra transforms in the observed window.
- Two alternating diagnostic markers in CurrencyAmount.tsx, RichDescription.tsx, game/hands.ts and styles.css. A checked served source and actual in-page JS/CSS markers. B explicitly requested changed source. C tested four cached URLs once, all stale as expected. Two mixed passes included different battle fixtures, ordinary play and reloads, eight more edits on A/B, then browser close and seven seconds rest.
- Windows private bytes, working set, PID/birth, handles, threads, direct children and established connections roughly every 250 ms. Node pre-collection, two controlled GCs with 80 ms settling intervals, V8 spaces and counters, server lifecycle, modules, source/map lengths, middleware, HTTP, WebSocket and watcher counts. Nearest Windows sample to post-GC timestamp. RSS, working set, heap, external and buffers overlap. Never sum them. Counts can miss brief peaks. No heap snapshots given ample differential evidence and snapshot risk.

## Measurements

All times December 23 EST. Private MiB following GC except peak. Nav columns exclude warmup. Targeted rows below use the same eight warm visits but omit repeat navigation.

| Case, PID, birth | Listen | Warm | Idle | Nav16 | Nav32 | Nav48 | Nav64 | Rest | Peak |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 original HMR 18192 14:49:05 |271|497|495|498|496|498|499|1334|1756|
| B1 watch only 23768 14:51:47 |340|509|509|509|509|509|510|512|964|
| C3 true no-watch 40176 14:55:27 |318|428|428|426|423|425|424|427|819|
| A5 corrected HMR 11828 14:58:40 |341|484|484|485|486|484|486|461|813|

A1/A5 saw 18,872 HTTP requests in 64 repeat navigations. B1/C3 saw 18,808. From idle to nav64 private change normalized per 100 navigations was +5.0, +1.9, −6.1 and +3.3 MiB respectively in table order, small relative to fluctuations. Post-GC heap fell 3.5–4.7 MiB over the 64 visits. These are endpoint deltas, not predictive rates.

| Edits | A1 private / used heap | B1 private / used heap | A5 private / used heap |
|---|---:|---:|---:|
|0|498.5 / 96.1|510.1 / 95.4|486.3 / 96.0|
|10|641.4 / 154.1|507.0 / 95.3|486.1 / 96.2|
|25|996.5 / 189.0|508.5 / 95.3|487.5 / 96.6|
|50|1193.2 / 240.8|510.9 / 95.3|486.2 / 96.7|
|75|1228.1 / 299.8|510.7 / 95.3|490.1 / 96.8|
|100|1319.7 / 350.2|508.9 / 95.3|488.5 / 96.8|
|108 plus refreshes|1333.9 / 366.0|511.7 / 95.8|489.6 / 96.8|

Per first 100 edits original +821.2 private / +254.1 heap versus corrected +2.2 / +0.8. The original first 50 cost +694.7 private, last 50 +126.5. Heap still gained 109.4 in the last 50. At edit 100 used heap before → after GC was 583.8 → 350.2 versus 106.8 → 96.8. Allocated heap 397.7 versus 138.6, working set 1301.7 versus 483.3. V8 external ~20.9 including ~0.2 ArrayBuffers. Resting large-object space 266.8 versus 38.5. GC notifications including forced collections 1,765 versus 304 over the entire runs. The original excess cannot all be attributed to JS.

## Mechanism and controls

| Probe | Result |
|---|---|
| U2, 8 RichDescription changes | 8 hot frames, 1 server start. Private 513 → 513, heap 100.8 → 101.1. |
| G2, 8 hands.ts changes | 9 server starts in one PID. Private 505 → 801, heap 99.3 → 205.9. Large-object space gained ~7.6 MiB per restart after the first. |
| G4, same file after correction | 1 start, 8 page reloads. Private 490 → 494, heap 100.8 → 100.8. All 8 source markers appeared. |
| D5, configured account control | Local session endpoint confirmed configured before and after one edit. Vite restarted once as required. No sign-in or real accounts. |

- The account plugin imports accountApi, which imports game validation and Daily replay. Vite included 103 src files in configFileDependencies. In Vite's installed node.js chunk, handleHMRUpdate treats a config dependency as a server restart. loadConfigFromBundledFile imports a unique timestamped ESM URL and unlinks the temporary file. File removal does not unload the module. Cumulative bundle retention fits the large-object growth, but an exact retaining path is unproven.
- A1's initial graph and change observer were stale after restart. Its graph counts after the first three edits are excluded. G2 reacquired the graph and counters every restart. The graph stayed at 301 IDs and 285 live transforms after each restart. Only 2 graph weak references remained live after GC at starts 3–9. Map mapping lengths stayed at 4,554,545. No growing live transform population explained the increase. A5 had 342 IDs throughout, 332 warm transforms and 293 at rest, 81 hot frames and 27 browser reloads over 108 edits. One connected client during use fell to zero after close, even B/C showed a transport client without hot update frames. No pending requests at rest. B observed 108 changes. React remained enabled. No evidence of a growing listener, socket or plugin collection.
- A separate runner config-loader trial failed because the module runner closed before dynamic account imports. A disposable static-import/runnerImport variant still restarted and settled at 819 MiB private after eight edits. Neither was adopted.
- In server/viteAccountPlugin.ts, only the unconfigured dev server removes src/game/ from its restart dependencies. Those files still receive browser invalidation. Unconfigured API paths cannot run the verifier. Config, backend and environment edits retain normal restart behavior. Configured accounts deliberately retain game verification reloads to avoid stale rules. Recheck this boundary if guest endpoints ever execute gameplay logic.
- Vite mergeConfigRecursively skips null nested overrides. vite.config.ts now applies its existing ignored paths in a serve plugin after merge unless watch is explicitly null. Watching had 114 directory keys, 1,111 entries and 1,111 FSEventWrap resources, versus zero for all three in C3. No growing file set. Changes to cached sources require restart under C, including when a refresh looks successful.


## Final repeat, safety and verification

TypeScript flagged assignment to the read-only array property on the A5 candidate. The final code removes the same entries in place. **A6** (PID 39988, 15:01:30) repeated the entire workload on that implementation. At edits 0 and 100, private was 515.0 → 520.4 MiB and post-GC heap 96.1 → 96.9. At rest after 108 edits, 520.5 / 96.7. The startup/activity peak was 1,101 MiB. Exactly one server start, 108 changes, 81 hot frames and 27 client reloads. Both repeats support bounded behavior in this window. Do not project either small endpoint delta over days.

- The existing Windows monitor sampled up to **2,676 MiB** in one process tree, minimum free RAM 8,911 MiB, maximum commit 46,633 / 81,904 MiB, 238 distinct high ports and 312 TIME_WAIT. The independent Vite peak was 1,756 MiB in A1. The experimental guard was 1,800 MiB plus a six-minute per-process timeout, inside the unchanged 4,096 MiB tree, 8 GiB free RAM, 16 GiB commit headroom, 80% commit and 8,192 port limits. No limits raised. The retained A probe stops on unexpected config restarts. Use G for the short old-path comparison.
- A1 / B1 / C3 / A6 peak OS handles 1,508 / 1,376 / 510 / 1,386. At most 50 threads in these cases, no observed direct child of Vite and at most 8 established Vite TCP connections. Browser and server were siblings. Only the count plugin added a diagnostic request listener. The early A1/B1 API counter sat after account middleware and missed handled requests. Later counts use the HTTP server directly. A6 counted 52 API requests. No conclusion about production traffic, authenticated long-session use or browser Rive memory.
- Final TypeScript, focused accountApi and runtime tests (17/17), client and server builds, whitespace and repository inventory passed. Existing native-loader compatibility and client chunk-size warnings remain. Full application and Worker suites deferred to the integration milestone. No soak, balance tests, production accounts or visual recapture.
- All temporary copies and experimental servers closed. Verified idle 5174 by checkout, exact launch, PID, birth time and sockets before replacing the earlier review process. The new review PID 32432 started 15:03:37, resolved zero watched entries and served a fresh guest Round with five visible Dice. 265 handles and 340 MiB just after entry, then 264 and 225 MiB. The existing 4008 and unrelated listeners were left alone. Final inventory 11,293 MiB free and 34,556 / 81,904 committed, 190 high ports and 65 TIME_WAIT.

## Local workflow

Use PowerShell in the checkout. Check ownership before launching or stopping. For the owning foreground terminal use Ctrl+C and verify the listener closed. Recheck PID creation time, project and command before stopping a detached process. Never stop by port or image name alone. Avoid dumping arbitrary command lines into shared logs.

```powershell
$m='docs/audits/memory-performance/monitor.py'
python $m localBefore01
Get-NetTCPConnection -State Listen -LocalPort 4008,5173,5174,4173,4194 -ErrorAction SilentlyContinue |
  ForEach-Object { Get-Process -Id $_.OwningProcess | Select-Object Id,StartTime,PrivateMemorySize64,Handles }
npm run dev -- --strictPort
# After closing interactive development, for a fixed-source browser run
python $m localEntry01 node node_modules/@playwright/test/cli.js test tests/newPlayerExperience.spec.ts -g "Instant entry paints" --workers=1
# For a persistent review instead of Playwright global setup, only if 5174 is free
$env:VITE_LOCAL_GUEST_PLAY='true'
node --input-type=module -e "import {createServer} from 'vite';const s=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true,hmr:false,watch:null}});if(s.config.server.watch!==null)throw Error('Watching enabled');await s.listen();s.printUrls();console.log(process.pid,Object.keys(s.watcher.getWatched()).length)"
# After Ctrl+C
Remove-Item Env:VITE_LOCAL_GUEST_PLAY
python $m localBuild01 node node_modules/vite/bin/vite.js build
npm run preview -- --strictPort
```

Playwright global setup owns 5174, so stop any persistent review there first or use the existing external-server review config. Restart watch-free review after **any** source change. Verify resolved watch null and zero watched entries, then check an updated module or the actual screen. For preview rebuild before reviewing changed code and restart after server/config changes. For normal dev keep HMR and watch. End unused sessions at task boundaries. Recycle the entire process after clusters of config or configured backend edits, especially if post-idle private bytes trend upward toward 1.5 GiB. Compare like-for-like visits and PID plus creation time. Do not just reload the page or rely on Vite's in-process restart. This is a precaution, not a new machine limit.

## Reproduction

From the committed checkout with installed dependencies and Python psutil, use a unique label each time. Keep port 4194 free. Run one command at a time and inspect the corresponding ignored monitor log before continuing. No checkout switching. The archive is disposable. G compares eight gameplay edits, U eight shared UI edits, D one configured verifier edit. The optional --current overlays only the two edited config files when reviewing local changes before a commit. Avoid running A against the historical commit.

```powershell
$d='docs/audits/development-server-memory'
$m='docs/audits/memory-performance/monitor.py'
python $m checkOld python $d/run.py G old --before
python $m checkUI python $d/run.py U ui --before
python $m checkNew python $d/run.py G fixed
python $m checkNormal python $d/run.py A normal
python $m checkWatch python $d/run.py B watched
python $m checkOff python $d/run.py C off
python $m checkLocal python $d/run.py D configured
python $d/summary.py old ui fixed normal watched off configured
python $m checkTypes node node_modules/typescript/bin/tsc --noEmit
python $m checkApi node node_modules/vitest/vitest.mjs run --maxWorkers=1 server/accountApi.test.ts server/runtime.test.ts
python $m checkClient node node_modules/vite/bin/vite.js build
python $m checkServer node scripts/build-server.mjs
python $m checkSize python scripts/repo-size.py
```

The sampler writes ignored artifacts/phase-6e4 logs and uses the existing artifacts/memory-performance tree monitor. No retained credentials or snapshots required. Recheck config dependency behavior on Vite upgrades or if the account path changes. If high private memory recurs without config restarts, record the same workload and PID first. The evidence does not justify changing production memory policy, disabling React Refresh, blaming SQLite, or attributing all 102 GiB in the earlier incident to this one mechanism.
