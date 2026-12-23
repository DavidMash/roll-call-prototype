# Phase 6E.2 · Editorial implementation

## A · Accuracy

Chapter badges require conquest. The server reads victorious Final Trial receipts and successful Chapter-ending Round evidence, with a legacy Boss fallback only in position six. Ordinary, Treasury, failed and nonqualifying attempts do not count. The Hexer badge matches the equipped Curse to that attempt. New victory history includes a boolean from the actual Roster, covering temporarily hidden Dice. Old histories can only prove the equipment they recorded. Existing earned badges and account storage remain intact. The client displays the same catalog, with eligibility evaluated on the server.

Corrected Left Hands, Straight rules, capped growth, Scenario expectations, team pressure, lead effects, AP, Police risk, Roster size and revealed Deal evidence. Flurry inspection uses the strict integer limit after modifiers. Inline explanations use underlined text, first occurrence per passage and focus return. The mobile test caught Escape closing Help as well as the popover. After correcting event handling both touch/keyboard and mouse drill-down passed.

Monitored TypeScript passed after a view field correction. Focused Vitest passed 193 with 2 skipped across achievement evidence, battle, Guardians, Items, Tips and rewards. See [inline example](../../../artifacts/phase-6e2/A2/) and earlier [inline badges](../../../artifacts/phase-6c/cArrive/phase6c-Treasury-inspection-at-Camp-and-arrival/inspection.png). No account data accessed.

## B · Effects at the point of choice

All 36 Die types share a level-aware summary. For example, Golden II earns 1 Gold per Score up to 6 per Round. Basic II with Bonus I shows “Face PIPS ×2, then +4 PIPS.” More complex combinations retain individual rules and live counters. Storage flags permanent Fragile risk on Left Hand Play. Camp inspection separately warns about active Caravan failure. Hand requirements follow unlocked lists and distinguish fixed odd/even Straights from consecutive ranks.

All 23 Item types lead with effects, including narrow Merchant shelves which formerly hid the effect. Whistle now says “Train your 6 lowest-level Hands once.” Info keeps timing and conditions, while targeting and disabled reasons remain at use. Tax Evasion shows the risk before purchase. The 47 Flame triggers and calculated Bonfire examples from 6D remain the acquisition copy. Investment adds a 100G comparison, inspection keeps scaling and exceptions. Third Rail at 100G gives ×1.25 Charge per 3. Conditional or accumulating factors are examples per trigger, never a total ceiling. Quicken previews compare AP and Right Hand Score before and after.

TypeScript, 181 focused unit checks and three browser journeys passed (Merchant purchase and exit, shared investment, developed offers). [Browser captures](../../../artifacts/phase-6e2/B/).

## C · Deliberate encounter decisions

Quest offers retain the actual contract, shipment or request, allowance and risks. The cinematic exits into a shared heading and action area under the gameplay header. Accept and Decline still dispatch the original Quest commands. Room decisions, handovers, Police and the Merchant keep their distinct flows.

Camp inspection uses the same special rules with Close and no prospective ally. Leaving Camp for a Treasury shows travel, details, then Begin Round. Final Trials show travel, King and any intervention, details, then Begin Battle. Instant omits decorative travel and dialogue but keeps the decision. The Dungeon choice stays after entry. The review reads scheduled Goal or battle terms and the original launch including retry terms. Only teaching assistance displays the two-Heart cost. Tax Office and Vault bonuses settle on clear. The Bank waits for a secured package. Other revision 22 bonuses arrive during play.

The saved run remains at Camp until confirmation. The same tab remembers pending review by run, seed, action, Round and rewind. A refresh during a reveal goes directly to details. A new device or unavailable session storage restores Camp before entry. After confirmation the original gameplay command owns persistence and replay. Only the already shown map event is omitted from local playback. Previously entered battles resume directly. No new save fields or commands.

TypeScript and 249 focused checks passed with 3 skipped. [Standard sequences and reloads](../../../artifacts/phase-6e2/C/) include recorded Camp states from actions 21 and 78, the ally sequence and a skipped Quest greeting. [All fourteen encounters](../../../artifacts/phase-6e2/Cgrid/) reached their actual boards after deliberate confirmation. [Four Quest offers](../../../artifacts/phase-6e2/Cquest/) exercised the menu, decline and a restored decision. Fixtures mix historical campaigns and newer rules.

## D · Interface, Tips and glossary

