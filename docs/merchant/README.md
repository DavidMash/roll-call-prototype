# Camp and the Merchant · Phase 4C.1–4C.2

The live revision 14 implementation, economy study and engine fixtures are documented in [Phase 4C.3](phase-4c3/README.md).

## Review the portraits

Run `npm run dev -- --port 5173 --strictPort` from the checkout. Open the [portrait comparison](http://localhost:5173/merchant-preview?view=compare) to see the Merchant at the same scale as the Hexer, Caravan, Collector and Broker. Select a portrait to enter the purchasing preview. The [character gallery](http://localhost:5173/character-gallery) also links to all three concepts.

| Portrait | What to look for | Preview |
| --- | --- | --- |
| A · Cheerful Merchant | Broad golden arches and rounded pupils. The upward curves of the lower lids suggest a smile. | [Open A](http://localhost:5173/merchant-preview?concept=cheerful) |
| B · Opportunist | Low, slanting orange lids frame two small pupils. His eyes periodically glance down toward the merchandise. | [Open B](http://localhost:5173/merchant-preview?concept=opportunist) |
| C · Showman | One golden eye flares upward and the other dips. The enlarged pleased expression, squint and purchase lift give him the greatest range. | [Open C](http://localhost:5173/merchant-preview?concept=showman) |

The eyes use the encounter gallery’s SVG framing, clipped pupils, blink, gaze and expression animations. The Merchant adds three individually drawn silhouettes and short purchase, refresh and departure movements. Expand **Development controls** to switch concepts or fixtures, replay an entrance, cycle dialogue, or hold an expression. The reduced-motion control and the operating system preference both work. Buying and refreshing remain available throughout reactions.

## Try the visit

| Fixture | Interaction |
| --- | --- |
| [Standard](http://localhost:5173/merchant-preview) | Spend 85G on Battery Pack (30G), Playbook (45G), or Time Machine (60G). Each purchase fills a physical slot. |
| [Full inventory](http://localhost:5173/merchant-preview?concept=opportunist&fixture=full) | Select Playbook, then Whistle. The review shows 45G less 10G for a net cost of 35G. Cancel to keep everything, or confirm to finish with 0G and the new held Playbook. The already-active Playbook stays protected. |
| [All slots active](http://localhost:5173/merchant-preview?fixture=active) · [Insufficient Gold](http://localhost:5173/merchant-preview?fixture=poor) | Inspect the blocked purchases and leave using **Continue to Camp**. |
| [Buy all three](http://localhost:5173/merchant-preview?fixture=generous) · [Sold out](http://localhost:5173/merchant-preview?fixture=sold) | Inspect the purchased Items, sell an individual held copy, or refresh the entire shelf, including SOLD positions. |
| [Complimentary refresh](http://localhost:5173/merchant-preview?fixture=free) | The first refresh is complimentary. Phase 4C.3 starts the paid ladder at 5G on the second refresh, then 10G and 15G. |
| [Discounted specialty](http://localhost:5173/merchant-preview?fixture=special) · [Legendary specialty](http://localhost:5173/merchant-preview?fixture=legendary) | Compare Playbook at 30G with its regular 45G price, or Time Machine at 40G with its regular 60G price. Refreshing forfeits an unpurchased specialty. |
| [Returning visit](http://localhost:5173/merchant-preview?fixture=returning) · [Familiar greeting](http://localhost:5173/merchant-preview?fixture=familiar) | Advance the alternate greetings. Leave with and without a purchase to compare reactions. |

The dev route holds the visit in React memory. Reopening it starts the fixture afresh. Shelf rotation uses four fixed shipments. Card identities change on refresh and remain stable on purchase. A single fixture transaction checks offer identity, ownership, available sale credit and slot protection before committing the wallet, slot and SOLD flag together. Held Item values, rarity, linked descriptions and initial capacity come from the game catalog. Prices for Common, Uncommon, Rare and Legendary stock are respectively 15/30/45/60G, or 10/20/30/40G for the specialty. Mobile cards expose descriptions and glossary links through **Details**.

## Camp and compatibility

Camp appears on the existing purchase tab, map nodes, transition actions, Item use windows, Tips, Help, glossary, recovery prompts, history, exports and save-conflict displays. The purchase control reads **Refresh Offers** and announces the exact Dice offer refresh price. Manual Rerolls retain their original name. The linked Camp Tip still uses the existing glossary and acknowledgment keys.

Gameplay revision **13** remains current. The stored `shop` phase, map and stage IDs, commands such as `REROLL_OFFERS`, economy sources, scheduling, RNG namespaces, historical event kinds and API contracts retain their original identifiers. Human-readable renderers translate them at display time. The Collector’s assistance uses its existing eligibility and stock logic. The Merchant uses a separate development entry point and does not enter the character registry.

## Visual review

| Surface | Capture |
| --- | --- |
| Equal-scale comparison with the approved roster | [Comparison](comparison.png) |
| Full-screen concepts | [Cheerful](portrait-cheerful.png) · [Opportunist](portrait-opportunist.png) · [Showman with discounted Time Machine](portrait-showman.png) |
| Standard merchandise and use windows | [320 px](visit-cheerful-320.png) · [390 px](visit-opportunist-390.png) · [430 px](visit-showman-430.png) · [768 px](visit-cheerful-768.png) · [1280 px](visit-showman-1280.png) |
| Purchases and restrictions | [Sold card](sold.png) · [Sell & Buy review](sell-buy.png) · [Insufficient Gold](insufficient.png) |
| Camp | [Desktop Camp](camp.png) · [Mobile Tip](camp-tip.png) · [Interactive glossary](camp-glossary.png) |
| Motion | [Showman entrance, idle, purchases, refresh and exit](merchant-visit.webm) |

## Verification

| Check | Result |
| --- | --- |
| Fresh Phase 4B.3 checkout | 1,507 unit/integration passes. Application browser suite had 427 passes and six failures in 433 tests. |
| TypeScript and production client/server build | Passed. Checked emitted JS and CSS for the Merchant route, card styles and dialogue. The mockup was excluded. |
| Unit and integration suite | All 1,515 passed with the default npm test command, including seven Merchant fixture cases and display of persisted Camp locations. |
| Targeted browser runs | All nine Camp and Merchant checks passed. All 15 original gallery and Merchant checks passed together after a gallery scrolling fix. All 35 focused Camp, Merchant, Chapter, Collector and Boss progression checks passed. Counts overlap. |
| Full application browser suite | 434 passed, eight failed in 442 tests. Six matched the fresh baseline. The native drag case reproduced its previously documented intermittent assertion. The remaining failure exposed a new gallery layout issue, corrected and verified in the focused suite. |
| Local Worker and cloud suite | 34 passed, including Daily replay, save restoration and Quest reward recovery. |

The five-width browser cases exercise purchase and sale, affordability, linked details, refresh, departure and restart. They also check that local storage stays intact, IndexedDB stays empty and the visit sends no API requests. At 320 × 568 the checkout actions fit beneath the three cards. The screens use the operating system’s reduced-motion setting and support keyboard dialog dismissal and touch purchases.

On the first version of the gallery, scrolling to the bottom at 320 px moved the Hexer reference beyond the viewport. Placing the Merchant studies before the original roster restored the expected scroll position. The original assertion passed at all five widths.

The original six application browser failures reproduced in the fresh baseline: two Dice animation editor cases, Large Straight playback timing, the two Bust playback cases, and independent Rive cue playback. The native inventory drag test has a separate documented intermittent empty-slot failure. It passed all three isolated repetitions on each checkout during this phase. [Phase 4B.3 evidence](../kingdoms/phase-4b3/README.md)

The 390 px live sale test opens the Life Insurance confirmation twice, cancels the first sale, confirms the second, spends the proceeds on a Dice offer refresh and restores the saved balance. It passed the full baseline and implementation runs, plus five isolated repetitions on each. The previously reported missing confirmation remains unexplained.

## Phase 4C.3 handoff

Select a portrait before moving it into the production character presentation. At integration, persist the Merchant visit and frozen stock as part of the pre-Camp continuation. Give each live purchase a visit ID, stock ID and optional outgoing Item ID. Revalidate the displayed price and sale proceeds together in the engine, including after restoring a partial visit. Decide explicitly whether a complimentary refresh counts as the first price step, as it does in this preview. The fixtures can serve as acceptance cases for that implementation.

## Changed files

- `src/components` — `BossEncounterScreen.test.tsx`, `BossEncounterScreen.tsx`, `DebugPanel.tsx`, `FlameSelectionScreen.tsx`, `HelpModal.tsx`, `ItemDescription.tsx`, `ItemInventory.tsx`, `ItemRewardScreen.tsx`, `RoundScreen.tsx`, `RunExplorer.tsx`, `RunMapTransition.tsx`, `SaveConflictDialog.tsx`, `ShopScreen.tsx`.
- `src/dev/characters` — `CharacterGallery.tsx`, `QuestLab.tsx`, `collectorStart.ts`, `gallery.css`, `itemSaleFixtures.ts`.
- `src/dev/kingdoms` — `KingdomLab.tsx`.
- `src/dev/merchant` — `MerchantEyes.tsx`, `MerchantPreview.tsx`, `merchant.css`, `merchantEyes.css`, `stock.test.ts`, `stock.ts`.
- `src/game` — `copy.test.ts`, `copy.ts`, `effectDescriptions.ts`, `effects.ts`, `engine.ts`, `glossary.ts`, `infernoRewards.ts`, `itemOfferConversions.test.ts`, `items.test.ts`, `items.ts`, `progression.ts`, `runHistoryV2Export.ts`, `runHistoryV2Renderer.ts`, `screenThemes.ts`, `specialOffers.test.ts`, `specialOffers.ts`.
- `src` — `main.tsx`.
- `src/tips` — `catalog.ts`.
- `tests` — `actionRowAndRollBatch.spec.ts`, `browser.spec.ts`, `camp.spec.ts`, `caravanChapter.spec.ts`, `chapters.spec.ts`, `collector.spec.ts`, `convertedItemOffers.spec.ts`, `diceCollection.spec.ts`, `flames.spec.ts`, `hexerPhase3.spec.ts`, `hunter.spec.ts`, `itemInventory.spec.ts`, `itemSelling.spec.ts`, `merchantPreview.spec.ts`, `newPlayerExperience.spec.ts`, `questFoundations.spec.ts`, `rewardFlowUpdate.spec.ts`, `specialOfferStatus.spec.ts`.
- `.` — `vite.config.ts`.
- `docs/merchant/` — this review guide, screenshots and the encounter recording.
