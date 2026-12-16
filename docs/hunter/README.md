# The Hunter · Phase 3B.2B

The Hunter is a Common, optional Chapter Quest starting in Chapter 2 with gameplay revision 10. The Caravan, The Collector and The Hunter share the existing encounter roll. A Hunt lasts through the current Chapter. Accepting it starts the normal map and opening roll without granting resources. Declining leaves Favor alone.

## PREY on the scorecard

The engine places PREY after committing the opening batch's physical faces. Opening reactions, including genuine Free Plays, can then act on the target. A deferred placement handles encounters such as the Warden when its initial choice has yet to expose an eligible Hand. Placement uses the run seed, Quest identity and global Round number. Movement has its own addressed direction draws indexed by Round and step. Neither consumes the streams used for Dice, Shops or encounters.

The path is the canonical Left and Right scorecard order, including unlocked bonus Hands. Chance and Pair are adjacent. PREY takes one random step, skips unavailable Hands, and reflects at the first and last eligible positions. With one eligible Hand it stays put. With none it has no target. A non-roll legality change moves an invalid target to the next eligible displayed Hand, looking back if necessary. The UI never shows the next direction.

Eligibility reuses the scorecard cycle’s structural Hand set, Boss exclusions and consumed-Hand rules. It does not require a currently playable combination. The Warden, Magician and broken Brittle Dice use the same available-Dice projection as the scorecard. Conjoined, Mirror and Missing Link still use normal qualification when a play is committed. Roll Call's existing physical roster-size gate applies before those qualification effects. The Fly can share a Hand with PREY.

| Authoritative event | Result |
|---|---|
| Initial or Warden opening roll | Place once after the faces land. |
| Manual, post-Hand, Live Cargo, Jumping Bean follow-up or Magician return batch | Move once if any Die actually rolls. Clockwork or Magic can control the face. |
| Mixed Heavy restraint releases and real rolls | Move once for the batch. |
| All restraints, all intercepted Tank rolls, non-roll face edits or scoring retriggers | No movement. |
| Committed manual Hand or genuine Free Play matching PREY | Capture before scoring consequences and follow-up rolls. The winning Hand can capture. Virtual rank plays can only capture a Hand on the scorecard. |

A captured target stays grey on its Hand. The scorecard moves a tracking paw between rows and identifies an offscreen target without forcing scroll. Reduced motion keeps the marker stationary and preserves status feedback.

## Pelts, rewards and recovery

Each Pelt is a physical, non-usable Quest Item with a 10G catalog override. The ordinary Item generator still draws from the original 22 families. An empty slot receives a Pelt immediately. A full inventory defers the decision until gameplay playback finishes. The player may sell a held copy and take the Pelt, sell the incoming Pelt for 10G, or leave it. If an active Item frees its slot during that scoring sequence, the engine collects the Pelt automatically. Active copies remain protected.

The full-inventory transaction is addressed by Quest ID and capture Round. An incoming sale reserves one receipt identity without first occupying a slot. Selling a held Pelt shows the actual before-and-after payment and Item selections. Swapping one Pelt for another yields the outgoing copy's 10G and preserves the delivery quantity.

| Delivered | Gold | Item selections | Favored selections | Hidden Favor change |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 | −1 |
| 1 | 25 | 0 | 0 | 0 |
| 2 | 50 | 1 | 2 | +1 |
| 3 | 100 | 1 | 2 | +1 |
| 4 | 150 | 2 | 3 | +2 |
| 5 | 200 | 3 | 3 | +2 |
| 6 | 250 | 3 | 3 | +2 |

The offer and Quest modal show the applicable Item column. The engine freezes Favored status at acceptance. The shared post-Boss settlement uses the physical Pelts still held, surrenders them, awards Gold and applies clamped Favor exactly once. The receipt retains the number delivered, and the history event identifies the surrendered copies. Eligible deliveries open a three-card reward session using the slots just released. Taking or skipping the remaining Items returns to the same prepared Shop and offers.

The saved Board contains the current target and movement step. The Quest journal, outside Round rollback, remembers each captured global Round and any pending Pelt. Only current Item ownership determines payment. Retry and Time Machine preserve collected or sold copies and Gold together. Revisited captured Rounds display their recorded Hand. An uncaptured revisit can still be hunted. Load and replay restore committed state without rerunning placement or acquisition. Revision 9 retains its previous encounter pool and Item sale rules. Earlier Daily challenges retain their issued rulesets. Storage and cloud formats stay compatible.

## Local review

