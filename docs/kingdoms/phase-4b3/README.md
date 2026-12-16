# Phase 4B.3 · The seven Treasuries

Gameplay revision 13 schedules a Treasury on Round 3 of each Chapter. The first clear pays **15 Gold, 2 Temper and the earned performance bonus**, in addition to ordinary Round earnings. The receipt leads to the usual post-Round flow and Shop. Quest Item reward sessions keep their existing generation, selection and cooldown rules.

## Treasury catalog

| Treasury | Goal × ordinary Round 3 | Performance reward | Silencer |
|---|---:|---|---|
| The Royal Bank | 0.75 | First genuine Right Hand earns 0/5/10/15/25 Gold at 0/10/25/50/100% of Goal. Later Right Hands score ×0.25. | Suppresses the subsequent Right Hand penalty. The original first-shot reward stands. |
| The Tax Office | 1 | Starts with 25 potential Gold. Each genuine Right Hand, including a clearing Hand or Free Play, removes 5 to a floor of zero. | Freezes the remaining positive bonus. Previous deductions stand. |
| The Gold Mine | 1 | Every two physical scoring participations earn 5 Gold, up to 25. Only one scoring Die normally rerolls after a manual Hand. | Releases the reroll restriction. Mining continues. |
| The Royal Vault | 0.75 | Starts with zero ordinary Manual Rerolls. Each emergency reroll bought costs 5 from the 25 Gold reserve. The remaining reserve pays on clear. | Unavailable. The opening allotment is already resolved and subsequent purchases are voluntary. |
| The Royal Mint | 1 | After a manual Left Hand, one eligible additional equipped Die rolls. Faces 1–3/4/5/6/7–9 earn 0/2/5/10/15 Gold. Cap 25. | Unavailable. The ongoing rule generates rewards. |
| The Archive | 1 | Each distinct marked Hand played earns 5 Gold, up to 25. Marks denote available Hands unused in earlier cleared Rounds of the Chapter. Genuine Free Plays count. | Unavailable. The ongoing rule generates rewards. |
| The Foundry | 1 | Earn 1 Temper per distinct manually played Hand, including the clearing Hand and unlocked bonus Hands. The natural limit is the number of distinct playable Hands. | Unavailable. The ongoing rule generates rewards. |

The Treasury panel, scorecard markers and payout receipt represent different moments in a transaction. A marker previews an opportunity, the panel tracks the attempt's pending earnings, and the receipt records the amount credited. The Mint panel names the actual Die, resulting face and increment. Archive and Foundry markers share the scorecard with the Hunter's PREY.

## Generation, settlement and recovery

All seven locations are eligible in Chapter 1. The Chapter planner draws from a seven-entry shuffle bag on the dedicated `treasury.selection` stream. Every entry appears before refill, and a refill avoids the preceding Chapter's location. The selected identity is saved in the Chapter plan. Kingdom selection, character selection, Shops and Inferno use their own streams. The map's first light uses the Treasury palette and its second light uses the kingdom palette.

Revision 13 uses a Treasury Round classification and the existing six-Round Chapter graph. The available underlying mechanics, including Quickdraw, Crawler and Juggler, remain distinct from scheduling, presentation and payment. Rounds 1, 2, 4 and 5 remain ordinary, and Round 6 is the kingdom's Final Trial. The midpoint transition advances Item cooldowns only if a genuine shared Item reward screen is experienced elsewhere.

