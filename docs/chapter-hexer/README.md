# The Hexer at Chapter opening

Gameplay revision 11 registers The Hexer as an immediate, mandatory Rare character from Chapter 2. The final Shop leads to the Chapter introduction, Hexer dialogue and Curse reveal, the existing map, then the opening roll. A Chapter offers at most one character. Declines, rewind, and reload cannot generate a second opportunity.

## Registration and resolution

`characters.ts` defines the Chapter catalog. `liveQuestRegistry` registers finished behaviors by rules revision. `selectChapterCharacter` checks availability, consumes the Chapter opportunity, rolls the existing Chapter chance, then selects one eligible character. A Quest issuer creates a contract through `createChapterQuest`. An immediate registration provides eligibility and effect resolution. The Hexer enters the original encounter screen and calls the normal Round opening on Continue. It creates no contract, settlement, reward, or Favor entry.

The earlier picker weighted each *occupied rarity tier* once and then drew uniformly within the tier. Revision 11 uses a ticket for each eligible character at its rarity weight, yielding 50 Caravan, 50 Hunter, 32 Collector and 15 Hexer tickets. Earlier revisions retain the original picker and its RNG calls. Future characters add their weight only when eligible.

The ordinary Chapter opportunity, character pick, Curse bag and Affliction target use independent seed addresses. Manifestation first fills an empty Roster slot. With a full Roster, it can move the last eligible non-Cursed Die into free Storage. When Manifestation cannot fit, Affliction uses eligible Roster Dice for the first legal Curse in the remaining bag. If the remaining bag has no applicable Curse and Manifestation is impossible, The Hexer is excluded before selection. A refill avoids repeating the previous Curse first when another legal choice exists. The same six Curses, level caps, identities, positive and negative valuation, Forge and Storage rules, and Rive artwork apply.

## Saves and history

The Chapter transition commits the Curse and its stable run/Chapter encounter ID together. The existing presentation-start command records that dialogue began. Refresh during dialogue returns to the committed reveal. Continue validates the encounter ID, clears it, and calls the standard map/Round opening, whose checkpoint contains the Cursed Die. Earlier commands cannot resolve a later encounter. The Quest opportunity journal, committed inventory and encounter count survive retry and Time Machine.

The existing Hexer history receipt records the character, Chapter and Round, encounter ID and number, Curse, level before and after, affected Die, displaced Die and destination, and bag contents. Modern summary text reports encounters and Curses. Older receipts retain their scheduler diagnostics. Local, IndexedDB, portable and cloud saves use their existing snapshot formats.

Revision 10 and earlier retain Inferno activation, six protected Rounds, independent checks and deferrals, efficient-Hand bonuses, and Hexer Lure progression. Older pending offers, inventories, acquisitions, sales and Dailies decode against their original rules. The current ordinary catalog has 21 consumables. Inferno Lure remains in it and Pelt remains Quest-exclusive.

## Encounter frequency

The sample ran 20,000 deterministic seeds with all four characters eligible and all Chapter opportunities available. The table gives the percentage of Chapters presenting any character, followed by the distribution **among encounters**. It assumes play continues regardless of previous results.

| Chapters | Any character | Caravan | Hunter | Collector | Hexer |
|---|---:|---:|---:|---:|---:|
| 1 | 0% | — | — | — | — |
| 2–4 | 39.99% | 33.63% | 34.05% | 22.01% | 10.31% |
| 5–9 | 54.98% | 34.18% | 33.58% | 21.79% | 10.46% |
| 10–14 | 70.02% | 34.06% | 34.05% | 21.70% | 10.19% |
| 15–20 | 79.96% | 33.94% | 34.12% | 21.55% | 10.39% |
| 21–30 | 89.89% | 33.98% | 33.84% | 21.99% | 10.18% |

| Through Chapter | Saw The Hexer | Mean Hexer encounters |
|---:|---:|---:|
| 5 | 16.80% | 0.179 |
| 10 | 38.84% | 0.479 |
| 15 | 58.55% | 0.851 |
| 20 | 72.73% | 1.266 |
| 30 | 89.74% | 2.182 |

Across Chapters 2–30, The Hexer accounted for 10.27% of encounters. The average first encounter was Chapter **15.78**, following each seed until its first encounter. Every seed encountered The Hexer by the 180-Chapter observation limit. The average of completed intervals within the first 30 Chapters was 6.63 Chapters. The observation window excludes intervals extending past Chapter 30. The long-run expected interval from Chapter 21 onward is **10.89 Chapters**, given 90% × 15/147 per Chapter.

