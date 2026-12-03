# Consumables Update — Phase 2 acquisition and progression

## Outcome

Phase 2 is complete. Items are now naturally obtainable from Mini-Boss Special Offers and the Inferno reward system. Acquisition outcomes are deterministic and persisted, full inventories use a separate atomic replacement confirmation, Item Stockpile fills empty slots exactly once, and Bigger Backpack permanently advances capacity from three to four to five. Phase 1 item mechanics remain unchanged and fully green.

The shared header inventory and general item-management modal remain intentionally deferred to Phase 3. Phase 2 adds only the replacement interface necessary to complete acquisition.

## Acquisition architecture

### Special Offers

- Each of the three Special Offer slots independently rolls the centralized `SPECIAL_OFFER_ITEM_CHANCE` of 30% when at least one item acquisition is legal.
- Item-family cards use the Phase 1 rarity-first generator: Common 50%, Uncommon 32%, Rare 15%, Legendary 3%, followed by uniform selection among discovered candidates in that tier.
- Identical item types cannot appear twice on one screen. Empty-tier fallback is deterministic: rolled tier, then lower tiers from nearest to farthest, then higher tiers. No reroll loop is used.
- Slots not assigned to the item family are generated together through the unchanged non-item `rarityFirstSelection`. This preserves existing 50/35/15 rarity relationships, unique non-item offers, and the existing at-most-one-Rare rule.
- If all item slots are active, item acquisition is illegal and every card falls back to the existing non-item family.
- Item offer IDs, item types, rarities, full descriptions, and pending replacement offer IDs live in the persisted `SpecialOfferSelection`; refreshing does not regenerate them.
- Natural labels are explicit per item, including “Gain a Refreshment,” “Gain a Cherry Bomb,” “Gain Firewood,” “Gain Andre's Hammer,” and “Gain Life Insurance.” Every item card displays the complete canonical description ending in `Single use.`

### Atomic ownership and replacement

- An item acquired with available capacity enters the first empty slot as held and is not activated.
- A full inventory with at least one held item opens the acquisition-specific replacement modal. The offered item and frozen canonical description remain visible.
- Held items can be selected; active items are visible but disabled. Replacement requires a second explicit confirmation.
- Cancellation clears only the pending replacement decision and returns to the same frozen Special Offer screen. The offered and owned items are unchanged.
- Confirmation revalidates the offered ID and expected replaced item ID. It replaces exactly one held item, creates one new stable item ID, awards no compensation, and commits the chapter reward only after the inventory mutation succeeds.
- There is no voluntary discard path, and active items cannot be replaced.

Permanent acquisitions patch only their changed checkpoint slots. This narrow update is important: it retains a newly acquired item through applicable restoration without resurrecting a different item already consumed during the attempt.

## Discovery integration

Every natural acquisition source uses the same `eligibleItemTypes` selector:

- Firewood unlocks only after the Chapter 1 Boss clear.
- Inferno Lure unlocks when an actual Inferno Deal is created and remains unlocked whether the Deal is accepted or rejected.
- Hexer Lure unlocks at the authoritative Curse commit for both Manifestation and Affliction.
- All other items are available from run start.

Discovery flags persist in Board state, save/load, checkpoints, Bust restoration, and later Chapters. Focused tests cover all three locked-item transitions, rejected Inferno Deal behavior, both Curse encounter kinds, and restoration persistence.

## Inferno rewards

### Item Stockpile

- Added as a repeatable Uncommon item-category reward with the authored description: “Fill your empty item slots with random items.”
- It is eligible only while at least one item slot is empty.
- On claim, every item type is generated into a temporary list before inventory mutation. Only after all RNG operations succeed are stable IDs assigned and empty slots filled in slot order.
- Existing held and active items remain untouched. Generated duplicates are allowed. Discovery and 50/32/15/3 rarity rules are shared with Special Offers.
- The complete settlement is synchronous and persisted. Refresh after claim retains the exact IDs/types and cannot duplicate or reroll the result.

### Bigger Backpack

- Added as a repeatable Uncommon upgrade reward with the authored description: “Permanently gain one additional item slot.”
- Capacity progresses 3→4→5. Eligibility ends at five.
- Current item capacity is the authoritative stage, rather than the count in the legacy unique claimed-ID list.
- Capacity and the new empty slot are patched into any extant checkpoint and persist through save/load and subsequent restoration.

Both rewards participate in the existing Inferno rarity/category constraints, deferred-offer behavior, claim transaction, V2 offered/claimed events, and refresh-safe pending selection.

## Seeded distribution verification

The reproducible audit command is:

```powershell
npx vite-node scripts/sample-item-distributions.ts
```

Family and existing non-item sampling used 100,000 seeded draws:

| Distribution | Intended | Observed | Difference |
|---|---:|---:|---:|
| Item Special Offer family | 30.000% | 29.878% | −0.122 pp |
| Existing non-item Common | 50.000% | 49.891% | −0.109 pp |
| Existing non-item Uncommon | 35.000% | 35.084% | +0.084 pp |
| Existing non-item Rare | 15.000% | 15.025% | +0.025 pp |

Item rarity sampling used 50,000 seeded draws at each sequential discovery milestone:

| Milestone | Common (50%) | Uncommon (32%) | Rare (15%) | Legendary (3%) | Newly eligible locked item |
|---|---:|---:|---:|---:|---|
| Run start | 50.028% | 31.940% | 15.030% | 3.002% | None; Firewood/Inferno Lure/Hexer Lure each observed 0 |
| Chapter 1 Boss complete | 50.082% | 31.874% | 15.064% | 2.980% | Firewood: 4,873 draws |
| Actual Inferno Deal | 50.296% | 31.936% | 14.728% | 3.040% | Inferno Lure: 1,480 draws |
| Actual Curse received | 50.070% | 31.900% | 15.046% | 2.984% | Hexer Lure: 4,043 draws |