Run `npm run dev` and open the [Quest lab](http://127.0.0.1:5173/quest-lab). Select **Hunter · Chapter introduction** and **Enter next Chapter** to play from the previous Shop. The Hand buttons, reroll buttons, inventory, Quest modal and Pelt dialog submit real engine commands. **Play to settlement** advances through gameplay and stops for incoming Pelt decisions. The other Hunter fixtures cover both section crossings, a grouped roll, separate Cargo rolls, a Curtain Call capture, a winning capture, full and all-active inventories, sale, Bust, retreat and Time Machine. Settlement fixtures cover every deliverable tier and Favored entitlement. A separate six-Pelt preview uses the same reward table. Five remains the normal inventory maximum.

[Introduction](screens/intro.png) · [Offer and reward schedule](screens/offer.png) · [Initial marker](screens/prey-placement.png) · [Chance to Pair](screens/chance-to-pair.png) · [Pair to Chance](screens/pair-to-chance.png) · [Capture](screens/capture.png) · [Captured marker](screens/captured.png) · [Pelt Details](screens/pelt.png)

[Full inventory](screens/full-inventory.png) · [Incoming sale with all slots active](screens/incoming-sale.png) · [Held sale warning](screens/held-sale.png) · [Progress](screens/progression.png) · [Settlement](screens/settlement.png) · [Tracking and inventory recording](screens/tracking.webm) · [Quest lifecycle recording](screens/quest.webm)

## Balance sample

The deterministic sample used 1,000 six-Round Chapters per configuration, standard basic d6s, no Boss or Flame modifiers, and either the normal or fully unlocked scorecard. It used the engine's PREY placement and movement and the normal legal-combination predicate. The policy captures on the opening faces when possible, otherwise rerolls the first Die once, excluding its previous face, and checks the moved target. It does not play out later Hands, scoring, or Cargo and Free Play chains. The numbers estimate that policy, rather than a player's Chapter win rate.

| Roster | Opening target playable, normal / all bonus Hands | Mean captures per Chapter, normal / all bonus Hands |
|---:|---:|---:|
| 3 | 45.2% / 32.2% | 4.33 / 3.18 |
| 4 | 46.6% / 36.5% | 4.04 / 3.47 |
| 5 | 43.2% / 39.7% | 3.62 / 3.57 |

For five standard Dice and the normal scorecard, assuming empty Item slots, retain up to capacity and immediately sell surplus captures:

| Capacity | Mean settlement Gold | Mean surplus sale Gold | Mean base Item selections |
|---:|---:|---:|---:|
| 3 | 89.93 | 8.45 | 0.96 |
| 4 | 117.23 | 2.99 | 1.51 |
| 5 | 129.63 | 0.51 | 1.75 |

Selling every capture under that policy averaged 36.21G and zero Item selections. Six captures sold immediately pay 60G. With three free slots, retaining three and selling three instead yields 130G and one base selection. With five free slots, retaining five and selling one yields 210G and three selections. Occupied slots and the sale value of the surrendered Items change the tradeoff.

Five separate roll events ended on the same Hand as a single grouped roll only 43.9% of the time on the normal five-Die scorecard. Extra rolls and automatic Free Plays can create additional chances to intersect PREY, but stop yielding Pelts after the first capture of that Round. Neither a retry nor a rewind increases the six distinct Round opportunities. Inventory pressure, especially the fourth and fifth slots, is the main playtesting question.

## Changed files

| Area | Files |
|---|---|
| Rules and economy | `src/game/{hunter,quests,effects,engine,items,itemRewards,types,rulesRevision,telemetry}.ts` |
| History | `src/game/{runHistoryV2,runHistoryV2Renderer,runHistoryV2Summary}.ts` |
| Game UI | `src/App.tsx`, `src/styles.css`, `src/components/{HandList,PreyTracker,ItemIcon,ItemInventory,ItemRewardScreen,ItemSaleOptions,ItemSaleReview,CurrencyTransfers}.tsx`, `src/components/characters/{Hunt,QuestEncounter}.tsx` |
| Development lab | `src/dev/characters/{QuestLab,HunterWorkbench}.tsx`, `src/dev/characters/{questFixtures,hunterFixtures}.ts` |
| Verification | `src/game/{hunter,caravan,runRepository}.test.ts`, `src/components/ItemInventory.test.tsx`, `server/dailyRunVerifier.test.ts`, `tests/{hunter,hunterChapter,caravanChapter,itemInventory}.spec.ts`, `tests-worker/cloudflareWorker.spec.ts` |

## Verification

| Check | Result |
|---|---|
| Typecheck and production build | Passed, including the Node server build. |
| Complete unit and integration suite | 1,441 passed across 123 files. |
| Hunter Playwright | 10 passed. Includes the ordinary Chapter 2 Shop-to-Shop run, both Chance/Pair crossings, the full-inventory decisions, and layouts at 320, 390, 430, 768 and 1280 px. |
| Local Worker and cloud | 32 passed. A further focused run passed all three cross-device, Daily and snapshot checks. |
| Fresh browser baseline at `e1485d3` | 389 passed, six failed. |
| Complete application browser suite | 398 passed, seven failed in the full run. One assertion included the new Quest Item in its ordinary catalog count. After correcting its scope and explicitly asserting that Pelt is Quest-exclusive, all 28 tests in the inventory spec passed. The six other failures reproduced on the baseline. |

The six outstanding tests cover the Dice Animation Tester loadout and Chameleon sweep, Large Straight playback timing (6,400 ms against an expected 6,000 ms), two Bust board snapshots and independent Rive effect cues. They are outside the Hunter change. Screenshots and recordings above were captured locally. Balance estimates use a fixed policy, and five held Pelts is the highest currently reachable settlement in ordinary play.
