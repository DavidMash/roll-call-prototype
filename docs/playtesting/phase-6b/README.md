# Phase 6B · Consistent controls and reliable transactions

Local dev review against 989988b. Fresh development Free Play starts on revision 22. Production and scheduled Daily remain on 21. No deployment, migration, combat tuning or future design work.

## Review

- [Fresh Free Play · original seed](http://127.0.0.1:5174/?seed=roll-1ulvv9w-1gxjgop) and [legacy timing](http://127.0.0.1:5174/?legacyCampaign=21&seed=roll-1ulvv9w-1gxjgop). Start a new run in separate browser profiles. Continuing a saved run preserves its revision. The seed reproduces opportunities. Recorded decisions are needed for the exact build.
- [Competitive Magic](http://127.0.0.1:5174/battle-preview?clean&build=left&q=1&speed=Instant) — select the Magic Die, open REROLL, cancel, then confirm. [Human exhausted](http://127.0.0.1:5174/team-lab?match=Solo%20ally&fast) and [ally exhausted](http://127.0.0.1:5174/team-lab?match=Solo%20human&instant) show continued play and inspection. Already exhausted boards do not replay a transition.
- [mine](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=mine) · [archive](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=archive) · [foundry](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=foundry) · [mint](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=mint) · [bank](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=bank) · [tax](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=tax) · [vault](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=vault). Play the Hands described below. [Retry setup](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury&immediate&treasury=mine&preset=retry) and [clear report](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury-payout&immediate&treasury=foundry). These labs dispatch directly. Use the campaign or recordings for full transfer choreography, menu and run actions.
- [Investment setup](http://127.0.0.1:5174/inferno-lab?scene=first). Use the recorded campaign test below for a mounted wallet and refresh. The lab alone does not reproduce the campaign transaction lifecycle.

### Local evidence

Screenshots and short WebM recordings use rendered game controls and engine transactions. Baselines used a temporary checkout of HEAD. The normal controls and Mint samples are mobile, the investment and campaign comparison include desktop. Media remains ignored. The private playtest archive is never included.

| Review | Original | Updated | Updated sequence |
|---|---|---|---|
| Ordinary selection | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-ordinary-selection-and-menu-on-mobile/controls.png) | [After](../../../artifacts/phase-6b/b6AfterUI/phase6b-ordinary-selection-and-menu-on-mobile/controls.png) | [Recording](../../../artifacts/phase-6b/b6AfterUI/phase6b-ordinary-selection-and-menu-on-mobile/video.webm) |
| Ordinary menu | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-ordinary-selection-and-menu-on-mobile/menu.png) | [After](../../../artifacts/phase-6b/b6AfterUI/phase6b-ordinary-selection-and-menu-on-mobile/menu.png) | [Recording](../../../artifacts/phase-6b/b6AfterUI/phase6b-ordinary-selection-and-menu-on-mobile/video.webm) |
| Competitive selection | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/battle.png) | [After](../../../artifacts/phase-6b/b6Finish/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/battle.png) | [Recording](../../../artifacts/phase-6b/b6Finish/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/video.webm) |
| Competitive menu | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/battle-menu.png) | [After](../../../artifacts/phase-6b/b6Finish/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/battle-menu.png) | [Recording](../../../artifacts/phase-6b/b6Finish/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/video.webm) |
| Mint | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-Mint-uses-the-extra-Die-and-credits-it-before-clear/mint.png) | [After](../../../artifacts/phase-6b/b6AfterUI/phase6b-Mint-uses-the-extra-Die-and-credits-it-before-clear/mint.png) | [Recording](../../../artifacts/phase-6b/b6AfterUI/phase6b-Mint-uses-the-extra-Die-and-credits-it-before-clear/video.webm) |
| Inferno investment | [Before](../../../artifacts/phase-6b/b6BeforeUI/phase6b-Flame-investment-holds-the-source-until-landing/investment.png) | [After](../../../artifacts/phase-6b/b6AfterUI/phase6b-Flame-investment-holds-the-source-until-landing/investment.png) | [Recording](../../../artifacts/phase-6b/b6AfterUI/phase6b-Flame-investment-holds-the-source-until-landing/video.webm) |