- **Score transactions.** The Bank compares exact integer score and Goal before overkill clipping. It tracks the first Right Hand's own award and remembers its scoring package. Removing that package, or sacrificing its score with Burn It Down, forfeits its Bank credit and leaves the first opportunity spent. Separate triggered Hands carry their own awards. Charge and Inferno multipliers are reflected in the awarded score.
- **Participation.** The Mine counts the set of physical scoring Die IDs per genuine Hand. A Hitchhiker can contribute, a physical Die can contribute again on another Hand, and repeated scoring occurrences or virtual copies of the same Die do not multiply its participation. The Tax Office, Mine and Archive observe actual Free Plays. The Foundry records manual plays. Renewing the scorecard does not renew Archive or Foundry claims.
- **Rolls.** The Mint uses the Juggler's additional selected Die and the existing roll batch. Its exposed result includes normal face-pool modifiers and Clockwork. A Tank-intercepted roll earns nothing. Automatic Cargo rolls, PREY movement, Jumping Bean chains and scored-Die rerolls keep their normal effect ordering. No second face roll determines the payment.
- **Reroll access.** A Vault purchase validates the current attempt and its purchase count, converts 5 reserve into one ordinary Manual Reroll and leaves the wallet untouched. Buying the final available reroll remains a legal rescue on a dead board. Magic, Lightning Strike, Grease the Engine, Flywheel, Jump Start, Heavy restraints and automatic rolls use their usual rules. Unpurchased reserve yields no unused-reroll Gold. An actually purchased and unspent reroll follows ordinary payout rules.
- **History and saves.** The authoritative attempt holds the first Bank award, Vault purchases, Mine count, Mint result, Archive eligibility and claimed Hands as applicable. Checkpoints and portable snapshots capture the attempt. Run History records the location, attempt outcome, bonus and separate purse components. Interest is calculated on the established settlement basis. Gold and Temper credit the wallet once. The Round receipt uses the existing static, reconciled counters. During gameplay, Golden and Jackpot scoring and Item sales retain their existing transfer animations.
- **Rollback.** Bust or retreat abandons the pending reserve and progress. Archive uses genuine Hands from cleared earlier Rounds, keyed by Round. An abandoned attempt contributes nothing and a replayed clear replaces that Round's earlier Hand list. Time Machine preserves the selected Treasury and its paid marker. A re-clear can earn ordinary Gold, unused-reroll income and overkill under the usual rules. It cannot pay the 15 Gold, 2 Temper or performance bonus a second time. Revision 12 allowed another Mini-Boss purse on re-clear and limited the automatic offer separately.
- **Historical runs.** Rules revisions through 12 retain their saved midpoint schedules, Mini-Boss rules, payout and pending Special Offer continuations. Previously issued Dailies use their pinned rules. Published Scenarios use their historical revision. No database rewrite or reinterpretation of a stored plan is required.

## Development fixtures

