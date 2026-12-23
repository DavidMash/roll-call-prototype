# Roll Call · Phase 6E.1 editorial review

**Recommendation — fix contradictions before shortening the rest.** A beginner can follow the current glossary and still miss that Chance is a Left Hand, expect a free battle reroll or believe a failed human recovery ends an allied battle. Keep the simple early flow. Put the trigger, cost and consequence at the decision, show actual state separately and keep exceptions one inspection away.

[20 priorities](recommendations.md) · [Accuracy and decisions](discrepancies.md) · [Style guide](style-guide.md) · [Local searchable catalog](../../../artifacts/phase-6e1/index.html)

## Inventory

| Document | Families and examples | Rows |
|---|---|---:|
| [Dice](dice.md) | D01–36 effect definitions, F01–04 combined and contextual examples, Z01–19 status families including Normal | 59 |
| [Hands](hands.md) | H01–29 including 14 starters, 12 unlocks and 3 virtual rank definitions | 29 |
| [Items](items.md) | I01–23 including the Pelt and two historical Lures | 23 |
| [Flames](flames.md) | L01–47 current cards and Bonfire previews, R01–40 Inferno rewards, N01–06 narrative and investment families | 93 |
| [Encounters](encounters.md) | T01–07 Treasuries, K01–07 Kingdoms, G01–07 Guardians, Q01–23 NPC and Quest families | 44 |
| [Interface](interface.md) | A01–32 controls and outcomes, O01–11 Special Offers, Y01–11 records and entry, S01–06 Scenarios, B01–27 badges, W01–15 decisions | 102 |
| [Tips and glossary](tips-and-glossary.md) | V01–51 terms, P01–19 contextual Tips, U01–11 Help and battle duplicates | 81 |
| **Total** | **169 retained and 262 proposed edits** | **431** |

| KEEP | SHORTEN | REWRITE | CORRECT | STANDARDIZE | RESTRUCTURE |
|---:|---:|---:|---:|---:|---:|
| 169 | 67 | 10 | 28 | 61 | 96 |

P1 covers 30 rows including two materially incomplete explanations. P2 covers 171, P3 covers 61 and PRESERVE covers 169. These are editorial units, not unique English strings or independent defects. For instance the same XL Straight promise appears under both the Hand and reward. A status label and an offer can need distinct corrections. See [accuracy register](discrepancies.md) before applying any copy.

## What matters most

- **Do not promise conquest for a Treasury.** Local evidence evaluation granted Chapter eligibility at Round 3, with the same early result for later badge milestones. This needs an intent decision. No production record was checked or changed.
- **Separate personal and team conditions.** AP, Die effects and sacrifices belong to a participant. The lead and recovery deadline belong to a team. Taking the lead is enough for Hot Iron and Jackpot in battle. Winning outright is unnecessary.
- **Use calculated values.** A Level III deployed Tank adds 60 PIPS. Live Cargo II rolls after the first six Hands. Heavy Cargo II requires two Manual Rerolls to unlock and does not change face during payment. A six-slot Roster should never be labeled “of 5”.
- **Keep meaningful exceptions in reach.** Missing Link supports four Straights. Temporary Bootleg copies differ from permanent clones. A mixed Die can contain capped effects. The Inferno specifies what it wants.
- **Keep the personality.** Preserve the King lines, single NPC entrance, gradual Inferno recognition, clear investment preview and actual reward receipts. Additional tutorials would add friction without fixing the mismatched descriptions.

## Basis and limits

Reviewed dev at e1a0834. Compared [6A notes](../phase-6a/notes.md), [experience](../phase-6a/experience.md) and [recommendations](../phase-6a/recommendations.md) with [6B](../phase-6b/README.md), [6C](../phase-6c/README.md) and [6D](../phase-6d/README.md). N10a/b at action 136 motivated Storage-first copy. N11–13 motivated the Mint and earned-versus-pending distinction. N16–17 inform action costs and irreversible handover. N07–09 and N19 inform the separation of personality, activation and investment. Earlier reports document concerns already addressed. The audit does not reopen those designs.

A local source snapshot used seed **editorial-review**, rules 22, effects at I–III, Hand stats at 1 and 3, and the catalog exports named in each section. The fresh-run example for Whistle is illustrative. Cards were compared with the relevant state, scoring, eligibility, payment and settlement branches. The 47 trigger/ceiling pairs were cross-referenced with the [6D comparison](../phase-6d/flames.md) and current flameCopy helpers. Production default 21, saved revisions and six revision-11 Scenarios must retain their own interpretation. No change to rules, copy, application code or records.

Scope is meaningful gameplay **families**. Conditional phrases, notification variants, repeated tooltips and parameterized outcomes are grouped with representative current excerpts. Source headings apply to their rows. No enumeration of every live interpolation, randomized variant, historical build or Forged permutation is implied. Original capitalization is retained in quotations. Linked terms are flattened. Diagnostics, inaccessible experimental branches, account content and private playtest records are excluded. A production component in a development directory was included when used by actual battles. The old “Cannon finish” summary was not counted as a visible Tank error because the located status caller uses that helper for Double Time only.

## Verification and local review

Run from the checkout with a fresh monitor label to rebuild the ignored standalone HTML from the seven Markdown catalogs.

```powershell
python docs/audits/memory-performance/monitor.py e1LocalCatalog python docs/playtesting/phase-6e1/catalog.py
Start-Process artifacts/phase-6e1/index.html
```

The renderer checks 431 distinct IDs, required fields, source group and KEEP equality. Use its category, class, priority and text filters. [Focused probes](discrepancies.md) exercised actual Hand qualification, Quicken, Flurry and server evidence helpers. The [context review](interface.md#reading-in-context) uses retained local frames and component inspection. No fresh browser pass, full suite, Worker run, cloud access or production submission. The read-only repository inventory found no staged large files or duplicate binaries. Only this directory is included. Recheck wrapping, speech, focus and gameplay parity during an approved implementation.

Sequential monitored extraction and diagnostic runs peaked at **48.47 MiB** sampled private memory. Existing Roll Call Vite PID 8396 on port 4000, started 2026-12-20 13:33 UTC, remained oversized outside the workload. Across 20m 27s it went from 4,442.84 to 4,442.81 MiB, handles 1,716 → 1,728, one listening socket at each snapshot. System high ports 150 → 168 and TIME_WAIT 28 → 46. No sustained memory increase demonstrated at idle. This does not rule out growth under reload or gameplay. No server was started, stressed or stopped.
