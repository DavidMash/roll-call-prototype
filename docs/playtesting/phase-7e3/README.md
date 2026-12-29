# Phase 7E.3 | Interaction and clarity

Started from dev d403dd3. New development campaigns use revision 31. Production and issued Daily defaults stay at 23. The only change to gameplay is Dungeon unlocking.

## Decisions and interaction cost

Counts start at the indicated surface, excluding entry into the encounter or modal. Previous counts come from the previous flow, with a matched revision 30 opening and archived images for comparison. Recordings exercise the campaign UI with controlled local starting states. The clock-22 policy journey separately starts from a seed and replays its accepted commands.

| Feedback or surface | Earlier interaction | Result |
| --- | --- | --- |
| P7-N016, Dungeon | One starting choice above the Dice | Zero unlock inputs from opening through the last Die. No extra animation wait. Subsequent releases were already automatic. |
| P7-N015b / P7-N023b, selection | Earlier fixes kept valid Hand and Die choices | Retain Charge reconciliation and participant restrictions. No additional selection step. |
| Items | One Use from the card in either context | Still one. Return to the board on success. A second submission in flight is ignored. |
| Targeted Items | Use, target, inspect preview, confirm | Three decision inputs retained. One Back returns focus to the Item for another choice. The action row stays reachable. |
| P7-N025b, Police | One expansion with generic explanation | One expansion shows the actual breakdown. Only the Dice and relevant Quest contexts need it. |
| P7-N047b, Kingpin | Reading the bonus left order implicit | One expansion explains position, the Die's own PIPS and a numerical example. |
| P7-N051b, Camp | Four services and progressive disclosure already available | Preserve them. One click per Training or fixed investment. Exact entry and Max retain deliberate commitment. |
| Short landscape | Caravan required a scroll and a decision | No scroll to the decision. The manifest scrolls independently. Read before accepting. |
| Boss reward | Two rows and two inspections | One row and one expansion for both values. |
| Maximum and Tip | Dim denominator even at cap, ring around the summary | Completed amounts remain lit. Ring encloses the breakdown only. One click still inspects Interest with guidance visible. |

## Mechanics and compatibility

The starting roll still covers the Roster once. The resolver activates the first occupied position before automatic resolution. Existing starting-Die evidence and active physical IDs are sufficient for restoration. On each unsilenced manual scoring package the resolver scans the current Roster for the first locked ID. Reordering cannot relock an active ID. Free Plays do not consume another unlock. No UI callback generates commands. Legacy runs still select the first Die explicitly and release in captured encounter order. A revision 31 manual unlock command is rejected.

The preparation text now reads “Start with only your leftmost Die. Each manual Hand unlocks the next Die.” The status shows the active count. The legacy policy and UI branch on the unresolved starting choice, which is absent in 31. Registry, verification, conquest, retaliation, road continuation and achievement paths include 31 without changing the trusted default. The seeded replay compares Gold, RNG state, battle receipts and the presence of the legacy action.

### Copy and evidence

- “Review the result, then confirm. Nothing is consumed until confirmation succeeds.” becomes “Preview the effect before using this Item.” Confirmation remains explicit for a specific target and outcome.
- “Adds 2 times your current PIPS” becomes “Triples all PIPS accumulated so far, including this Die’s PIPS.” With 12 already scored and 4 from Kingpin II the subtotal becomes 48. Only scoring Dice contribute. The existing reversed-selection Pair test produces 6 versus 8 PIPS when Kingpin I moves from first to last. Retriggers follow the existing resolver.
- “Police Detection” now expands to “Chance of being stopped by Police when traveling.” Permanent active components contribute 10 plus 10 per level in percentage points. Storage contributes zero. The current total comes from patrol risk, including any active Tax Evasion, relationship adjustment, clamping and suppression. Inspection gives conditional equipment cost, separate from the total. A chance alone does not guarantee a patrol opportunity.
- The collection plan tags only the two Boss components. Each currency retains its own transfer origin, ledger and inspection amount. Maximum styling requires a known positive cap and exact equality. The 320 example shows 2G / 3, 10G / 10 and 15T / 15.

## Interactive review

Use a disposable local browser profile and choose Continue Free Play. The reset links replace the isolated review fixture. Use Next Round in the prepared Camp. For the payout examples play Chance. Enable Tips in a fresh profile to inspect the highlight.