All deviations are ordinary seeded sampling variance. No family or rarity weighting defect was observed. The item counts within a rarity shift when a newly discovered item joins that tier, which is the intended uniform-within-tier behavior.

With independent 30% card rolls, a legal three-card screen has a 65.7% theoretical chance to contain at least one item card and a 2.7% chance for all three cards to be item cards. Multiple high-rarity item cards are possible but naturally constrained by the per-card 15%/3% item-tier rolls; this follows the authored separate-family model.

## Persistence and diagnostics

- Persistence schema advances from 36 to 37 under the repository's current-schema-only compatibility policy.
- Run History V2 advances from 31 to 32.
- Item lifecycle events now include `acquired` and `replaced`, with source, slot, and replaced-item provenance.
- Special Offer impression events record item content IDs and Legendary rarity where applicable.
- Pending replacement, frozen offers, stable inventory IDs, capacity, Stockpile results, and discovery flags are all persisted.
- The two repeatable Inferno rewards have dynamic eligibility; final comprehensive acquisition/economy export presentation remains Phase 4 work.

## Validation

Final automated results on 2026-12-02:

- `npm test`: 94 files / 1,032 tests passed in 7.69s.
- Focused item/acquisition/Special Offer/Inferno/Hexer/persistence run: 7 files / 129 tests passed in 2.48s.
- Phase 2 acquisition suite: 23 tests passed, including 200,000 item draws plus 100,000 family and 100,000 non-item rarity draws.
- `npm run typecheck`: passed.
- `npm run build`: passed; 7,188 modules transformed, 817ms cached Vite build step.
- Affected-flow Playwright suite: 60 tests passed in 171.2s across acquisition, Inferno rewards, reward flow, persistence maintenance, general seeded progression, Inferno, and Hexer.
- `git diff --check`: passed; Git reported only line-ending notices.

The focused matrix covers family/rarity configuration, deterministic fallback, discovery milestones, duplicate prevention, deterministic screen replay, empty/full/all-active inventory, confirmation/cancellation/stale identity, active-item protection, pending replacement refresh, Stockpile with one through five empty slots, duplicates, atomic RNG failure, discovery restrictions, full exclusion, refresh safety, Backpack 3→4→5 and cap exclusion, checkpoint/save persistence, and the complete Phase 1 gameplay regression suite.

The production JavaScript artifact is 1,663.51 kB (480.79 kB gzip), up 9.85 kB / 2.75 kB gzip from Phase 1, primarily from the acquisition modal and reward integration. The pre-existing >500 kB chunk advisory remains the only build warning.

## Inspected screenshots

- [Full-inventory replacement confirmation](screenshots/phase-2/item-replacement-desktop.png)
- [Item Stockpile and Bigger Backpack Inferno cards](screenshots/phase-2/inferno-item-rewards-desktop.png)

The replacement capture confirms the new item, full description, permanent-loss warning, selectable held items, disabled active item, cancellation, and disabled confirmation before a selection. The Inferno capture confirms both Uncommon cards, authored descriptions, category labels, and reuse of the existing reward interface.

## Deviations, decisions, and balance concerns

- No authored Phase 2 requirement was omitted or materially changed.
- The acquisition label is stored as explicit copy per item instead of an article heuristic, preventing wording such as “a Firewood” or “a Life Insurance.”
- Bigger Backpack uses capacity as its progression source of truth because the established `claimedOfferIds` field is normalized as a unique-ID set. The two actual claims still produce separate authoritative reward events.
- Stockpile's atomicity boundary is the synchronous claim action: item types are fully generated before inventory mutation. No partially generated list is persisted.
- The acquisition modal's temporary selected replacement is local UI state; the offered item and pending replacement transaction are persisted. Refresh intentionally asks the player to select the held item again without changing the offered outcome.
- Phase 2 does not add the shared inventory header, general activation modal, item icons, or broader responsive inventory presentation. Those remain Phase 3 scope.
- Final acquisition/offer/replacement/capacity export reconciliation and economy presentation remain Phase 4 scope, while the authoritative state and lifecycle provenance needed for that work now exist.

## Files changed

- Item acquisition and transactions: `src/game/items.ts`, `src/game/specialOffers.ts`, `src/game/effects.ts`, `src/game/engine.ts`, `src/game/types.ts`.
- Inferno progression: `src/game/infernoRewards.ts`, `src/game/hexer.ts`.
- Acquisition UI: `src/components/SpecialOfferScreen.tsx`, `src/game/effectDescriptions.ts`.
- Persistence/diagnostics: `src/game/persistence.ts`, `src/game/telemetry.ts`, `src/game/runHistoryV2.ts`.
- Tests: `src/game/itemAcquisition.test.ts`, updated reward/discovery tests, and `tests/itemAcquisition.spec.ts`.
- Reproducible sampling: `scripts/sample-item-distributions.ts`.
- Documentation and inspected captures: this report, the persistent plan, and `docs/consumables/screenshots/phase-2/`.

## Handoff

Phase 2 is complete. Do not begin Phase 3 until explicitly approved. Phase 3 should expose the already-authoritative inventory and activation model in the shared header and accessible item modal, refine the acquisition interfaces, and add the required responsive/accessibility coverage without changing Phase 1 mechanics or Phase 2 acquisition probabilities.
