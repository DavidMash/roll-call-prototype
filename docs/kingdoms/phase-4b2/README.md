# Kingdoms and Final Trials

Phase 4B.2 introduces kingdoms in gameplay revision 12. A Chapter still contains six playable Rounds and six Shops. Round 3 retains its Mini-Boss and Special Offer. Round 6 clears the kingdom, awards the existing Chapter-ending purse and leads to Flame selection.

## Catalog and initial eligibility

| Kingdom | First Chapter | Final Trial | Engine mechanic | What to prepare for |
|---|---:|---|---|---|
| Draconian | 2 | The Dungeon | `warden` | Choose the first active Die. Manual plays release the remaining Dice in Roster order. |
| Clockwork | 1 | The Pendulum | `pendulum` | Satisfy the requested Left or Right side to switch it. The wrong side scores ×0.5. |
| Hypnotized | 1 | The Grand Illusion | `magician` | A Die disappears. Three called Left Hands recover it. Manual Rerolls double. Clearing without recovery is legal. |
| Corrupted | 2 | The Blight | `infected` | Scoring infects physical faces. An exposed infected face loses three Pips and suppresses that Die’s special effects. |
| Vassalized | 2 | The Royal Decree | `caller` | Answer the called Hand before the deadline. A miss halves accumulated score, rounded up. A clearing Hand escapes the penalty. |
| Feudal | 3 | The Endless Harvest | `marathon` | Reach a ×1.5 Goal. A spent Hand returns after six other manual plays. |
| Militant | 1 | The First Legion | `snakeEyes` | Scored physical faces become Ones for the Trial. Inspect the changed faces in Die Details. |

The catalog owns each stable ID, display name, palette, flavor, eligibility and Trial-to-mechanic mapping. Chapter 1 retains both historical introductory mechanics and adds Pendulum, whose rule is visible before the first play. Dungeon and Blight retain their original Chapter 2 gate, giving a new player time to learn Roster order and face effects. Harvest retains the old Chapter 3 gate. Its long tail remains material in the matched comparisons. [Catalog](../../../src/game/kingdoms.ts) · [Phase 4A evidence](../phase-4a-boss-audit.md)

## Planning, progression and restoration

For Chapter *n*, rebuild the eligible bag from Chapter 1 through *n*. At each step add newly eligible entries, exclude entries already seen in the current bag, refill on exhaustion and exclude the preceding entry at refill when alternatives exist. Draw from the independent address `kingdom.selection, n`. With these gates the first seven Chapters contain all seven kingdoms. The midpoint still draws from its existing `boss.schedule, mini, n` address, with Pendulum removed. Juggler and Fly remain available to historical rules. Character decisions, Shop rerolls, Item use, Flame offers and Inferno checks never advance either bag. [Bag implementation](../../../src/game/rng.ts) · [Chapter planner](../../../src/game/chapters.ts)

The saved Chapter plan contains the selected kingdom and the existing midpoint and final mechanical IDs. Its kingdom determines the named Final Trial. The Round 3/6 slot determines the reward tier. Pendulum at Round 6 earns the normal 20 Gold, 3 Temper and Flame opportunity. Round 3 retains 15 Gold, 2 Temper and the Item opportunity. Payouts use the existing settlement path. The conquest heading appears inside its summary. Chapter entry still runs from the prior final Shop through the introduction, any character encounter, the map and the opening roll.

Revision 12 uses the existing snapshot envelope, IndexedDB session and ledger, cloud transfer format and Daily verifier. Chapter-entered history carries the kingdom ID, Trial ID and underlying Boss ID. Attempt and mechanic records preserve the underlying ID and identify the kingdom. Restoring an existing plan reuses it. Checkpoints and Time Machine carry the same plan, and the existing presented-Chapter record governs repeat introductions. The presentation queue retains its existing resume semantics on refresh. Revisions 1–11 keep their historical schedules, Pendulum tier and ×3 Marathon Goal. The six currently published Scenario definitions pin their authored progression to revision 11. A Daily uses its issued ruleset. [Revision table](../../../src/game/rulesRevision.ts) · [History rendering](../../../src/game/runHistoryV2Renderer.ts)

## Matched balance results

