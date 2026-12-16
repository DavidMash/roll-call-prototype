# Phase 3A.2 · Character and Quest foundations

Gameplay revision 11 moves The Hexer into the Chapter character pool and retires Hexer Lure. This document describes the earlier phase. [Current encounter and compatibility rules](../chapter-hexer/README.md)


## Try a Quest locally

Run `npm run dev -- --port 5173 --strictPort` in the checkout, then open [the Quest lab](http://127.0.0.1:5173/quest-lab). The [approved character gallery](http://127.0.0.1:5173/character-gallery) is also available in development.

1. Choose **High Risk delivery** and press **Enter next Chapter**. For the initially selected Standard delivery, press **Reset fixture** first.
2. Watch the Chapter introduction, advance or skip dialogue, then make a separate decision. After acceptance, continue through the map and open **Quest** in the Round.
3. **Play to next Shop** plays legal Hands and handles the intervening screens. Check the updated counts. Tap a Cargo Die for its existing Die Details and glossary.
4. **Play to settlement** takes the contract to the final Shop. Settle for the quoted payment, take one Item, and refresh. The same choices return with one card marked **Taken**.
5. Finish the reward or choose **Skip Remaining**. The same Shop visit resumes. With Standard delivery, complete two successive contracts and inspect the third offer to see the increased allowance.

| Fixture | What to inspect |
| --- | --- |
| Standard delivery | Optional acceptance, decline, one Item, and Favor earned over successive Chapters |
| High Risk delivery | Bust condition, two Items, and a partially claimed reward |
| Favored delivery / Favored High Risk delivery | Two or three Items respectively, determined before acceptance |
| Incomplete delivery | A shortfall at the deadline, a partial Gold quote, and no Items |
| Failed objective | A failure recorded on the first clear. Use **Play to next Shop** to see it before settlement |
| Mandatory encounter | The Cartel requires acceptance. A separate decision at settlement can still be refused |
| Automatic settlement | A successful contract opens its Item rewards without a final dialogue decision |

The lab uses deterministic seeds, boosted Hand levels for fast play, illustrative progress and fixed payment quotes of 35 or 12 Gold. Its isolated IndexedDB database is `roll-call-development-quest-lab`. Refresh resumes the saved fixture. Reset starts a fresh fixture run. The laboratory supplies the behavior registry to the same resolver and Item UI as the game.

In the game, the clipboard **Quest** button occupies the HUD title area above the Chapter/Round indicator while a contract is active or failed. The existing scorecard, inventory slots and Shop navigation keep their space at 320 px. Opening the modal is a local UI action.

## Chapter sequence

**Opening.** Leaving the preceding final Shop commits `NEXT_CHAPTER`. The resolver checks the ordinary opportunity and presents the existing Chapter introduction. With an encounter, it waits before emitting the map or rolling Dice. Acceptance or decline then calls the existing Round-opening path. The map precedes the first opening throw. With an empty pool or a miss, the existing single-command introduction, map and opening sequence runs directly.

**Settlement.** On the Chapter Boss clear, Round summary, any Inferno meter/evaluation and earned Inferno rewards, the existing Hexer check/encounter, and the Chapter Flame reward follow their usual rules. The resolver generates the final Shop and its offers once. Before Shop interaction, a matching active or failed Quest receives a frozen settlement quote. Confirmation, refusal or automatic settlement resolves it. Chapter-end Item rewards resume that exact Shop, including its visit ID and offers.

The settlement owner supplies the continuation to `Resolver.beginQuestSettlement`. The default is `resumeShop`. `openShop` uses the normal Shop-opening path. `postRound` retains the committed Round summary and resumes the existing post-Round destination selector. An engine test exercises a Quest reward followed by a distinct Mini-Boss Item reward. Every continuation runs after the last acquisition or skip.

## Catalog and generation

| Ordinary character | Rarity | First Chapter | Offer |
| --- | --- | ---: | --- |
| Caravan, Pilgrim, Hunter | Common | 2 | Optional |
| Collector | Uncommon | 2 (3 in revision 7) | Optional |
| Gambler | Uncommon | 3 | Optional |
| Broker | Uncommon | 4 | Optional |
| Cartel | Rare | 5 | Mandatory |
| Hitman | Legendary | 8 | Optional |

Police, Enforcer, Hexer and Inferno have special encounter identities. Eight ordinary IDs can participate in the ordinary lottery. The Caravan is registered from revision 5 and the Collector from revision 7.

| Chapter | 1 | 2–4 | 5–9 | 10–14 | 15–20 | 21+ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Encounter probability | 0% | 40% | 55% | 70% | 80% | 90% |

Selection first filters registered behaviors by Chapter, run exclusions and their eligibility predicate. The initial rarity weights are **50 Common, 32 Uncommon, 15 Rare, 3 Legendary**. Only available tiers contribute weight. Within the selected tier, each eligible character has the same chance. An eligible character may return in consecutive Chapters.

The Chapter number, run seed and semantic RNG domain address the opportunity and character draws. Separate `parameters` and `difficulty` streams are scoped to the chosen character. Future observation hooks receive an event-specific stream scoped to the contract, Round and attempt. Cosmetic state uses the existing portrait renderer. An empty pool draws nothing. The Chapter presentation record and the journal of attempted opportunities prevent a second opportunity after reload or relocation.

## Contract, rewards and persistence

- A contract freezes its character, identity, Chapter, requirements, difficulty, expected payment and Item allowance at generation. It can also carry serializable character-specific data.
- The engine checks the contract ID, current phase and stage on every decision. Dialogue position, expressions, modal visibility and focus are local presentation state. Restoring the encounter can restart a dialogue line. Offer terms, acceptance and settlement are durable.
- An accepted contract can fail and remain open for a return visit. At the deadline the character can quote partial compensation. The settlement receipt is committed before awarding Gold or creating a reward screen. A refusal pays zero.
- Favor starts at zero per character per run. Optional decline changes it by zero. Success adds one, failure subtracts one and refusal subtracts three, clamped to −3 through +3. Settlement applies one change even if the objective failed earlier. At +2 the **next** generated contract qualifies for the extra Item. At −2 the relationship becomes Distrusted. Player-facing screens show the contract and its terms.
- The generation-time allowance is one, plus one for High Risk, plus one for Favored. Each successful settlement presents three frozen Phase 2 Items. Stock, stacking, active-slot protection, replacement, cancellation, skip and screen-based repetition all belong to the shared reward session.
- The optional Quest journal lives on the run, outside the rewindable Board. It owns opportunities, original contracts, committed failures, receipts, exclusions and Favor. Bust, Escape Rope and Time Machine use the existing checkpoints. The stable receipt links a partially claimed reward to the settled contract. Objective projections may follow restored inventory while a committed failure remains recorded.
- Local saves, IndexedDB and cloud envelopes use the same normalized state. Restoration validates contract identities, stages, progress, frozen quotes and reward linkage before accepting another claim. The existing cloud revision protocol still governs competing uploads.
- Run History records presented terms, progress, decisions and settlement. Quest lifecycle entries and settled payments remain identifiable after timeline changes. Replay uses the ordinary action journal and the registry pinned to that rules revision. Fixture replay starts from its fixture snapshot and uses the same preset.
- Historical save formats, snapshot versions and issued Daily rulesets stay in place. Runs without a Quest retain their old state shape. The local Worker verifier uses its existing authoritative seeded replay. Adding the first live character requires a new gameplay revision, with separate behavior registration for that revision.

## Integrating a character in Phase 3A.3

1. Implement a `QuestBehavior` for the stable character ID in `src/game/characters.ts`. `eligible` filters conditional availability. `generate` receives the state, independent RNG streams and current Favor. Return frozen terms, initial progress and any character-specific data.
2. Use `accepted` for acceptance grants, `measure` for objectives derived from current game state, and `observe` for irreversible events or per-Round progress. The supplied observation points are clear, Bust, retreat and settlement due. Add more domain events with the character mechanic that needs them.
3. Use `compensation` to calculate the final quote from the frozen requirements and current state. Use `settled` for character consequences after the receipt exists. Contract terms select automatic or decision-based settlement. Supply character-specific content through the shared encounter and Quest modal.
4. For the Caravan, count Cargo **effect levels** in Storage and the Roster. Validate shipment grants, cloning, forging, surrender and partial return with seeded engine tests. A future Fragile Cargo break check should use `leftHand(hand)`, including Left Hand Free Plays. Right Hands consume no break RNG.
5. Include the new revision in the shared Item reward capability checks. Pin finished registration to that revision in `liveRegistries` and run the same seed through the client and Daily verifier. Verify old Daily challenges against their original rules. The current fixture payments and accelerated progress are review inputs.

## Files

| Area | Files |
| --- | --- |
| Contract model, catalog, resolution | `src/game/characters.ts`, `quests.ts`, `types.ts`, `engine.ts`, `effects.ts`, `itemRewards.ts` |
| Recovery and history | `src/game/persistence.ts`, `runRepository.ts`, `runHistoryV2.ts`, `runHistoryV2Renderer.ts`, `runHistoryV2Summary.ts` |
| Player presentation | `src/App.tsx`, `src/components/TopHud.tsx`, `CurrencyTransfers.tsx`, `characters/CharacterStage.tsx`, `characters/QuestEncounter.tsx`, their stylesheets and `characters/portraits.ts` |
| Development | `src/main.tsx`, `src/dev/characters/QuestLab.tsx`, `questLab.css`, `questFixtures.ts`, `CargoManifest.tsx`, `CaravanShipment.tsx`, `CharacterGallery.tsx`, `gallery.css` |
| Verification | `src/game/quests.test.ts`, `tests/questFoundations.spec.ts`, `tests/cloudSave.spec.ts`, `tests-worker/cloudflareWorker.spec.ts` |

## Verification

The unchanged-checkout baseline at `f5082e0` passed 1,277 unit/integration tests. Its full browser run passed 346 of 352. The six failures concerned the Rive asset digest, the Chameleon pip sweep, Large Straight playback duration, the one-Life and two-Life Bust score assertions, and independent Rive playback cues. A targeted repeat on that same baseline also reproduced intermittent Inferno countdown failures at both playback speeds.

The implementation passes `npm run typecheck`, `npm run build` and all 1,295 unit/integration tests. Eighteen added engine cases cover the catalog, fixed seed outcomes, grants, progress projections, failure recovery, settlement continuations, Favor, Time Machine, replay and portable restoration. The player-facing checks use the real Round and Shop at 320, 390, 430, 768 and 1280 px. A two-context browser test transfers a partially claimed contract through the mocked account transport and opens the existing Shop on the second device.

The focused Playwright run passed all 12 cases in `tests/questFoundations.spec.ts` and `tests/cloudSave.spec.ts`. The full browser run passed 353 of 362. All ten new cases passed in the full run. Six failures matched the baseline assertions above. The two additional Inferno countdown checks also failed on baseline reruns (three failures in four attempts). The ninth failure occurred during browser-context teardown when simultaneous runners used the same trace directory. The whole-die details case passed separately with its assertions intact.

All 25 local Worker cases passed together with their default timeouts when run after the browser suite. During concurrent verification, the oversized Daily upload timed out on both the baseline and the implementation. The new Worker test exercised the actual D1/R2 path with a committed Quest receipt, a partially claimed Item screen and a second browser context. The production client build was checked for the lab route's fixture controls, storage identifier and seeded fixture implementation. These development-only strings were absent.

## Review captures

| Flow | Captures |
| --- | --- |
| Encounter and decision | [390 px](screenshots/delivery-offer-390.png) · [Desktop](screenshots/delivery-offer-desktop.png) |
| Active Quest and Cargo inspection entry points | [Active contract](screenshots/active-contract-390.png) · [Failed contract awaiting settlement](screenshots/failed-quest-430.png) |
| HUD placement | [Round at 320 px](screenshots/round-320.png) · [Desktop Shop](screenshots/shop-1280.png) |
| Chapter-end payment and Items | [Settlement](screenshots/settlement-390.png) · [Partially claimed reward after refresh](screenshots/restored-reward-desktop.png) |
