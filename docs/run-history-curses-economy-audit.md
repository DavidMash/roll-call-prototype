# Curses and economy run-history audit

This audit is intentionally limited to authoritative history, rollback classification, and reporting. It does not change Curse odds, cooldown length, valuation, Forge cost, Charge growth, or wallet settlement rules.

## Confirmed correctness defects

- Hexer lifecycle records were written only to `RunStats.hexerEvents`. Run History V2 is the durable/export authority, but it had no Hexer event type, reducer, renderer, or summary. Compaction even documented this split. V2 now receives every activation, cooldown advance, eligible check, deferral, Manifestation, and Affliction.
- A Cursed liability was included in `dieValuationBreakdown().total`, so the authoritative sale/removal amount was correct, but `dice_sold` discarded the liability field. The rendered addends therefore did not equal the displayed total. The event and renderer now carry and display the signed liability for positive sales, free removals, and paid removals.
- Golden and Jackpot wallet changes emitted inside a Hand were stored as Hand side effects, while the canonical economy reducer read only Shop transactions and Round payout transactions. Those committed earnings were therefore absent from canonical source totals. Canonical reduction now consumes successful Hand wallet side effects.
- Greedy Gold spent inside a Hand was swallowed by the Hand-context V2 bridge. This made Greedy expenditure and its rollback ownership unauditable even though the gameplay wallet restored correctly. It is now a typed Hand side effect and participates in canonical, deferred, and rolled-back economy buckets.
- Events explicitly retained through Time Travel or Bad Dream were classified as canonical but rendered without a provenance annotation. They now have a distinct `retained` status and a `PRESERVED THROUGH …` text annotation. Retention also used to cover every `flame_changed` and Engulfment-attempt event; transient Flame activations and failed Engulfment attempts are now correctly rolled back while persistent Flame lifecycle changes and successful Engulfments remain retained.

## Diagnostics and presentation omissions

- Hollow Forge used the intended `ceil(normal cost / 2^combined Hollow level)` formula and spent the correct Temper. History exposed only result Forge rating and final cost. Forge transactions now record ordinary cost, combined Hollow level, divisor, ceiling operands, round-up adjustment, and actual spend. Result Forge rating remains distinct from transaction cost.
- Grease the Engine already recorded Gold, requested multiplier, Charge before/after, and gain, but the text line called the requested activation multiplier “Charge.” It now labels Gold spent, activation multiplier, accumulated Charge, armed state, and the separate Charge-consumption event explicitly.
- Run History had final Gold/Temper but no complete settlement proof. The summary now includes starting balances, canonical source totals, deferred/current-attempt changes, rolled-back changes, final balances, and independent Gold and Temper reconciliation checks.

## Restoration semantics verified and preserved

- Bust restores the round-start `Board`, owned Dice inventory, encounter Dice, RNG state, and offer allocator. This restores Hexer activation/cooldown/accumulated probability, Cursed ownership, Vintage appreciation, round-local Flame state, Greedy spend, Gold, and Temper. The append-only V2 events remain as experienced history and are marked rolled back.
- Time Travel and Bad Dream are progression relocations that preserve the current build and wallet. Persistent Shop/Flame/Temper/Inferno/Hexer events are retained; persistent Hand side effects (Gold, Greedy spend, and special-die mutations such as Vintage) are copied into restore provenance. Replayed scoring and Round outcomes remain rolled back.
- Starting the replayed Round resets round-local Charge and armed state through the ordinary Round-start path. This is existing behavior, not a special Time Travel restore rule.

## Ambiguous interaction retained

“Current build” currently includes the entire persisted Hexer state: accumulated encounter probability, Curse bag order, cooldown, encounter count, and manifested/afflicted Dice. Time Travel therefore preserves those values while rewinding progression. The implementation and export now describe that behavior explicitly; this audit does not redefine whether Hexer probability or bag position should instead follow progression.

Hidden Hexer probabilities remain absent from ordinary gameplay UI and reveal copy. They appear only in Run History/debug exports.
