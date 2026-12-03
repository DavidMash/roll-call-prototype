# Consumables Update implementation plan

## Purpose and execution protocol

This is the persistent, repository-specific execution plan for the four-phase Consumables Update. It is intended to let a later session continue without the original prompt. Only one phase may be implemented at a time. After a phase is implemented, tested, documented, and reflected here, stop and wait for explicit approval before starting the next phase.

Current status: **Phases 1–4 complete on 2026-12-02**. The Consumables Update is release-ready within the limitations recorded below. No later or unrelated feature phase is authorized.

## Goals

- Add 16 stable-identity, single-use carried items as a gameplay system separate from Dice Effects, Flames, Dice, currencies, Forge ingredients, Special Offers, and Inferno upgrades.
- Store an authoritative three-slot inventory that can later expand to five slots. Each slot is empty or contains one held/active item. Duplicates occupy separate slots.
- Make activation authoritative, atomic, deterministic, persisted, and safe across refresh, replay, Bust, retreat, Time Travel, Bad Dream, and checkpoint restoration.
- Implement all item mechanics and stacking rules in Phase 1, natural acquisition in Phase 2, the shared player-facing inventory in Phase 3, and presentation/history/economy release work in Phase 4.
- Preserve existing gameplay balance and performance outside explicit item interactions.

## Non-goals

No quests, merchants, ordinary Shop item sales, item selling, voluntary discard, item forging/leveling, held-item expiry, automatic pre-Bust rescue prompt, new currency, new Boss/Hexer/Curse content, custom item illustrations, emoji icons, Rive changes, or unrelated redesign/rebalance. Natural item acquisition and the final interface are explicitly outside Phase 1.

## Existing architecture to extend

- `src/game/types.ts`: persisted `Board`/`GameState`, typed actions and playback event contracts.
- `src/game/engine.ts`: initial state, normalization, authoritative action validation, synchronous dispatch, Shop/Forge transactions.
- `src/game/effects.ts`: authoritative resolver, scoring/play/free-play hooks, Round start/end, Bust restoration, Shop transitions, Inferno/Hexer flow.
- `src/game/rollback.ts`: compact `Board` + inventory checkpoint capture/restore. Permanent item changes require narrow checkpoint patching; do not introduce a second Board or broad event-sourcing rewrite.
- `src/game/persistence.ts`: current-schema-only save validation and compaction. Schema changes use the established version invalidation policy.
- `src/game/specialDice.ts`: effect caps and genuine per-Round use counters; Rewinder must restore only those counters plus Clockwork’s authored roll counter.
- `src/game/forge.ts`, `diceEconomy.ts`, and `inventory.ts`: Forge legality/costs, stable Dice identities, Roster/Storage placement, Cursed restrictions.
- `src/game/flames.ts`, `engulfment.ts`, and `infernoMeter.ts`: XMult composition, Ember/Bonfire progress, Inferno evidence and deal calculations.
- `src/game/hexer.ts`: six-Round protection, accumulated basis-point probability, deterministic encounter check and deferral.
- Run History V2 is the durable diagnostic/economy authority. Phase 1 provides typed item event metadata; complete export/reconciliation presentation is Phase 4.
- React playback consumes already-committed immutable snapshots; animation timing must never choose or duplicate an item outcome.

## Global item model and balance

- Capacity starts at 3 and is capped at 5. Slots never compact implicitly.
- Item instances have stable IDs. Held items persist indefinitely. Active items remain in their original slot and cannot be reused/replaced; immediate items vacate on commit and continuing items vacate on resolution/expiry.
- Every canonical description ends exactly with `Single use.`
- Rarity-first generation is centralized: Common 50%, Uncommon 32%, Rare 15%, Legendary 3%; eligible items within a tier are uniform.
- Run discovery gates: Firewood after Chapter 1 Boss completion; Inferno Lure after an actual Inferno Deal is encountered (accept or reject); Hexer Lure after a real Manifestation/Affliction Curse. All other items are eligible from run start. These gates apply to every acquisition source in Phase 2.
- No global per-Round activation cap. Invalid, stale, cancelled, no-op, or repeated commands do not consume an item.
- Item consumption is irreversible through every restoration. Permanent Die/Flame/resource benefits remain; attempt-local score, Charge, rerolls, refreshed uses, and temporary effects restore/expire as specified.