The [431-family register](coverage.md) maps back to Phase 6E.1. Preserve 169, adapt 249, retain 13 more specific formulations. Some changes affect a shared surface rather than every source sentence. We keep the character lines, Inferno discovery order, independent Tip acknowledgments and individual transaction warnings.

- “Clear the Round Target” becomes “Reach the Round Goal”. The first Tip retains a keyboard-accessible definition. “Fire Keeping” becomes “Flames” in Camp guidance. PIPS × MULT × XMULT describes scoring, with the Hand list reflecting unlocks.
- Manual Reroll costs distinguish Dice covered by Flywheel from the action’s AP cost. Battle Help explains team recovery and a tied comparison explains the human advantage. Use Heart for the resource and keep established names. “Die #8” in History becomes “Die ID 8” to distinguish identity from Roster position.
- Current Training and new Hand rewards show prospective MULT. The Firewood preview describes the result after use. The Quest receipt uses the actual selection allowance and offer count. Surrender retains its specific list of losses. Active Item Info carries eligibility and the battle AP cost. Exact target previews remain at targeting.
- Owned Flame details separate the current trigger and benefit from full strength. A 320px screenshot revealed that the last line inherited ellipsis styling. Current effects now wrap. The mobile regression measures the individual rows as well as document width.

### Review and evidence

Use [local Free Play](http://127.0.0.1:5174/), [Merchant](http://127.0.0.1:5174/merchant-lab?round=4&fixture=premium&intro), [Quest](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=quest) or [Clockwork with ally](http://127.0.0.1:5174/guardian?kingdom=clockwork&ally=Wanderer). The battle lab isolates the component. Use campaign fixtures for the full header. The review server runs without file watching.

Local-only evidence under [artifacts](../../../artifacts/phase-6e2/) includes [four Standard recordings](../../../artifacts/phase-6e2/C/) for Quest, Treasury, King and King with ally, [final encounter captures, Merchant and Forged Cargo with Bootleg](../../../artifacts/phase-6e2/Cverified/), [Camp](../../../artifacts/phase-6e2/D3/), [owned Flame after wrapping](../../../artifacts/phase-6e2/Dwrap/) and [Magnus through delivery and reward](../../../artifacts/phase-6e2/D4/). Earlier attempts can contain obsolete frames. Use the linked reruns for visual decisions.

### Verification and compatibility

Development Free Play remains revision 22. Production and current Daily default remain 21. Badge evidence changes apply prospectively without a save migration. No changes to prices, odds, battle arithmetic or random generation. Local Worker checks used isolated accounts.

- TypeScript noEmit, Vite production build and scripts/build-server.mjs passed. Vite still reports large chunks.
- D focused Vitest passed 449 with 2 skipped across 23 files including cloud sync, Daily verifier, achievements, History, Tips and equipment. The final Flame details and editorial run passed 29. Counts across batches overlap.
- Focused browser checks passed after updating intentional expectations, restoring the Round Goal link and fixing wrapping. Coverage includes first guest decision, keyboard focus, Camp, glossary, Item offers and replacement, Dare Devil, Care Package, investment and Quest settlement. Worker Playwright passed both cross-device Free Play and Daily recovery and ranked Daily replay with ownership and cutoff.
- Reproduce sequentially through the repository monitor with one worker, traces off and output under artifacts. Use tests/phase6e2.spec.ts, tests/phase6c.spec.ts and tests/phase6d.spec.ts (same Third Rail card), tests/camp.spec.ts and tests/flames.spec.ts (global Flame details). For playwright.worker.config.ts filter on “older devices silently resume” and “plays, resumes, finishes, ranks”. Comprehensive browser and Worker suites deferred.
- Peak monitored workload private memory 1,875 MiB, minimum available RAM 10,257 MiB and peak 284 distinct high local ports. With permission the idle Roll Call listener on port 4000 was stopped after identity verification (4,443 MiB). The replacement on 5174 measured 304 MiB with one listening socket. No sustained growth test. Git whitespace and repository size inspection found no new tracked media, large binaries or duplicate binaries.

### Phase 6E.3 visual review

Check real phone touch targets and screen reader focus through stacked Info and glossary dialogs, long localized numbers, seven-Die Forge inspection and full team details with enlarged text. The captures sample widths and states. They do not establish physical-device accessibility or cover every combination. Review whether the repeated trigger in expanded Flame rules is useful alongside the current value.
