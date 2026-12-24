# Phase 6C · NPC interactions and encounter flow

The character speaks once before identification. The decision stays on screen for as long as the player needs. No changes to gameplay revision 22, the engine, reward tables, saved contracts, random streams, production registration or battle AI.

## What changed

| Feedback | Previous flow | Current flow | Mandatory presentation inputs |
|---|---|---|---|
| N03a–d, N15a–b | Merchant posed for 1,050 ms in the store, with optional conversation and a 750 ms farewell | Skippable entrance, shared gameplay header, shop, direct exit after currency playback | 0 → 0 extra prompts. Leaving still requires one action |
| N07a, N07c | Named speaker and clickable dialogue before offers | One anonymous line, eyes and name, decision | At least one advance or skip → zero |
| N01a | Treasury briefing before Camp | Optional badge at Camp, map, Treasury rule and completion reward, Begin Treasury | One acknowledgment moved to arrival in Standard, zero in Instant |
| N01b, N05a | Trial briefing before Camp, then King and optional ally | Optional badge, map, King and Trial together, then eligible ally | One briefing plus two advances per speaker → zero |
| N17a–c | Dense Cargo list, abrupt reward picker | Required and returning Cargo, payment, Item allowance, inspectable Dice, explicit review, receipt in picker | Two handover actions retained, zero new receipt actions |

Counts exclude decisions, travel skips and gameplay. Historical saves with the original pre-Kingdom encounters retain their original presentation. In the Chapter campaign the existing CONTINUE_BOSS_INTRO command is dispatched automatically, preserving the journal and rule interpretation. The badge opens a modal without dispatching an action. Treasury arrival uses the map continuation barrier, with no new roll or score event. It excludes backward travel and retries. Players can still inspect the active rule. Phase 6B's immediate earnings remain distinct from completion income.

## Character inventory

| Entry | Presentation and continuity |
|---|---|
| Merchant visit | Seeded greeting or benefit line, entrance eyes, THE MERCHANT, active shelves. The campaign uses TopHud for Gold, Temper, Lives, Items and menu. Purchase and refresh debits target the shared wallet. Reloading a visit or inspecting stock does not replay the greeting. |
| Caravan opening and delivery | Saved greeting including returning and trust variants, group eyes, inspectable shipment. Review retains location, extra Dice, all attached components, Curse warnings, partial payment and refusal consequences. Physical count and Gold come from the frozen quote and settlement. |
| Collector | Saved greeting, requested sample, owned quantity, specimen selection and review. Completion line with reward choice. |
| Wanderer | One request naming the Hand. The offer retains demonstration count, ally promise and two-Heart risk. Learning and graduation keep their distinct post-Round acknowledgment. |
| Hunter | Saved greeting, PREY and Pelt terms, existing capture and sale decisions. Handover uses the delivered-Pelt response. |
| Hexer | One anonymous line and existing eyes, then committed Curse and affected Die. The persisted presentation flag resumes directly on the result after interruption. No new choice. |
| Cartel | One shipment line, group artwork, inspectable Level I samples, terms and consequences. Existing physical selection and review at delivery. |
| Police | One challenge on a new stop, group eyes, then Run, Attack or Surrender. No second Police introduction on attack. |
| Enforcer | One unidentified demand followed by the collection reveal, then any ally and battle. |
| All seven Kings | GuardianIntro supplies the original line, palette, crown, expression, King and associated Trial to the shared sequence. The live Trial remains inspectable. |
| Wanderer and Hunter intervention | One existing deterministic interjection after the opponent, then the established opening rolls. Pending battles resume without a fresh entrance. |
| Inferno | Intentionally unchanged. N07b and the Inferno investment redesign belong to Phase 6D. Preview-only characters have no new campaign entry. |

EncounterIntro owns only presentation. Standard uses 250 ms fade, 2,000 ms speech, 1,250 ms reveal with speech visible, 250 ms exit. Total 3,750 ms versus the previous Hexer sequence of 6,000 ms. Accelerated review uses 42% duration. The ordinary settings expose sequenced and Instant. Reduced motion removes movement while preserving reading time. Instant bypasses timed scenes. Mouse, touch, Enter, Space and Escape can finish early. A focus trap, live status, one-shot completion and short same-position double-click guard protect the next screen. The player can skip an unresolved greeting after reload. A committed offer resumes at the decision. No introduction advances a gameplay RNG stream.

Reward selection checks the settlement ID before displaying its receipt. No second grant occurs. When there is no Item choice, a short skippable result follows settlement unless retaliation owns the continuation. Instant and reloading after commit can bypass this cosmetic feedback. There is no new saved presentation schema.


## Local review

