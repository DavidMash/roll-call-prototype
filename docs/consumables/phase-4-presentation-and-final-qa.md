# Consumables Update — Phase 4 presentation, diagnostics, and final QA

## Outcome

Phase 4 is complete. Item-generated rewards now use the established Score, Gold, Temper, Round Summary, and Bust presentation paths; Run History V2 provides authoritative individual item events and useful experienced/canonical aggregates; restoration, interruption, performance, accessibility, responsive, probability, and full-regression audits are complete.

No item probability, rarity, price, reward, effect value, discovery gate, or unrelated gameplay system was rebalanced. No custom art, emoji item icon, or Rive asset was added or changed.

## Completed functionality

### Reward presentation and settlement

- Hot Iron now contributes to attempt-local `roundTemper.hotIron`, settles once through the existing Temper ledger, and appears as `Hot Iron` or a consolidated `Hot Iron ×N` Round Summary row. It remains independent of Overkill and its cap.
- Life Insurance records payout and eligible committed Hand count on the restored Bust summary. The Bust screen shows a named Gold row even though the attempt failed. The wallet award still occurs only after checkpoint restoration.
- Firewood continues to emit the ordinary `BONFIRE_CREATED` and `TEMPER_CHANGED` sequence. The immediate Bonfire reward is presented by the existing Temper transfer path and is never re-awarded by a later summary.
- Cherry Bomb's authoritative `SCORE_ADDED` event now presents `CHERRY BOMB · +… SCORE` in the existing Score resolution surface. It creates no Hand accumulator or synthetic play.
- `lifeInsurance` and `hotIron` are included in the currency controller's authoritative source catalogs. Round-end Hot Iron follows the existing static Round Summary reconciliation used by ordinary payout and deferred Round Temper; Life Insurance and immediate Firewood rewards use the event-driven transfer controller.
- Item acquisition, activation, continuing-item resolution/expiration, Bigger Backpack, Growth Hormone, Clone Machine, Firewood, Battery Pack, and Andre's Hammer receive concise feedback in the existing resolution surface. The centralized item vector mapping is reused.
- Immediate items suppress their redundant second resolved beat. Continuing items retain a visible resolution/expiration beat, and their immutable playback Board shows the active slot disappearing at the authoritative boundary.

### Run History V2 and economy reporting

Run History V2 advances from schema 32 to 33. Persistence advances from schema 37 to 38 under the repository's current-schema-only policy.

`item_lifecycle` now records explicit rarity plus acquisition source, slot, discarded identity, target, application, transition, and item-specific numeric details. `item_inventory_changed` records capacity upgrades. Discount Card purchase applications record ordinary price, paid price, and actual avoided Gold; free purchases do not claim Discount Card savings.

The exported summary contains experienced and canonical item aggregates for:

- offers by item and rarity;
- acquisition counts by item and source;
- activation, resolution, and expiration counts per item;
- replacements with acquired and discarded stable identities;
- items remaining, slot, state, rarity, and final capacity;
- holding duration in experienced Round attempts begun while held;
- successful and unsuccessful conditional outcomes;
- actual Life Insurance Gold, Hot Iron Temper, and Firewood Bonfire Temper;
- actual Discount Card Gold savings and Andre's Hammer Temper savings, separate from wallet income;
- Cherry Bomb direct Score;
- Growth Hormone Effect levels gained;
- Clone Machine Dice created;
- capacity upgrades, Inferno Lure factors, and Hexer Lure simulated Rounds;
- retained and rolled-back item-related events.

The aggregate is derived from the existing V2 events and `classifyRunHistoryV2Timelines`. No competing ledger or speculative effectiveness score was introduced. Economy reconciliation continues to classify actual earned/spent resources, deferred settlement, rolled-back activity, and retained permanent events separately. A free Forge is not Temper earned, Firewood is not Gold spent, and avoided costs are not wallet income.

## Restoration and interruption audit

| Requirement | Finding |
|---|---|
| Irreversible consumption | Activation consumes the checkpoint copy before effects; repeated/stale activation remains invalid. |
| Permanent item resources | Life Insurance, Firewood/Bonfire, Growth Hormone, Clone Machine, Hammer savings, and capacity changes remain authoritative through applicable restores. |
| Firewood across repeated Busts | Stoke, Bonfire stage, +10 Temper, consumption, and retained V2 provenance survive without a second award. |
| Life Insurance exactly once | Policy lifecycle is retained; Gold is added after restoration; save/reload and retry preserve one transaction. Escape Rope expires the policy without payout. |
| Hot Iron exactly once | Stacked lifecycle records produce one Temper transaction and one consolidated summary amount. Summary refresh/continuation does not resettle it. |
| Andre's Hammer | Invalid/cancelled Forge retains it. One successful legal Forge resolves it and records actual avoided Temper. |
| Discount Card | It expires on Shop exit, cannot be restored as active, and only records savings for a paid discounted purchase. |
| Item Stockpile | Full generation remains synchronous and deterministic before mutation; refresh preserves the committed identities. |
| Bigger Backpack | Capacity event, slots, checkpoint patch, save/load, and 3→4→5 cap behavior remain permanent. |
| Clone Machine | Existing legal-placement validation prevents capacity overflow and Cursed displacement. |
| Active items | Active instances remain non-replaceable and non-reactivatable; resolution/expiry removes exactly one stable identity. |
| Bust / retreat / Bad Dream / Time Travel | Existing V2 restore ranges classify retained item lifecycle/inventory events and rolled-back offer impressions without changing canonical build accounting. |
| Presentation interruption | Authoritative state commits before playback. Refresh during Score/currency/summary presentation restores committed state and cannot replay settlement. |

