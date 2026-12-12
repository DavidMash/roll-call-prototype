# New-player release-readiness audit · December 12, 2026

## Final release polish

**Ready to deploy for a small cohort of first-time players.** The two mobile blockers have been corrected. The historic Time Travel tests now reach the offer and exercise the original rendering, reload and scoring assertions. All ten tester observations retain their fixes. The [feedback coverage table](new-player-experience-implementation.md#implementation-and-feedback-coverage) records individual dispositions and the [browser suite](../tests/newPlayerExperience.spec.ts) exercises the corresponding decisions.

### Mobile action dock

Chrome reported the following computed font sizes and action target heights in CSS pixels. The comparison uses the same selected Three of a Kind board at each width and the stylesheet from the approved pre-polish revision `da56293`.

| Viewport | Reroll cost, before → after | Score equation, before → after | Ordinary button height, before → after | Browser captures |
| --- | --- | --- | --- | --- |
| 320 × 740 | 6.4 → **12** | 8.512 → **12** | 44 → **72** | [Ordinary](new-player-experience/release-polish/dock-320.png) · [Last play, Charge and Bribery](new-player-experience/release-polish/charged-dock-320.png) |
| 390 × 844 | 6.825 → **12** | 8.512 → **12** | 44 → **72** | [Ordinary](new-player-experience/release-polish/dock-390.png) · [Free Flywheel](new-player-experience/release-polish/free-flywheel-390.png) · [Mixed cost and armed Charge](new-player-experience/release-polish/charged-dock-390.png) |
| 1280 × 900 | 8.32 → **13** | 10.64 → **13** | 44 → **52** | [Ordinary](new-player-experience/release-polish/dock-1280.png) · [Last play and modifiers](new-player-experience/release-polish/charged-dock-1280.png) |

The first line identifies the action and the selected hand or dice. Cost and remaining rerolls occupy separate lines on phones. The equation can wrap under the hand name. At 320 px, selecting three dice on the stressed board shows a cost of two with Flywheel, the last-play warning, an armed ×4.125 multiplier and a projected score of 458,308. The inputs keep their bounds through selection. With Flame controls present, the narrowest layout reserves 84 px for each decision. Short phone screens scroll the scorecard independently where the Tip, dice and larger actions share the viewport.

### Die details and Shop

| Surface | Change and verification |
| --- | --- |
| Die details | At 320 and 390 px the valuation and rating have their own row. At 200% text size the artwork can move above the identity. The modal scrolls vertically and its close icon has an accessible name. Text ranges verified clearance for Normal, Conjoined, a three-effect die with level III names and a negative-value Jealous die. The previous 24 px and 16 px overlaps are gone. Desktop retains a single header row. [320](new-player-experience/release-polish/detail-320.png) · [390](new-player-experience/release-polish/detail-390.png) · [200% at 320](new-player-experience/release-polish/multi-detail-320.png) · [200% at 390](new-player-experience/release-polish/multi-detail-390.png) · [Desktop](new-player-experience/release-polish/detail-1280.png) |
| Shop prices and boss preparation | Unaffordable Buy actions retain a dark disabled surface, a brighter price and a gold currency symbol. The numeric price passes the 4.5:1 contrast check at all three widths. The Tip outlines the encounter badge. Browser checks compare all four highlight edges after resizing and after a menu interruption. [320](new-player-experience/release-polish/shop-badge-price-320.png) · [390](new-player-experience/release-polish/shop-badge-price-390.png) · [1280](new-player-experience/release-polish/shop-badge-price-1280.png) |
| Battery Pack | “Your maximum is ×1. Raise it by stoking a Flame that builds Charge.” The preceding sentence retains Charge and Max Charge links. The prerequisite sits above Choose. Touch inspection still leaves the offer pending. [Battery Pack](new-player-experience/release-polish/battery-pack-mobile.png) |
| Workout | On the narrow Shop screen, the right-hand weight crowded the next card. Shifting only single-Workout preview art 10 CSS px left contains the painted pixels within both the offer and Roster cards at 320 and 390 px. Hit targets, face scale, multi-effect placements and the gameplay tray retain their geometry. [320](new-player-experience/release-polish/last-heart-320.png) · [390](new-player-experience/release-polish/last-heart-390.png) |

### Historical regression and release checks

The December 6 journal still contains its original 667 commands. Replaying it with the historical engine at `73cb5f6558cd14f65c9a2a596440866811d0bca2` produced a normal-slot checkpoint immediately before the player chooses offer 106. Both tests verify the source and snapshot hashes, import through the supported IndexedDB repository and resume through the UI. Generating twice yielded the same snapshot SHA-256, `bed4a6e19d21085ec8459610208e8b93679fc4bfbc981d8d8edb2d077250c107`. The archived commands, game rules, hand validation and expected face images were preserved. [Source, reproducible generation and file hashes](../tests/fixtures/time-travel/README.md) · [Browser assertions](../tests/timeTravelDice.spec.ts)

In a disposable Vite server, restoring the old event filter that discarded offer-triggered opening rolls made all three Time Travel tests fail. The December 6 image differed by 1,498 pixels, the reload test missed the five opening visual commands and the December 8 image differed by 1,579 pixels. The normal renderer passed the same assertions. All 18 independent Warden tests passed, including the opening roll on locked roster dice and deterministic unlocking. [Warden regression suite](../src/game/wardenRelease.test.ts)

| Release check | Local result |
| --- | --- |
| Unit and integration | 1,219 of 1,219 Vitest tests in 115 files. |
| Browser gameplay and presentation | All 248 relevant Playwright tests passed in a single local Chrome run, including the December 6 and 8 regressions, fresh guest onboarding, save/resume, Shop interactions, mobile layout and seeded play through loss and export. |
| Dedicated onboarding and Time Travel | 28 onboarding cases and all 3 Time Travel cases passed in a separate Chrome run. |
| Accounts, cloud saves and Tips | All 6 local Worker integration cases passed. |
| TypeScript and production build | Client and server built successfully. Vite reported its existing import-resolution and bundle-size warnings. |
| December 11 gameplay parity | All 109 actions accepted. Compared with clean `d432f8a`, the initial state and all 109 subsequent states matched, as did all 269 ledger events. The browser regression also checked the reviewed event digest and economic checkpoints. |

During verification, naming the header close button exposed tests that matched both the header icon and the footer button. Those tests now select the exact visible footer label. The Cursed-die test selects the collection status message so it can coexist with the Last Heart announcement. An exploratory native drag-and-drop run missed a drop. Four isolated repetitions and the final combined run exercised that interaction successfully.

**Deployment and remaining playtest questions.** Existing accounts, saves and acknowledged Tips use their existing formats. No environment variables, migrations or deployment changes are required. All verification used local data. The small uncoached cohort should establish whether first-time players scroll through the Flame offers, distinguish initial Ember power from fully invested power and find Storage beneath the pinned Roster. These three structural changes remain deferred. The human comprehension study is still pending.

---

## Initial audit, before the final polish

The following is the original assessment and its 21 captures. The two mobile findings and the December 6 test setup are resolved in the final results above.

## Why action 247 fails

At the time of the initial audit the two tests reconstructed 667 actions from a seed before opening the browser offer. The first rejected command is `{"type":"PLAY","hand":"fours","dieIds":[10]}`. It occurs at 0/1600 in round 12 against the Warden. Action 245 enters the round. Action 246 selects die 10 as the only active die. The difference is the face the player would see when making that choice. [Archive fixture](../tests/fixtures/time-travel/625a632d.json) · [Test setup](../tests/timeTravelDice.spec.ts) · [Play validation](../src/game/engine.ts)

| Local engine | Roster face ranks after action 245, in die ID order 8, 7, 10, 14, 4 | Replay result |
| --- | --- | --- |
| Before the Warden fix, `73cb5f6` | 4, 1, **4**, 2, 1. Setup filtered the roster through the empty list of active dice, so no opening roll occurred. | Fours was legal. All 667 commands completed. The fixture-introducing revision `e353fed` also completed the entire prefix. |
| Warden fix, `7e3b396` | 5, 3, **5**, 3, 5. Setup now rolls the roster before the first die is unlocked. | Fours fails at 247. |
| Clean pre-overhaul `d432f8a` and approved working tree | Both include the same Warden fix. | Both reject 247 with “Select a complete valid set of participating dice.” On the working tree, Fives and Chance each score 5 from die 10 and release die 8 as expected. |

This is a **historical action-replay incompatibility**. The recording is valid for the rules under which it was played. The fixture's assumption that the latest engine can reconstruct its starting board is outdated. Current hand validation correctly checks the selected active face. [Warden roll implementation](../src/game/effects.ts) · [Warden regression tests](../src/game/wardenRelease.test.ts)

**Player impact.** An action-only re-simulation of an older Warden encounter can diverge. Ordinary saves store the committed board, and Run Explorer reads stored events. To exercise that distinction, I exported historical-rule checkpoints at 246 and 667 and imported them with the current repository. Fours succeeded from the saved four at 246. From 667, selecting Time Travel offer 106 produced ranks 5, 4, 1, 4, 1 at 668, and playing die 29 as Ones succeeded at 669. In a disposable local browser harness, the two original December 6 pixel, reload and scoring tests passed using that 667 checkpoint. The December 8 control also passed. At that point the checked-in tests still failed during setup. The final checkpoint repair is documented above. [Save loading](../src/game/runRepository.ts) · [Run Explorer](../server/runExplorer.ts)

**Test maintenance for review.** Keep the journal and its existing assertions. Use a provenance-tagged pre-offer checkpoint produced by the historical engine for the two browser tests. Keep an independent replay check pinned to the historical rules if exact reconstruction remains a requirement. This investigation found no current gameplay defect requiring a Time Travel or validator change.

## Visual review of all 21 captures

| Decision or surface | Finding | Captures |
| --- | --- | --- |
| First hand and rerolls | The hand name, selection and equation agree. Switching hands held the button steady in the implementation checks. The Tip leaves Play accessible. At 320 px the reroll cost line computes to **6.4 CSS px** and the equation to **8.512 px**. Correct text fits, but reading the commitment is unnecessarily hard. | [Desktop](new-player-experience/screenshots/first-hand.png) · [320 px](new-player-experience/screenshots/first-hand-mobile.png) · [First result](new-player-experience/screenshots/first-score.png) |
| Gold, Temper and boss rewards | The large signed earnings, neutral zeros and separate balance line make the receipts easy to scan. The Temper definition leaves its receipt visible. The Crawler's rule has precedence over a readable, explicit reward. | [First payout](new-player-experience/screenshots/first-payout.png) · [Temper](new-player-experience/screenshots/first-temper.png) · [Round four](new-player-experience/screenshots/round-four-payout.png) · [Crawler](new-player-experience/screenshots/crawler-bonus.png) |
| Shop and boss Tips | The inline card leaves the tabs and Continue available. The boss highlight surrounds the entire tab strip although the encounter badge is the intended target. Unaffordable prices are faint, which makes comparing costs harder in the first Shop. Both are polish opportunities. | [First Shop](new-player-experience/screenshots/first-shop.png) · [Boss Shop](new-player-experience/screenshots/boss-shop.png) |
| Battery Pack, Flames and Charge | Outlined teal terms are recognizable as interactive across screens. Battery Pack exposes its prerequisite above Choose, though three neighboring links interrupt the sentence. At 720 px the Flame tray leaves only one complete offer visible. The first card leads with its 100-Gold potential, while the player is choosing an Ember. The free choice, stoking instruction and arming step are present. Watch whether participants scroll and distinguish initial from fully invested power. | [Battery Pack](new-player-experience/screenshots/battery-pack-mobile.png) · [Flame offers](new-player-experience/screenshots/chapter-flames.png) · [Armed Charge](new-player-experience/screenshots/armed-third-rail.png) |
| Conjoined offer and collection | The attachment clears Buy at all three widths. The compact collection name truncates. At 320 px the pinned roster initially covers part of Storage. I confirmed scrolling the occupied storage slot into view exposes Info and opens it. Forge's source and result show the attachment. **In the detail modal the name and sell-value text overlap** by 16 CSS px at 390 and 24 px at 320, measured on the same text line after the modal settled. The desktop text has clearance. | [1280 px](new-player-experience/screenshots/conjoined-1280.png) · [390 px](new-player-experience/screenshots/conjoined-390.png) · [320 px](new-player-experience/screenshots/conjoined-320.png) · [Collection](new-player-experience/screenshots/conjoined-collection.png) · [Forge](new-player-experience/screenshots/conjoined-forge.png) · [Detail](new-player-experience/screenshots/conjoined-detail.png) |
| Last Heart | The outlined count and exclamation mark retain the existing HUD style and make danger visible without animation. The banner explains the actual loss. At narrow widths the Workout attachment also crowds the adjacent die, but the Heart count and recovery message remain distinct. | [1280 px](new-player-experience/screenshots/last-heart-1280.png) · [390 px](new-player-experience/screenshots/last-heart-390.png) · [320 px](new-player-experience/screenshots/last-heart-320.png) |

**Mobile blockers identified in the initial audit**

1. Give the selected reroll cost and projected score a readable mobile text size. Shorten the cost wording or wrap it within the dock. Recheck free and mixed rerolls, long hand names, last-play warnings and stable button dimensions at 320 and 390 px with Tips off.
2. Put the sell value and rating on their own row below the die identity on narrow screens. Recheck ordinary, Conjoined and multi-effect dice at 320 and 390 px. Verify the actual text has clearance and the artwork and Close control remain visible.

## Pre-polish coverage and deployment assessment

All ten original observations retain their specific fixes. In particular, F02's reroll guidance appears after the first hand and F08's reported Shop attachment clears Buy. The two mobile findings qualify visual sign-off. They concern the readability of the resulting controls and a separate collision inside die details. The five-person uncoached study remains pending. [Ten-note coverage and implementation evidence](new-player-experience-implementation.md)

Existing accounts, committed saves and acknowledged Tips remain compatible with this release. The 25 targeted Warden, Tip persistence and account-sync tests passed in this audit. The previous local Worker checks covered fresh sign-in, historical seen-key merging and cross-tab acknowledgment. No new environment variables, database migrations, progress resets or deployment procedure changes are required. All audit operations were local. That investigation used local read-only inputs.
