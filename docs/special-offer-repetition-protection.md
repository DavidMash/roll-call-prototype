# Special Offer repetition protection

## Outcome

The focused follow-up is complete. Successfully accepted Special Offers are excluded from the next three experienced Special Offer screens, while presented-but-unselected identities are excluded from the next screen. The feature is invisible to the player and does not change item mechanics, discovery, ownership, Stockpile, Inferno, Flame, Dice Shop, or Hexer reward generation.

Run History V2 is now schema 34 and active-run persistence is schema 39. The repository continues its current-schema-only save policy.

## Implemented behavior

- The cooldown constants are centralized as `acceptedScreens: 3` and `unselectedScreens: 1`.
- Cooldowns advance only when a new Special Offer screen is authoritatively generated. Gameplay Rounds, Chapters, Shop navigation, time, reloads, and replacement cancellation do not advance them.
- Acceptance is recorded only after the ordinary reward or item acquisition/replacement commits successfully.
- Skipping leaves all presented identities unselected, so all three are restricted on the following screen.
- The accepted identity receives the stronger three-screen rule and is not also tracked as unselected.
- Focus variants use one `ordinary:focus` identity. Items use independent `item:<itemType>` identities. Ordinary and item namespaces cannot collide.
- Duplicate identities remain prohibited within one screen.
- Information panels, previews, invalid actions, and cancelled item replacement do not mutate repetition history.

## State and persistence architecture

`specialOfferRepetition` is compact experienced-run state containing:

- a monotonic experienced screen ordinal;
- the last presented set of at most three identities;
- the latest acceptance for each identity while its three-screen restriction can still apply.

Expired acceptances are pruned as screens advance. Normal gameplay can therefore retain at most three recent acceptance entries and one three-identity presentation set; the structure does not grow with run length.

The tracker deliberately lives in `GameStateBase` outside `Board`. Saves include it, while Round rollback snapshots do not. Consequently Bust, Escape Rope retreat, Time Travel, and Bad Dream can restore or relocate canonical Board state without rewinding experienced offer progression. The current `SpecialOfferSelection` freezes its experienced ordinal with its offers, so reload and replacement cancellation return to the same screen without a second presentation event or ordinal increment.

## Generation and fallback integration

Generation still rolls the independent 30% item family decision for each slot before candidate selection. Fundamental ordinary eligibility, item discovery, item-acquisition legality, and within-screen uniqueness are calculated first. Repetition filtering is then applied to those legitimate pools before the existing rarity-first selectors run.

If a candidate pool cannot fill its requested family slots, the deterministic plan:

1. removes all one-screen unselected restrictions;
2. removes accepted restrictions one at a time by oldest acceptance ordinal, with canonical identity as the stable tie-breaker;
3. allows the existing item-family and rarity fallback paths to operate if the legitimate pool itself still cannot satisfy the request.

The relaxation planner never adds an offer that was absent from the fundamental eligible pool. In particular, it cannot reveal undiscovered items or make Fire Keeper legal without an Ember. The generator throws rather than duplicate an identity if no legitimate duplicate-free screen can be formed.

Each V2 Special Offer presentation records the screen ordinal, canonical identities, active accepted/unselected exclusions, exact relaxations, and family/rarity fallback counts. This is developer/export data only.

## Run History V2 diagnostics

The existing `shop_offers_presented` event now carries canonical identities and repetition diagnostics. The existing `special_offer_selected` transaction now records the accepted identity and experienced screen ordinal for ordinary and item offers. Item acquisition still has its existing authoritative lifecycle event; no parallel item ledger was added.

Exported experienced and canonical aggregates include:

- screens and presentations by canonical identity;
- acceptance frequency by identity;
- ordinary/item offer counts and rarity distributions;
- consecutive-screen identity overlap;
- accepted identities repeated inside the configured cooldown;
- repetition-relaxation screens and counts;
- item-family and rarity fallback counts;
- retained and rolled-back provenance through the existing timeline classifier;
- the current experienced screen ordinal and compact live tracker.

Suppressed candidates are never counted as presented offers.

## Statistical validation