- N11a/N12a · [Recorded Mint](../../../artifacts/phase-6b/b6Controls/phase6b-recorded-Mint-physical-8-appears-in-position-3/mint-D3.png) near action 165. Replaying the command prefix under 22 puts physical ID 8 in visible position D3. Its extra roll of 4 paid 3 Gold, reaching 6/25. No presentation roll.
- N06a/b · [Horatio near 107](../../../artifacts/phase-6b/b6Finish/phase6b-recorded-King-Horatio-exhaustion-and-campaign-menu/horatio.png) and [Magnus near 261](../../../artifacts/phase-6b/b6Controls/phase6b-recorded-Magnus-exhausts-once-before-results/magnus.png). Both replays reach the explanation before results.
- N16a/b/c · [Magic cancellation and execution](../../../artifacts/phase-6b/b6Controls/phase6b-Magic-selection-cancel-then-pay-one-competitive-AP/video.webm).
- N19a · [Third Rail at 294](../../../artifacts/phase-6b/b6Controls/phase6b-recorded-Third-Rai-d8dc8-s-refresh-during-the-flight/video.webm). The 45 Gold investment took 95 to 50. Reload during flight preserved 50.
- N02a/b and N13a · immediate wallet timing and clear-only labels below. Caravan actions 263–266 were part of the replay prefix. The handover redesign stays in 6C.

## Control comparison

| Task | Ordinary convention and previous discrepancy | Shared behavior and intentional differences |
|---|---|---|
| Hamburger, pause, settings | Ordinary used the right drawer. Battle had a separate options panel. | TopHud GameMenu shares positioning, close, preferences, How to Play/glossary, Tips, Run Info, applicable feedback and title navigation. Campaign overlays gate autonomous planning and commands. Committed presentation can finish. Battle retains resume, speed and Battle Tips. Labs omit unavailable account/run actions. |
| REROLL | Ordinary selected Dice, resource fill, Flywheel/Care Package and Magic dialog differed from the battle action. | RerollControl shares selection count, cost, disabled reason, held Cargo, Magic choices, cancel and focus return, Lightning Strike predictions. Battle validation adds AP and still checks available rerolls. |
| PLAY, previews, cancellation | Parallel buttons had different text and shortcuts. | PlayControl shares label, equation and Enter convention. Modal/input guards prevent unintended play. Hand and Die selection use the board helpers. Battle additionally projects team differential, wagers and AP. |
| Inspection, touch and keyboard | Ordinary has one controllable board. | Keep Hand and Die details, taps, selections and cancellation. Battle adds swipe, keyboard participant inspection and yellow rim. Other boards stay read-only. |
| Items | Separate battle action list lacked normal inventory context. | Campaign uses ItemInventory with AP, availability and battle validation. No battle sales. Targeting, rescue decisions and lab inventory retain specialized paths. |
| Flames, Charge, wallet and Lives | Same player resources, different opportunity to act. | Human wallet, Lives and Flame ownership persist across inspection. Shared Charge meter with competitive activation rules, local NPC boards and human-only wagers. |
| Playback | Sequenced/Instant and skip in ordinary play. | Preserve battle Accelerated, AP diamonds and transfers, Last Stand, turn banners, differential and scoring sequence. Skip reconciles to committed state. Reduced motion avoids unnecessary movement. |

### Exhaustion

The coordinator's finished status is sampled after resolution. Compare against the already seen participants for this attempt. A newly exhausted board receives a centered live status with name, sentence and board emphasis. Continued play identifies the next actor. Standard uses 1,050 ms continuing and 1,400 ms concluding, with existing acceleration, skip and Instant handling. Initial restoration seeds the seen list. Exhaustion and score comparison have distinct result explanations with scores and margin. Knockout, escape and stalemate keep their own treatments. No new input, turn limits or changes to tie, AP, recovery, settlement or Life rules.

## Treasury timing and reconciliation

Previously the special bonus was paid at clear. All seven still require a clear for the **15 Gold and 2 Temper Treasury reward**, in addition to normal settlement. Only new payments belong in the clear payout. The running panel shows earnings or reserve. History and totals retain earned transactions. Rule and cap detail remain inspectable.