## Complete catalog and required behavior

| Item | Rarity | Environment/target | Authoritative behavior |
|---|---|---|---|
| Little Inferno | Rare | Round / unlocked Hand | Active for the attempt; selected Hand gains an independent ×5 XMult per copy, including genuine free plays. Excluded from Flame-power evaluation. |
| Battery Pack | Uncommon | Round | `min(maxCharge, charge × 3)` without changing armed state; reject if Charge cannot increase. |
| Emergency Pack | Common | Round | +5 ordinary Manual Rerolls for the attempt per copy. |
| Refreshment | Uncommon | Round | Restore consumed uses of all currently unlocked Hands without changing levels, unlocks, score, Boss state, Dice effects, or Brittle. Reject a no-op. |
| Rewinder | Common | Round | Restore genuine limited-use Dice Effect counters on the active Roster, including Clockwork’s authored counter; do not reset unrelated accumulation, deployment, investments, faces, Brittle, Hands, Bosses, or Flames. Reject a no-op. |
| Escape Rope | Common | Round | Restore the attempt checkpoint and return to retry Shop without Heart loss, clear rewards, progression, Hexer advancement, Life Insurance, or Inferno evaluation. Other consumed items remain consumed. |
| Cherry Bomb | Rare | Round | Directly add integer Score equal to 40% of the authoritative Goal. It is not a Hand and triggers no scoring effects, Flames, Charge, Jackpot, or Hot Iron. It can clear subject to mandatory Boss conditions and contributes to ordinary Overkill. |
| Life Insurance | Uncommon | Round | One active policy. On Bust only, pay `min(100, roundPlayCount × 10)` after restoration; count genuine committed manual/free plays, including before activation. Expire unpaid on clear/retreat. |
| Hot Iron | Rare | Round | All active copies resolve on the next committed Hand/free play. Award +25 Temper each if that Hand clears; otherwise expire. Cherry Bomb does not qualify. |
| Discount Card | Common | Shop | One active per Shop visit; Dice purchase prices are 50% off with positive fractions rounded up. Preview/validation/commit must agree. Expires on leaving that visit and affects no other Shop cost. |
| Growth Hormone | Legendary | Shop / owned Die | Permanently add one level to every existing effect that can increase; honor authored caps, retain identity/location/investments/Cursed status, and reject a no-op/Normal die without effects. |
| Clone Machine | Legendary | Shop / owned Die | Permanently deep-clone all permanent properties into a new stable Die ID with fresh Round runtime. Ordinary clone placement prefers Storage then Roster; Cursed clones require Roster space. Never displace/exceed capacity. |
| Andre’s Hammer | Rare | Shop | One pending Hammer makes the next successful legal Forge cost exactly 0, including through Hollow’s usual minimum. Failed/cancelled Forge retains it; resolved Hammer cannot be restored. |
| Inferno Lure | Rare | Round | Each active copy multiplies perceived power by 1.65 for qualification and the resulting Deal calculation exactly once; does not bypass cooldown/mandatory conditions. Resolve/expire with that evaluation/Deal. |
| Hexer Lure | Uncommon | Round | On successful Round completion each copy simulates 5 rounds: reduce cooldown, then add the central +200 bps per excess round before the one real ordinary check. Preserve progression through Inferno deferral; never run simulated RNG checks. |
| Firewood | Common | Round or Shop / owned Ember | Add 30 Stoke progress, cap at 100, and use the normal Bonfire transition/+10 Temper. No fictitious Gold spend. Consumption, progress, Bonfire, reward, and derived Flame state remain through Bust/retreat without duplication. |

Canonical descriptions are defined in the central item registry, not copied into this plan as an alternate source of truth.

## Phase 1 — Item gameplay foundations

Status: **complete**.

Implement the central definitions/descriptions/rarities/environments/targets; eligibility selectors and rarity-first generator foundation; inventory capacity, slot lifecycle, stable identity, grant/capacity development fixtures; one authoritative activation transaction; all 16 mechanics/stacking/durations; Clone capacity; Shop pricing/Forge hooks; Inferno/Hexer hooks; Escape Rope; Bust/Life Insurance; permanent transaction checkpoint preservation; discovery state; persistence normalization/versioning; item gameplay event metadata.