The Phase 4A policy harness supplied eight builds, four public seeds and two policies, giving 64 matched starts per row. Tests inject the encounter at a fixed slot so all mechanics see the same loadouts, including loadouts that would precede a kingdom’s unlock in ordinary play. The two Pendulum positions intentionally use different Round goals. Older Juggler, Fly and midpoint Pendulum use revision 11. Each attempt stops at 90 decisions. The table reports median manual Hands and mean Manual Reroll actions across all attempts, including Busts and capped attempts. A quick clear uses at most one manual Hand. These are synthetic comparison results, not population clear rates.

| Trial or comparison | Clears / 64 | Median manual Hands | Mean reroll actions | Quick clears | Attempts over 20 manual Hands | Hit 90-decision cap |
|---|---:|---:|---:|---:|---:|---:|
| Dungeon | 10 | 9 | 2.05 | 5 | 0 | 0 |
| Pendulum, Final Trial | 10 | 10 | 1.27 | 6 | 2 | 0 |
| Pendulum, historical midpoint | 23 | 10 | 0.91 | 8 | 0 | 0 |
| Grand Illusion | 9 | 9 | 1.88 | 8 | 0 | 0 |
| Blight | 14 | 10 | 0.95 | 8 | 0 | 0 |
| Royal Decree | 11 | 10 | 1.25 | 8 | 1 | 0 |
| Endless Harvest ×1.5 | 46 | 35 | 0.52 | 8 | 41 | 5 |
| Harvest candidate ×2 | 42 | 40 | 0.56 | 6 | 44 | 7 |
| Former Marathon ×3 | 31 | 56.5 | 0.56 | 4 | 46 | 13 |
| First Legion | 11 | 10 | 1.27 | 8 | 0 | 0 |
| Retired Fly | 11 | 10 | 1.75 | 6 | 3 | 0 |
| Retired Juggler | 14 | 10 | 1.17 | 8 | 0 | 0 |

**Keep Harvest at ×1.5 for initial playtesting.** It cut the median by 21.5 manual Hands against ×3 and preserved a longer encounter than any other Trial. Five attempts still reached the cap. The basic build cleared 7/8 with a median of 28 Hands, the expanded Forge build cleared 8/8 with a median of 62, and the Cargo/Free Play build cleared 0/8 with a median of 89. The late Inferno build cleared all eight Harvest starts in one manual Hand. Returning-Hand endurance still varies substantially with the build.

Pendulum discounted a Hand in 60/64 final-slot attempts and 61/64 midpoint attempts. Moving it to the higher normal Goal reduced clears from 23 to 10 without changing the penalty. Late one-Hand victories leave little time for returned Hands, accumulated infection, calls or transformed faces to affect later decisions. Dungeon’s starting choice matters immediately. Removing Juggler and Fly removes two distinct sources of extra dice and targeting pressure. Their clear counts overlap those of the retained Trials, and the data do not support a compensating change to Chapter rewards.

Across **4,096 seeds × 21 Chapters**, each kingdom appeared **12,288** times. All 12,288 seven-Chapter bags were complete, and there were zero immediate repeats. The Chapter 1 distribution was 1,345 Clockwork, 1,349 Hypnotized and 1,402 Militant. New eligibility changes the distribution inside the first bag. Counts for each subsequent Chapter are in the CSV. [Distribution](distribution.csv) · [Trials and retired comparisons](trial-1.5.csv) · [×2](trial-2.csv) · [×3](trial-3.csv)

To reproduce the measurements from the project root with dependencies installed, run `node docs/kingdoms/phase-4b2/run.mjs`. The runner builds temporary Node bundles, substitutes the candidate multiplier only inside the benchmark and writes the four CSVs here. The benchmark does not touch player storage. [Loadouts and decision policies](simulate.ts)

## Local review