- [Free Play with the original seed](http://127.0.0.1:5174/?seed=roll-1ulvv9w-1gxjgop). Use sequenced playback. New games use revision 22. A seed alone cannot reconstruct choices from the revision 21 playtest.
- [Merchant greeting and shelves](http://127.0.0.1:5174/merchant-lab?round=4&fixture=premium&intro). The standalone shelf retains its own wallet. Use the campaign recording below for the shared header and exit.
- [Royal Mint preparation](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=treasury-preparation&immediate&treasury=mint) and [Trial preparation](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=preparation&immediate). Open the incoming encounter badge. These are inspection fixtures.
- [King](http://127.0.0.1:5174/guardian?kingdom=draconian) and [King plus Wanderer](http://127.0.0.1:5174/guardian?kingdom=clockwork&ally=Wanderer). Continue from the map and let the sequence play.
- [Caravan opening](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=quest), [Hexer](http://127.0.0.1:5174/kingdom-lab?kingdom=clockwork&scene=hexer), [Quest lab](http://127.0.0.1:5174/quest-lab) and [Cartel](http://127.0.0.1:5174/contraband?size=3). In the Quest lab select Caravan · Cursed delivery or Caravan · failed after sale. Use Play to settlement for the latter.

### Optional local evidence

The [recording directory](../../../artifacts/phase-6c/cFinal/) contains the stills alongside each WebM. Media and the original private archive are ignored. The replay helper uses only local files. No production account access is needed.

| Sequence | Video | Still |
|---|---|---|
| A60 Merchant, 375 × 667, Whistle purchase, restore and exit | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-Merchant-arrival-and-direct-exit/video.webm) | [Shelf](../../../artifacts/phase-6c/cFinal/phase6c-Merchant-arrival-and-direct-exit/shelf.png) |
| A21 Treasury preparation through arrival, 390 × 844 | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-Treasury-inspection-at-Camp-and-arrival/video.webm) | [Archive](../../../artifacts/phase-6c/cFinal/phase6c-Treasury-inspection-at-Camp-and-arrival/treasury.png) |
| A78 Camp through Horatio | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-King-inspection-at-Camp-and-arrival/video.webm) | [Camp](../../../artifacts/phase-6c/cFinal/phase6c-King-inspection-at-Camp-and-arrival/inspection.png) |
| Standard King and ally, 768 × 1024 | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-Standard-King-followed-by-allied-intervention/video.webm) | [Ally](../../../artifacts/phase-6c/cFinal/phase6c-Standard-King-followed-by-allied-intervention/ally.png) |
| Opening and Quest decision, 320 × 568 | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-single-line-skip-protection-and-offer/video.webm) | [Offer](../../../artifacts/phase-6c/cFinal/phase6c-single-line-skip-protection-and-offer/offer.png) |
| A260–266 uninterrupted Standard, last Play against Magnus through final Camp, 1280 × 800 | [Watch](../../../artifacts/phase-6c/cFinal/phase6c-Standard-Magnus-through-delivery-and-final-Camp/video.webm) | [Receipt](../../../artifacts/phase-6c/cFinal/phase6c-Standard-Magnus-through-delivery-and-final-Camp/receipt.png) |
| Exceptional return and refusal | [Watch](../../../artifacts/phase-6c/cFinal/caravan-settlement-shows-a-9cddb-review-and-refusal-recovery/video.webm) | [Forged warning](../../../artifacts/phase-6c/cFinal/caravan-settlement-shows-a-9cddb-review-and-refusal-recovery/forged-warning.png) |
| Partial payment after sale | [Watch](../../../artifacts/phase-6c/cFinal/caravan-committed-failure--a7d0f-ensation-and-forfeits-Items/video.webm) | [Payment](../../../artifacts/phase-6c/cFinal/caravan-committed-failure--a7d0f-ensation-and-forfeits-Items/partial-payment.png) |

The Merchant measured 4.06 seconds from first visibility to detected shelf, including screenshot and polling overhead. Buying the Whistle showed 38 → 8 Gold and held exit until the flight ended. The Magnus test took 20.2 seconds including setup, handover and Item choice. Three physical Cargo Dice paid 60 Gold with one selection. Taking the Item left the wallet unchanged. This recording covers the closing sequence, not a whole Chapter from its opening.

## Verification and reproduction

Run each command separately from the checkout through the Windows monitor. Use a free port 5174 for browser tests. Set ROLL_CALL_REVIEW=1 to capture the additional Caravan videos. The archive-dependent tests skip on machines without the private local data.

