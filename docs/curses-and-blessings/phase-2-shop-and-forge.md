# Curses & Blessings — Phase 2: Shop, Forge, and Die Management

## 1. Executive summary

Phase 2 integrates Cursed dice into Shop, Forge, Collection, and die-detail management without changing canonical game transactions. Cursed dice now have an explicit Roster lock, signed value presentation, SELL/REMOVE actions, paid-removal confirmation and affordability feedback, authoritative Forge placement, Hollow discount details, specialized rank-pool previews, and complete restrictions in their descriptions.

Phase 3 was not started. The Rive export and Phase 4 binding work were not changed.

## 2. Pre-implementation audit

The authoritative engine already rejected moving a Cursed die into Storage, allowed Roster-to-Roster reorder, calculated signed die values, charged Gold for a negative-value removal, and placed a Cursed Forge result in the Roster. The existing UI did not expose those rules clearly: every disposal was called SELL, negative values looked like negative proceeds, unaffordable removal had no useful explanation, and invalid Storage movement was rejected only after submission. Cursed dice had no persistent lock treatment.

Forge presentation independently reconstructed a result instead of consuming the authoritative preview result. It showed the final discounted price, but not Hollow's original cost, percentage, minimum, or shortage. Result placement, Cursed composition, rank pools, and valuation components were also absent. Magic and Lightning already used authoritative distinct outcomes through rank 9, and Brittle's live status already came from round state. Shop acquisition already required an empty Roster slot and did not silently displace an equipped die.

## 3. Implemented interface changes

- Added a reusable lock badge with an accessible reason.
- Added signed disposal labels and a shared valuation breakdown.
- Added permanent and effective rank-pool presentation for ranks 1–9.
- Added a Forge result-details modal so detailed information does not disturb collection or drag/drop geometry.
- Added explicit disabled-action reasons for invalid Roster/Storage moves and Jealous Play requirements.
- Kept cards, drag targets, buttons, and keyboard controls intact.

## 4. Roster and Storage rules

Movement eligibility is derived by calling the engine's existing `validateAction` path. A Cursed die can be reordered inside the Roster, but cannot be moved or swapped into Storage. Invalid targets are visibly marked, do not accept a drop, and do not optimistically mutate the collection. The lock reason is `Cursed Dice cannot be moved into Storage.`

## 5. SELL and REMOVE behavior

Positive-value dice use **SELL** and show the Gold proceeds. Zero- and negative-value dice use **REMOVE**. Zero-value removal is free; negative-value removal shows its positive Gold cost. The final equipped Roster die remains protected by the existing rule.

Paid removal uses a dedicated confirmation that shows available Gold, resulting Gold, shortage, valuation components, and the permanent-loss warning. An unaffordable removal is disabled before submission. The action still commits through the authoritative `SELL_DIE` transaction exactly once.

## 6. Valuation presentation

The shared breakdown separates other positive contributions, accumulated Vintage value, every Cursed Effect's liability, and the final signed value. It does not duplicate the engine's arithmetic. A positive final value is described as a sell value; zero or negative is described as a removal value.

## 7. Forge selection, preview, and placement

`previewForge` now returns the canonical result die together with effects, normal cost, Hollow level, actual cost, and required placement. The React layer renders that result instead of rebuilding it. Cursed ingredients can be selected from their legal locations; invalid destination actions still go through engine validation. A Cursed result is labeled as remaining in the Roster, while a non-Cursed result follows the existing requested placement rules. Over-cap and otherwise invalid Forge combinations remain rejected authoritatively.

## 8. Hollow discount presentation

The Forge details view shows the undiscounted cost, combined Hollow level, readable percentage discount, actual cost, minimum cost, and affordability shortage. The confirm control continues to charge only the engine-computed actual cost.

## 9. Rank-pool preview

Rank displays use `baseAvailableRanks` and `availableRanks`, not UI-side formulas. They support ranks 1–9, show permanent and current effective outcomes when different, and call out a one-outcome pool while noting that forced outcomes can still apply. Existing Magic and Lightning selectors continue to consume `distinctDieOutcomes`.

## 10. Descriptions