| Treasury | Existing eligibility and amount | Revision 22 payment |
|---|---|---|
| Gold Mine | 5 Gold per two physical scoring participations, each Die once per Play including Free Plays. Cap 25. One scoring Die rerolls after a manual Hand. | Each crossed step immediately. |
| Archive | 5 Gold once per marked Hand unused in earlier Rounds of this Chapter, including Free Plays. Cap 25. | Immediately on qualifying Play. |
| Foundry | 1 Temper per distinct manually played Hand, including the clear. Limited by distinct Hands. | Immediately, including the clearing Play. |
| Royal Mint | Manual Left Hand triggers the existing extra roll when eligible. Faces 1–3 / 4 / 5 / 6 / 7–9 pay 1 / 3 / 5 / 10 / 15 Gold. Clip to 25. | On that roll. Highlight the actual Die, resolve its visible position from ID and show face and payout. |
| Royal Bank | First Right Hand reaches 10 / 25 / 50 / 100% of Goal for 5 / 10 / 15 / 25 Gold. Subsequent Right Hands ×0.25. Goal 75% of usual. | When the package is safe. Pending Double or Nothing holds its package. With Burn It Down available, defer to clear because sacrifice can erase the bonus. This conservative exception avoids debt or free spending and needs design review if earlier liquidity is wanted. |
| Tax Office | 25 Gold less 5 per unsilenced Right Hand, minimum zero. | Remaining reserve on clear. |
| Royal Vault | Zero ordinary rerolls, buy rerolls for 5 from 25 Gold. Goal 75% of usual. | Remaining reserve on clear. |

The resolver pays only the positive difference above the credited amount through addGold/addTemper. Attempt state travels with the board. Settlement subtracts prior credits and checks the Chapter paid flag. Interest uses the existing wallet at clear, so unspent immediate Gold can affect it. No rate change. CurrencyTransfers matches the cumulative credit across playback event IDs, targets the physical Die or Treasury panel and reconciles skipped playback.

Bust/retreat and Escape Rope roll back the attempt wallet like Golden Die gains. Ordinary provisional spending rolls back with earnings. Persistent consumption and established permanent effects follow their checkpoints. Firewood preserves Bonfire Temper without copying provisional Foundry Temper into the checkpoint. A zero-wallet Mine award of 5 funded 1 Gold of Bribery before retreat. Retry restored opening Gold with no carried credit. Escape Rope stayed consumed. Bad Dream returns the current build to post-Treasury Camp under existing rules. Chapter Time Machine restores opening circumstances, removing abandoned earnings. Historical rewind behavior stays revision-bound.

### Inferno investment

STOKE_FLAME commits once. The shared spend presenter retains the disabled pre-transaction destination by Flame instance until the final spend particle lands. Skip snaps to committed state. Refresh restores the committed continuation. No timeout controls advancement. Camp keeps its existing investment UI. Inferno offers Sequenced and Instant, without a separate Accelerated setting.

## Verification and scope

- TypeScript, optimized Vite client and server builds passed. Existing chunk-size warning remains. Shared snapshot registry adds treasury-credit-v22, with optional credited fields and no schema migration. Server verification distinguishes the same Mine commands under 21 and 22. Keep public defaults at 21 until a coordinated release with compatible cloud readers and a new Daily boundary.
- 381 tests across 15 focused files passed. Treasury timing, caps, wager/sacrifice, portable restoration, retries, Items, economy, combat, allies, stalemate, rewind, Inferno, playback, cloud sync and Daily replay were included. The Daily test now finds a seeded Mine rather than mutating a plan.
- 23 focused browser checks passed together, including the seven historical Treasury views, Golden transfers, 1 Gold and final-wallet Camp Stoke, battle and allied restoration. Follow-up passes included matched NPC speeds, ordinary and competitive Magic, menu and inventory, both Kings, revised Mint, Third Rail refresh, Instant, skip and reduced motion. The Mint run exposed an event-ID mismatch corrected before rerunning. A stale fixture was rebuilt from a revision 22 opening. The final Horatio rerun passed after targeting the accessible inventory dialog instead of the zero-size wrapper. Counts overlap.
- Two local Worker cases passed for older-device cloud resume and ranked Daily continuation, ownership and cutoff at the current release revision. No live accounts. Revision 22 verification was local engine, repository and server replay, without activating a hosted Daily. Full browser and Worker suites deferred to the next integration milestone. Remaining checks include real touch devices, full 22 cross-device/ranked rollout, and exhaustive combinations of permanent expenses, Bad Dream and interrupt timing. The seven new rule paths have engine coverage, not seven new cinematic recordings.
- Windows monitor, one worker at a time. Peak verification tree 1,884 MiB (Worker), main browser batch 1,749, engine batch 824, final build 1,000. Minimum available RAM during verification 8,254 MiB, highest commit 40,340 / 81,904 MiB, peak distinct high ports 293. System TIME_WAIT 37 → 56. Pre-existing port 4000 Vite PID 8396 (Dec 20 08:33) was already over 4 GiB and remained untouched, 4,213 → 4,268 MiB private and 1,696 → 1,699 handles. First dedicated watch-free review server PID 23396 started Dec 23 10:00:20 and stopped automatically when system free RAM fell to 8,165 MiB, server peak 269 MiB. No limits raised. After RAM recovered, the Phase 6B monitor started watch-free loopback Vite PID 43348 on port 5174 at 10:02:52. Landing, battle, Treasury and team routes returned HTTP 200. If stopped by the monitor, first confirm system headroom and port availability. Restart from the checkout with a unique label.

