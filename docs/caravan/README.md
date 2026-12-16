# THE CARAVAN · Phase 3A.4

The Caravan is the first playable ordinary Quest character in rules revision 5, starting in Chapter 2. Free Play and newly issued Dailies use the same seeded rules. Existing saved runs keep their revision. Earlier Daily challenges keep the ruleset stored alongside their seed. Cargo still comes from shipments, retained Dice, and the existing collection mechanics.

## Encounter and delivery

The final Shop of one Chapter leads to the next Chapter introduction, its optional encounter, the map, and the opening roll. The encounter roll uses the existing Chapter probabilities: zero in Chapter 1, then 40%, 55%, 70%, 80%, and 90% starting at Chapters 2, 5, 10, 15, and 21. The journal records the experienced opportunity. Declining ends it without a grant or Favor change.

| Standing at offer | 3 Dice | 4 Dice | 5 Dice | 6 Dice |
| --- | ---: | ---: | ---: | ---: |
| Distrusted | 100% | 0% | 0% | 0% |
| Neutral | 50% | 30% | 15% | 5% |
| Favored | 0% | 20% | 45% | 35% |

Each slot draws uniformly from the currently permitted level-I Cargo types. After two Fragile Dice, only Live and Heavy remain eligible. If the final slot is needed for a second type, it draws from the other eligible types. This requires exactly one type selection per slot and no rejection loop. The difficulty stream selects the size. The parameter stream selects composition and a dialogue variant. The contract freezes the manifest, requirements, expected payment, and allowance before the first decision.

Three or four Dice are Standard. Five or six are High Risk. The Item allowance is one, plus one each for High Risk and Favored at generation. Specific Items are drawn through the shared reward session after a successful settlement. The UI shows the five approved amber eye pairs, inspectable Rive Cargo previews, and the frozen terms. Standing influences dialogue and future terms.

### Inventory and recovery

Acceptance grants all new stable IDs together, filling Storage before the Roster. Existing goods still count toward delivery. If there are too few slots, **Make room for Cargo** uses the ordinary signed sale price, affordability check, attached effects, and final-equipped-Die restriction. Confirmed sales are permanent. Back returns to the same offer. Making room, canceling, or refreshing grants no shipment.

The Quest shortcut in Round and Shop shows current and required permanent levels. The active estimate includes surplus. A confirmed shortage sale, a Fragile break, or reaching settlement short of any required type fails the objective. A High Risk Bust also fails it. The engine distinguishes the Escape Rope retreat from a life-losing Bust. Failure persists through recovery. The failed Quest stays available for partial payment at Chapter end.

After the Chapter Boss, normal rewards, applicable Inferno and Hexer processing, and the Chapter Flame, the resolver prepares the final Shop once and freezes the delivery quote. A player can inspect each surrendered Die by its collection slot. Handover removes whole physical Dice, including unrelated effects and Curses. One ownership snapshot supplies the progress, physical manifest and payment used for the settlement decision. Handover confirmation rechecks the physical IDs, slots, components, levels, and payment. Space management and settlement reviews carry a persisted decision number. A sale or confirmation from an earlier visit is rejected even when the player has reopened the same screen. Keeping Cargo requires its own confirmation. An empty delivery has a single finish action.

If handover empties the Roster, the first remaining Storage Die is equipped. If every collectible Die was Cargo, the player receives one fresh Basic I. The settlement receipt commits ownership, Gold, and hidden Favor together. Success grants +1 Favor, failed handover −1, and refusal −3, clamped to the existing range. An Item session resumes the exact prepared Shop, even after partial claims or Skip Remaining.

## Gold and balance

