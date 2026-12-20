# Phase 5B.6B — Battle recovery

Local development only. Rules revision 17 stays in effect. No encounters are scheduled in ordinary runs or live Dailies.

## Ownership and boundaries

The parked Camp owns the original human inventory, clocks, RNG, Quest and Chapter information. While the attempt is open, the human participant owns the working copy. Reading raw Camp balances during playback would be stale. Inspect the participant or restore the attempt first. No NPC board or inventory becomes player property.

| Commit | Durable information | Reload behavior |
|---|---|---|
| Enter | Run, Camp, opportunity, attempt, pinned opponent loadout, controller profile, version and tier, starting side, AP configuration, End Zone, entry ordinal | Rebuild from the parked run with the original action cursor. The same opening rolls, Bootleg copies and counters are derived once in a detached board. Show a settled tray. |
| Move | One V2 action chunk with encounter, actor, turn, sequence, command and inputs. The flight also holds a compact comparison of scores, AP, faces, stage and resources. | Replay committed inputs on the detached encounter. Restore exact Human and NPC effects, available actions, remaining rerolls, Flurry, pressure, inventory, PREY and pending choices. Check the position before returning control. |
| Terminal move | Same write publishes the settlement receipt, human history, wallet, ownership changes, checkpoint or continuation, retry offer if applicable, and result awaiting acknowledgment | Display a static result. No former award, impact, particle or celebration runs again. |
| Acknowledge | Unique settlement ID, ordinary continuation, cleared acknowledgment | Resume summary, Camp, underlying Round or loss screen. Repeating the acknowledgment fails. |
| Following decisions | Ordinary action and history chunks | Resume actual Quest, Item, Merchant, Inferno, Flame or next Chapter state. |

Action consequences including rerolls, manipulations, Item and Flame use, expenditure, AP, Free Plays, scorecard refreshes, scoring, random effects and turn changes resolve synchronously. Genuine pending decisions survive. Uncommitted selection, inspection, confirmation overlays, playback frames and controller timers are disposable. Pelt replacement is the current mandatory battle decision. No additional synthetic introduction or effect decision was added.

The repository writes the session and chunk together. The isolated browser lab records pending commands synchronously in localStorage, queues IndexedDB writes in order and removes each intent after success. A surviving intent is checked against the durable run and ordinal. A conflicting intent fails closed. An append against a superseded head aborts. The lab surfaces storage errors and offers an explicit reset. This protects ordinary reloads and interrupted local publication. A device cannot recover unsynced changes from another device.

## Replay and validation

The active command suffix stays available beyond the ordinary 200-action runtime cache. An active save needs one authoritative origin and the launch configuration. The compact comparison is a divergence check, not an independent board. Portable JSON tags decimal big integers. IndexedDB uses structured clone. The legacy local storage adapter also keeps the run ID and tagged values for battle saves. The authoritative Reference Goal comes from the original Round, scenario, schedule and rules. The 411-digit End Zone stress case also played a 407-digit human Hand. Snapshot validation rejects incomplete sequences, mismatched attempts, incompatible controllers, malformed receipts and diverging replay. No migration for obsolete development saves.

Offline reconstruction applies recorded NPC commands directly. Only an uncommitted decision can be planned again. The Worker request includes encounter ID, turn, sequence and controller configuration. Worker cancellation and engine ownership checks reject late submissions. The command journal holds both actors. Ordinary history retains human contributions and the existing battle settlement event. Reviewing a completed journal from the beginning requires its original scenario setup. Entry actions deliberately do not carry arbitrary client-authored equipment.

Daily replay uses the same command path plus a server-owned encounter callback. The verifier checks the authorized entry and re-plans NPC moves under controller v3 to compare the submitted choice, then applies the accepted command once. Unsupported versions fail closed. Preserve a versioned verifier if future published challenges need an older planner. Standard challenges supply no battle opportunity. The production Daily snapshot endpoint also rejects battle journals. Only the local test Worker exposes the fixture replay endpoint. No scores, rewards or loadouts supplied by that endpoint's caller determine settlement.

Cloud transport uses existing portable snapshots, revision conflict handling and chunking (16 MiB update limit, up to 32 parts). Active battle imports check the whole journal even for a reused prefix. Ten local authenticated Worker scenarios upload with one isolated context and download with another, then import into a fresh repository. They cover entry, spent AP, Last Stand recovery, Police reroll, partial Enforcer formation, Pelt sale decision, acknowledgment, Trial retry, escaped interception and delivery through the Inferno. The tests exercise local account and object storage adapters. Production accounts, real hardware and automatic synchronization from the isolated lab were not exercised.

## Checkpoints and scope