Do not add natural offers, Stockpile/Backpack reward generation, final inventory/replacement UI, custom artwork, final animations/summary rows, or the complete exporter.

Acceptance requires focused tests for every item’s success, wrong environment, target/no-op rejection where applicable, single-use/lifecycle, stacking, mutation, persistence, and restoration, plus the interaction matrix from the design: free plays/multipliers; Max Charge; Flywheel/Care Package; Boss-safe refresh; limited uses/Brittle; Escape Rope + policy; Cherry Bomb victory/Boss/Overkill/no false triggers; Life Insurance cap/duplicate/Bad Dream; Hot Iron success/failure/stack/free play; Discount expiry/pricing; Growth multi-effect/Basic/Cursed/caps; clone capacity/Cursed/independence/Vintage/Forge; Hammer/Hollow/failed Forge; Inferno stacking/cooldown; Hexer cooldown/excess/deferral; Firewood Bonfire/Bust/repeated restore.

Deliver `docs/consumables/phase-1-gameplay-foundations.md`, update this plan, and stop.

## Phase 2 — Acquisition and progression

Status: **complete**.

- Add a separate item Special Offer family with a configurable 30% per-slot chance; otherwise preserve existing non-item relative weights.
- Generate rarity first, then a uniform eligible item. Deterministically handle empty tiers, prevent identical item offers on one screen, and fall back without reroll loops.
- Persist actual Inferno/Curse/Chapter discovery and acquisition results. Use natural per-item offer wording and complete descriptions.
- Grant into empty slots; when full, atomically confirm replacement of a held item only. Active items cannot be replaced, cancellation is lossless, and no compensation is paid.
- Add repeatable Uncommon Item Stockpile (fill every empty slot using the same rarity/discovery rules; duplicates allowed; exclude when full) and staged Uncommon Bigger Backpack (3→4→5; exclude at cap).
- Validate seeded distributions, every discovery transition, refresh safety, capacity/replacement combinations, and existing reward generation.

Phase 2 transaction design:

- Roll the configurable item-family probability independently for each of the three Special Offer slots. Generate all remaining non-item slots together through the unchanged rarity-first non-item selector so its rarity relationships, uniqueness rule, and at-most-one-Rare behavior remain intact.
- Freeze item type, rarity, wording, and offer ID in `SpecialOfferSelection`. A full inventory stores only a pending offered-item ID; replacement is a separate expected-item-ID command. Cancellation clears the pending decision without changing either inventory or the frozen offer set.
- Generate every Item Stockpile result into a temporary list before granting any instance. Commit the full list with stable IDs in slot order only after generation succeeds.
- Treat Item Stockpile and Bigger Backpack as repeatable Inferno rewards with dynamic eligibility. Bigger Backpack's current stage is authoritative item capacity, not claim-history count.
- Patch permanent acquisition/capacity state into any extant Round checkpoint, matching the Phase 1 irreversible-consumption model and protecting applicable restoration paths.

Phase 2 focused acceptance matrix: family and rarity configuration; seeded family/tier/item distributions at every discovery milestone; empty-tier fallback; existing non-item relative weights; all discovery transitions/restoration; duplicate-free item offer screens; empty/full/all-active inventory; replacement confirmation/cancellation/stale identity; save-load of offered and pending replacement state; Stockpile with 0–5 empty slots, duplicates, discovery, atomic settlement, and refresh; Backpack 3→4→5, cap eligibility, save-load/restoration; and a Phase 1 gameplay regression sweep after natural acquisition.

Deliver `docs/consumables/phase-2-acquisition-and-progression.md` with distribution results/screenshots, update this plan, and stop.

## Phase 3 — Player-facing interface

Status: **complete**.

