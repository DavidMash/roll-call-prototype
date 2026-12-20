# Phase 5B.6C — Encounter routing and Chapter integration

## Ownership

The 6A/6B adapter assumed a prepared Camp with a positive visit ID. Ordinary departure immediately initialized a Round before the map was displayed. Returning from additional combat always restored the Camp. That combination couldn't represent a pre-Camp battle or suspend a handover.

Revision 17 remains unchanged. Only an explicitly configured run receives `routing`. The development campaign supplies named stops. Production has no new schedule. A stop describes its source and Round separately from its battle classification. The engine parks the validated parent before creating a participant. The session owns the selected stop, outstanding parent phase, action token and stage. The coordinator owns the working battle, including nested Pelt decisions. The run journal owns the launch, pinned retry, receipts and result acknowledgment.

| Origin | Resolution | Escape Rope |
|---|---|---|
| Opening | Present the Kingdom once. After victory or surviving defeat, resume character selection or mark the opportunity occupied, then enter the map and Round. | Generate a pre-Round Camp once if needed. Resume the opening on departure. |
| Ordinary map interception | Park before ordinary initialization. A victory settles that Round. A surviving defeat starts the ordinary board once on a distinct attempt. | Keep the existing Camp and consumed opportunity. On departure start the ordinary board as attempt two. |
| Trial map | A win enters normal conquest, payout, Quest, final Camp and Inferno processing. A loss with Lives remaining requires retry. | Return through the existing retreat path. Keep opponent configuration and require a new attempt with the current build. |
| Additional map encounter | Resume the outstanding Round without paying for an extra clear. | Reuse Camp before starting that Round. |
| Character, conquest, handover, Item rewards | Resume the parked decision after acknowledgment. A terminal defeat ends the run. | Detour through Camp, keeping the parent. Reuse a generated final Camp after settlement. |
| Between Rounds or final Camp | Resume the current visit. | Stay at that visit. |

The Chapter-opening gate is after introduction and before character selection. The map gate precedes the opening roll, temporary counters, PREY, Bootleg copies and checkpoint. No ordinary board is created just to discard it. A matching map destination is not emitted twice. A battle with no prepared visit uses a zero visit sentinel. No income, Interest, Treasury reward, duration tick or Merchant is due for an additional battle. An early Camp uses normal offers and training without granting On the House. A suspended settlement restricts inventory changes that could invalidate an outstanding decision. Use **Resume journey** for a detour. Permanent design of early Camp benefits and available services during settlement remains open.

Only one parent is parked. During battle, outstanding commands go through the battle journal. After settlement, acknowledgment is required before a single-use continuation token is accepted. Saved parent, phase, stop identity, stage and receipt must agree. The original Quest, handover decision, claimed offer IDs and payment remain in the parent. The runner never repeats the initiating decision. Nonqualifying battle history remains excluded from Inferno evidence. Time Machine retains consumed encounter receipts. No general script stack or timeline redesign was added.

## Review

Start the local client at `http://127.0.0.1:4008`. Use the normal controls or the small **Step** shortcut for one legal action. For a quick combat win select Chance and PLAY. **Save → Reset fixture** clears only that case. Each case has a separate development IndexedDB and write-ahead journal. A saved case wins over the optional `seek` shortcut. On first load, seek executes and saves normal commands to the requested stop. Omit it to play from the introduction.

The fresh case uses seed `4f-road-0` and the existing unboosted Hunter trace as the suggestion sequence up to the Trial. Follow Step consistently to reproduce it. Other campaigns use `route-15`, a synthetic ×10,000 multiplier and a short Hunter stand-in with a one-point End Zone. The multiplier keeps the journeys bounded. They exercise routing, not encounter difficulty or naturally attainable progression. Loss probes start with a large opposing lead. Partial rewards start with favored Caravan standing. The isolated older cases below begin from prepared builds.