Run `npm run dev -- --port 5173` and open [the kingdom lab](http://127.0.0.1:5173/kingdom-lab). Choose a kingdom and preview, then press **Load preview**. **Developed build** enables trained Hands and a Flame. The lab uses isolated in-memory engine state and is excluded from the production entry point.

| Preview | What to do |
|---|---|
| Chapter / Map | Advance by tap or keyboard. Select the final node for its rule, Goal and purse. |
| Preparation / Trial | Inspect the pre-Trial briefing or play an eligible early or developed loadout. Use **Play suggested Hand** for a legal action, including the Dungeon’s initial choice. |
| Conquest | Play a suggested Hand with the accelerated fixture build, then continue from the normal payout. |
| Quest / Hexer / Quiet | Start the Chapter through the real transition with a seeded Caravan, Hexer or empty opportunity. |
| Rewind | Continue past preparation if necessary, use Time Machine in the Shop, and inspect Round 1 of the same kingdom. |

Direct example: [Clockwork conquest](http://127.0.0.1:5173/kingdom-lab?kingdom=clockwork&scene=conquest). The browser integration also plays six consecutive Rounds in the ordinary game shell from a seeded final Shop, through the midpoint Item, conquest and Flame choice into the next kingdom. Only its starting build is accelerated.

## Treasury handoff

Replace the midpoint selection in `ensureChapterPlan` with an independently addressed Treasury bag under a future revision. Retain the frozen Chapter plan, separate Round role from effect ID, and change the first map light to the Treasury color. Measure the loss of the current 15G, 2 Temper and Item opportunity together with the Treasury’s actual return. Preserve revision 12 halfway through a Chapter and keep existing Quest, Inferno and Shop continuations.

## Screenshots

The seven introduction captures use the same Chapter component as the game. The full-shell captures include the HUD, dock and action row. The mobile map capture shows the Trial caption and preserved winding route.

| Chapter introductions | Map and gameplay |
|---|---|
| [Draconian · 320 px](screenshots/draconian-intro.png) | [Mobile Dungeon map](screenshots/draconian-map.png) |
| [Clockwork · 390 px](screenshots/clockwork-intro.png) | [Clockwork map](screenshots/clockwork-map.png) |
| [Hypnotized · 430 px](screenshots/hypnotized-intro.png) | [Chapter entry in the game shell](screenshots/chapter-entry.png) |
| [Corrupted · 768 px](screenshots/corrupted-intro.png) | [Final node and Goal](screenshots/final-trial-map.png) |
| [Vassalized · 1280 px](screenshots/vassalized-intro.png) | [Active Pendulum Round](screenshots/pendulum-round.png) |
| [Feudal · 320 px](screenshots/feudal-intro.png) | [Pendulum rule, status and rewards](screenshots/pendulum-details.png) |
| [Militant · 390 px](screenshots/militant-intro.png) | [Kingdom conquered and payout](screenshots/clockwork-conquest.png) |

## Changed files

- **Automated verification** — [dailyRunVerifier.test.ts](../../../server/dailyRunVerifier.test.ts), [chapters.test.ts](../../../src/game/chapters.test.ts), [kingdoms.test.ts](../../../src/game/kingdoms.test.ts), [quests.test.ts](../../../src/game/quests.test.ts), [runRepository.test.ts](../../../src/game/runRepository.test.ts), [scenarios.test.ts](../../../src/game/scenarios.test.ts), [wardenRelease.test.ts](../../../src/game/wardenRelease.test.ts), [bossProgression.spec.ts](../../../tests/bossProgression.spec.ts), [browser.spec.ts](../../../tests/browser.spec.ts), [chapters.spec.ts](../../../tests/chapters.spec.ts), [cursesPhase2.spec.ts](../../../tests/cursesPhase2.spec.ts), [hexerChapter.spec.ts](../../../tests/hexerChapter.spec.ts), [inferno.spec.ts](../../../tests/inferno.spec.ts), [kingdoms.spec.ts](../../../tests/kingdoms.spec.ts), [manualRerolls.spec.ts](../../../tests/manualRerolls.spec.ts), [miniBosses.spec.ts](../../../tests/miniBosses.spec.ts), [newPlayerExperience.spec.ts](../../../tests/newPlayerExperience.spec.ts), [questFoundations.spec.ts](../../../tests/questFoundations.spec.ts), [tips.spec.ts](../../../tests/tips.spec.ts).
- **Presentation and playback** — [BossEncounterScreen.tsx](../../../src/components/BossEncounterScreen.tsx), [BossPanel.tsx](../../../src/components/BossPanel.tsx), [ChapterSplash.tsx](../../../src/components/ChapterSplash.tsx), [Die.tsx](../../../src/components/Die.tsx), [DieManagementPresentation.tsx](../../../src/components/DieManagementPresentation.tsx), [EncounterRule.tsx](../../../src/components/EncounterRule.tsx), [FaceDetailsModal.tsx](../../../src/components/FaceDetailsModal.tsx), [HelpModal.tsx](../../../src/components/HelpModal.tsx), [ItemInventory.tsx](../../../src/components/ItemInventory.tsx), [ItemRewardScreen.tsx](../../../src/components/ItemRewardScreen.tsx), [RoundSummaryScreen.tsx](../../../src/components/RoundSummaryScreen.tsx), [RunMapTransition.tsx](../../../src/components/RunMapTransition.tsx), [ShopScreen.tsx](../../../src/components/ShopScreen.tsx), [main.tsx](../../../src/main.tsx), [styles.css](../../../src/styles.css), [catalog.ts](../../../src/tips/catalog.ts), [useGame.ts](../../../src/useGame.ts).
- **Development lab** — [KingdomLab.tsx](../../../src/dev/kingdoms/KingdomLab.tsx), [fixtures.ts](../../../src/dev/kingdoms/fixtures.ts).
- **Engine, planning and telemetry** — [bosses.ts](../../../src/game/bosses.ts), [chapters.ts](../../../src/game/chapters.ts), [effects.ts](../../../src/game/effects.ts), [engine.ts](../../../src/game/engine.ts), [glossary.ts](../../../src/game/glossary.ts), [goals.ts](../../../src/game/goals.ts), [items.ts](../../../src/game/items.ts), [kingdoms.ts](../../../src/game/kingdoms.ts), [progression.ts](../../../src/game/progression.ts), [rng.ts](../../../src/game/rng.ts), [rulesRevision.ts](../../../src/game/rulesRevision.ts), [runHistoryV2.ts](../../../src/game/runHistoryV2.ts), [runHistoryV2Renderer.ts](../../../src/game/runHistoryV2Renderer.ts), [scenarios.ts](../../../src/game/scenarios.ts), [scorePresentation.ts](../../../src/game/scorePresentation.ts), [screenThemes.ts](../../../src/game/screenThemes.ts), [types.ts](../../../src/game/types.ts).
- **Analysis and captures** — this report, the simulation runner and harness, four CSVs, and the screenshots linked above.

## Verification

- The unchanged checkout at `b1ea609` passed 1,457 unit/integration tests. Its full browser suite passed 403 of 410. The seven observed failures were Cargo sale confirmation, two Dice Animation Tester cases, the Large Straight playback deadline, both Bust presentation cases and the independent Rive cue test.
- Revision 12 passed typecheck and the production client/server build. The development lab route is absent from the built JavaScript. Vite emitted its existing large-chunk notice.
- All **1,476 unit/integration tests** passed across 125 files. These include the seven starting-build/Trial combinations at both strengths, checkpoint and Time Machine restoration, revision 11/12 portable saves and issued-Daily replays.
- All **13 focused kingdom browser tests** passed. Coverage includes tap, keyboard, reduced motion, five viewport widths, actual gameplay with the promoted Pendulum and the Chapter transition after its Flame reward.
- All **33 local Worker tests** passed with a 240-second test timeout. An intermediate Worker attempt overlapped a rebuild: Wrangler logged a reload during the multipart Daily upload and lost the fixture clock. Repeating the suite against the completed build passed all 33, including that upload.
- The full application browser run passed **411 of 423** on its first pass. Six failures also reproduced on the unchanged checkout: both Dice Animation Tester cases, the Large Straight deadline, both Bust presentation cases and the independent Rive cue case. All six other failures passed on focused reruns. Two tests now advance the new Chapter introduction before checking the Round, and three check the renamed Encounter Preparation tip. The Cargo Forge canvas exceeded its five-second wait under four workers and passed unchanged in isolation. The baseline Cargo sale case passed in the full revision 12 run.
- Repeating the deterministic simulation against the final engine reproduced all four CSVs byte for byte.
