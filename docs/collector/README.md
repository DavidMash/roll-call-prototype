# The Collector · Phase 3B.1

The Collector is an optional Uncommon encounter from Chapter 2 in rules revision 8. The Caravan also becomes eligible in Chapter 2. When both characters qualify, the existing weights of 50 and 32 give the Collector 39.02% of ordinary encounters and the Caravan 60.98%. For example, the 40% Chapter 2 encounter roll gives a 15.61% Collector chance overall. Later Chapter encounter rates remain 55%, 70%, 80% and 90%. An ineligible character drops out before selection.

## The request

One seeded request is frozen between the Chapter introduction and the map. The generator uses only permanent effects from the ordinary Dice Shop catalog. It removes quantities already owned and excludes the previous Collector request type whenever another type qualifies. Declining leaves the contract in the journal, so the next Collector visit remembers it. The remaining rarity weights are normalized, then a type and one of its eligible quantities are drawn uniformly. If every remaining rarity has zero weight, the first eligible tier in ordinary rarity order is used.

| Favor at generation | Common | Uncommon | Rare | Legendary | Mean requested levels |
|---:|---:|---:|---:|---:|---:|
| −3 | 80% | 20% | 0% | 0% | 3.70 |
| −2 | 65% | 30% | 5% | 0% | 3.40 |
| −1 | 50% | 35% | 15% | 0% | 3.03 |
| 0 | 40% | 30% | 25% | 5% | 2.65 |
| +1 | 25% | 35% | 30% | 10% | 2.28 |
| +2 | 15% | 25% | 40% | 20% | 1.83 |
| +3 | 5% | 15% | 45% | 35% | 1.38 |

Means assume every type and quantity is eligible. Existing holdings can change both the rarity mix and the mean. Common quantities are 3–5, Uncommon 2–3, Rare and Legendary 1. Common and Uncommon requests award one Item selection, Rare and Legendary two. Favor at +2 or +3 adds one at generation, up to three. Nothing is granted on acceptance.

## Dice Shop simulation

For three independent offers, natural set probability is `p = 1 − (1 − rarityShare / tierSize)³`. The generator first rolls its usual offers. For an active, incomplete contract, if the requested type is absent, it replaces one uniformly chosen slot with conditional probability `(target − p) / (1 − p)`. The target adds 10, 30 or 50 percentage points at depths 1, 2 or 3+, caps at 50%, and preserves a naturally higher rate. IDs are retained. The replacement has its normal rarity and purchase price. The private draw is addressed by seed, contract ID, Shop visit and depth. Paid and free rerolls both count. Initial offers and other categories follow their existing rules.

Each cell shows the target and the measured percentage across **40,000 seeds**. The deterministic test uses the ordinary set generator and the same assistance function as the live Shop.

| Representative request | Initial | First reroll | Second reroll | Third+ |
|---|---:|---:|---:|---:|
| Golden (Common) | 25.06 / 25.00 | 35.06 / 34.45 | 50.00 / 49.83 | 50.00 / 50.09 |
| Magnetic (Uncommon) | 20.85 / 20.59 | 30.85 / 30.51 | 50.00 / 49.67 | 50.00 / 49.55 |
| Tank (Rare) | 3.85 / 3.76 | 13.85 / 14.19 | 33.85 / 34.28 | 50.00 / 50.34 |
| Magic (Legendary) | 1.99 / 1.93 | 11.99 / 11.82 | 31.99 / 31.92 | 50.00 / 49.89 |

Inventory changes take effect on the next reroll. Buying the requested Die leaves the other offered Dice in place. Starting a new visit resets depth. There is no assistance indicator in the game.

## Payment and balance

Payment uses the requested permanent component’s base salvage times surrendered levels times 1.5. The final combined amount is rounded to the nearest 5G below 100G, 10G below 500G, 50G below 1,000G or 100G thereafter. Ties round upward, positive payments start at 5G and zero stays zero. The calculation uses integer arithmetic and saturates at the game's safe Gold limit. The Caravan applies the same final rounding in revision 7 using its 10G failed and 20G successful per-level rates. Its direct sell rate stays 5G.

| Requested rarity | Mean levels | Mean cost buying every level | Mean Gold for delivering exactly the request |
|---|---:|---:|---:|
| Common | 4 | 50G | 31.67G |
| Uncommon | 2.5 | 40.63G | 33.13G |
| Rare | 1 | 28G | 24G |
| Legendary | 1 | 40G | 30G |

These estimates assume uniform eligible types, no initial holdings, undiscounted purchases and no reroll expenditure. From neutral, expected requested levels are 2.65, purchase cost about 41.19G and payment about 30.10G. Paid Shop rerolls start at 3G and double. The Item entitlement and utility of a Die before handover can justify a cash loss. Mirror and Missing Link are exceptions where a direct 20G purchase can yield a 25G handover before reroll costs. Free purchases and pre-owned specimens further reduce acquisition costs.

Golden II and Golden I together pay 25G for three levels. Keeping Golden I and handing over Golden II pays 15G and no Items. Returning two Golden II Dice pays 30G. A Clone Machine can add eligible levels for payment or complete the request, consuming the Item and an inventory slot. Vintage appreciation earns no additional collection compensation, including when Vintage is requested. Forging and Fusion preserve permanent effect quantities. Surrendering a mixed Die also gives up its unrelated effects, appreciation and future use. A Cursed specimen incurs no removal charge. Retaining valuable combinations is a meaningful alternative to a full handover.