The focused Phase 1/2 suites continue to cover wrong environments, no-op rejection, target cancellation, full/all-active inventories, Stockpile atomicity, repeated restoration, Escape Rope, Bad Dream, Inferno/Hexer deferral, Forge failure, active replacement protection, and Clone capacity. Phase 4 adds explicit refresh-after-settlement coverage for Life Insurance and Hot Iron.

## Performance and accessibility findings

- The inventory header island is memoized by capacity and stable slot identity/type/state, avoiding rerenders for unrelated playback snapshots.
- Closed modals no longer render item cards or run availability/target enumeration. Mantine still owns focus trap, Escape dismissal, and focus restoration while open.
- Eligibility remains centralized and is evaluated only during an open inventory interaction. No timer, polling loop, Board clone, or additional global subscription was added.
- A reproducible `scripts/audit-item-performance.ts` run measured a 5,482-byte baseline rollback checkpoint and 5,765 bytes with five occupied slots: +283 bytes.
- The same audit summarized 1,500 item lifecycle events (1,505 total V2 events) in 4.39 ms and counted 500 activations on the validation machine.
- The complete browser suite covers normal, fast, instant, reduced-motion, very large exact Score, narrow responsive layouts, keyboard interaction, focus management, and persisted refresh paths.
- At 320 px the inventory modal may scroll vertically, as allowed. Phase 3 captures still validate five slots, large currencies, maximum Hearts, accessible names, and no horizontal document overflow.
- Production output is 1,692.09 kB JavaScript / 488.83 kB gzip and 364.99 kB CSS / 60.44 kB gzip. The pre-existing >500 kB chunk advisory remains the only build warning.

The full QA run also exposed an existing Rive binding defect: fractional number properties round through WebAssembly float storage, but the wrapper required bit-exact JavaScript equality. The binding now accepts a tight finite float32 tolerance, restoring authored foil-strength presentation without changing the asset. The stale browser fingerprint assertion was updated to the tracked asset, and the test database clear helper now creates its stores when first opened.

## Screenshots inspected

- [Stacked Hot Iron Round Summary](screenshots/phase-4/hot-iron-round-summary-desktop.png) — one `Hot Iron ×2` row, +50 Temper total, and reconciled header counter.
- [Life Insurance Bust, desktop](screenshots/phase-4/life-insurance-bust-desktop.png) — failed-attempt context, Heart loss, named +90 Gold, and nine-Hand explanation.
- [Life Insurance Bust, 320 px](screenshots/phase-4/life-insurance-bust-mobile-320.png) — compact inventory/header hierarchy, readable payout, and no horizontal overflow.

The Phase 3 empty/partial/full/active, 3/4/5 capacity, target picker, stressed header, and 320 px modal captures remain representative and unchanged.

## Validation results

Commands executed on 2026-12-02:

```powershell
npm test
npm run typecheck
npm run build
npx playwright test
npx playwright test tests/itemPresentation.spec.ts --workers=1
npx vite-node scripts/sample-item-distributions.ts
npx vite-node scripts/audit-item-performance.ts
git diff --check
```

Final results:

- Full Vitest: 97 files / 1,045 tests passed. The earlier pre-Rive-tolerance full run passed 97 / 1,043; the final count includes the Rive float32 regression and explicit zero-payout policy coverage.
- TypeScript: passed.
- Production build: passed; 7,190 modules transformed in 785 ms on the final build, with only the existing chunk advisory.
- Complete Playwright: 258 / 258 tests passed in 474.9 seconds using two workers.
- Focused Phase 4 Playwright: 3 / 3 passed in 7.0 seconds on the final rerun.
- Focused Phase 4 unit/component coverage: 9 / 9 tests across reward presentation, item diagnostics, zero-payout policy reporting, and Rive float32 handling.
- Git diff validation: no whitespace errors; only the repository's Windows line-ending notices.

