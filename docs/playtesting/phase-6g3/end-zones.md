# Encounter terms and compatibility

[Central terms](../../../src/game/battleTerms.ts) compute max(1, (33 × Goal + 99) div 100) with bigint. For 400, 1,600, 6,400 and 100,000 the results are 132, 528, 2,112 and 33,000. For 101 the result is 34. A 501-digit input tests exact ceiling division. The scheduled Goal is still passed separately to each board. Round, Treasury, Charge and Chapter scaling have no new inputs.

Only a revision 23 or newer scheduled Final Trial with the matching king source and human Trial qualifies. Reaching the castle, borrowing its Goal for debt, fighting a mandatory character, or having human initiative alone is insufficient. Legacy terms retain full width. An explicit diagnostic offer keeps its own distance. The trusted campaign constructs the offer independently of the inspector.

## State and restoration

* [Entry](../../../src/game/runBattle.ts) prefers restored terms, then retry terms, then new terms. [Flight reconstruction](../../../src/game/battlePersistence.ts) compares the captured attempt with the flight and replays accepted commands. Old flights without terms use legacy terms. The existing receipt stores the actual distance. Run History has no independent percentage calculation.
* Defeat and Escape Rope retain mandatory obligations. Rewind recreates the original opportunity under that revision. Saved active encounters retain captured terms, including earlier full-width flights. A fresh replay of an old provisional 23 seed and commands without captured terms cannot distinguish two iterations of 23. Start new development runs for comparisons. Historical revisions through 22 are unchanged. No schema change, production activation or ranked override.
* Both solo and team engines receive one symmetric distance. An active side trailing by exactly the distance needs one point. A response reaching the opposite boundary triggers another Last Stand. A finished rival cannot answer. Team members share the differential, with individual AP. No changes to scoring, turn closure, wagers, Adrenaline, exhaustion or stalemate logic.
* Flurry uses positive initiating manual Score strictly below one tenth of the distance. At 132 the maximum is 13. Quicken still applies before eligibility. All In, Double or Nothing, Full of Grace and projected recovery use the established opposing threshold and pressure state. NPC observations include the configured distance. Free Play resolution remains inside its scoring package.

## Display audit

Camp inspection, map destination and inspection, and legacy boss presentation now use the scheduled stake. Trial arrival uses launch or captured retry terms. Shared details explain the numeric margin. The competitive header, movement projections, differential, exact Battle Details, recovery note and Flurry range already take the battle distance. Compact notation is visual only. Glossary and contextual guidance describe relative position and team turn closure without prescribing a percentage. No new tutorial or signature text. In the development lab use the arrival panel for explicit historical distance overrides. Its map previews the scheduled campaign stake.