| Review | Direct fixture |
|---|---|
| Fresh through first conquest | [Fresh](http://127.0.0.1:4008/battle-integration?case=fresh) |
| Two Chapters into Chapter 3 | [Campaign](http://127.0.0.1:4008/battle-integration?case=campaign) |
| Hostile before or instead of ordinary character | [Precede](http://127.0.0.1:4008/battle-integration?case=hostile&seek) · [Occupy](http://127.0.0.1:4008/battle-integration?case=occupied&seek) |
| Before first Camp | [Win](http://127.0.0.1:4008/battle-integration?case=preCamp) · [Loss](http://127.0.0.1:4008/battle-integration?case=preLoss) · [Use Rope](http://127.0.0.1:4008/battle-integration?case=preEscape) |
| Interception | [Win](http://127.0.0.1:4008/battle-integration?case=interception&seek) · [Loss](http://127.0.0.1:4008/battle-integration?case=interceptFail&seek) · [Rope](http://127.0.0.1:4008/battle-integration?case=mapEscape&seek) |
| Trial victory, defeat and retry, escape and retrain | [Win](http://127.0.0.1:4008/battle-integration?case=campaign&seek) · [Spend three actions rerolling, retry and score](http://127.0.0.1:4008/battle-integration?case=trialRetry&seek) · [Rope](http://127.0.0.1:4008/battle-integration?case=trialRope&seek) |
| Nested settlement | [Handover](http://127.0.0.1:4008/battle-integration?case=review&seek) · [Loss](http://127.0.0.1:4008/battle-integration?case=reviewLoss&seek) · [Rope](http://127.0.0.1:4008/battle-integration?case=reviewEscape&seek) |
| Other non-Camp parents | [Character](http://127.0.0.1:4008/battle-integration?case=character&seek) · [Map](http://127.0.0.1:4008/battle-integration?case=extraMap&seek) · [Map escape](http://127.0.0.1:4008/battle-integration?case=mapExtraEscape&seek) · [Reward](http://127.0.0.1:4008/battle-integration?case=rewards&seek) · [After one claim](http://127.0.0.1:4008/battle-integration?case=partial&seek) · [Reward escape](http://127.0.0.1:4008/battle-integration?case=rewardEscape&seek) |
| Existing isolated capture and replacement | [Hunter, play Chance](http://127.0.0.1:4008/battle-integration?case=hunter) · [Pending Pelt](http://127.0.0.1:4008/battle-integration?case=pelt) |
| Existing isolated Quest outcomes | [High Risk Caravan failure](http://127.0.0.1:4008/battle-integration?case=caravan) · [Collector](http://127.0.0.1:4008/battle-integration?case=collector) |
| Merchant on Round 10 victory | [Merchant](http://127.0.0.1:4008/battle-integration?case=merchant&seek) |
| Between Rounds and Chapter ending | [Between](http://127.0.0.1:4008/battle-integration?case=between&seek) · [Conquest](http://127.0.0.1:4008/battle-integration?case=conquest&seek) · [Final Camp](http://127.0.0.1:4008/battle-integration?case=ending&seek) |
| Inferno and cross-Chapter recovery | [Isolated Inferno](http://127.0.0.1:4008/battle-integration?case=inferno) · [Reload during Chapter 2 interception](http://127.0.0.1:4008/battle-integration?case=review) |

### Local recordings

[Fresh victory and Chapter 2](../../../artifacts/phase-5b6c/recordings/campaign-routed-journey-fresh/video.webm) · [Interception, Merchant, extra battle during Caravan settlement, Inferno and Chapter 3](../../../artifacts/phase-5b6c/recordings/campaign-routed-journey-review/video.webm) · [Escape before first Camp](../../../artifacts/phase-5b6c/recordings/campaign-routed-journey-preEscape/video.webm). These are Playwright journeys at Instant battle speed, with production controls for combat and the Step shortcut for surrounding decisions. The ordinary development screen shows resolved boards and structural transitions. It does not reproduce every production playback frame.

## Persistence and investigation

A parked parent is the reconstruction source. The flight records versioned configuration, sequence and compact position while inputs live in the command ledger. On completion the active flight disappears. A failed mandatory Trial retains the opponent for retry. Small settlement summaries remain in both receipts and event history for independent routing and reporting. Neither routing nor the journal embeds a second full parent board. Ordinary checkpoints are left to the existing Round initializer. A pending battle cannot accept parent commands and a second acknowledgment or expired return is rejected. An additional battle that ends the run retains its last Quest decision as history without resuming it.

Local tests export to portable JSON, import into a new repository and continue. They compare the restored run ID exactly, while an independently replayed challenge has its own run ID. The latter comparison excludes that ID and checks receipts, Gold, Quests and inventory. The local Worker accepts a named development configuration and input commands, reconstructs the launches itself and checks controller decisions. The production Daily endpoint rejects routed snapshots. No ordinary schedule, player account, records, rewards, save version or gameplay revision was changed. Stale-device protection still uses the existing cloud revision checks. The campaign does not merge divergent branches.

## Future content and map evidence

Keep Chapter 1 free of opening Quests, Hexer, Flames and Inferno presence before conquest. The future target is a procedural Kingdom, Treasury and Camps, a legitimate King battle, then a silent campfire Gift. Later introductions should eventually guarantee a Quest opportunity with broader eligibility and contextual encounters. Reserve the Inferno's first speech for the first evaluation, personal recognition for first qualification, and familiarity for later Deals. These are future content decisions. Existing live scheduling, Trials and Inferno behavior remain in place.

For the future neon Kingdom map, join canonical cleared attempts to scored Hands by timeline, Round and attempt. History includes multiplier contributions and Flame instance identity. Respect removed score packages, Burn It Down and nonqualifying battles. The rolling six-clear Inferno evaluation is sensitive to selected assets, current ownership and evidence cutoff. It cannot by itself reconstruct a permanent location after sacrifice, rewind or history truncation. Before discarding detailed events, decide whether visual damage follows the first clear or the current timeline and retain a compact per-location summary with stable Kingdom, Round, qualifying attempt and Flame contribution. No map visuals or new telemetry were introduced.


## Storage and performance

Measurements from the focused single-worker run, with other suites active. The two middle size columns count serialized JSON characters at sampled battle boundaries. Peak is UTF-8 bytes over all sampled saves. Action size is JSON characters. Time is milliseconds, including fresh replay from the authorized challenge.

| Case | Commands | In battle | After settlement | Peak bytes | Actions | Mean memory commit | Replay |
|---|---:|---:|---:|---:|---:|---:|---:|
| Fresh to Chapter 2 | 85 | 188,178 | 196,181 | 196,181 | 4,136 | 1.10 | 282 |
| Boosted to Chapter 3 | 89 | 156,785 | 168,123 | 168,123 | 5,375 | 0.59 | 261 |
| Defeat and retry | 97 | 167,654 | 178,992 | 178,992 | 6,588 | 0.56 | 641 |
| Additional handover battle | 94 | 171,724 | 181,214 | 189,930 | 6,153 | 0.41 | 255 |
| After first reward claim | 95 | 174,061 | 183,576 | 183,781 | 6,241 | 0.46 | 320 |

The handover journey sampled every committed command. Other cases sampled gates and result boundaries. A longer unboosted Chapter 1 can exceed two boosted Chapters because it includes more ordinary scored Hands and a retry. These are controlled examples, not upper bounds. Six Chrome IndexedDB probes compared ordinals, receipts and last commands after reload. At the Chapter 2 opening, the save had reached 89,369 bytes. The handover checkpoint reached 169,628 bytes and a partial claim reached 171,957. For noninitial writes, the last IndexedDB commit took 0.8–1.5 ms, export 13–22 ms and load with diagnostic reconstruction 1.7–6.5 ms. Seven local Worker challenge replay requests took 174–268 ms. Snapshot sizes measure the portable payload before transport encoding and compression.

The earlier extreme Kingpin case still reaches 2,091,746 bytes, exceeding the legacy 1,900,000-byte limit. The current multipart path allows up to 16 MiB per update, with smaller wire and decoded-request limits per part. Keep contribution history for replay. Monitor long-run payloads and CPU before enabling live competitions. A rolling history cutoff or checkpoint compaction needs a separate evidence-retention design.

## Files

- Engine and state — `src/game/{types,engine,effects,quests,encounterRoutes,runBattle,battlePersistence}.ts`.
- Development — `src/dev/{campaign,battleRecovery}.ts`, `src/dev/BattleIntegration.tsx`, `src/dev/kingdoms/KingdomLab.tsx`. Reuses `tests/fixtures/chapter-opening-hunter.json`.
- Server and local verification — `server/accountApi.ts`, `worker/battleVerification.ts`, `tests-worker/cloudflareWorker.spec.ts`.
- Regressions and review — `src/game/encounterRoutes.test.ts`, `tests/campaign.spec.ts`, this report and `inspect.mjs`. No new binary dependencies. Logs, traces, data and recordings are ignored.

## Reproduction

Run from the repository root. The application suite starts its own Vite instance. For review scripts set REVIEW_URL to a running local development client. Keep generated output away from watched source folders.

```powershell
$d='artifacts/phase-5b6c'
npm run build
npx vitest run --maxWorkers 2
npx vitest run src/game/encounterRoutes.test.ts src/game/battlePersistence.test.ts --maxWorkers 1 --reporter verbose
npx playwright test --output "$d/browser"
npx playwright test campaign.spec --output "$d/recordings"
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output "$d/worker-final"
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
$env:OUTPUT=$d
$env:REVIEW_URL='http://127.0.0.1:4008'
node docs/npc-battles/phase-5b6c/inspect.mjs
node docs/npc-battles/phase-5b5b3b/review.mjs
git diff --check
git diff --cached --check
python scripts/repo-size.py
```

## Verification

Fresh pre-change unit baseline 2,042. Previous reported browser and Worker counts were 601 and 46. TypeScript and both production builds passed. All 2,071 tests passed across 146 files, including multi-Chapter, ownership, AP, NPC, upgrades, presentation, settlement and restoration. The 71 focused routing and persistence tests passed, including the existing 240 portable comparisons. All 53 local Worker tests passed, including the prior ten battle transfers and seven new cross-device scenarios. The latter restore an opening, the map before interception, Camp after escape, a Trial retry, combat during settlement, the resumed handover and Inferno departure. Each continues on both devices with the same ledger chunks through Chapter 3. All ten ordinary comparisons matched revision `1e727b7`.


All 18 matched combat playbacks completed. Commands, displayed score and final outcome matched across Instant, Accelerated and Standard for Police, Hunter, Enforcer formation, pressure, Flames and the longer battle. Compare the three JSON objects for each case under `simulations` on keys `commands`, `score` and `final`. The longest Standard playback took 93.7 seconds.

The full application run took 28 minutes and passed 603/604. All three new journeys passed, including the reload after the map. Chrome failed to load Mantine notifications CSS with `net::ERR_NO_BUFFER_SPACE` before the Battle lab heading appeared in `tests/battleLab.spec.ts:65`. The Playwright trace captured the resource failure. The unchanged lead-change case then passed three times on the isolated review client and three times with the standard Playwright server. Run `npx playwright test battleLab.spec -g 'records a complete lead change' --repeat-each 3 --workers 1`. This remains a non-green full pass. No timeout, assertion or application behavior was modified to hide it.

Initial verification was interrupted by host memory pressure and a restart of the work session. Both local development servers were restarted on their existing ports. The final review client uses an independent Vite cache and file watching disabled so trace HTML cannot trigger reloads. An initial Worker startup required an explicit JSON import attribute for the shared test trace. The recorded build and verification above use that correction. Both Git whitespace checks and the read-only size inspection passed. No generated review media is proposed for Git.

Ready for further development review. Resolve the remaining fixture service policy, long-run history budget and environment reliability before shipping. No production encounter registration or next-phase content is included.
