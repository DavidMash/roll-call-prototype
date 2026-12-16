# The traveling Merchant

Gameplay revision 14 puts the approved Cheerful Merchant immediately before one Camp per Chapter. The Chapter map marks his scheduled stop from the start. A Chapter can contain both a Quest encounter and a Merchant.

## Play locally

Run `npm run dev -- --port 5173 --strictPort`. The [engine lab](http://localhost:5173/merchant-lab?round=4&fixture=full) starts with 35G, a held Whistle and a 45G Playbook. Choose the Playbook, select Whistle and confirm Sell & Buy to finish with 0G. Restart with the form or change the query string.

| Parameter | Choices |
| --- | --- |
| round | 3, 4, 5 |
| fixture | normal, poor, friendly, special, premium, full, active, pelt, partial, rewind |

The lab runs the engine in memory. The normal fixture has enough Gold to buy a shelf and refresh. The partial fixture has one confirmed purchase. Rewind shows the result of using Time Machine at Camp after a completed visit. The [art comparison](http://localhost:5173/merchant-preview?view=compare) retains all three concepts. Run `npx playwright test tests/caravanChapter.spec.ts -g Caravan --headed` to watch a Chapter containing a Quest, Treasury, live Merchant trades and kingdom conquest.

## Generation, transactions and recovery

Chapter planning draws an equal-weight stop after Round 3, 4 or 5 on the addressed merchant-location stream. The post-Round destination checks for a visit after payout and any intervening decisions. Continuing commits departure and uses the existing Camp opening routine. Time Machine revisits Rounds within the current Chapter and retains the visit record.

Stock uses the ordinary eligible Item pool, the shared weighted Item draw and an independent merchant-stock stream keyed by Chapter and shelf generation. Positions are unique within the visit across refreshes. Purchases remain SOLD until the shelf is refreshed. Each completed shelf contributes one entry to Merchant repetition memory. All Items from the immediately preceding shelf and purchases from the preceding three shelves are avoided. When the eligible pool is exhausted, the previous-shelf exclusion is relaxed first, followed by purchase exclusions oldest first. Specialty eligibility takes priority over cooldown when necessary. Quest reward history and entitlements are independent.

| Rarity | Buy | Merchant’s Special | Sell |
| --- | ---: | ---: | ---: |
| Common | 15G | 10G | 5G |
| Uncommon | 30G | 20G | 10G |
| Rare | 45G | 30G | 15G |
| Legendary | 60G | 40G | 20G |

The first purchase of a visit raises hidden Merchant Favor by one, capped at three. Stock benefits use the arrival snapshot. At +1 the first refresh is complimentary, followed by 5G, 10G, 15G and so on. At +2 one initial position has the special price. At +3 the initial specialty is Rare or Legendary whenever eligible. Refreshing relinquishes the special.

Buy validates the visit, generation, action number, offer, inventory copy and available funds, including sale proceeds for a full inventory. A successful exchange credits the outgoing physical copy, charges the listed gross price and grants a held copy. Item activation is unavailable here. The sale receipt identifies a Merchant sale, and purchase and refresh spending have separate economy categories. One combined trade can therefore be analyzed by gross spending, sale proceeds or net wallet change. A paid refresh starts at 5G regardless of whether a free refresh was used. Camp discounts and Dice offer refresh counts stay with Camp.

The ordinary board snapshot carries the schedule, active visit, wallet, inventory, relationship and most recent repetition memory. History records earlier visits and their events. Inspection, replacement selection and confirmation are local presentation state. Reloading a dialog returns to the same shelf without committing the transaction. Historical rules through revision 13 retain their original Chapter schedules. New runs use revision 14. The normal save, repository and replay envelopes carry the new optional fields.

## Economy study

[Simulation source](study.ts). From the repository root, run `node_modules/.bin/esbuild docs/merchant/phase-4c3/study.ts --bundle --platform=node --outfile=node_modules/.cache/merchant-study.cjs` then `node node_modules/.cache/merchant-study.cjs`. The study samples 10,000 addressed Chapter 1 shelves at each Favor level with initial discovery. The buy-cheapest and buy-all policies assume sufficient funds and available slots. Browsing costs zero.

| Arrival Favor | Mean cheapest purchase | Mean cost to buy all three | Mean initial specialty saving |
| --- | ---: | ---: | ---: |
| 0 | 16.91G | 76.77G | — |
| +1 | 16.91G | 76.77G | — |
| +2 | 13.61G | 68.55G | 8.56G |
| +3 | 18.86G | 81.72G | 15.14G |

Across the 30,000 ordinary positions, Common accounted for 50.32%, Uncommon 31.75%, Rare 14.93% and Legendary 3.00%. At +3 the Rare share rose to 42.54% and Legendary accounted for 2.88%. The premium guarantee can increase spending across the shelf even after the specialty discount. A complimentary refresh saves 5G for one refresh and 5G per refresh for a fixed total number of refreshes because the paid ladder starts one refresh later.

With a 35G purse, buying the cheapest affordable Items in ascending price order spent an average of 24.18G at Favor 0 or +1, 24.16G at +2, and 22.55G at +3. The +3 guarantee can replace an affordable second Common with an unaffordable premium choice. At least one Rare or Legendary appeared on 44.54% of normal shelves, 45.23% of +2 shelves and every +3 shelf. At least one Legendary appeared on 8.77%, 8.46% and 8.46%, respectively.

### Chance of affording at least one offered Item

Each ordinary shelf was matched against each successful Treasury clear in the Phase 4B.3 study. The player starts with the 15G guarantee plus the recorded Gold bonus. Foundry contributes its Gold guarantee and awards its bonus in Temper. Later timing assumes **5G additional net savings per intervening Round**. These figures condition on a clear and omit starting savings, Item sales, player spending decisions and stock refreshes.

| Treasury | After R3 | After R4 | After R5 |
| --- | ---: | ---: | ---: |
| Bank | 95.5% | 97.1% | 98.3% |
| Tax | 95.8% | 98.5% | 99.2% |
| Mine | 96.3% | 97.4% | 99.8% |
| Vault | 97.3% | 98.4% | 99.9% |
| Mint | 90.3% | 91.3% | 92.3% |
| Archive | 94.0% | 94.5% | 97.5% |
| Foundry | 88.0% | 88.0% | 88.0% |

Foundry’s modeled 15G, 20G and 25G budgets all buy Common and fall short of Uncommon. The baseline Mini-Boss gave a free choice with immediate use or holding value. Selling the first free choice averaged 6.97G, and choosing for highest resale averaged 10.53G. A successful Gold Treasury averaged 29.78G including the guarantee. Buying a Common Item leaves 14.78G on that average. Quest and Stockpile Items can fund purchases once sold, at the cost of giving up the Item. Buying and immediately reselling loses 10–40G at ordinary prices or 5–20G on specials. An exchange can increase the wallet by liquidating an already-owned, more valuable Item. [Matched Treasury evidence](../../kingdoms/phase-4b3/balance.md)

For Phase 4D, retain the post-payout pre-Camp continuation when reorganizing Inferno. Compare actual spending, held Item activation, skips and refresh rates by Treasury and arrival Round before changing prices.

## Visual review

[Map](screens/merchant-map.png) · [320 px](screens/visit-320.png) · [390 px](screens/visit-390.png) · [430 px](screens/visit-430.png) · [768 px](screens/visit-768.png) · [Desktop specialty](screens/visit-1280.png) · [Sold Item](screens/sold.png) · [Sell & Buy](screens/sell-buy.png) · [Active inventory](screens/active.png) · [Camp](screens/camp.png) · [390 px recording](screens/purchase-390.webm)

## Files changed

| Area | Files |
| --- | --- |
| Chapter planning, engine and state | `src/game/chapters.ts`, `merchant.ts`, `effects.ts`, `engine.ts`, `items.ts`, `quests.ts`, `types.ts`, `persistence.ts`, `rulesRevision.ts` |
| Economy and Run History | `src/game/telemetry.ts`, `runHistoryV2.ts`, `runHistoryV2Export.ts`, `runHistoryV2Renderer.ts`, `runHistoryV2Summary.ts` |
| Live presentation | `src/App.tsx`, `src/styles.css`, `src/components/RunMapTransition.tsx`, `src/components/merchant/{MerchantEyes.tsx,MerchantScreen.tsx,merchant.css,merchantEyes.css}` |
| Local tools and preview | `src/main.tsx`, `src/dev/merchant/{MerchantLab.tsx,liveFixture.ts,MerchantEyes.tsx,merchant.css,merchantEyes.css,stock.ts,stock.test.ts}`, `src/dev/characters/questFixtures.ts`, `src/dev/kingdoms/fixtures.ts` |
| Verification | `src/game/{merchant.test.ts,infernoMeter.test.ts,runRepository.test.ts}`, `server/dailyRunVerifier.test.ts`, `tests/{camp,caravanChapter,cloudSave,kingdoms,liveMerchant}.spec.ts` |
| Review material | `docs/merchant/README.md`, this report, `study.ts` and the files in `screens/` |

## Verification

The unchanged Phase 4C.2 checkout passed 1,515 unit/integration tests and 434 of 442 application browser tests. The eight browser failures involved native Dice drag-and-drop, two Dice animation tester cases, Large Straight playback timing, two Bust score presentations, Rive cue targeting and the scorecard celebration.

Revision 14 passed **1,527 unit/integration tests**, typecheck and the production client/server build. The complete local Worker suite passed **34/34** with a longer runner timeout for the oversized Daily upload. Focused application browser coverage included the five review widths, touch and keyboard, reduced motion, the 390 px Item sale confirmation, partial purchases across two simulated devices, Hunter Pelt warnings, sale cancellation, and three full Chapters with ordinary characters. The separate Clockwork Chapter journey also passed from introduction to conquest and the following kingdom. Tests exercised the existing map shape assertion after moving the Merchant badge beside its Round node and waiting for the payout interaction lock to lift before departure.

The final full application browser run finished with **444 passed and six failures** across 450 tests. All six failed the same assertions on the unchanged checkout: the two Dice animation tester cases, Large Straight playback timing, the one- and two-Life Bust score displays, and Rive cue targeting. Native drag-and-drop and the scorecard celebration passed on the final run. The 31 focused cases and the full Clockwork Chapter journey passed. The production bundle contains the Cheerful Merchant portrait and purchase UI. Development comparison and fixture entry points were absent from the bundle.