- Add shared-header slots between Hearts and menu for capacity 3–5: outlined empty, rarity-colored held, glowing active. Use centralized existing vector icons only; no emoji/Rive.
- Add one shared accessible modal listing complete descriptions, availability/reasons, actions, and active status.
- Only Little Inferno, Growth Hormone, Clone Machine, and Firewood use target selection/preview/confirmation; the other 12 attempt immediate activation. Cancellation never consumes.
- Show relevant contextual feedback without exposing hidden Hexer probability. Support keyboard/focus/reduced motion and responsive widths 320/375/430/768/1440 with large currencies/Hearts/capacity.
- Refine acquisition/replacement UI and cover header/modal/targets/double activation/expiry/Shop and Round navigation/refresh/accessibility in Playwright; inspect representative screenshots.

Deliver `docs/consumables/phase-3-player-interface.md`, update this plan, and stop.

Phase 3 interaction design:

- Keep item slots in a memo-friendly header island immediately after Hearts and before the menu. Desktop/tablet shows every capacity slot; narrow widths use one accessible backpack affordance with held/active counts and five miniature state indicators so the existing stage/currency/Heart hierarchy remains readable.
- Use one centralized Tabler-vector mapping for all 16 item types. Slot/card colors reuse the existing rarity classes; active slots add a restrained static halo plus motion only when reduced motion is not requested.
- Keep the modal transaction-free until the final command. Twelve non-targeted Use buttons issue `ACTIVATE_ITEM` immediately. The four targeted items first show eligible and ineligible Hand/Die/Flame choices, then an authored outcome preview and explicit confirmation. Back, close, Escape, or cancellation sends no gameplay command.
- Derive availability and target legality from the authoritative item rules rather than duplicating environment, no-op, capacity, effect-cap, or Flame-stage rules in React. While persistence, authoritative resolution, or playback is busy, inventory remains inspectable but all activation controls explain that they are waiting.
- Render the header from the current playback Board, but submit against the canonical state only after playback is idle. Mantine's modal provides focus trap, Escape close, and return focus; occupied-slot opening additionally focuses the corresponding item card. App-level modal-open state blocks Round keyboard shortcuts behind the dialog.

Phase 3 validation matrix:

- Unit/component: all 16 icon mappings and canonical descriptions; all active-status copy; centralized availability/target enumeration; target previews; no disposal/sell controls; immediate versus targeted command shape; 3/4/5 slot rendering.
- Browser: every item through the shared modal; all header slot states; target confirm/cancel/invalid choices; immediate activation/double-click protection; active expiry/navigation/refresh; acquisition and replacement regression; desktop plus 320/375/430/768/1440 widths; max Hearts and large currencies; keyboard/focus/accessibility; reduced motion.
- Visual inspection: empty, partial, full, active, three-, four-, five-slot, narrow mobile, and stressed-header captures. Phase 4-only summary/history/economy presentation remains excluded.

## Phase 4 — Presentation, diagnostics, and final QA

Status: **complete**.

- Add named Hot Iron Temper rows and Life Insurance Bust Gold rows; reuse currency transfers and direct Score animation; settle active item disappearance and concise feedback.
- Complete Run History V2 acquisition/offer/replacement/capacity/activation/target/transition/resolution/expiry/reward/restoration provenance and item-specific numeric fields.
- Version history as needed and reconcile actual earnings/spend/final balances separately from discounts/free operations/temporary score/rollback. A free Forge is not Temper earned and Firewood is not Gold spent.
- Exercise the specified tactical recovery, permanent build, conditional reward, Flame/Inferno, Hexer, and capacity end-to-end scenarios plus interruption/refresh at every transaction boundary.
- Audit subscriptions, rerenders, checkpoint overhead, active selectors, event growth, large scores, long runs, and playback modes. Preserve the Rive asset fingerprint.
- Run full unit/integration, TypeScript, build, complete Playwright, focused gameplay/acquisition/restoration/economy/accessibility/responsive validation and inspect desktop/mobile captures.

Deliver `docs/consumables/phase-4-presentation-and-final-qa.md` and `docs/consumables/release-summary.md`, mark all milestones complete, and stop.

Phase 4 implementation outcome:

- Hot Iron is an attempt-local named Round Summary Temper source and stacked copies consolidate into one row. Life Insurance persists its post-restore payout and eligible Hand count into the Bust presentation. Firewood continues through the existing Bonfire/Temper event path. Existing currency presentation owns all wallet reconciliation, and Cherry Bomb uses the direct Score event without a synthetic Hand.
- Run History V2 schema 33 adds explicit item rarity/source/slot/discarded-item provenance, repeatable application records, and inventory-capacity events. Export summaries provide experienced and canonical offers, acquisitions, lifecycle counts, holding duration, conditional results, actual resources, avoided costs, permanent results, lure contributions, remaining inventory, and retained/rolled-back provenance.
- Persistence schema 38 carries the Hot Iron summary source and Life Insurance Bust metadata. The authoritative transaction remains synchronous; presentation consumes immutable event snapshots and never settles a second award.
- Closed inventory modals no longer evaluate/render item cards, and the header inventory island is memoized by capacity plus stable slot identity/type/state. A representative full five-item checkpoint added 283 serialized bytes; summarizing 1,500 item lifecycle events took 4.39 ms in the reproducible audit.
- Final validation passed 97 Vitest files / 1,045 tests, TypeScript, production build, and the complete 258-test Playwright suite. Seeded acquisition output remained bit-for-bit identical to Phase 2. The checked-in Dice Rive asset remained 244,513 bytes with SHA-256 `B63CC32A17C421FD20F1423FF79A9B9D1C8C534361DAC74574CC2FA38AFA0A2E`.

## Phase dependencies

Phase 1 establishes state/contracts/mechanics → Phase 2 adds deterministic acquisition/capacity progression → Phase 3 exposes the complete interaction model → Phase 4 finishes settlement presentation, V2 diagnostics/economy, performance and release QA. No later phase may be pulled forward except foundations explicitly needed to prevent redesign.

## Repository validation commands

```powershell
npm run typecheck
npm test
npm run build
npm run test:browser
git diff --check
```

Focused Vitest files and Playwright specs will be listed in each phase report. Baseline observed on 2026-12-02 before Phase 1 edits: `npm test` passed 92 files / 981 tests in 8.12s; `npm run typecheck` passed; `npm run build` passed (7,187 transformed modules, 9.69s) with the existing >500 kB chunk advisory.

Phase 1 final validation on 2026-12-02: `npm test` passed 93 files / 1,009 tests in 8.34s; `npm run typecheck` passed; `npm run build` passed (7,188 transformed modules, 2.94s build step) with the same existing >500 kB chunk advisory; 50 affected-flow Playwright tests passed in 97.1s. `git diff --check` passed apart from Git's line-ending notices.

Phase 2 final validation on 2026-12-02: `npm test` passed 94 files / 1,032 tests in 7.69s; focused item/reward/persistence coverage passed 7 files / 129 tests; `npm run typecheck` passed; `npm run build` passed (7,188 transformed modules, 817ms cached Vite build step) with the existing >500 kB chunk advisory; 60 affected-flow Playwright tests passed in 171.2s. Seeded sampling observed a 29.878% item family rate against 30%, preserved non-item rarity at 49.891/35.084/15.025% against 50/35/15%, and kept item rarity near 50/32/15/3% at every discovery milestone. `git diff --check` passed apart from Git's line-ending notices.

Phase 3 final validation on 2026-12-02: `npm test` passed 95 files / 1,036 tests in 7.61s; `npm run typecheck` passed; `npm run build` passed (7,190 transformed modules, 799ms build step) with the existing >500 kB chunk advisory; 60 player-interface/acquisition/general responsive Playwright tests passed in 216.9s using one worker. Seeded acquisition sampling was rerun and remained bit-for-bit identical to Phase 2. Six representative screenshots covering 3/4/5 capacity, empty/partial/full/active state, target preview, and 320 px mobile were inspected. `git diff --check` passed apart from Git's line-ending notices.

Phase 4 final validation on 2026-12-02: `npm test` passed 97 files / 1,045 tests in 7.80s; `npm run typecheck` passed; `npm run build` passed (7,190 transformed modules, 785ms Vite step) with the existing >500 kB advisory; the complete Playwright suite passed 258/258 tests in 474.9s using two workers. Final focused Phase 4 unit/component coverage passed 9/9 tests and focused browser coverage passed 3/3 tests. Statistical sampling and the Dice Rive fingerprint were unchanged. `git diff --check` passed apart from Git's line-ending notices.