`scripts/sample-special-offer-repetition.ts` ran 10,000 screens for each enabled/disabled scenario: 120,000 screens and 360,000 generated cards in total. Random acceptance was used at four discovery milestones; a long-run strategy repeatedly preferred Team Training; an all-active inventory supplied a restricted ordinary-only pool. Generation and acceptance used separate seeded RNG streams.

### Family, overlap, acceptance, and fallback

| Scenario | Item family disabled / enabled | Overlap identities per consecutive pair disabled / enabled | Accepted repeat within 3 screens disabled / enabled | Repetition relaxation | Item rarity fallback screens |
|---|---:|---:|---:|---:|---:|
| Early | 30.497% / 29.713% | 0.62786 / 0 | 18.560% / 0 | 0 | 0.730% |
| Chapter 1 | 29.740% / 30.337% | 0.62756 / 0 | 18.660% / 0 | 0 | 0.530% |
| First Inferno | 30.270% / 30.150% | 0.62396 / 0 | 19.260% / 0 | 0 | 0.350% |
| First Hexer | 30.017% / 29.853% | 0.61336 / 0 | 17.970% / 0 | 0 | 0.030% |
| Long preferred strategy | 30.243% / 29.863% | 0.61496 / 0 | 22.580% / 0 | 0 | 0.020% |
| All-active inventory | 0 / 0 | 1.14051 / 0 | 32.960% / 0 | 0 | 0 |

The all-active case correctly has no item-family opportunities because item acquisition is fundamentally illegal; repetition protection does not cause that result. No family fallback or repetition relaxation occurred in the representative pools. Deterministic synthetic-pool tests exercise both relaxation stages and verify oldest-acceptance ordering.

### Observed rarity output

| Scenario | Ordinary C/U/R disabled | Ordinary C/U/R enabled | Item C/U/R/L disabled | Item C/U/R/L enabled |
|---|---:|---:|---:|---:|
| Early | 50.439 / 35.725 / 13.836 | 40.999 / 41.980 / 17.021 | 49.667 / 32.692 / 14.756 / 2.886 | 51.268 / 31.322 / 14.247 / 3.164 |
| Chapter 1 | 50.436 / 36.261 / 13.303 | 40.882 / 42.504 / 16.613 | 51.143 / 31.058 / 15.053 / 2.746 | 50.896 / 31.392 / 14.921 / 2.791 |
| First Inferno | 51.307 / 35.360 / 13.332 | 40.959 / 42.629 / 16.411 | 50.072 / 32.188 / 14.756 / 2.984 | 50.116 / 31.365 / 15.467 / 3.051 |
| First Hexer | 51.112 / 35.480 / 13.408 | 41.038 / 42.250 / 16.713 | 49.439 / 32.404 / 15.014 / 3.143 | 50.413 / 31.766 / 14.728 / 3.093 |
| Long preferred | 51.130 / 35.471 / 13.399 | 41.894 / 41.543 / 16.563 | 49.851 / 32.415 / 15.056 / 2.678 | 50.173 / 32.124 / 14.511 / 3.192 |
| All-active | 51.530 / 35.753 / 12.717 | 35.393 / 44.430 / 20.177 | — | — |

The configured rarity weights were not changed. Item output remains close to 50/32/15/3. Ordinary experienced output shifts toward Uncommon/Rare because there are only three eligible Common ordinary identities in the default no-Ember pool; recent presentation restrictions can temporarily remove an entire Common tier, after which the existing rarity selector renormalizes over the still-eligible tiers. This is a contextual availability effect, not a weighting defect. It is most visible in the intentionally restricted ordinary-only run.

Individual ordinary availability therefore changes materially: the three Common identities move from roughly 11.6–12.1% each to roughly 9.5–9.8% in broad enabled pools, while Uncommon identities rise from roughly 6.1–6.5% to roughly 7.3–7.8% and Rare identities rise from roughly 3.0–3.3% to roughly 3.7–4.1%. In the preferred strategy, Team Training presentation moved from 6.197% to 5.767%. No weights were adjusted to compensate.

The original Phase 2 sampler was rerun unchanged: item family 29.878%; ordinary rarity 49.891/35.084/15.025%; all four item milestone distributions reproduced their published values bit-for-bit.

## Restoration verification