* A mandatory Trial defeat preserves Life loss, committed expenditures, capture and Quest consequences under the existing checkpoint policy. A retry reuses the opponent with a new attempt identity.
* Interception defeat consumes the opportunity and starts the ordinary Round. Escape keeps the spent Rope and resumes Camp. Additional encounters return to Camp without a Round payout. Existing economic and evidence rules remain in the settlement resolver.
* A completed Merchant remains present in Chapter state. The entry guard now checks whether the visit is unfinished. The two-Chapter journey found this blocker at the fifth Camp.
* Supported origins remain prepared Camps before ordinary Rounds 2, 4 and 5, the sixth-Round Trial, and additional encounters returning to Camp. Phase 5B.6C should authorize launch and destination through explicit routes for earlier entry, other origins, Chapter-opening hostility and character-specific continuations.
* Preserve current Time Machine behavior. Phase 5B.8 will need Chapter-start snapshots of opportunities, branch identities, NPC state and receipt cursors so rewinding can intentionally restore a prior branch.

## Review and measurements

Run the Vite development server on port 4008. [Open the case selector](http://127.0.0.1:4008/battle-integration?case=trial). Use the bottom-right **Save** disclosure to inspect replay, reload or reset only this case. Each case has a separate IndexedDB database and transient intent key. **Inspect replay** loads the stored run, checks the reconstructed position and reports the last action, byte count, head, timings, AP, required points and settlement receipts. The cloud and replay aliases expose this same portable data. The Worker tests below perform the actual two-account-session transfer. Remove `&pause` to resume autonomous NPC play. Changing speed or presentation parameters retains the case.

| Scenario | Direct fixture |
|---|---|
| Human preparation | [Enter](http://127.0.0.1:4008/battle-integration?case=human&intro=1) · [Seven Forged Dice](http://127.0.0.1:4008/battle-integration?case=forged&intro=1) |
| NPC | [Before action](http://127.0.0.1:4008/battle-integration?case=npc&pause) · [Police reroll](http://127.0.0.1:4008/battle-integration?case=reroll) · [Hunter](http://127.0.0.1:4008/battle-integration?case=hunterAP&pause) · [Two Tanks deployed](http://127.0.0.1:4008/battle-integration?case=formation&pause) |
| Turn resources | [Last Stand](http://127.0.0.1:4008/battle-integration?case=stand) · [Counterattack](http://127.0.0.1:4008/battle-integration?case=counter&pause) · [Before Flurry](http://127.0.0.1:4008/battle-integration?case=beforeFlurry) · [After Flurry](http://127.0.0.1:4008/battle-integration?case=afterFlurry) |
| Decisions | [Mandatory Pelt replacement](http://127.0.0.1:4008/battle-integration?case=pelt) · [Delivery](http://127.0.0.1:4008/battle-integration?case=delivery) |
| Continuation | [Retry](http://127.0.0.1:4008/battle-integration?case=retry) · [Interception loss](http://127.0.0.1:4008/battle-integration?case=interceptLoss) · [Escape](http://127.0.0.1:4008/battle-integration?case=interceptEscape) · [Additional](http://127.0.0.1:4008/battle-integration?case=additional) · [Final Life](http://127.0.0.1:4008/battle-integration?case=terminal) |
| Results | [Awaiting acknowledgment](http://127.0.0.1:4008/battle-integration?case=settled) · [Conquest](http://127.0.0.1:4008/battle-integration?case=chapter) · [Huge](http://127.0.0.1:4008/battle-integration?case=huge) · [Cloud diagnostics](http://127.0.0.1:4008/battle-integration?case=cloud) · [Replay diagnostics](http://127.0.0.1:4008/battle-integration?case=replay) |

41 deterministic cases produced 240 portable import points from entry through result. Each nonterminal import compares both participants and the next action against the uninterrupted coordinator. Terminal checks cover acknowledgment and refusal to repeat it. A separate 88-command generated journey from seed `continuation-0` imports after each action, including two Trial replacements and an additional encounter through Round 13. It uses the existing regression multiplier to bound journey length. Full Daily replay reproduces all three receipts after normalizing the independent server run ID, plus RNG, Quests, inventory and Gold. The ending snapshot was 186,354 JSON characters, with 5,575 characters of action input. Replay took 402 ms locally.

Portable UTF-8 bytes measured in the focused test. Peaks include settlement history. Times are individual local observations under concurrent test load. Import includes parse, validation, repository load and reconstruction checks.

| Case | Before | Open | Peak | Slowest import ms |
|---|---:|---:|---:|---:|
| Trial | 21,222 | 22,886 | 35,920 | 43 |
| Hunter multi-action | 21,222 | 24,187 | 61,431 | 138 |
| Enforcer formation | 21,222 | 24,771 | 44,460 | 59 |
| Seven Forged, Bootleg and Kingpin | 25,773 | 27,457 | 151,803 | 126 |
| Quicken V and Flurry | 21,267 | 22,939 | 65,818 | 86 |
| Adrenaline and Flurry, 13 actions | 21,267 | 22,953 | 84,368 | 96 |
| Counterattack | 21,268 | 23,166 | 41,069 | 26 |
| Extreme Kingpin and Jealous | 21,885 | 25,195 | 2,091,746 | 895 |

JSON serialization alone peaked below 1 ms for the listed ordinary-sized cases and at 15.5 ms in the extreme case. The latter remained 26,964 characters after the 407-digit Hand. The largest increase came on publication of detailed contribution history. The controlled alternating pressure probe went from 23,736 to 26,580 characters over six additional commands, crossing three counterattacks. The same probe verifies Burn It Down, arming at ×2.5 and discharge back to ×1.

Nine staged active browser cases took 0.7–1.7 ms for the last IndexedDB write and 10–34 ms for load plus diagnostic reconstruction. Local Worker HTTP replay took 30–74 ms in three short samples (641–869 action characters). These are not production latency guarantees. Rebuilding from the origin costs more as an attempt lengthens. Repeated full-prefix verification can become quadratic. Profile long real runs before publishing competitive Dailies, especially replay CPU, full-history serialization and storage limits. Consider a trusted checkpoint per verified batch if measured costs require it.

Browser checks cover an interrupted write and competing stale tab, pending Pelt resolution, reload after settlement, continuation into Inferno and participant-specific painted trays. The optional review script interrupts dialogue, reveal, opponent roll, hold, slide, human roll, first banner, selection, AP payment and scoring. The first eight restored the same seven faces at sequence zero. Both committed cases restored the same new faces at sequence one. It checks canvas ink, face bindings and absence of historical playback. An initial capture waited on the whole page load and timed out. The script now waits for navigation commit and the actual settled board. These probes sample meaningful stages, not every frame, possible effect combination or physical device.

## Files

* Game — `src/game/{battlePersistence,battle,runBattle,types,engine,ledger,persistence,runRepository}.ts`
* Integration — `src/dev/{BattleIntegration,BattleLab,NpcControls,kingdoms/KingdomLab}.tsx`, `src/dev/{battleRecovery,integratedFixtures}.ts`
* Verification services — `server/{accountApi,dailyRunVerifier}.ts`, `worker/{localTest,battleVerification}.ts`
* Tests — `src/game/{battlePersistence,chapterContinuation}.test.ts`, `tests/{battleRecovery,diceAnimationTester}.spec.ts`, `tests-worker/cloudflareWorker.spec.ts`
* Review — this report, `interrupt.mjs`, `effects.ts`. Generated media and raw logs stay under ignored `artifacts/phase-5b6b/`.

## Reproduction and verification

Fresh pre-change Vitest baseline 1,999. Previous reports recorded 589 application and 36 Worker tests. TypeScript and production client and server builds passed. Vitest passed 2,042 tests across 145 files, including ownership, battle, controller, progression, Daily, AP, pressure, Quicken and Flurry. All 46 local Worker tests passed. The ten ordinary comparisons against `1e727b7` matched. All 18 competitive runs matched commands, displayed scores and outcomes within each of six scenarios across three playback speeds.

The first application pass produced 599 passes and two failures. The Vite import wrapper appeared at resource index 197, while the authored Rive binary arrived at index 251 after the browser's default resource timing buffer filled. The tester now observes the actual binary response before navigation and checks its size and SHA-256 against the repository asset. The other trace showed a 57.88-second wait for the initial interception-loss HTML response inside a 60-second test. No gameplay timeout was increased. Both cases passed three isolated runs each. The final full application run used a separate Vite port (5175) and the same two-worker configuration. All 601 tests passed in 29.8 minutes. Git whitespace checks passed for both index and working tree. No new large binaries entered Git.

```powershell
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/battlePersistence.test.ts src/game/chapterContinuation.test.ts --reporter=verbose
$d='artifacts/phase-5b6b'
npx playwright test --output "$d/app"
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output "$d/worker"
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
npx esbuild docs/npc-battles/phase-5b6b/effects.ts --bundle --platform=node --format=esm --outfile="$d/effects.mjs"
node "$d/effects.mjs"
# Against an active development server
$env:OUTPUT=$d
$env:REVIEW_URL='http://127.0.0.1:4008'
node docs/npc-battles/phase-5b6b/interrupt.mjs
node docs/npc-battles/phase-5b5b3b/review.mjs
node docs/npc-battles/phase-5b5b3b/measure.mjs
git diff --check
git diff --cached --check
python scripts/repo-size.py
```