Combined Cursed descriptions end exactly once with: `This die cannot be removed from the Roster.` Jealous now explains its compulsory participation rule and the automatic single-die free-play exemption. Pandora's description explains that Diminished retains the highest available ranks. Help, Shop, Forge, and live detail surfaces share the complete description path.

## 11. Currency animation

Paid removal participates in the existing delayed Gold-spend system. The removal confirmation is the destination, `diceRemoval` is an explicit spend source, the visual fill completes before the committed result becomes visible, and cancellation/navigation uses the existing reconciliation behavior. Free removal and positive-value sales do not emit a fake spend animation.

## 12. Responsive and accessibility work

Desktop and narrow mobile layouts preserve the existing collection grid and Forge controls. Compact lock labels fit collection tiles, management modals scroll within the viewport, and result details no longer shift drag targets. Disabled controls carry readable reasons, lock badges have accessible labels and titles, and modal actions remain keyboard-operable.

## 13. Browser captures

- [Desktop Forge](screenshots/phase-2-forge-desktop.png)
- [Mobile Forge](screenshots/phase-2-forge-mobile.png)
- [Desktop specialized-rank details](screenshots/phase-2-rank-details-desktop.png)
- [Mobile specialized-rank details](screenshots/phase-2-rank-details-mobile.png)

## 14. Phase 2 files

Primary implementation files:

- `src/game/dieManagement.ts`
- `src/game/forge.ts`
- `src/game/engine.ts`
- `src/game/effectDescriptions.ts`
- `src/game/glossary.ts`
- `src/game/specialDiePresentation.ts`
- `src/components/DieManagementPresentation.tsx`
- `src/components/ShopScreen.tsx`
- `src/components/FaceDetailsModal.tsx`
- `src/components/CurrencyTransfers.tsx`
- `src/components/HelpModal.tsx`
- `src/components/RoundScreen.tsx`
- `src/styles.css`
- `src/game/cursesPhase2Fixtures.ts`
- `src/game/dieManagement.test.ts`
- `src/components/ShopPresentation.test.tsx`
- `tests/cursesPhase2.spec.ts`

## 15. Verification results

- Focused Phase 2 Playwright suite: **6/6 passed**.
- Full Vitest suite: **943/943 passed across 89 files**.
- TypeScript (`npm run typecheck`): **passed**.
- Production build (`npm run build`): **passed**. Vite reported only the existing large-chunk advisory.
- Currency-transfer and Phase 2 Playwright group: **20/20 passed**; the completed-fill race also passed **3/3 repeated runs**.
- Full Playwright suite: **216/216 passed** on the final run. Earlier audit runs exposed two details regressions and a too-short completed-fill visibility window; those were corrected before this clean result.

## 16. Performance notes

The work adds no animation-frame loops and no new engine transaction copies. Rank and valuation presentation are inexpensive derived reads. Forge construction is reduced to one canonical preview result instead of an engine preview plus a separate React reconstruction. Existing resolver optimizations and RNG paths are unchanged.

## 17. Phase 1 corrections encountered

No Phase 1 gameplay transaction required redesign. The follow-up clarified Jealous copy and exposed its validation reason in the Round UI. Whole-die boss mutation details were made resilient to specialized-rank restoration remapping while remaining scoped to the affected die. Free-play sequencing, RNG determinism, and save behavior were left intact.

## 18. Design decisions

- Engine validation remains the source of truth for movement and disposal.
- Signed values are translated into player-facing SELL versus REMOVE language at the presentation boundary.
- Detailed Forge information lives in a modal to keep the compact equation and drag/drop targets stable.
- Development states are exported as fixture builders rather than exposed through production UI.
- Rank pools and Forge results are displayed from canonical helpers/objects rather than recreated in React.

## 19. Remaining issues and blockers

There is no known Phase 2 implementation blocker. The `.riv` file was intentionally not modified. Cursed-specific Rive presentation and later Curses & Blessings phases remain outside this phase.

## 20. Recommendations for Phase 3

Begin Phase 3 from the authoritative signed-value, movement-validation, and canonical Forge-preview interfaces added here. Reuse the fixture catalog for cross-phase interaction coverage, retain exact-once currency transactions, and avoid adding UI-owned rank or curse formulas. Phase 3 should be planned and reviewed separately before implementation.