Revision 7 retains the per-level rates below and applies shared final-total rounding to delivery payments. For example, 53 returned levels on a failed delivery now pay 550 Gold. See [Quest payment and balance](../collector/README.md#payment-and-balance).

Revision 6 prices each permanent Live, Heavy, or Fragile Cargo level independently for sale, failed delivery, and successful delivery. The three rates are configured in `src/game/cargoEconomy.ts`. A new offer shows the successful payment for its requested shipment. Quest progress estimates use the Cargo currently in the Roster and Storage. Settlement pays for every surrendered Cargo level, including surplus, cloned, retained and Forged Cargo.

| Original level-I shipment | Direct sale | Failed delivery, all returned | Successful delivery |
| --- | ---: | ---: | ---: |
| 3 Dice | 15 Gold | 30 Gold | 60 Gold |
| 4 Dice | 20 Gold | 40 Gold | 80 Gold |
| 5 Dice | 25 Gold | 50 Gold | 100 Gold |
| 6 Dice | 30 Gold | 60 Gold | 120 Gold |

A Forged Die with Live II, Heavy I and Golden II contributes three Cargo levels. They contribute 15 Gold to its Shop sale quote, 30 Gold to a failed delivery, or 60 Gold to a successful one. Its other effects, Forge premium, Vintage appreciation and Curse liability use the ordinary Shop valuation. The Caravan accepts the whole Die and pays only for its Cargo levels. Returning a cloned or retained Heavy II alongside it raises delivery payment to 50 Gold on failure or 100 Gold on success. Keeping the shipment or returning zero levels pays zero.

| Standing at offer | Mean shipment size | Mean immediate sale | Mean failed, all returned | Mean successful delivery |
| --- | ---: | ---: | ---: | ---: |
| Distrusted | 3.00 | 15.00 | 30.00 | 60.00 |
| Neutral | 3.75 | 18.75 | 37.50 | 75.00 |
| Favored | 5.15 | 25.75 | 51.50 | 103.00 |

These means describe fresh shipments, conditional on an encounter. Losing a level reduces failed compensation by 10 Gold. For example, selling one Die from a three-Die shipment and returning the other two pays 5 Gold at sale and 20 Gold at settlement. Manual balance playtesting is deferred until more Quest characters are available.

Forge weight still starts at 5. Two different level-I Cargo types cost 25 Temper to combine before discounts. Two copies of the same level-I Cargo type cost 2 Temper to Fuse.

### Historical runs

Revision 5 saves and issued Dailies retain 15 Gold sale value per level, 200% successful compensation and 125% failed compensation rounded up once for the combined shipment. Restoring a pending handover preserves the original quote. Revision 6 retains its exact 10G and 20G per-level delivery totals. New runs and newly issued Dailies use revision 7 with final-total rounding. The portable save and ledger formats are unchanged.

## Play locally

In revision 6 or 7 Free Play, seed **caravan-lab-4** produces a Chapter-2 offer of one Heavy, one Live, and one Fragile Cargo Die for 60 Gold. Seed **caravan-lab-18** produces a five-Die High Risk delivery for 100 Gold. These offers also occur when playing the preceding Chapter normally. For a quick playtest, the lab begins at its final Shop.

Run `npm run dev` and open the [Quest lab](http://127.0.0.1:5173/quest-lab). Choose a fixture prefixed **Caravan ·**. The lab uses a separate local IndexedDB. Its fast-forward dispatches the actual game commands with trained Hands.

| Fixture | What to try |
| --- | --- |
| First meeting | Enter next Chapter from the prepared Shop. Advance or skip dialogue, inspect a Cargo Die and glossary, then accept or decline. |
| 3 / 4 standard, 5 / 6 High Risk, favored, distrusted | Compare frozen quantities, warnings, payments, and Item allowances. |
| Make room | Inspect Dice, cancel or confirm a signed sale, refresh, back out, or free six slots and accept. |
| Successful handover, Forged delivery, Cursed delivery, cloned surplus, retained Cargo | Review the physical Dice, payment, and warnings. Cancel or confirm, then take or skip Items. |
| Failed after Bust, break, or sale | Open Quest to inspect the failure. Use **Play to settlement** for the partial quote. |
| Refusal, empty delivery | Cancel or confirm keeping a shipment, or close a zero-Cargo failed delivery. |
| Partial Item rewards | Refresh after the first claim, then take another or skip the remainder. |
| Rewind before / after settlement | Press **Use Time Machine** at the prepared Shop and inspect Cargo, Gold, and contract history. |

## Visual evidence

[Standard offer](standard-offer.png) · [High Risk offer](high-risk-offer.png) · [Make room at 320 px](make-room.png) · [Active Quest](active-delivery.png) · [Failed Quest](failed-quest.png)

[Successful handover](successful-handover.png) · [Forged warning](forged-warning.png) · [Cursed dialogue](cursed-dialogue.png) · [Refusal confirmation](refusal-confirmation.png) · [Partial payment](partial-payment.png) · [Item rewards](item-rewards.png) · [Revision 5 handover recording](handover.webm)

## Economy verification (revision 6)

TypeScript, the production client and server builds, and all 1,356 unit and integration tests passed. Across the focused Playwright runs, all 26 application browser cases passed. Coverage includes the sale quote and Gold actually credited in revisions 5 and 6, the original offer, the active estimate, failed and successful handover, and shipment previews at five widths. Four local Worker cases passed, including cross-device settlement at both revisions and replay of an issued Daily.

## Phase 3A.4 verification (revision 5)

The previous local Phase 3A.3 verification on the same checkout passed 1,318 unit/integration tests and 26 Worker tests. Its application suite passed 366 of 373 tests.

- TypeScript, the production client and server builds, and all **1,348 unit/integration tests** passed. The 27 delivery tests include contract generation, stale decisions after cancellation and reopening, retained Cargo on a subsequent contract, shortages despite surplus of another type, surrender of an entire collection, and replay of the exact action journal. The Daily verifier exercises both revision-four and revision-five Chapter openings.
- **26 focused application browser checks passed** across two invocations. The ordinary-game test clicks through the previous Shop, Chapter splash, Caravan offer, map, all six playable Rounds, Chapter Boss rewards, settlement, Item collection, and return to the same Shop visit with identical offers. The Quest lab also exercises real commands and indexed saves. Screens were inspected at 320, 390, 430, 768, and 1280 px. The shipment captures wait for actual rendered Rive canvas pixels.
- The full application Playwright run passed **372 of 378**. The additional ordinary-UI Chapter test passed separately, making **373 passing, six failing** across the current application browser tests. All six failed on the pre-phase checkout: the Dice editor’s pinned Rive asset digest, the Chameleon sweep, Large Straight playback duration, the one-Life and two-Life Bust displays, and independent Rive playback cues. The previously intermittent Inferno countdown passed at both speeds. No new full-suite failure was observed.
- All **27 local Cloudflare Worker tests passed** using emulated D1 and R2 at the normal timeouts. The new case uploads a pending Cursed Cargo handover, finishes it on a second browser session, skips Items, then checks the first session’s cloud copy for payment, physical removals, receipt, Favor and Shop identity.
- The production bundle contains neither the development fixture labels nor the Cargo preview level selector. The supplied Rive file is unchanged. Vite still reports its existing bundle-size warning.

## Changed files

| Area | Phase 3A.4 files |
| --- | --- |
| Engine and revision | `src/game/caravan.ts`, `quests.ts`, `effects.ts`, `engine.ts`, `types.ts`, `rulesRevision.ts` |
| History | `src/game/runHistoryV2.ts`, `runHistoryV2Export.ts`, `runHistoryV2Renderer.ts` |
| Live UI | `src/App.tsx`, `src/components/{TopHud,FaceDetailsModal}.tsx`, `src/components/characters/{QuestEncounter,CaravanDelivery,CargoManifest,CargoDiePreview}.tsx`, `questEncounter.css`, `cargoManifest.css` |
| Gallery and lab | `src/dev/characters/{CaravanShipment,QuestLab}.tsx`, `caravanStart.ts`, `caravanFixtures.ts`, `questFixtures.ts`, `cargoFixtures.ts`, `gallery.css`. CargoManifest and CargoDiePreview moved from this directory to the shared component directory. |
| Tests | `src/game/caravan.test.ts`, `src/game/runRepository.test.ts`, `server/dailyRunVerifier.test.ts`, `tests/caravan.spec.ts`, `tests/caravanChapter.spec.ts`, `tests-worker/cloudflareWorker.spec.ts` |
| Documentation | This report and its captures; the moved preview reference in `docs/character-previews/README.md`. |
