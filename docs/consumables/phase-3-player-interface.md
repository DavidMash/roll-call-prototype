# Consumables Update — Phase 3 player-facing interface

## Outcome

Phase 3 is complete. The full item system is now accessible from the shared header during Rounds and Shop visits. Desktop and tablet layouts show all three, four, or five fixed slots between Hearts and the menu; narrow layouts use a compact backpack control that still reports occupancy and active state. One accessible modal presents every held/active item, its centralized vector icon, rarity, complete canonical description, authoritative availability, and either Use or active context.

All 16 items were exercised through the actual browser interface. The 12 non-targeted items submit immediately with no confirmation. Little Inferno, Growth Hormone, Clone Machine, and Firewood alone open target selection, outcome preview, and confirmation. Back, close, Escape, invalid choices, and failed/stale submission do not consume an item. No sell, voluntary discard, item upgrade, or active-item replacement action was added.

Phase 4 presentation, complete history/economy export work, and final reward-summary rows remain intentionally untouched.

## Interface architecture

### Shared header

- `TopHud` retains the existing title → stage/currency/Hearts hierarchy, followed by the item island and menu.
- At widths above 700 px, one 32 px button is rendered for every authoritative slot. Empty slots are dashed outlines; held slots use existing rarity colors; active slots retain their position and add an orange halo/status dot.
- At 700 px and below, the slots become one accessible backpack control with occupied/capacity text and miniature slot-state indicators. At 430 px and below, large currency values use compact visual notation while their full value remains in the stat's accessible name. Hearts use a compact current/maximum form.
- Every individual slot, including empty slots, opens the same modal. An occupied slot focuses its corresponding item card.
- The active halo has a restrained pulse in ordinary motion mode and a static halo under `prefers-reduced-motion: reduce`.

### Central icon mapping

`src/components/ItemIcon.tsx` owns the one hardcoded mapping from all 16 `ItemType` values to installed Tabler vector components. Gameplay and persistence do not depend on presentation assets. Item Special Offers and replacement choices now reuse the same mapping. No emoji, custom illustration, or Rive work was introduced for items, and the bundled Dice Rive file remains unchanged.

### Modal and authoritative availability

- The modal renders directly from the playback Board so item disappearance/active state stays synchronized with presented gameplay.
- Activation is enabled only against the canonical `GameState`, after persistence/resolution/playback is idle.
- `itemActivationAvailability` in `src/game/items.ts` enumerates legal targets using `itemActivationError`, the same validator used by the engine. React does not duplicate environment, effect-cap, no-op, clone-placement, capacity, or Flame-stage rules.
- During authoritative resolution or animation, the modal remains inspectable but Use controls explain that the player must wait. App-level modal state also blocks Round keyboard shortcuts and Dice Dock actions behind the focus-trapped dialog.
- `App.submit` now reports transaction success to the modal. The dialog closes only after the synchronous authoritative command is accepted; a rejected/stale command remains visible with an inline failure message.

### Target selection and previews

| Item | Reused presentation | Preview |
|---|---|---|
| Little Inferno | Central Hand definitions, levels, multipliers, and scorecard visual language | Selected Hand and independent ×5 XMULT |
| Growth Hormone | Existing `CollectibleDieVisual` and `DieEffectsLabel` | Every Effect level before/after; capped/Normal targets are disabled with reasons |
| Clone Machine | Existing collectible Die presentation | Permanent-property copy statement and exact Roster/Storage destination |
| Firewood | Existing Flame definitions, Stoke progress, Bonfire convention, and Temper currency component | Current → capped Stoke and Bonfire/+10 Temper result |

The full live Scorecard was not embedded in the modal because it carries play/availability behavior unrelated to target selection. The compact Hand picker reuses the authoritative Hand data and established scorecard vocabulary instead. This avoids a second interactive Scorecard while meeting the same presentation goal.