The first complete Playwright diagnostic run passed 255 / 258. Two failures were stale Dice Tester assumptions against the already-tracked asset, and one was a first-open IndexedDB race. After correcting the fingerprint, float32 acceptance, and store initialization, the complete rerun passed 258 / 258.

### Probability audit

The Phase 2 sampling script remains bit-for-bit unchanged after Phase 4:

| Distribution | Intended | Observed |
|---|---:|---:|
| Item Special Offer family | 30.000% | 29.878% |
| Existing non-item Common / Uncommon / Rare | 50 / 35 / 15% | 49.891 / 35.084 / 15.025% |
| Run-start item rarity | 50 / 32 / 15 / 3% | 50.028 / 31.940 / 15.030 / 3.002% |
| Chapter 1 item rarity | 50 / 32 / 15 / 3% | 50.082 / 31.874 / 15.064 / 2.980% |
| Inferno item rarity | 50 / 32 / 15 / 3% | 50.296 / 31.936 / 14.728 / 3.040% |
| Curse item rarity | 50 / 32 / 15 / 3% | 50.070 / 31.900 / 15.046 / 2.984% |

Locked items remained at zero before discovery. No acquisition RNG or balance change occurred.

### Asset audit

`src/assets/roll_call_dice.riv` is unchanged in Git, is 244,513 bytes, and has SHA-256 `B63CC32A17C421FD20F1423FF79A9B9D1C8C534361DAC74574CC2FA38AFA0A2E`. The production copy has the same hash.

## Files changed for Phase 4

- Presentation: `src/components/RoundSummaryScreen.tsx`, `src/components/BustScreen.tsx`, `src/components/ScoreResolution.tsx`, `src/components/CurrencyTransfers.tsx`, `src/components/ItemInventory.tsx`, `src/game/playback.ts`.
- Authoritative settlement/history: `src/game/effects.ts`, `src/game/engine.ts`, `src/game/types.ts`, `src/game/persistence.ts`, `src/game/runHistoryV2.ts`, `src/game/runHistoryV2Renderer.ts`, `src/game/runHistoryV2Summary.ts`, `src/game/runHistoryV2Export.ts`.
- Existing presentation robustness: `src/RiveDice.tsx`.
- Unit/component tests: `src/game/itemPhase4.test.ts`, `src/components/ItemRewardPresentation.test.tsx`, `src/game/RiveDice.test.ts`, `src/game/temperForge.test.ts`.
- Browser/QA tests: `tests/itemPresentation.spec.ts`, `tests/diceAnimationTester.spec.ts`, `tests/uiHelpers.ts`.
- Reproducible QA: `scripts/audit-item-performance.ts`.
- Documentation/captures: this report, `release-summary.md`, the persistent plan, and `screenshots/phase-4/`.

## Deviations, limitations, and unresolved issues

- No authored Phase 4 gameplay or reporting requirement was omitted.
- Reward feedback intentionally remains concise. Round-end Hot Iron uses the established static summary settlement rather than a new particle choreography. This matches the existing payout/Overkill architecture and avoids duplicate stages.
- Holding duration means experienced Round attempts begun while held. It is not wall-clock time and does not attempt counterfactual effectiveness attribution.
- The existing production chunk advisory remains. Code splitting is broader than this update and was not introduced as unrelated work.
- Five complete item cards still require allowed vertical scrolling at 320 px.
- No release-blocking correctness, accessibility, restoration, reconciliation, or item-specific issue remains known.

## Recommended manual playtesting

1. Acquire Emergency Pack after several held Rounds, spend its rerolls, refresh during playback, and verify irreversible consumption.
2. Upgrade a multi-Effect/Cursed Die with Growth Hormone, clone it into both legal destination types, and Forge with Andre's Hammer after first cancelling an invalid Forge.
3. Activate Life Insurance, commit 1, 9, and 12 Hands in separate attempts, Bust, and compare 10/90/100 Gold; repeat with Escape Rope and verify zero payout.
4. Stack Hot Iron, clear with a manual Hand and a genuine free play, then refresh on the Summary; verify one consolidated row and no balance change after Continue.
5. Complete an Ember with Firewood, refresh during the Bonfire/Temper beat, Bust repeatedly, and verify stage, +10 Temper, consumption, and history once.
6. Exercise multiple Inferno/Hexer Lures around cooldown/deferral boundaries and inspect the exported developer history.
7. Reach five slots with Bigger Backpack, claim Stockpile with multiple holes, replace a held duplicate, and confirm active items remain protected.
8. Repeat key actions at normal, fast, instant, and reduced-motion settings on desktop and 320 px mobile.

## Release-readiness assessment

The Consumables Update is release-ready. All four approved phases are implemented; authoritative settlement, canonical economy reconciliation, history export, restoration, accessibility, responsiveness, probabilities, performance safeguards, production build, and full browser regression suite pass. Stop after Phase 4; do not begin unrelated features or item rebalancing without approval.
