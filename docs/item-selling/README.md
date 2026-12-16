# Item selling · Phase 3B.2A

Starting with gameplay revision 9, a player can sell one held Item during a Round or Shop. Item Details shows the price beside Use and asks for confirmation. The player can sell a Fairy in a Bottle at full Lives, a Time Machine during a Round, or a Silencer outside a Boss Round. Each copy occupies its own slot and has a stable identity. An armed copy costs a slot until its existing effect resolves.

| Gold per copy | Rarity | Items |
|---:|---|---|
| 5G | Common | Discount Card, Emergency Pack, Escape Rope, Firewood, Rewinder |
| 10G | Uncommon | Battery Pack, Fairy in a Bottle, Hexer Lure, Life Insurance, Refreshment, Tax Evasion, Whistle |
| 15G | Rare | Andre's Hammer, Cherry Bomb, Hot Iron, Inferno Lure, Little Inferno, Playbook, Silencer |
| 20G | Legendary | Clone Machine, Growth Hormone, Time Machine |

## Making room

Mini-Boss Special Offers and Quest rewards use the same acquisition path. With a full inventory the player selects a held copy, reviews its name and price, then confirms **Sell for … & Take**. The engine credits that copy's price, installs the new held copy, and consumes one selection together. Canceling retains the frozen offers, Gold, inventory and previous claims. Selling an earlier claim leaves its card Taken and its cooldown in effect. With only active copies, the screen explains the restriction and allows skipping.

The Inferno grants held Items through Item Stockpile. It fills exactly the empty slots, is ineligible when the inventory is full, and has no one-for-one replacement decision. Stockpile grants sell normally once the player reaches an interactive Round or Shop. Bigger Backpack continues to change capacity.

## Accounting and recovery

The catalog supports an optional per-Item `sellValue`. The shared `itemSellValue` helper prices the inventory card, outgoing choice, confirmations and engine credit. Gold animations, reports and history consume the amount the engine actually awarded. The normal currency transfer starts at the sale review and uses the existing pointer or keyboard activation position as a fallback. Presentation honors reduced motion.

The engine checks the action version and physical Item ID for a standalone sale. Reward replacements use the existing screen, step, offer and outgoing Item identities. A single Gold receipt records the outgoing copy, rarity and amount, and includes the incoming type and ID for a replacement. The history envelope records the Round, which determines the Chapter. The Item audit counts sales separately from activations and the economy audit reports proceeds under `itemSale`. Gold is immediately spendable and enters later Interest calculations through the existing wallet balance.

Round checkpoints retain the Item removal and the sale proceeds together. Bust, retreat and Time Machine keep the transaction. Existing snapshot, IndexedDB, cloud transfer and ledger formats carry the resulting state and receipt. Rules revisions 1–8 retain unpaid replacement and their original history. Previously issued Dailies retain their assigned revision.

## Local fixtures

Run `npm run dev`, open the [Quest lab](http://127.0.0.1:5173/quest-lab), and select a fixture beginning **Item sales ·**. The fixtures use the lab's isolated database.

| Fixture | What to try |
|---|---|
| Round and rarities | Inspect a full five-slot inventory covering all four prices. Sell the held Life Insurance while another copy is active, or sell Time Machine outside its use window. |
| Shop and duplicate copies | Sell a held Andre's Hammer while another copy is armed. Spend the proceeds in a normal Shop run. |
| Full Special Offer | Choose an incoming Item. Cancel once, then select an outgoing Item and confirm. |
| Three Quest selections | Fill the last slot, then sell that first acquisition to take the second card. Skip or take the third. |
| Protected active inventory | Inspect the disabled Take buttons and skip the screen. |
| Inferno Stockpile | Take the Stockpile, inspect its grants, then sell a copy from inventory. |

## Screenshots

[Item Details](details.png) · [Unavailable Use with Sell enabled at 320 px](use-disabled.png) · [Selecting an outgoing Item](select-to-sell.png) · [Sell and Take at 390 px](sell-and-take.png) · [All-active inventory](active-slots.png) · [Shop confirmation](shop-confirmation.png) · [Gold transfer to the HUD](gold-transfer.png)

## Balance

Across 20,000 deterministic three-card screens generated with full discovery and no prior repetition history, taking the most valuable choices and selling them returned an average **12.04G for one, 20.00G for two, and 25.63G for three**. Ordinary player choices, run discovery and repetition cooldowns will change those averages. The theoretical caps are 20G, 40G and 60G. Each earlier copy sold to make space counts once toward its own proceeds, including copies earned before the current screen.

Item Stockpile can convert each vacant slot into 5–20G of eventual sales. Selling before a repeat Stockpile may make it more valuable than keeping a marginal Item, especially with expanded capacity. Watch this choice, early Shop affordability and additional Interest during balance playtests. Each payment consumes an owned copy. A canceled transaction or an already Taken card cannot produce another payment.

For Pelts in Phase 3B.2B, give each physical Pelt its own catalog-backed copy and set its override to 10G. The shared sale review can display the contract consequence in both confirmation flows. Revalidate that consequence at commit. An explicit choice to sell an incoming Pelt needs its own acquisition decision and receipt, since the player has never held that copy.

## Changed files

| Area | Files |
|---|---|
| Catalog, actions, ledger and reporting | `src/game/{items,types,engine,effects,rulesRevision,runHistoryV2,runHistoryV2Renderer,runHistoryV2Summary,runHistoryV2Export}.ts` |
| Inventory, reward dialogs and Gold transfer | `src/App.tsx`, `src/styles.css`, `src/components/{ItemInventory,ItemRewardScreen,ItemSaleReview,CurrencyTransfers}.tsx` |
| Development fixtures | `src/dev/characters/{itemSaleFixtures,questFixtures}.ts`, `src/dev/characters/QuestLab.tsx` |
| Engine, Daily and cloud verification | `src/game/{itemSelling,itemAcquisition,itemRewards,runRepository}.test.ts`, `server/dailyRunVerifier.test.ts`, `tests-worker/cloudflareWorker.spec.ts` |
| Browser verification | `tests/{itemSelling,itemInventory,itemAcquisition,itemRewards,convertedItemOffers}.spec.ts` |

## Verification

Typecheck and both production builds passed. The unchanged checkout passed 1,404 unit and integration tests. The updated suite passed all 1,417. Coverage includes stale and duplicate commands, a forced failure between acquisition and continuation, historical unpaid replacements, retained sale receipts, Interest and Round earnings, and Daily replay.

All 46 focused Item browser tests passed on the final implementation. They cover the five requested widths (320, 390, 430, 768 and 1280 px), Round and Shop sales, active copies, canceled and completed replacements, selling a previous reward selection, spending the proceeds and reloading. The seven captures above come from those flows.

The full application browser baseline was 383 passed and six failed. The broad run during implementation was 382 passed and 12 failed. Six matched the baseline (Dice editor loadout, Chameleon sweep, Large Straight timing, both Bust sequences, and independent Rive cues). Both additional Inferno meter timing failures also reproduced on the unchanged checkout. Native drag initiation and the winning-hand Continue sequence passed on isolated retests on both checkouts, although drag also failed once on an isolated revised run. Two Item cases passed in the final focused run after updating the old no-sale expectation for the new revision and fixing Shop sale confirmation timing. The full application matrix was not rerun after those fixes.

All 31 local Worker tests passed across two runs. The oversized Daily upload initially timed out during the concurrent full application run, then passed alone under its original timeout. The remaining 30 passed together. This includes D1/R2 restoration on a second device after a partial Quest reward sale, idempotent synchronization, and Daily action replay.