Run `npm run dev -- --port 5173` and open the [Kingdom lab with the Royal Vault](http://localhost:5173/kingdom-lab?kingdom=clockwork&treasury=vault&scene=treasury). Choose the kingdom and Treasury independently. The lab uses the game resolver and is available in development.

| Inspect | Lab setting |
|---|---|
| Preparation or active play | `scene=treasury-preparation` or `scene=treasury` |
| Combination on the Chapter map | `scene=map` and the desired `kingdom` and `treasury` |
| Receipt and Shop continuation | `scene=treasury-payout`, then play a scoring Hand |
| Hunter, scorecard marks and Item sales | `scene=treasury-hunt&treasury=archive` or `treasury=foundry` |
| Developed build and unlocked bonus Hand | Add `&developed` |
| Low or maximum pending bonus | `preset=low` or `preset=maximum` on an active or payout fixture |
| Abandon an attempt and retry | `preset=retry`, retreat, then leave the Shop |
| Silencer or Time Machine | The active Treasury fixture grants both Items. Use Silencer in an eligible Trial, or Time Machine in the following Shop. |

Low and maximum presets stage an illustrative prior result. Use the fresh preset to exercise the entire scoring history. For the Mint, play a Left Hand that leaves another Die eligible and inspect its roll in the panel and Run History.

## Visual evidence

| View | Capture |
|---|---|
| Mobile preparation and active Bank | [Preparation](screenshots/bank-preparation.png) · [320 px gameplay](screenshots/bank-active.png) |
| Tax Office, Gold Mine and receipt | [Tax Office](screenshots/tax-active.png) · [Gold Mine](screenshots/mine-active.png) · [Payout](screenshots/mine-receipt.png) |
| Vault and Mint | [Vault after a purchase and refresh](screenshots/vault-active.png) · [Mint at desktop width](screenshots/mint-active.png) · [Vault recording](recordings/vault-active.webm) |
| Archive and Foundry | [Archive](screenshots/archive-active.png) · [Foundry](screenshots/foundry-active.png) · [Archive with PREY](screenshots/archive-prey.png) · [Foundry with PREY](screenshots/foundry-prey.png) · [Archive recording](recordings/archive-prey.webm) |
| Map and six-Round continuation | [Foundry on the Clockwork map](screenshots/foundry-map.png) · [Kingdom conquest](screenshots/clockwork-conquest.png) |

## Balance results

Bank and Vault both ship at ×0.75. Mine and Mint paid very different amounts despite sharing the 25 Gold ceiling. The matched comparison includes the former Item reward, build differences and proposed Merchant purchasing power. [Balance study and raw results](balance.md)

## Verification

| Check | Result |
|---|---|
| Unchanged Phase 4B.2 checkout | 1,476 unit/integration passes. Full application browser suite had 417 passes and six failures. |
| Typecheck and production build | Passed. Vite emitted its large-chunk advisory. |
| Full unit/integration suite | 1,507 passed in 126 files. Four workers with the normal test timeout. |
| Focused Treasury, kingdom and Chapter browser suites | 27 passed. The tests cover 320, 390, 430, 768 and 1280 px, touch, keyboard, reduced motion, receipt counters, animated Item-sale Gold and a complete six-Round Chapter. |
| Full application browser suite | 425 passed and 8 failed. All ten Treasury cases passed. |
| Local Worker suite | 34 passed, including partial Vault restoration and continuation on a second device. That case also passed against the final production client. |

The six failures in the unchanged full suite were the one-to-seven Die editor, the authored Chameleon sweep, Large Straight playback timing, both Bust playback cases and independent main-game Rive cues. Two more cases failed intermittently in the full implementation run. Native roster drag-and-drop reproduced the same missing empty-slot assertion on unchanged code (one of three repeat runs) and passed three of three here. The 390 px Shop Item-sale confirmation passed five isolated repeats here and 17 on the unchanged checkout. It failed twice during broader implementation runs. The trace shows the Sell button was clicked, but the confirmation was absent when the test checked it. Its cause remains unresolved. These results do not support classifying that last failure as a confirmed pre-existing issue.

During concurrent verification, the existing 500-seed Item-generation unit test exceeded its five-second budget once. The complete four-worker run passed under the original timeout. The historical browser assertions for independent Rive playback, Bust and Item sales were kept intact.

## Changed files

- **server** · [dailyRunVerifier.test.ts](../../../server/dailyRunVerifier.test.ts)
- **src** · [styles.css](../../../src/styles.css)
- **src/components** · [BossEncounterScreen.test.tsx](../../../src/components/BossEncounterScreen.test.tsx), [BossEncounterScreen.tsx](../../../src/components/BossEncounterScreen.tsx), [BossPanel.tsx](../../../src/components/BossPanel.tsx), [ChapterSplash.tsx](../../../src/components/ChapterSplash.tsx), [CurrencyTransfers.tsx](../../../src/components/CurrencyTransfers.tsx), [EncounterBonus.tsx](../../../src/components/EncounterBonus.tsx), [EncounterRule.tsx](../../../src/components/EncounterRule.tsx), [HandList.tsx](../../../src/components/HandList.tsx), [HelpModal.tsx](../../../src/components/HelpModal.tsx), [ItemDescription.tsx](../../../src/components/ItemDescription.tsx), [ItemInventory.tsx](../../../src/components/ItemInventory.tsx), [RoundScreen.tsx](../../../src/components/RoundScreen.tsx), [RoundSummaryScreen.tsx](../../../src/components/RoundSummaryScreen.tsx), [RunMapTransition.tsx](../../../src/components/RunMapTransition.tsx), [ShopScreen.tsx](../../../src/components/ShopScreen.tsx)
- **src/dev/kingdoms** · [KingdomLab.tsx](../../../src/dev/kingdoms/KingdomLab.tsx), [fixtures.ts](../../../src/dev/kingdoms/fixtures.ts)
- **src/game** · [bosses.ts](../../../src/game/bosses.ts), [chapters.ts](../../../src/game/chapters.ts), [effects.ts](../../../src/game/effects.ts), [engine.ts](../../../src/game/engine.ts), [glossary.ts](../../../src/game/glossary.ts), [goals.ts](../../../src/game/goals.ts), [items.ts](../../../src/game/items.ts), [kingdoms.test.ts](../../../src/game/kingdoms.test.ts), [miniBosses.test.ts](../../../src/game/miniBosses.test.ts), [progression.ts](../../../src/game/progression.ts), [richText.ts](../../../src/game/richText.ts), [rollback.ts](../../../src/game/rollback.ts), [rulesRevision.ts](../../../src/game/rulesRevision.ts), [runHistoryV2.ts](../../../src/game/runHistoryV2.ts), [runHistoryV2Renderer.ts](../../../src/game/runHistoryV2Renderer.ts), [runHistoryV2Summary.ts](../../../src/game/runHistoryV2Summary.ts), [runRepository.test.ts](../../../src/game/runRepository.test.ts), [screenThemes.ts](../../../src/game/screenThemes.ts), [telemetry.ts](../../../src/game/telemetry.ts), [treasuries.test.ts](../../../src/game/treasuries.test.ts), [treasuries.ts](../../../src/game/treasuries.ts), [types.ts](../../../src/game/types.ts)
- **src/tips** · [catalog.ts](../../../src/tips/catalog.ts)
- **tests** · [browser.spec.ts](../../../tests/browser.spec.ts), [chapters.spec.ts](../../../tests/chapters.spec.ts), [kingdoms.spec.ts](../../../tests/kingdoms.spec.ts), [treasuries.spec.ts](../../../tests/treasuries.spec.ts)
- **tests-worker** · [cloudflareWorker.spec.ts](../../../tests-worker/cloudflareWorker.spec.ts)
- **docs/kingdoms/phase-4b3** · Implementation and balance reports, simulation runner and source, five raw CSVs, screenshots and recordings linked above.
