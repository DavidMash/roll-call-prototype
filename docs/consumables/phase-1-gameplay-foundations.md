# Consumables Update — Phase 1 gameplay foundations

## Outcome

Phase 1 is complete. The game now has a persisted, deterministic item domain with stable item-instance identity, three initial slots (expandable to five), held/active lifecycles, discovery state, one authoritative activation transaction, and the authored mechanics for all 16 items. Natural acquisition, player-facing inventory UI, final presentation, and complete economy/export reporting remain deliberately deferred to Phases 2–4.

## Baseline and repository audit

The implementation extends the existing `Board`/action/resolver/checkpoint design rather than creating a parallel engine. The primary integration points are:

- `types.ts` for persisted state, actions, targets, and playback contracts.
- `engine.ts` for normalization, validation, dispatch, Dice purchases, and Forge transactions.
- `effects.ts` for authoritative item resolution and Round/Shop/Bust/Inferno/Hexer hooks.
- `rollback.ts` checkpoints, with narrow checkpoint patches for irreversible item consumption and permanent outcomes.
- `flames.ts`/`engulfment.ts`, `hexer.ts`, Forge/Dice inventory helpers, persistence, telemetry, and Run History V2.

Before Phase 1, the repository was clean and validation passed 92 Vitest files / 981 tests, TypeScript, and the production build with 7,187 transformed modules. The build already emitted its >500 kB chunk advisory.

## State and transaction model

- `ItemInventory` owns a fixed-position slot array, current capacity, and stable item instance IDs. Empty slots are `null`; duplicates remain independent instances.
- Capacity starts at 3 and is capped at 5. Slots do not compact implicitly.
- Held items persist indefinitely. Immediate items vacate their slot only after successful commit. Continuing items remain in the same slot as active and vacate only when resolved or expired.
- `ACTIVATE_ITEM` is the sole activation command. Validation checks item identity, environment, target, no-op conditions, capacity, and active conflicts before any mutation.
- Invalid, stale, repeated, cancelled, or no-op activation is atomic and does not consume the item.
- Activation records consumption in the active Round checkpoint. Temporary benefits restore normally, while explicitly permanent outcomes are patched narrowly into that checkpoint.
- Development grant and capacity fixtures are provided for Phase 1 tests and manual validation. There is no natural acquisition path yet.
- Rarity-first selection uses Common 50%, Uncommon 32%, Rare 15%, Legendary 3%, then uniform selection within the eligible tier with deterministic empty-tier fallback.
- Persistence schema is now 36. Run History V2 is now 31 and includes typed `item_lifecycle` events.

## Catalog implementation

| Item | Phase 1 result |
|---|---|
| Little Inferno | Active attempt-scoped ×5 Hand XMult per copy, including free plays; excluded from Flame power. |
| Battery Pack | Triples current Charge with Max Charge cap and preserves armed state; rejects no gain. |
| Emergency Pack | Adds five attempt-scoped Manual Rerolls per copy. |
| Refreshment | Restores used unlocked Hands without changing levels, unlocks, Boss state, Brittle, or other systems; rejects no-op. |
| Rewinder | Restores genuine limited-use effect invocation counters and Clockwork's authored counter; leaves Brittle and unrelated runtime intact. |
| Escape Rope | Restores the attempt checkpoint and returns to retry Shop through a distinct retreat outcome, with no Heart loss, clear rewards, progression, Hexer advancement, Inferno evaluation, or Life Insurance payout. |
| Cherry Bomb | Adds exact integer `ceil(goal × 2 / 5)` direct Score, respects mandatory Boss conditions, and can clear/Overkill without acting as a Hand or triggering Charge, Flames, Jackpot, or Hot Iron. |
| Life Insurance | Allows one active policy and pays `min(100, roundPlayCount × 10)` Gold after Bust restoration only; expires unpaid on clear or retreat. |
| Hot Iron | Resolves every active copy on the next genuine manual/free Hand, granting +25 Temper per copy only if that play clears; Cherry Bomb does not trigger it. |
| Discount Card | One active card per Shop visit; Dice prices use exact half-price rounding up and the card expires when the visit ends. |
| Growth Hormone | Raises every existing eligible effect on the target Die by one within authored caps while preserving identity, location, investments, and Cursed state; rejects no-op targets. |
| Clone Machine | Deep-clones permanent Die state into fresh Die/effect IDs and fresh Round runtime. Ordinary clones prefer Storage then Roster; Cursed clones require Roster space. |
| Andre's Hammer | Makes the next successful legal Forge free, including Hollow, while failed/cancelled attempts retain it. |
| Inferno Lure | Multiplies perceived Inferno power by 1.65 per copy exactly once for qualification, subset selection, and Deal calculation; cooldown and mandatory rules remain authoritative. |
| Hexer Lure | Applies five simulated rounds per copy on successful clear: cooldown first, then central +200 bps excess-round progression, followed by one ordinary real encounter check and no simulated RNG checks. |
| Firewood | Adds 30 Stoke to a targeted Ember, caps at 100, uses the normal Bonfire/+10 Temper transition, and creates no fictitious Gold investment. Its permanent result survives restoration exactly once. |

