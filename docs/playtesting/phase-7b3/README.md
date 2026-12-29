# Phase 7B.3 · Reliability verification

The Daily slot now distinguishes a previously bound continuation from unidentified local evidence. Only the former can return automatically. Two tab races and repeated reconciliation conflicts have specific guards. Feedback can distinguish a browser commit from a server acknowledgment. P7-N004 was reproduced in the Foundry and corrected in the display projection. Revision 23, historical replay, Rive assets, balance and campaign progression remain unchanged.

## Daily custody and recovery

The authenticated status response establishes the current account's server attempt, challenge, seed, ruleset, completion and cutoff. The local witness is the owner tuple (account, challenge, attempt) already stored **with the session** under the existing binding protocol. This protects against accidental account mixups within a cooperative browser. IndexedDB is not tamper proof. The server still validates all submissions. A cloud acknowledgment alone authenticates only what reached the server.

| Evidence or condition | Action |
|---|---|
| Active legacy slot, matching original browser binding and authenticated attempt, matching seed and revision rules | Keep the 7B.2 migration and stamp the session. |
| Missing or inconsistent evidence on an unstamped slot | Atomically copy the entire session and ordered chunks to a private random protected key before freeing the slot. No claim, export, play or upload path from that key. |
| Stamped account leaves or switches | Park under its exact bound tuple. A stray binding cannot stamp someone else's parked record. |
| Same owner returns to a live attempt | Recheck the embedded tuple, seed and ruleset, restore session and chunks atomically, then use normal journal reconciliation. |
| Equal journals / strict local extension / strict remote extension | No write / upload with expected cloud revision / import against the expected local snapshot. |
| Divergence | Keep explicit conflict handling. Never pick the larger ordinal as a winner. |
| Expired or completed | No parked recovery. Respect server time offset and terminal status. Completed cloud evidence can be viewed under existing rules. No extension of eligibility. |
| Quota, collision, transaction abort, stale generation | Fail closed. An aborted transaction leaves its input intact. Re-read before retrying. |

The original unidentified 24 vs 11 case stays private even if a later login matches the seed, run ID, prefix or browser binding. A safe retrofit would need independently verifiable evidence already linking that exact local branch or writer to the account, attempt and ruleset, such as an authenticated writer receipt with journal continuity. No such evidence exists for anonymous protected entries. Keep them across restarts. Storage can grow with unresolved sessions. Prefer a future consent-based local retention review with storage pressure warnings. No automatic expiry or deletion.

## Interruption boundaries

Run `node docs/playtesting/phase-7b3/faults.cjs` under the repository monitor. The 21 cases use the application hook, disposable Chrome IndexedDB and controlled network replies. They reuse the 7B.2 harness. No production connection.

- **7 recovery** — local 24 vs remote 11, reverse, equal, fork, anonymous, expired, aborted recovery.
- **4 writer** — competing same-account writers, same-ordinal replacement, parked slot and aborted commit. A stale writer cannot recreate a removed slot from a later chunk. A generation distinguishes replacement even at equal ordinal. Session and ledger reads share one transaction.
- **10 transport** — comparison race, sign-out, repeated conflicts, reconnect, commit 25 during upload 24, account switch, CDP freeze/resume, restart before acceptance, restart after acceptance and lost submission acknowledgment. Resume sends one missing continuation or none when already accepted. Concurrent finish coalesces and a retry uses the same submission identity. Reconciliation retries are bounded. No second queue.

Restart coverage uses a serialized IndexedDB browser context and a fresh context with the original page closed. Transaction aborts approximate interrupted persistence. Neither models a real disk crash or OS process kill. The separate local Worker checks exercise real service validation.

## Feedback and privacy

Only an explicit submitted note carries the optional snapshot. The browser samples the interaction context synchronously without awaiting persistence or network. One bounded allowlist per note, no diagnostic history stream. Retention follows the note. Accepted, locally durable, queued, cloud acknowledged and server archive positions can differ. Unknown or inactive counters are nullable. Archive position comes from the authorized summary lookup and can lag. A pending flag does not prove receipt. Status, retry class, acknowledgment age, revision, mode, speed, storage, connectivity and visibility aid triage.

Viewport and board dimensions, orientation, pixel ratio, visible seat, surface count, close centers and footer bounds are single observations. Inspection uses the non-away board because the current actor can be offscreen. No continuous measurement, resize timeline, screenshot, draft collection, credentials, account IDs, command streams or new analytics calls. Optional sampling failures are isolated. Both storage paths sanitize inputs. Apply the additive nullable note migrations before future deployment (SQLite 0013, D1 0016). No live migration here.


## P7-N004 · confirmed and corrected

The private R4 replay reconstructed the first 40 actions and played 41–46 in the ordinary UI. On action 41 the same formula node merged at 5,134 ms, then showed the rectangles again at 5,170 ms during BOSS_HAND_CHANGED until TEMPER_CHANGED at 5,812 ms. The accumulator already had a final score. The resolver emits Treasury events before clearing it. No React remount or stale timer was necessary. The display projection now ignores a finalized accumulator on that bookkeeping event or Treasury credit. It preserves the actual resource events, Hand finalization and subsequent Hands. No change to Treasury rules, command evidence, scoring, timing or CSS.

Use a development URL with `?scoreTrace=1`. After reproduction inspect `window.rollCallScoreTrace` locally. Last 256 entries per document, no persistence or transmission. Compare generation, action, Hand ordinal, source, expanded frame/event, hit count and node between merge, subsequent tiles, scheduling, cancellation, transfer and unmount. A new Hand in the same command may legitimately merge again. The chained test showed manual followed by three Jumping Bean merges. The frame opacity observer runs only in Playwright. No production screenshot recorder.