For comparison, 500 seeds used the revision-10 scheduler, a first actual Inferno Deal on Round 12, subsequent Deals every 18 Rounds, one attempt per Round, no Lure, and fixed clear efficiency. At three committed Hands per clear, the mean first encounter was Chapter 4.44 and the mean count by Chapter 30 was 13.42. At five Hands, these were Chapter 5.05 and 10.07. A player who never reached an Inferno Deal had zero legacy encounters. The new system makes earlier pre-Inferno Curses possible while producing substantially fewer encounters under both comparison policies.

A future eligible Common adds 50 tickets, lowering The Hexer's conditional share to 15/197 (7.61%). With every currently planned ordinary character eligible, the total is 279 and The Hexer has 15/279 (5.38%). The Chapter opportunity probability stays fixed. The early impact of displacing a useful Die and the frequency of seeing no Hexer in short runs merit playtesting.

To reproduce the sample locally, run the following from the repository root.

```sh
npx --no-install esbuild scripts/sample-chapter-encounters.ts --bundle --platform=node --outfile=node_modules/.cache/hex11-simulation.cjs
node node_modules/.cache/hex11-simulation.cjs
```

## Local fixtures and visual review

Run `npm run dev` and open the [Quest lab](http://127.0.0.1:5173/quest-lab). Select **Hexer · Chapter 2 before Inferno**, then **Enter next Chapter**. Reload during dialogue or reveal, continue past the map, play to the next Shop and use Time Machine. Presets include an empty Roster slot, displacement, a full Forged Roster, all six Curses, prior Inferno discovery, consecutive Chapters with a bag refill, and a Chapter with no character. The older `hexerFixture` helper explicitly runs revision 10.

[Dialogue](screens/dialogue.png) · [Manifestation](screens/manifestation.png) · [Affliction](screens/affliction.png) · [Chapter map](screens/map.png) · [Resulting Roster](screens/roster.png) · [Encounter recording](screens/encounter.webm)

## Changed files

| Area | Files |
|---|---|
| Engine and presentation | `src/game/{characters,quests,rulesRevision,hexer,engine,effects,types,items,itemRewards,runHistoryV2Export,runHistoryV2Renderer}.ts`, `src/components/{HelpModal,HexerEncounterScreen}.tsx` |
| Development and sampling | `src/dev/characters/{QuestLab,questFixtures,hexerChapterFixtures,collectorStart,hunterFixtures}`, `src/game/hexerFixtures.ts`, `scripts/sample-chapter-encounters.ts` |
| Engine and persistence tests | `src/game/{chapterHexer,hexer,quests,items,itemSelling,itemAcquisition,hunter,caravan,runRepository,runHistoryCursesEconomyAudit}.test.ts`, `src/components/ItemInventory.test.tsx`, `server/dailyRunVerifier.test.ts` |
| Documentation | This report and its review media, plus compatibility notes in `docs/quest-foundations/README.md`, `docs/consumables/item-offers.md` and `docs/curses-and-blessings/phase-3-the-hexer.md` |
| Browser and Worker tests | `tests/{hexerChapter,hexerPhase3,itemInventory}.spec.ts`, `tests/infernoFixtures.ts`, `tests-worker/cloudflareWorker.spec.ts` |

## Verification

- Typecheck, Vite production build and Node server build passed.
- The unchanged checkout at `862650e` passed 1,441 unit and integration tests. Revision 11 passed 1,457 across 124 files.
- Five ordinary-game Playwright cases passed at 320, 390, 430, 768 and 1280 px. They cover dialogue, touch and keyboard Skip/Continue, reduced motion, reload, committed identity, the map, opening roll, the Rive canvas and Curse level by Die ID, and rerolling the affected Die. Four historical Hexer browser cases passed. The Caravan, Collector and Hunter Chapter playthroughs also passed.
- A separate local browser check exercised the Quest lab's consecutive-Chapter fixture, reload at reveal, a trip to the next Shop, Time Machine and the second Hexer encounter.
- The local Worker restored an already committed Affliction from another device and continued into the Chapter. Daily verifier tests replayed the same Chapter transition and Cursed Die under the issued rules.

The complete application browser suite finished with **404 passed and six failed**, compared with **399 passed and the same six failed** on the fresh baseline. The failures are the Dice Animation Tester loadout and Chameleon sweep, Large Straight timing, the one- and two-Life Bust snapshots, and independent Rive cue playback. All five added Chapter Hexer cases passed.

All **33 local Worker tests passed in one run** with a 240-second runner timeout. With the repository's default 90-second timeout, the oversized incremental Daily upload timed out on both the unchanged checkout and revision 11 during concurrent browser verification. Its assertions passed with the longer timeout. The other 32 Worker tests also passed together at the default timeout. No repository timeout settings were changed.