The registry in `src/game/items.ts` is the single source of truth for names, rarities, environments, targets, and canonical descriptions. Every description ends in `Single use.`

## Discovery and lifecycle

- Firewood becomes eligible after completing the Chapter 1 Boss.
- Inferno Lure becomes eligible after an actual Inferno Deal is encountered, whether accepted or rejected.
- Hexer Lure becomes eligible after a real Manifestation/Affliction Curse.
- All other items are eligible from run start.
- Little Inferno, Life Insurance, and unresolved Hot Iron expire on clear as authored. Discount Card expires with its Shop visit. Inferno and Hexer lures resolve at their corresponding evaluation point.

## Restoration and history guarantees

| Boundary | Restored | Retained |
|---|---|---|
| Bust / Bad Dream | Attempt score, Charge, rerolls, refreshed Hand uses, and temporary item effects | Consumed item identities, permanent Die/Flame/resource outcomes, item lifecycle provenance; Life Insurance payout occurs after restoration on Bust only |
| Escape Rope retreat | Attempt checkpoint and retry Shop state | All item consumption, prior permanent item outcomes, lifecycle provenance; no policy payout or ordinary Bust settlement |
| Time Travel | Existing authored rollback state | Item lifecycle records and already-committed irreversible item outcomes |
| Refresh / save-load | Entire normalized item inventory, active state, capacity, and discovery state | Stable IDs and active targets/factors without replaying the activation |

The existing internal retry checkpoint marker remains compatible with the UI, while restore reason `retreat` plus `ROUND_RETREATED` keeps Escape Rope semantically distinct from Bust. Run History V2 retains item lifecycle records across restoration. Firewood's permanent Flame and Temper records are retained as well. Final user-facing Round/Bust item rows and complete economy/export reconciliation remain Phase 4 work.

## Validation

Final automated results on 2026-12-02:

- `npm test`: 93 files / 1,009 tests passed in 8.34s.
- `src/game/items.test.ts`: 28 focused item tests passed.
- Focused item/persistence/Forge/Hexer/Inferno/history integration run: 6 files / 78 tests passed in 1.17s.
- `npm run typecheck`: passed.
- `npm run build`: passed; 7,188 modules transformed, 2.94s Vite build step.
- Affected-flow Playwright suite: 50 tests passed in 97.1s across Manual Rerolls, Boss progression, Inferno, Hexer, Curses, and persistence maintenance.
- `git diff --check`: passed; Git reported only line-ending notices.

Focused coverage includes the registry and canonical descriptions, rarity/discovery selection, stable IDs/capacity/duplicates, every wrong-environment rejection, target and no-op atomicity, lifecycle/stacking, every item mechanic, free-play behavior, Boss constraints, Overkill, Bad Dream/Bust/retreat restoration, persistence, Clone placement and independence, Hollow/Hammer, Inferno cooldown and stacking, Hexer cooldown/excess progression, and Firewood Bonfire/repeated restoration.

The production artifact size is effectively unchanged at 1,653.66 kB JavaScript (478.04 kB gzip). The existing large-chunk advisory remains; Phase 1 introduced no additional build warning and no asset change.

## Decisions and limitations

- The current Curtain Call implementation has no limited-use counter, so Rewinder has no Curtain Call counter to restore. It resets only counters that actually exist.
- Escape Rope reuses the existing retry checkpoint representation internally but has its own restore reason and outcome event. This avoids a broad checkpoint/UI migration while preserving distinct Heart, policy, settlement, and progression rules.
- The Phase 1 item lifecycle event is intentionally sufficient for authoritative mechanics/restoration diagnostics. Phase 4 owns final summary rows and comprehensive offer/acquisition/replacement/economy export provenance.
- Browser coverage in this phase targets existing flows affected by the new hooks. Inventory interaction, accessibility, responsive, and screenshot coverage properly begins with the Phase 3 UI.

## Files changed

- New: `src/game/items.ts`, `src/game/items.test.ts`.
- Core integration: `src/game/types.ts`, `src/game/engine.ts`, `src/game/effects.ts`, `src/game/engulfment.ts`.
- Persistence/diagnostics/presentation contracts: `src/game/persistence.ts`, `src/game/telemetry.ts`, `src/game/runHistoryV2.ts`, `src/game/runHistoryV2Renderer.ts`, `src/game/runHistoryV2Summary.ts`, `src/game/scorePresentation.ts`, `src/game/debugTrace.ts`.
- Documentation: this report and `docs/consumables/implementation-plan.md`.

## Handoff

Phase 1 is complete. Do not begin Phase 2 until explicitly approved. Phase 2 should start from the central eligibility/generator and development grant primitives, then add natural Special Offer and reward acquisition, discovery-gated offers, replacement transactions, Stockpile, and Bigger Backpack exactly as described in the implementation plan.