```powershell
$mon = 'docs/audits/memory-performance/monitor.py'
python $mon cRelease cmd /d /c npm run build
python $mon cUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/caravan.test.ts src/game/cartel.test.ts src/game/cartelJourney.test.ts src/game/chapterContinuation.test.ts src/game/chapterHexer.test.ts src/game/chapterInferno.test.ts src/game/chapterRewind.test.ts src/game/collector.test.ts src/game/guardians.test.ts src/game/hexer.test.ts src/game/hunter.test.ts src/game/intervention.test.ts src/game/kingdoms.test.ts src/game/merchant.test.ts src/game/quests.test.ts src/game/runRepository.test.ts src/game/teaching.test.ts src/game/treasuries.test.ts src/game/battlePersistence.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts src/components/ItemRewardPresentation.test.tsx src/components/ShopPresentation.test.tsx
$env:ROLL_CALL_REVIEW='1'
python $mon cFinal node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6c/cFinal tests/phase6c.spec.ts tests/guardians.spec.ts tests/caravan.spec.ts tests/hexerChapter.spec.ts tests/phase6b.spec.ts tests/cartel.spec.ts -g "phase6c|Guardian clockwork|Forged effects|committed failure|Chapter-opening Hexer.*(320|430)|recorded Mint|recorded King Horatio|Third Rail|Cartel, patrol|Attack through" --timeout=30000
python $mon cMore node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6c/cMore tests/phase6c.spec.ts tests/dialogueReview.spec.ts tests/liveMerchant.spec.ts tests/questFoundations.spec.ts tests/kingdoms.spec.ts tests/chapterContinuation.spec.ts tests/cartel.spec.ts -g "review routes|returning Caravan|real Merchant|fits the five review|a complete Chapter through|two Chapters through caravan|free play uses"
$env:NODE_OPTIONS='--max-old-space-size=1408'
python $mon cCloud node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 --trace off --output artifacts/phase-6c/cCloud -g "older devices silently resume|plays, resumes, finishes, ranks"
```

- TypeScript and both production builds passed. Vite still reports large chunks.
- 485 tests passed in 23 unit and integration files. Three conditional balance studies stayed off. Coverage includes quest economics, progression, deterministic Guardians, intervention, battle journals, rewinds, Treasury, repository, cloud sync and Daily verification.
- Final focused browser batches passed 16/16 and 11/11. They include a two-Chapter revision 18 journey through Caravan into Hunter, an ordinary revision 17 Chapter, fresh dev revision 22, keyboard inspection, double tap, Curse reveal and restore, Police, Enforcer, the Phase 6B Mint, Horatio exhaustion and interrupted Third Rail investment. Earlier targeted reruns covered Collector, Hunter, Wanderer graduation, partial reward recovery and the opening map. Early runs identified obsolete dialogue expectations and a missing shared Merchant Gold transfer. Both were corrected and retested.
- Local Worker passed both cross-device resume and Daily finish, rank, ownership and cutoff checks. No live submissions.
- Browser review used 320 × 568, 375 × 667, 390 × 844, 430 × 932, tablet and desktop. The compact Cargo offer fit at 320 with rendered Dice. Tall reviews scroll. Merchant inspection and purchases survived reload. No horizontal overflow in sampled captures. Physical touch, screen-reader timing and subjective reading speed still need device review. Full application and Worker matrices remain for the next major milestone.

## File scope

AGENTS.md records the local commit convention. App coordinates arrivals, header reuse and the legacy gate. EncounterIntro and its CSS, Guardian and KingTrial handle reveals. CharacterStage, HexerEncounterScreen, QuestEncounter, CaravanDelivery, Cartel, ItemRewardScreen and Quest CSS handle decisions and receipts. MerchantScreen, Merchant CSS and CurrencyTransfers handle the visit. RunMapTransition and ShopScreen handle arrival and inspection. MerchantLab and the Kingdom lab and fixtures provide local review. Browser specs cover those paths and share the optional playtestReplay helper with Phase 6B.

## Additional checks and resources

Five more browser checks passed in the sales and restoration batch, including keyboard Pelt review, refresh before sale, Draconian and Clockwork introductions and another Magnus settlement. Wanderer pressure reached defeat as the shortened batch timeout of 17.5 seconds expired. An isolated rerun with the normal timeout passed in 21.1 seconds including reload and solo retry, with unchanged assertions. The reproduction command for cFinal now also matches the later review-route case originally run in cMore.

Sequential monitor samples peaked at 1,834 MiB private for the browser tree and 1,670 MiB for the two Worker cases. Available RAM stayed at or above 8,870 MiB. Peak system commit was 40,264 of 81,904 MiB and high local TCP ports peaked at 322. System TIME_WAIT went from 31 to 105. The unrelated pre-existing port 4000 Vite process stayed at 4,268 MiB with 1,701 → 1,707 handles and only its listener. It was left untouched. The prior Phase 6B review server was replaced by a monitored guest-only, watch-free Vite on 127.0.0.1 port 5174, Phase 6C PID 13832 started 2026-12-23 11:06:20 local. It returned HTTP 200 and sampled at 275 MiB and 1,690 handles. No other review service is required.

The repository size audit reported approximately 10.2 MB projected, no duplicate binaries and no new large files. Git whitespace checks passed. No gameplay or balance decision is outstanding. Review whether the single Treasury acknowledgment and the 3.75-second Standard reveal feel right on a phone.
