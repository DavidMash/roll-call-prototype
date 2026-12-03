# Consumables Update — release summary

## Release status

Ready for release as of 2026-12-02. Phases 1–4 are complete, and no later feature phase has been started.

## What ships

- Sixteen stable-identity, single-use items with authoritative held/active/resolved lifecycles.
- Three starting inventory slots with permanent Bigger Backpack progression to five.
- Rarity-first 50/32/15/3 item generation, discovery gates, deterministic Special Offers, full-inventory held-item replacement, and atomic Item Stockpile settlement.
- Complete mechanics for Little Inferno, Battery Pack, Emergency Pack, Refreshment, Rewinder, Escape Rope, Cherry Bomb, Life Insurance, Hot Iron, Discount Card, Growth Hormone, Clone Machine, Andre's Hammer, Inferno Lure, Hexer Lure, and Firewood.
- A responsive shared header inventory and accessible modal with centralized vector icons, contextual availability, four targeted activation flows, immediate activation for the other twelve items, focus management, and reduced-motion support.
- Named Hot Iron and Life Insurance reward presentation, direct Cherry Bomb Score feedback, Bonfire settlement, acquisition/activation/resolution feedback, and existing Gold/Temper integration.
- Run History V2 schema 33 with individual item provenance and experienced/canonical aggregates. Persistence schema is 38.

## Accounting and restoration guarantees

Item activation is one synchronous authoritative transaction. Invalid, cancelled, stale, repeated, and no-op commands do not consume an item. Consumption and permanent results survive applicable Bust, retreat, Bad Dream, Time Travel, refresh, and save/load boundaries, while attempt-local effects restore or expire as authored.

Actual Gold/Temper earned and spent reconcile independently from Discount Card and Hammer avoided costs. Cherry Bomb Score remains separate from Hand Score. Firewood is not Gold spending, and a free Forge is not Temper income.

## Final validation

- Vitest: 97 files / 1,045 tests passed.
- TypeScript: passed.
- Production build: passed; 7,190 modules, 1,692.09 kB JavaScript / 488.83 kB gzip.
- Playwright: complete 258 / 258 suite passed in 474.9 seconds.
- Seeded acquisition audit: unchanged at 29.878% item family; non-item and milestone rarity distributions remain within ordinary variance and exactly reproduce the Phase 2 output.
- Performance sample: +283 serialized bytes for a full five-item checkpoint; 1,500 item lifecycle events summarized in 4.39 ms.
- Dice Rive asset: unchanged, 244,513 bytes, SHA-256 `B63CC32A17C421FD20F1423FF79A9B9D1C8C534361DAC74574CC2FA38AFA0A2E`.
- `git diff --check`: clean apart from Windows line-ending notices.

## Known limitations

- Five full item cards scroll vertically at 320 px; all content/actions remain accessible.
- Holding duration is measured in experienced Round attempts, not wall-clock time.
- The pre-existing >500 kB production chunk advisory remains; no new build warning was introduced.

No known release-blocking item correctness, restoration, economy, accessibility, or responsive issue remains. See [Phase 4 report](phase-4-presentation-and-final-qa.md) for the full audit and recommended manual scenarios.