- Reload preserves the frozen offers, ordinal, exclusions, and pending item replacement without another presentation event.
- Cancelling replacement leaves the inventory and acceptance history untouched; successful confirmation records exactly one item acceptance.
- The tracker survives direct rollback restoration, an authoritative ordinary Bust, Escape Rope retreat, Time Travel, and the existing full Bad Dream relocation scenario because rollback snapshots cannot overwrite it.
- Existing Bust, Bad Dream, and Time Travel timeline classification continues to expose abandoned/retained provenance. Accepted reward transactions remain retained where existing build/economy policy requires it.
- New runs initialize ordinal zero with no presented or accepted history.
- Item Stockpile acquisition does not mutate the tracker, and identically seeded Inferno reward generation is unchanged.

## Automated validation

Commands executed on 2026-12-02:

```powershell
npm test
npx vitest run src/game/specialOfferRepetition.test.ts src/game/specialOffers.test.ts src/game/itemAcquisition.test.ts src/game/itemPhase4.test.ts
npx vitest run src/game/persistence.test.ts src/game/runHistoryV2Pass3.test.ts src/game/runHistoryCursesEconomyAudit.test.ts src/game/itemPhase4.test.ts
npx playwright test tests/itemAcquisition.spec.ts tests/specialOfferStatus.spec.ts --workers=1
npx playwright test tests/persistenceMaintenance.spec.ts tests/itemAcquisition.spec.ts tests/browser.spec.ts --workers=2
npm run typecheck
npm run build
npx vite-node scripts/sample-item-distributions.ts
npx vite-node scripts/sample-special-offer-repetition.ts
git diff --check
```

Results:

- Baseline before implementation: 97 files / 1,045 Vitest tests passed; TypeScript and production build passed.
- Final complete unit/integration suite: 98 files / 1,060 tests passed in 7.94 seconds.
- Focused Special Offer/item suite: 4 files / 78 tests passed in 2.41 seconds.
- Focused persistence/history/economy suite: 4 files / 24 tests passed.
- Focused browser pass: 4 / 4 passed in 24.9 seconds.
- Relevant reward/persistence/restoration browser pass: 37 / 37 passed in 159.7 seconds.
- TypeScript: passed.
- Production build: passed; 7,191 modules in 786 ms, 1,699.14 kB JavaScript / 490.91 kB gzip. The existing >500 kB advisory remains the only warning.
- Git diff validation: no whitespace errors; only the repository's Windows line-ending notices.

## Performance considerations

Generation remains bounded over the fixed ordinary/item registries. There is no generate-and-reject loop. Planning performs small deterministic filters, followed by the existing rarity-first selection. Gameplay persistence retains at most one three-identity presentation and three recent accepted identities. V2 adds small metadata only when a Special Offer screen is generated or accepted.

The 120,000-screen statistical audit completed together with type checking and focused tests in under ten seconds on the validation machine. No render subscription, component state, timer, polling loop, or player-facing UI was added.

## Deviations and unresolved concerns

- No authored requirement was omitted and no item or unrelated gameplay balance value changed.
- The material ordinary output shift described above is an intended consequence of strict identity exclusions against a small Common pool. If playtesting finds the reduction in Common ordinary offers undesirable, the accepted design constants or fallback policy should be reconsidered explicitly rather than silently changing rarity weights.
- Representative real pools did not need repetition relaxation, so natural fallback frequency was zero. Deterministic reduced-pool unit tests validate the specified fallback order; exported diagnostics will measure any live occurrence.
- The existing production chunk advisory remains and was not addressed as unrelated work.

## Files changed

- Core state and generation: `src/game/specialOfferRepetition.ts`, `src/game/types.ts`, `src/game/effects.ts`, `src/game/engine.ts`, `src/game/items.ts`.
- Persistence/versioning: `src/game/persistence.ts`, `src/game/telemetry.ts`.
- Run History V2: `src/game/runHistoryV2.ts`, `src/game/runHistoryV2Summary.ts`, `src/game/runHistoryV2Renderer.ts`, `src/game/runHistoryV2Export.ts`.
- Automated coverage: `src/game/specialOfferRepetition.test.ts`, `src/game/specialOffers.test.ts`, `tests/itemAcquisition.spec.ts`.
- Statistical audit: `scripts/sample-special-offer-repetition.ts`.
- Documentation: this report.