## Settlement, saves and history

Round and Shop Quest views count the current Roster and Storage directly. A sale, retreat or Bust leaves the contract recoverable. At Chapter end the prepared Shop is retained while the player selects whole physical Dice. The persisted review contains qualifying IDs, slots, permanent component identities and levels, selected IDs, and a decision version. A selection, cancellation or review invalidates older commands. Before commitment the engine compares the snapshot with current ownership, computes the payment, records the receipt and removes only the chosen Dice. Empty-Roster recovery is shared with the Caravan.

| Decision | Gold | Item selections | Favor change |
|---|---:|---:|---:|
| Decline offer | 0 | 0 | 0 |
| Deliver enough | Rounded payment | Frozen allowance | +1 |
| Deliver fewer | Rounded payment | 0 | 0 |
| Find nothing | 0 | 0 | 0 |
| Keep an incomplete collection | 0 | 0 | −1 |
| Keep a complete collection | 0 | 0 | −2 |

The shared journal holds requests and receipts through Time Machine and checkpoints. The existing IndexedDB, portable cloud snapshot and action-ledger formats carry selection state and the prepared Shop. The history records physical handovers, surrendered levels, and actual Gold. Revision 7 retains its original Chapter 3 debut for the Collector and Caravan-only Chapter 2. Revisions 1–6 retain their original character pools and payment rules. Previously issued Dailies use their stored ruleset and seed.

## Try it locally

Run `npm run dev` and open the [Quest lab](http://127.0.0.1:5173/quest-lab). Choose a **Collector ·** fixture.

- **Chapter introduction** starts in the final Shop of Chapter 2. Enter the next Chapter, accept the request, and play to the next Shop or settlement. The ordinary-game browser test uses this same starting build with the seed `collector-chapter-248`.
- **Common**, **Uncommon**, **Rare**, **Legendary**, **Favored** and **Distrusted** show predetermined offers. The Common fixture starts with Golden II for a request of three.
- **Initial Shop**, **first**, **second** and **third reroll** exercise Shop progression. **Fulfilled in Shop** and **sold specimen** show ownership crossing the threshold at depth two.
- **Complete collection** has two Golden II Dice. Select one to voluntarily deliver less, both to return a surplus, or keep everything. **Partial collection** and **no specimens** show the other outcomes.
- **Forged specimens**, **Cursed specimens**, **Vintage appreciation** and **surrender entire inventory** exercise physical removal, special dialogue, valuation and Roster recovery.
- **Partial Item rewards** resumes a three-choice entitlement after one claim. **Time Machine** opens the Shop with the contract active. Refresh during selection or confirmation to restore the same decision.

[Offer](offer.png) · [Active Quest](active-quest.png) · [320 px selection](selection.png) · [Forged warning](forged-warning.png) · [Complete handover](complete-handover.png) · [Partial handover](partial-handover.png) · [Refusal](refusal.png)

## Implementation files

| Area | Files |
|---|---|
| Requests, ownership, payments and rules compatibility | `src/game/{collector,questPayment,questInventory,quests,rulesRevision,cargoEconomy,caravan}.ts` |
| Shop generation, engine commands, receipts and history | `src/game/{diceEconomy,effects,engine,runHistoryV2,runHistoryV2Renderer}.ts` |
| Encounter, selection and Die Details entry points | `src/components/characters/{CollectorCollection,QuestEncounter}.tsx`, `questEncounter.css` |
| Quest lab | `src/dev/characters/{collectorStart,collectorFixtures,questFixtures}.ts`, `QuestLab.tsx`, `CargoWorkbench.tsx` |
| Automated verification | `src/game/{collector,runRepository}.test.ts`, `server/dailyRunVerifier.test.ts`, `tests/{collector,caravanChapter}.spec.ts`, `tests-worker/cloudflareWorker.spec.ts` |
| Documentation | This report, its seven review captures, and the rounding note in `docs/caravan/README.md` |

## Verification

For the revision 8 Chapter 2 adjustment, typecheck, the production build and all 1,404 unit and integration tests passed. Daily replay covers seeds for both characters and a skipped encounter under revisions 7 and 8. Both ordinary Shop-to-Shop character browser tests passed.

The original Phase 3B.1 comparison checkout was commit `4af10ec`. Typecheck and the production build passed. The production output excludes the lab scenarios and their seed search.

| Automated check | Result |
|---|---|
| Full unit and integration suite | 1,400 passed across 121 files. The unchanged checkout passed 1,356. |
| Focused browser flows | All 9 passed across two invocations, including the ordinary Chapter transition, purchase, collection and prepared Shop return. Coverage includes 320, 390, 430, 768 and 1280 px. |
| Full application browser suite | 382 passed and 6 failed. A further Quest lab test added after suite collection passed separately. The unchanged checkout had 374 passes and 7 failures. |
| Local Worker tests | All 30 passed across two runs, including cross-device recovery and Daily replay. The oversized Daily upload initially reached the existing 90-second timeout under concurrent load and passed in isolation. |
| Probability simulation | Each of 16 type/depth measurements was within 0.62 percentage points of its target. |

All six remaining browser failures reproduced on the unchanged checkout. They cover the forged loadout editor, Chameleon sweep, Large Straight playback timing, the one-Life and two-Life Bust boards, and independent Rive playback cues. The baseline also intermittently failed the 390 px character gallery check, which passed in the updated suite. The automated runs exercised the economy and settlement rules. Player spending and willingness to surrender valuable Dice still need playtesting.
