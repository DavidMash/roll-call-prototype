# Phase 5C · Kingdom Guardians

## Playtest

Use a fresh **FREE PLAY** on the development server. The normal slot resumes a matching existing save. Use a separate browser profile for fresh seeds without overwriting progress. Chapter 1 has no opening Quest. The ordinary seeded Chapter plan still selects the Kingdom and Treasury independently and owns Round 6.

| Fresh run | Direct review | Human Trial |
|---|---|---|
| [Clockwork](http://localhost:4000/?seed=clock-22) | [KING HORATIO](http://localhost:4000/guardian?kingdom=clockwork) | The Pendulum switches on matching Plays including Free Plays. Wrong side scores half. |
| [Hypnotized](http://localhost:4000/?seed=castle-3) | [KING FELIX](http://localhost:4000/guardian?kingdom=hypnotized) | The Grand Illusion hides a physical Die when possible, doubles rerolls and returns the Die on three calls. |
| [Militant](http://localhost:4000/?seed=castle-44) | [KING MAGNUS](http://localhost:4000/guardian?kingdom=militant) | The Snake Eyes turns scored physical faces into Ones until cleanup. |
| Chapter 2+ | [KING SEVERUS](http://localhost:4000/guardian?kingdom=draconian) | The Dungeon requires a zero-AP choice after opening rolls. Manual Hands release Dice in order. |
| Chapter 2+ | [KING MOLDER](http://localhost:4000/guardian?kingdom=corrupted) | The Blight suppresses abilities and subtracts three ordinary Pips from previously infected faces, floored at zero. Rank stays intact. |
| Chapter 2+ | [KING BENEDICT](http://localhost:4000/guardian?kingdom=vassalized) | The Royal Decree retains the three-manual-Play schedule. After wagers, halve personal Score rounded up on a miss unless the team threatens the End Zone or has secured victory. |
| Chapter 3+ | [KING REGINALD](http://localhost:4000/guardian?kingdom=feudal) | The King's Share uses the unmodified Goal and ordinary scorecard. Transfer floor(gross / 10) per human Hand after Quicken. Reverse tribute with removed packages. |

[Wanderer](http://localhost:4000/guardian?kingdom=clockwork&ally=Wanderer) · [Hunter](http://localhost:4000/guardian?kingdom=militant&ally=Hunter) · [Escape Rope](http://localhost:4000/guardian?kingdom=feudal&rope) · [Silencer](http://localhost:4000/guardian?kingdom=corrupted&silencer) · [Teaching](http://localhost:4000/guardian?lesson) · [Defeat and retry seed](http://localhost:4000/?seed=castle-87)

Standalone reviews restart on reload and leave the run slot alone. Ally reviews set Favor and find a volunteering seed. The teaching shortcut starts in a prepared preceding Camp with level 100 Training, then dispatches the real student-6 Chapter 2 offer, acceptance, Pair demonstrations and learning before presenting the allied Dungeon. The normal campaign uses actual player progression, the existing opportunity rate and ordinary quest selection. No guaranteed Chapter contact.

## Ownership and compatibility

Revision 19 opts fresh development Free Play into Guardian settlement, the teaching registry and competitive Inferno powers. Published defaults and live Daily remain revision 18. Revision 19 is rejected outside development by ruleset and snapshot checks. Existing saves keep their original schedule and history labels, including Endless Harvest and First Legion. The historical Clockwork prototype can resume a parked battle. The explicit legacyClockwork query is for its development regression.

App hands the scheduled transition to KingTrial. The existing encounter journal captures configuration before presentation. Each command commits through the run repository. Restore reconstructs the parked coordinator and skips historical cinematics. The shared allied stage handles both party sizes. Dialogue selection uses addressed cosmetic randomness. No gameplay draw occurs on reveal. The human starts, and both sides use the same scheduled Reference Goal. Only the originating human board initializes the Trial. Silence and Silencer suppress rules while retaining the battle. Normal mandatory settlement owns Hearts, protection, retries, Quest rewards, Escape Rope and conquest. Time Machine restores the original opportunity with a fresh timeline identity.

The human accumulator receives gross minus tribute. The opposing accumulator receives tribute in the same participant transaction. A 105-point award therefore moves the differential by 85. Each package retains its reversible share, including Free Plays. Flurry reads the finalized gross Hand. Pressure and projections include the transfer. The Decree uses the settled personal total and the team target after the offer decision. Scoring previews exclude unknown downstream rolls. Historical face markers never gain the new Blight deduction.

## Guardian profile

| Chapter | Dice | Manual rerolls | Tier | AP |
|---|---:|---:|---|---:|
| 1 | 4 Basic I | 3 | Beginner | 1 |
| 2 | 5 | 3 | Competent | 1 |
| 3–4 | 5 | 4 | Competent | 1 |
| 5–9 | 5 | 5 | Competent | 1 |
| 10–19 | 6 | 5 | Skilled | 1 |
| 20+ | 7 | 6 | Skilled | 1 |

The shared Chapter profile uses the disciplined Soldier generator, fills extra slots with Basic Dice, and adds size-filtered Chance, Straights and Five of a Kind. Chapter 1 Training starts at I. Later Chapters inherit the existing Weighted, Clockwork, numerical Basic, utility and Bonus forging curve and existing safety limits. No character Growth, NPC Flames or player strength input.

## Bounded comparison

Six Chapter 1 seeds reached the last Camp under the ordinary fixture policy among castle-0 through castle-89. This is a small survivor sample using legal actions and no purchases. Each Camp was cloned for four Guardian sizes. Human choices prioritized immediate projected movement, then single-Die rerolls. The 55-command diagnostic budget never decided a battle.

| Basic Dice | Player / King wins | Median player / King Score | Mean participant turns | Exhaustion / comparison |
|---|---|---|---:|---|
| 2 | 6 / 0 | 165 / 43.5 | 20.2 | 5 / 1 |
| 3 | 5 / 1 | 166 / 74.5 | 20.2 | 5 / 1 |
| 4 | 3 / 3 | 165 / 142.5 | 22.5 | 5 / 1 |
| 5 | 3 / 3 | 168.5 / 160 | 23.3 | 3 / 3 |

No opening Last Stand or Knockout occurred. At four Dice the player won 0/2 Clockwork, 2/3 Hypnotized and 1/1 Militant. A separate clock-22 journey won 149–123 after 20 turns and proceeded through Inferno and Chapter advancement. Keep four Dice for testing. Watch the Pendulum with weak scorecards and the variance of five Dice. These samples cannot establish population win rates.

Seven matched **synthetic** last Camps with starter builds at each Kingdom's earliest Chapter produced 4/7 player wins both solo and assisted. The ally contributed 16–35 points. Militant changed from 148–143 solo to 142 + 16 against 143. Both configurations lost Dungeon, Decree, Share and won Blight, Pendulum, Snake Eyes and Illusion. Decree was the largest personal shortfall at 38–98. The small ally gain seldom covered a poor build. All fourteen ended by exhaustion or comparison.

## Review and reproduction

Local [screenshots](../../../artifacts/phase-5c/screenshots/) use the Kingdom ID for each King and the suffix -play for the restriction. Other captures are kingdom, intervention, tribute, victory and defeat. Standard clips cover the [allied Clockwork opening](../../../artifacts/phase-5c/recordings/clockwork.webm) and [Feudal scoring](../../../artifacts/phase-5c/recordings/feudal.webm). The browser campaign tests check the title and introduction, dispatch the legal early Chapter actions into IndexedDB, then play from the normal Camp through settlement, including reload. The engine test verifies the full command stream from newRun.

Run from the repository root, one command at a time, with fresh monitor labels.

```powershell
$mon='docs/audits/memory-performance/monitor.py'
python $mon guardsType node node_modules/typescript/bin/tsc --noEmit
python $mon guardsBuild cmd.exe /d /c npm run build
$env:GUARDIAN_STUDY='1'
python $mon guardsStudy node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/guardians.test.ts --reporter=verbose --silent=false
Remove-Item Env:GUARDIAN_STUDY
python $mon guardsUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1
python $mon guardsUI node node_modules/@playwright/test/cli.js test tests/guardians.spec.ts tests/clockworkKing.spec.ts tests/kingdoms.spec.ts --workers 1 --trace off --output artifacts/phase-5c/review
python $mon guardsWorker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers 1 --trace off --grep-invert "oversized Daily upload" --output artifacts/phase-5c/local-worker
git diff --check
python $mon guardsSize python scripts/repo-size.py
```

## Files

The inventory includes the local Clockwork foundation.

- Client entry and presentation in src/ — App.tsx, main.tsx, useGame.ts, styles.css. Components — BossEncounterScreen, ChapterSplash, HelpModal, RunMapTransition and characters/CharacterEyes.
- src/dev/ — Guardian.tsx, guardian.css, guardianFixture.ts, GuardianReview.tsx, KingTrial.tsx, king.ts, AlliedStage.tsx, BattleFinish.tsx, BattleIntegration.tsx, BattleLab.tsx, BattlePreview.tsx, battlePresentation.ts, battlePreview.css, battleProjection.ts and battleScoring.tsx.
- src/game/ — battle, battleAvailability, bosses, dice, effects, engine, handPlayback, items, kingdoms, participants, quests, rulesRevision, runBattle, runHistoryV2, runHistoryV2Renderer, screenThemes, teamBattle and types.
- Tests — src/game/{clockworkKing,guardians}.test.ts and tests/{chapterContinuation,clockworkKing,guardians,kingdoms}.spec.ts. The pre-Guardian Hunter journey uses legacyCampaign=18 on the development title screen to exercise its original Round 6 script.

- Browser fixture maintenance in tests/combatProfiles.spec.ts, cursesPhase4.spec.ts and riveMainGame.spec.ts. Hunter gear seeds d and b produce distinct level-30 components under the current forge namespace. A 1,000-entry browser timing buffer keeps the single Rive request visible after Vite module loading. The original distinctness and download assertions remain intact.

## Verification and remaining work

- TypeScript and production client/server builds passed, with a client chunk-size warning. All 2,331 unit and integration tests passed in 160 files with GUARDIAN_STUDY=1. This includes local revision 19 Daily replay, Chapter 2 teaching, conquest and clock-22 Escape Rope → Camp → Time Machine → replay with matching opportunity and boards.
- All 662 application browser cases across 95 specs passed across sequential batches and targeted reruns. Run guardsUI above, then pass the remaining tests/*.spec.ts files to the same command in groups of up to 15 with distinct labels. Five initial failures passed on recheck. The huge-score diagnostic now scrolls, the Hunter trace runs on its original ordinary Trial, and the gear and timing fixtures use the setup above. The Tips title timeout passed unchanged. Fresh revision 19 victory and defeat also passed again.
- Local Worker, cloud and Daily checks passed 52/53. The monitor stopped the interrupted oversized Daily upload and incremental ranking test at 4,097.33 MiB private memory against a 4,096 MiB limit. That case remains unverified pending a safe upload-memory budget. Peak for the remaining Worker suite was 2,437 MiB. Across 8,892 monitor samples, minimum available RAM was 8,815 MiB, minimum commit headroom 40,224 MiB and peak high TCP port use 572. Existing local Vite on port 4000, PID 8396 started December 20 at 08:33, moved from 3,453 to 3,587 MiB private with 1,640 to 1,649 handles and one listening socket at both endpoints.
- Git whitespace and repository size inspection completed. No new tracked binaries. Review media is ignored. Before public registration, clear the outstanding Worker check and coordinate revision 19 support across published clients, saves and Daily verification. Production scheduling remains unchanged. Guaranteed Chapter-opening contact and map changes remain outside this phase.

## Results

- 280 deterministic maps, 40 per Kingdom. All passed geometry and corridor validation. 278 distinct layouts, seven outskirts, 1,185/1,400 legs in the preferred range and 249 routes with at least one leftward or downward leg. No automatic fallback in this sample. Forced fallback validated separately.
- 372 passes across 25 unit/integration files, including local Daily reconstruction for revisions 19 and 20, matched Chapter 1 gameplay, Camp restoration, declined Quest, Chapter rewind and Guardian retries. The opt-in Phase 5C balance study was skipped. All 12 focused browser cases passed. Typecheck and production client/server builds passed with the existing bundle-size warning. Git whitespace and size inventory passed. No new binaries in Git.
- Single-worker monitored runs peaked at 1,567 MiB private memory with 10,797 MiB minimum available RAM, 43,463 MiB minimum commit headroom and 243 high TCP ports. No safety stops. Reused Vite on port 4000, PID 8396, started Dec 20 at 08:33. Private memory moved from 3,587 to 3,800 MiB, handles from 1,649 to 1,658, one listening socket at both samples. Two snapshots cannot establish a sustained trend.
- Full application and Worker suites deferred to the next integration milestone. Browser sizes are emulated. Physical-device rendering, touch and the Phase 5C oversized Daily upload remain unverified here.