```powershell
$env:VITE_LOCAL_GUEST_PLAY='true';python docs/audits/memory-performance/monitor.py b6ReviewRestart node --input-type=module -e "import {createServer} from 'vite';const s=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true,hmr:false,watch:null}});await s.listen();s.printUrls()"
```
- Git whitespace and read-only repository inventory passed, no new binaries or duplicate binaries. Screenshots, recordings, monitor logs and the original archive stay local under artifacts. No changes to the pre-existing Phase 6A report.

### Reproduction

Use fresh monitor labels. Stop the local 5174 review instance before running application Playwright, which owns that port. Recorded tests require the ignored Phase 6A archive and otherwise skip. For baseline photography only, use ROLL_CALL_BEFORE=1 with the server serving 989988b and select the four comparison cases. Normal checks run with the variable unset.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m reviewBuild cmd.exe /d /c npm run build
python $m reviewUnits node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/treasuries.test.ts src/game/battle.test.ts src/game/teamBattle.test.ts src/game/battlePersistence.test.ts src/game/battleFlames.test.ts src/game/battleStalemate.test.ts src/game/chapterRewind.test.ts src/game/chapterInferno.test.ts src/game/runRepository.test.ts src/game/playback.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts src/game/items.test.ts src/game/diceEconomy.test.ts src/game/runHistoryCursesEconomyAudit.test.ts
python $m reviewBrowser node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6b/review tests/treasuries.spec.ts tests/chapterInferno.spec.ts tests/manualRerolls.spec.ts tests/battleEnergy.spec.ts tests/battleFinish.spec.ts tests/currencyTransfers.spec.ts tests/alliedStage.spec.ts tests/unifiedBattle.spec.ts tests/phase6b.spec.ts -g "preparation, scoring|investment at 390|Flywheel|Reroll control|Red reroll|one score comparison|forced zero|1G keyboard|reduced motion reconciles|Golden rewards|Hunter joins|stationary header|exhaustion and campaign|Mint uses|investment holds|ordinary selection|recorded|Inferno transaction|Magic selection"
python $m reviewWorker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 --trace off -g "older devices silently resume|plays, resumes, finishes, ranks"
python $m reviewSize python scripts/repo-size.py
git diff --check
```

### Changed files

- Gameplay and replay under src/game — rulesRevision, types, effects, treasuries, playback, handPlayback, glossary, runHistoryV2Renderer. Entry and presentation in src/App.tsx, src/useGame.ts and src/styles.css.
- src/components — TopHud, PlayControl, RerollControl, RoundScreen, ItemInventory, BossEncounterScreen, BossPanel, EncounterBonus, Die, ScoreResolution, RoundSummaryScreen, ChapterInferno and CurrencyTransfers.
- src/dev — BattleLab, AlliedStage, BattlePreview, BattleFinish, battlePresentation, battlePreview.css and kingdoms/{KingdomLab,fixtures}. These include shared campaign renderers. Only lab entry points and overrides are development-specific.
- Tests in src/game/treasuries.test.ts, server/dailyRunVerifier.test.ts, tests/treasuries.spec.ts and tests/phase6b.spec.ts. This report is the only added documentation.

## Approved directions recorded only

- **6C** — One unidentified line before NPC eyes and name. Introduce Merchant before shopping, use normal header and remove routine farewell. Introduce Treasury on arrival, remove redundant dedicated Trial intro, retain King reveal and optional Camp rule inspection. Simplify Caravan handover and acknowledge success alongside rewards.
- **6D** — Share the actual Camp investment implementation after Inferno acquisition, preselect the new Flame and preserve context eligibility and continuation. Simplify selection and investment information. Remove persistent eyes from selection. Keep the Inferno distant initially and reserve direct speech for consequential evaluation or relationship moments.
- **6E** — Review player text and terminology throughout. Lead with immediate effects and decisions, retain advanced details through inspection.
- **6F** — Recover historical corner lighting from Git, Treasury bottom left and King/Trial top right. Preserve atmospheric falloff, animation, local Flame damage, 9×9 generation and six destinations. Compare fewer, larger scenery groups on identical seeds.
- **6G** — Investigate Item prices, alternatives to sustained final-Heart Epinephrine, Guardian competitiveness, battle announcement frequency and duration, and Quest repetition. Preserve extraordinary builds.