Little Inferno now also appears as an item annotation on its selected Scorecard Hand. `canonicalPlayPreview` includes its already-authoritative factor, so the existing scoring equation shows the same XMULT that resolution applies. This is a presentation correction only; Phase 1 scoring behavior is unchanged.

## Active context

Active items replace Use with contextual status:

- Little Inferno: Hand and factor.
- Life Insurance: current Bust payout, capped at 100 Gold.
- Hot Iron: waiting for the next played Hand and the 25 Temper condition.
- Discount Card: current-Shop 50% Dice discount.
- Andre's Hammer: next successful Forge is free.
- Inferno Lure: current evaluation factor.
- Hexer Lure: five simulated Rounds after a win, with no hidden probability exposed.

Active status persists across refresh and disappears at the existing authoritative resolution/expiry boundary. Phase 4 remains responsible for named settlement rows and final diagnostic presentation.

## Acquisition refinement

Item Special Offer cards, the offered-item replacement panel, and owned replacement candidates now show the same item vectors as the header/modal. Existing transaction behavior is unchanged: an empty slot grants directly; a full inventory requires explicit held-item replacement; active items remain disabled/protected; cancellation is lossless; no compensation or voluntary disposal exists.

## Responsive and accessibility validation

Browser coverage exercised widths 320, 375, 430, 768, and 1440 px with five item slots, five Hearts, 987,654,321 Gold, and 123,456,789 Temper.

- 320/375/430 px: compact inventory, compact large-currency visuals, current/maximum Hearts, and menu remain separately operable with no horizontal document overflow. The inventory dialog scrolls vertically when five complete cards exceed the viewport.
- 768/1440 px: all five direct slots remain visible and do not displace the menu or clip the stat group.
- Slot buttons and target cards have descriptive accessible names containing slot, item, rarity/state, target identity, and unavailability where applicable.
- Mantine's modal supplies focus trap, Escape dismissal, and return focus. Opening an occupied slot uses `data-autofocus` to focus its item card; tested Tab navigation remains inside the dialog and close returns focus to the invoking slot.
- Reduced-motion emulation removes the pulse while retaining the active border and halo.
- Full canonical descriptions remain visible and every one ends with `Single use.`

## Inspected screenshots

- [Three empty slots, desktop](screenshots/phase-3/inventory-empty-3-desktop.png): outlined empty state is distinct and menu/stat hierarchy remains intact.
- [Partial active four-slot header, desktop](screenshots/phase-3/inventory-partial-active-4-desktop.png): held, active, and empty states are simultaneously legible.
- [Full active five-slot header, desktop](screenshots/phase-3/inventory-full-active-5-desktop.png): five icons, rarity treatment, active halo, and menu fit with large currencies/five Hearts.
- [Active inventory modal, desktop](screenshots/phase-3/inventory-active-modal-desktop.png): complete descriptions, explicit no-op reason, active policy context, and absence of disposal controls.
- [Growth Hormone target preview](screenshots/phase-3/growth-hormone-target-preview-desktop.png): existing Die visuals, enabled/disabled targets, Effect delta, cancel path, and explicit confirmation.
- [Full five-slot inventory at 320 px](screenshots/phase-3/inventory-full-5-mobile-320.png): compact large currencies, 5/5 Hearts, 5/5 items, menu separation, and readable vertically scrolling cards.

The captures were visually inspected after browser assertions. The initial 320 px implementation exposed an overlap between the compact inventory and menu; explicit grid columns fixed it. Large raw currency strings then crowded the maximum-Heart state, so only million-scale values use compact visual notation on narrow screens while full values remain available to assistive technology and desktop layouts.

## Validation results

Final validation on 2026-12-02:

- `npm test`: 95 files / 1,036 tests passed in 7.61s.
- Focused item/interface component run: 3 files / 33 tests passed before the final full-suite run; the full suite includes the same coverage.
- `npm run typecheck`: passed.
- `npm run build`: passed; 7,190 modules transformed in 799ms. Production output: 1,682.83 kB JavaScript / 486.12 kB gzip, 364.99 kB CSS / 60.44 kB gzip, and the unchanged 244.51 kB Dice Rive asset. The existing >500 kB chunk advisory remains the only build warning.
- Phase 3/acquisition/general responsive Playwright matrix: 60 tests passed in 216.9s using one worker. This includes the complete general browser regression spec alongside item acquisition and the new inventory interface spec.
- `git diff --check`: passed apart from Git's line-ending notices.

The reproducible Phase 2 statistical audit was rerun after interface integration. Results are bit-for-bit unchanged: item family 29.878% observed versus 30%; non-item rarity 49.891/35.084/15.025% versus 50/35/15%; milestone item rarity distributions remain near 50/32/15/3%, with every undiscovered item at zero before its gate. The interface introduced no RNG or balance changes.

## Phase 1 and Phase 2 regression status

- Full unit coverage retains every Phase 1 mechanic, restoration, checkpoint, Shop/Forge, Inferno, Hexer, Firewood, persistence, and lifecycle test.
- Every item was successfully activated from the player-facing modal under a valid fixture. Invalid environment/no-op/capacity targets remained held.
- Immediate double-click dispatched one Emergency Pack effect (+5 rerolls once).
- Target Back/cancel left all four targeted items untouched; confirmation consumed/activated exactly once.
- Active Discount Card survived reload, remained contextual in the modal, and expired through actual Shop → Round navigation.
- Cherry Bomb playback disabled a second held item until authoritative playback finished.
- Existing Special Offer acquisition, full replacement, active-item protection, Stockpile, and Bigger Backpack browser tests remain green.

## Deviations, decisions, and remaining concerns

- No authored Phase 3 requirement was omitted or materially changed.
- The allowed compact inventory affordance begins at 700 px instead of forcing five 44 px touch targets into small headers. It preserves direct modal access and ownership/active counts; individual slot selection resumes above that breakpoint.
- Mobile five-item inventories require vertical modal scrolling. Complete descriptions and actions remain present; no copy is truncated or collapsed.
- The Hand picker uses a compact, read-only derivative rather than mounting the full playable `HandScorecard`; Die presentation is directly reused, and Flame presentation uses the same registry/progress/currency conventions because no standalone selectable Flame-card component exists.
- Million-scale currency values are visually abbreviated only at narrow widths. Full exact values remain in DOM/accessibility labels and all ordinary values retain the existing rendering, preserving established tests and semantics.
- Bundle growth from Phase 2 is approximately +19.32 kB JavaScript / +5.33 kB gzip, principally the modal, target pickers, and installed icon imports. The application remains under the prior gzip threshold behavior and introduces no new warning, subscription, timer, or animation loop.
- No schema or Run History version change was required. Final item settlement rows and comprehensive item export/economy reconciliation remain Phase 4 work.

## Files changed for Phase 3

- Shared interface: `src/components/ItemInventory.tsx`, `src/components/ItemIcon.tsx`, `src/components/TopHud.tsx`, `src/App.tsx`, `src/styles.css`.
- Context/refinement: `src/components/SpecialOfferScreen.tsx`, `src/components/HandList.tsx`, `src/game/scorecardAnnotations.ts`, `src/game/playPreview.ts`.
- Authoritative availability: `src/game/items.ts`.
- Unit/component coverage: `src/components/ItemInventory.test.tsx`, `src/game/items.test.ts`, `src/components/FlamePlaybackPresentation.test.tsx`.
- Browser coverage: `tests/itemInventory.spec.ts`, updated `tests/itemAcquisition.spec.ts`.
- Documentation/captures: this report, the persistent implementation plan, and `docs/consumables/screenshots/phase-3/`.

## Handoff

Phase 3 is complete. Stop here. Do not begin Phase 4 until explicitly approved. Phase 4 should add final settlement presentation, complete Run History V2/economy reconciliation, and the release QA matrix without redesigning the now-complete acquisition or activation interface.