## Implementation decisions

- Extend the existing Board/action/resolver/checkpoint architecture; do not create a parallel item engine.
- Represent empty slots as `null` and held/active state on stable item instances. Slot index is not item identity.
- Use one atomic `ACTIVATE_ITEM` command with a typed target payload; UI target selection remains uncommitted until that command.
- Consume an item in the Round checkpoint at activation time. Patch only explicitly permanent item mutations into the checkpoint; temporary state continues to restore normally.
- Use `roundPlayCount` as the authoritative Life Insurance counter. It already counts one per genuine committed manual or automatic free Play and excludes score retriggers.
- Use exact integer arithmetic for Cherry Bomb (`ceil(goal × 2 / 5)`) so deep-run `bigint` Goals remain safe.
- Rewinder resets authored invocation counters and Clockwork’s authored controlled-roll counter only. The current Curtain Call implementation has no limited-use counter, so there is nothing for Rewinder to restore for that effect.
- Keep the existing internal `bust` retry checkpoint marker for Escape Rope compatibility, but distinguish the operation through the `retreat` restore reason and `ROUND_RETREATED` event. This keeps Heart loss, Life Insurance, settlement, and progression behavior separate without changing existing retry UI assumptions.
- Advance the persistence schema from 35 to 36 and Run History V2 from 30 to 31. Item lifecycle records are retained through Bust, retreat, Time Travel, and Bad Dream; Firewood's permanent Flame/Temper records are retained with them.
- Discount rounding is upward for positive fractional Gold prices because no existing applicable Dice discount convention exists.
- Phase 2 advances persistence to 37 and Run History V2 to 32 for item offers, pending replacement state, acquisition lifecycle events, and the two Inferno reward IDs. Item capacity—not repeated claim-history count—is authoritative for Bigger Backpack progression.
- Special Offer family rolls are independent per slot. Non-item slots are then generated together with the unchanged existing rarity-first selector, preserving its relative weights, uniqueness, and at-most-one-Rare rule.
- Stockpile generates its entire type list before assigning any stable IDs or slots. Repeatable Inferno reward eligibility is dynamic: Stockpile requires an empty slot and Bigger Backpack requires capacity below five.
- Phase 3 derives modal availability and legal targets from the authoritative item validator. The header renders the current playback Board, activation submits only against idle canonical state, and accepted commands alone close the modal.
- Centralize all 16 item vectors in one Tabler mapping. Direct slots are retained above 700 px; narrower headers use the specification's compact inventory affordance. Million-scale currency values abbreviate visually only on narrow widths while exact accessible values remain unchanged.
- Keep the four target selections local and uncommitted through preview/cancellation. Reuse collectible Die presentation directly and the existing Hand/Flame registries and visual conventions without embedding a second playable Scorecard or creating a parallel Flame component.
- Phase 3 requires no persistence or Run History schema change. Little Inferno's canonical play preview and Scorecard annotation now expose the factor already applied by Phase 1 resolution.
- Phase 4 advances persistence to 38 and Run History V2 to 33. Item aggregates are derived from authoritative V2 events and the established timeline classifier; they do not introduce a second reporting ledger. Actual wallet changes and avoided costs remain separate.
- Round-end Hot Iron uses the existing static Round Summary currency reconciliation, matching ordinary payout/Overkill presentation. Life Insurance and immediate Bonfire rewards use the ordinary event-driven currency-transfer controller. Valid fractional Rive View Model values now accept normal float32 round-trip precision without changing the asset.

## Unresolved questions and known limitations

- Five complete item cards require vertical modal scrolling at 320 px; no description or action is removed, collapsed, or truncated.
- Holding duration is measured as experienced Round attempts begun while an item is held. It is not wall-clock time and intentionally avoids a speculative effectiveness score.
- The existing production chunk remains above 500 kB. Phase 4 adds no new build warning; broader code splitting is outside the Consumables scope.

## Remaining work

All four approved phases are complete. Stop. Do not begin unrelated features, a new phase, or item rebalancing without explicit approval.