- [Prepared Camp and introduction](http://127.0.0.1:5174/camp-review?reset&impact=dungeon-camp&speed=instant) · [manual play](http://127.0.0.1:5174/camp-review?reset&victory=dungeon&speed=instant) · [automated progression](http://127.0.0.1:5174/camp-review?reset&victory=dungeon&pilot&speed=accelerated) · [legacy](http://127.0.0.1:5174/camp-review?reset&victory=dungeon-old&speed=instant)
- [Clockwork, Bonus and Jealous](http://127.0.0.1:5174/camp-review?reset&victory=dungeon-special&speed=instant) · [ordinary Items](http://127.0.0.1:5174/camp-review?reset&impact=items&speed=instant) · [developed Camp](http://127.0.0.1:5174/camp-review?reset&impact=mature&speed=instant)
- [Caravan](http://127.0.0.1:5174/camp-review?reset&pockets&leg=2&scene=offer&assignment=caravan&speed=instant) · [Boss](http://127.0.0.1:5174/camp-review?reset&impact=boss&speed=accelerated) · [partial and capped](http://127.0.0.1:5174/camp-review?reset&impact=partial&speed=accelerated)

## Verification notes

- **Dungeon**. Two through seven Dice, IDs 41, 9, 36, 18, 53, 27 and 12, padded empty positions, live reorder, ignored Free Play, opening recovery, portable reconstruction after a Play, rejection of a manual unlock, and forced defeat followed by a real mandatory retry. The mixed case pairs Clockwork and Bonus on D1 with Jealous on D2. A legal first play exists before Jealous is unlocked. Historical Warden tests cover locked automatic effects and retrigger boundaries. The pilot capture runs from 1/5 to 5/5.
- **Camp**. A controlled final Camp following Wanderer settlement has seven Dice, five slots, 12,345,678 Gold and 987,654 Temper. Three Training presses at y=295.39 and three presses each on 1G and 5G at y=299.59 showed 0 CSS px vertical range per control at 1280×800. The journey spends exactly 7G next and previews Max. Separate checks buy twice, preview two combinations, exercise a real Temper debit, an unaffordable Stoke and the last investment below 100. The Kingpin II and Bootleg I example expands to 50%.
- **Campaign checks**. Ordinary, solo, allied and Police journeys cover direct Tank and Furnace, read-only boards, restoration and actual Rive reroll pixels. Other checks cover four cancellable targets, rejected double activation, keyboard return, ordinary Charge, Speed Demon, Pelt sale/replacement/held/Instant, Time Machine, settlement reload, an optimized guest award, payment interruption and browser freeze/resume. The parked encounter examples include Enforcer and hostile Hexer. Browser suspension is simulated.
- **Layouts**. All six offers rotate through 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Each short landscape case requires the whole final button in view. Camp and Dungeon repeat the sizes at 112.5% root text. The matched Caravan reference removes only the new layout attribute on the same live offer. Earlier payout references come from Phase 7E.2B.
- **Corrections during verification**. A 4 px cut at 844×390 required additional header clearance. The longer Caravan handover nested its actions inside the delivery card, so the sticky action treatment now covers that group too. Collector confirmation still shows the whole Forged Die warning. Initial fixture problems included a missing portable ledger and an assertion on a hidden modal shell. The final tests check the accessible dialog, remaining Rerolls and inventory contents. The Die detail projection provides conditional contribution without requiring a full inventory on a participant board.
- **Limits**. The viewport sweep tests specific decisions and controls. It does not exercise every Item, modifier or gesture at every size. The progression, restoration and economic checks are complementary. Physical devices remain scheduled for 7G. Full application and Worker runs remain deferred to 7H.

## Repeat locally

Use a single independently monitored Vite instance on 127.0.0.1 port 5174 with local guest play, watch null and HMR off. From the repository root, run sequentially with the normal resource limits. Keep the previous tips.png and boss.png under artifacts/phase-7e2b for the historical spreads.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m clarity-types node node_modules/typescript/bin/tsc --noEmit
python $m clarity-client node node_modules/vite/bin/vite.js build
python $m clarity-server node scripts/build-server.mjs
python $m clarity-engine node node_modules/vitest/vitest.mjs run --maxWorkers=1 dungeonReview.test wardenRelease.test roadPolicy.test chapterRewind.test roadside.test contraband.test cartel.test items.test itemAcquisition.test selection.test chargeFamily battle.test teamBattle.test runBattle.test temperForge scoringClarity resolutionLedger CurrencyTransfers hunter.test dailyRunVerifier.test cloudSync.test persistence.test campProgress questWindow visitorSettlement
python $m clarity-review node node_modules/@playwright/test/cli.js test phase7e3.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts
python $m clarity-worker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 --trace off --grep "Daily sync preserves local progress|D1 Tip progress"
python $m clarity-package python -X utf8 docs/playtesting/phase-7e3/package.py
~~~

The ignored artifacts/phase-7e3 folder holds Review.pdf, Review.md, Review.zip, SHA256SUMS.txt, the full-size PNGs and the WebM files. The generator checks source freshness, decodes every movie, renders every page, checks the bookmark list and punctuation, and tests the archive. No new production binary assets.

## Results

TypeScript, optimized client and server builds passed. The existing chunk-size advisory remains. The production asset scan found none of the new fixture identifiers. A browser served from the optimized bundle completed an ordinary award locally. The independent review server returned the revision 31 registration and final handover style, with zero watched paths and HMR off.

| Scope | Passing | Notes |
| --- | ---: | --- |
| Focused unit and integration | 524 | 523 plus the additional compulsory retry regression. The optional QUEST_WINDOW simulation was skipped. |
| Phase 7E.3 browser journeys | 16 | 15 in the final capture pass plus the Charge and cancellation recording |
| Related browser regressions | 38 | 36 targeted cases plus packed inventory and Forged Cargo. Four dependent cases reran after the final CSS correction and are counted once. |
| Local Worker | 2 | D1 preference isolation and Tip-key merging, Daily conflict preservation and lost-response retry. No live accounts. |

Monitored runs peaked at 1,923 MiB private memory, with 8,688 MiB minimum free physical memory, 47.79% maximum commit utilization, 42,764 MiB minimum commit headroom and 601 high ports. Vite was monitored separately and peaked at 384.44 MiB. No resource safeguard interrupted verification. The final 15-case capture took 77 s and the added Charge run took 7.7 s. The repository inventory reported no duplicate binaries. All media remain local.

No reproducible interaction defect remained in these checks. Check mobile keyboard resizing and physical touch accuracy on short screens during 7G. No changes to production registration, Quest rewards, NPC scaling or economy are proposed here.