Run Playwright with one worker on `tests/scoreTrace.spec.ts`. Eleven public cases cover Standard, Accelerated, Instant, multiple contributors, combined effects, Charge, Flame multipliers, Golden, retriggers, Free Plays, early and merge double Skip, menu speed switch, Chromium freeze/resume, chained packages and Foundry Temper. The fixture labeled curtain uses the Free Play effect on reroll. The separate Curtain Call engine tests and Scorecard refresh browser test supplement this. Set ROLL_CALL_R4=1 only with the existing private archive available locally. Never attach the archive to a report.

## Physical Dice

Run `tests/phase7b3Dice.spec.ts` with one worker. Five Chapter 3 campaign fixtures cover Snake Eyes, Grand Illusion, Blight, Dungeon and Pendulum, including an allied board. Read the non-away seat only, check physical IDs and canvas intersection, compare settled pip components with the face on each visible slot, play Chance and reload. Locked Dungeon faces are deliberately obscured and excluded until released. Trained Basic rings need diagonal connectivity and antialias tolerance. The original plain detector remains the default. A synthetic repeated-rank Die moves to a different face index while its neighbor changes rank. Compare both to the active face and check all five canvases.

Additional browser evidence includes Standard opening and interruption, physical ID reuse, ordinary, Police, solo and allied Instant pixels, participant scoring, Magic, Cargo and Forged reveals, Bootleg, Cursed seven, Magnetic, Tank, Furnace, Chameleon, Clockwork Rewinder and Chapter 5 Time Machine. The Time Machine landing test now explicitly selects Standard to require an animated throw. Some special art checks use cue, canvas and state assertions rather than calibrated rank counts. No new Rive asset defect established. Mandatory retries and special combinations have engine coverage, not an exhaustive pixel matrix.


## Verification record

Every run used `python docs/audits/memory-performance/monitor.py <unique-label> <command>` on Windows, one worker at a time. Results below count distinct checks once.

| Batch | Result |
|---|---|
| TypeScript, Vite production, server bundle | Passed. Server migration included. Existing Vite native loader and chunk size warnings. |
| Vitest b3unit + b3units2 | 224 + 208 passed in 23 files. Repository, cloud API and reconciliation, historical tutorial and battle persistence, account, Daily verifier, Firewood, rewind, combat, Treasury, special Dice, selection, Charge, Flames, playback, Rive, diagnostics. |
| IndexedDB | 17 original + 21 new passed. Run both daily.cjs (7B.2) and faults.cjs. |
| Application Playwright | 22 existing checks + 6 new Dice + 11 public scoring + 1 private replay passed across focused batches. Results to Merchant to Camp to next Round also passed. Only actions 41–46 match the recorded UI sequence. The continuation exits without purchases. |
| Optimized offline probe | Existing 7B.2 probe with output redirected locally to artifacts/phase-7b3. Arguments 2334 2337 2334-resume 2334-seqcut 452-act. Die 132 matched four exactly at sampled patches in all three outcomes (distance 0 vs 38,815 for one). Police after Full House visually matched 6,2,5,4,6. |
| Local Worker | Use playwright.worker.config.ts, one worker, grep expression below. Real local D1/R2, synthetic identity. No public accounts. |

```text
playtest notes are retry-safe|Daily sync preserves|replays Daily Run actions|older devices silently|plays, resumes, finishes
```

First attempts and dispositions: the original private replay failed the opacity assertion. The corrected build passed. Expanded Rive IDs initially obscured separate Hand ordinals. Trace mapping now accounts for expansion. Fixture corrections included a reserved browser status name, an omitted helper import, the Camp Training step, obscured locked faces, ring segmentation and comparing active rank instead of face index. A fixed-coordinate pip detector failed on expanded canvases and was discarded. The diagnostics test moved under the configured Vitest discovery path. Earlier failures are excluded from the pass totals.

## File inventory and follow-up

- Storage and transport — runRepository, reconcileSave, useDailyRun, cloudSync, useCloudAccount, useGame, daily.cjs and faults.cjs.
- Feedback — App, EndRunFeedback, reliability and its test, RunExplorer client and server, SQLite and R2 archive stores, database bootstrap, server build script, both note migrations and cloudflareWorker.spec.
- Scoring — scorePresentation, scoreTrace, ScoreResolution, RoundScoreTransfer, useGame and scoreTrace.spec.
- Rive evidence — phase7b3Dice.spec, visiblePipCount and timeTravelDice.spec. No production Die renderer change. Use `git diff --name-status a985a53..33860ba` for the implementation manifest.

Defer full application and Worker suites until integrated verification. Phase 7C should use P7-N001, N036, N042 and N043 snapshots to reproduce stacked surfaces and inaccessible footers on real iOS and Android devices. Check browser chrome, rotation, keyboard, safe areas, returning from background and OS eviction. Check that a visible rectangle is tappable. Geometry cannot establish occlusion, and a later feedback snapshot cannot reconstruct earlier layout. No responsive redesign in this phase.


## Resource record

Final Worker 5/5 passed in 30.9 s including lost replies, ownership, cutoff, replay, older-device continuation and feedback counters. It served the rebuilt index-7aSdTiK2.js. Across b3 monitor samples the peak tree was 2,033 MiB private, minimum available physical 10,593 MiB, minimum commit headroom 45,177 MiB, maximum commit 44.85%, maximum high TCP ports 408. No safeguard interrupted verification. The Foundry continuation's watch-free Vite ran in Playwright PID 49432 on loopback 5174 from 21:56:10 UTC December 27, 2026. Runner private memory first/peak/last 5/554/309 MiB with 164/281/272 handles at those samples. Each batch started a fresh server. No residual listener on 5174 or 8787. Repository size inventory and whitespace checks passed. No new tracked binary or private evidence.
