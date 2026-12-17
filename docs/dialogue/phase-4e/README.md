# Character dialogue review

Open the [dialogue gallery on the running local server](http://localhost:4000/character-gallery#dialogue). When starting a fresh server with `npm run dev`, append `/character-gallery#dialogue` to its printed URL. Select a character and an occasion. **Next line** advances a multi-line exchange. The gallery runs entirely in memory. The existing Quest, Hexer, Merchant and Inferno screens remain the places to review a complete decision.

## Where to find the writing

| Speaker | Spoken material and selection |
| --- | --- |
| The Caravan | [First greetings, Cargo decisions, and settlement lines](../../../src/game/caravan.ts) and [returning greetings](../../../src/game/encounterDialogue.ts). The manifest continues to supply the actual quantities and payment. |
| The Collector | [First introductions, generated Die requests, handover and refusal replies](../../../src/game/collector.ts) and [returning greetings](../../../src/game/encounterDialogue.ts). The generated type, article, quantity and Die/Dice form stay with the contract. A partial collection, Forged specimen or Cursed specimen keeps its own reaction. |
| The Hunter | [First meeting and Pelt settlement](../../../src/game/hunter.ts), [returning greetings](../../../src/game/encounterDialogue.ts), and [decision reactions](../../../src/components/characters/QuestEncounter.tsx). Settlement reads the actual held Pelts. |
| The Hexer | [Original Manifestation and Affliction exchanges](../../../src/game/hexer.ts) and [contextual remarks](../../../src/game/encounterDialogue.ts). Affliction keeps the line about changing an existing Die. |
| The Merchant | [Greetings, refresh and specialty lines, purchase and departure reactions](../../../src/game/encounterDialogue.ts). The [purchasing screen](../../../src/components/merchant/MerchantScreen.tsx) chooses brief reactions as transactions occur. |
| The Inferno | [Chapter greetings and observations](../../../src/game/infernoDialogue.ts), [closing dialogue](../../../src/components/ChapterInferno.tsx), [performance](../../../src/components/InfernoMeterScreen.tsx), [Deal](../../../src/components/InfernoEvaluationScreen.tsx), [rewards](../../../src/components/InfernoRewardScreen.tsx), and [Gift or refusal](../../../src/components/FlameSelectionScreen.tsx). |
| The Wanderer | [Approved gallery name and preview conversation](../../../src/game/characters.ts). The existing `pilgrim` identifier continues to address the original artwork. |

## When a line can play

- First meetings retain their introductions. Returning Quest greetings rotate using the number of previous contracts from that issuer, including declined offers. The selector checks the previous opening line before repeating a greeting. Favor of +2 unlocks familiar greetings. At −2 or below, the Caravan can greet the player more cautiously.
- A hash of the run seed, speaker and Chapter permits an occasional observation in approximately one quarter of cases. This read-only calculation has no gameplay RNG stream. A matching kingdom takes precedence for the Caravan in Draconian, the Collector in Militant, the Hexer in Corrupted, and the Merchant in Clockwork. A missing kingdom falls through normally.
- Later observations begin at Chapter 8. The Hexer can remark on a completed Inferno visit or at least two accepted Deals. The Merchant uses the visit’s frozen benefits for the complimentary refresh and specialty lines. Purchases never add dialogue steps.
- The Inferno can remark on one remaining Life, at least two recorded Deal refusals, a completed or refused delivery, meeting the Collector, a settled Hunt delivering at least two Pelts, or a committed Hexer Curse in that Chapter. These observations share the occasional gate. Chapter 1 always has its dedicated greeting. Later ordinary greetings introduce “we” without adding encounter stages.
- Revision 15 Quest offers and Hexer encounters save their chosen text in their existing records. The Inferno saves its greeting key. The Merchant greeting comes from the seed, Chapter plan and frozen visit benefits. Restoring a screen follows its established presentation rules, including the Hexer’s committed reveal. This phase adds no save fields, gameplay rules revision, or narrative counters.

## Verification

The untouched Phase 4D snapshot passed all 1,547 unit and integration tests. The before-and-after comparison used 64 identical seeds and actions. It compared opening faces, two-Die Manual Rerolls, Chance scoring, 704 Chapter plans and character opportunities, generated contract requirements and allowances, Merchant and Item offers, all six Inferno evaluation tiers and a partially claimed reward. Both versions produced SHA-256 digest `31db0e53fb5ad099b6f19bcf4bb8544076a8bfdb1236409b0d4ea9af1ba6a4c8` for these gameplay projections. Dialogue text was excluded from the projection.

Typecheck and the production client and server builds passed. The full unit and integration suite passed all 1,557 tests. The unchanged checkout passed all 51 existing focused browser tests. The Phase 4E browser run passed all 57 tests across the gallery and six live characters. Six local Worker tests passed for cloud Quest settlement, committed Flame investment and Daily verification. Production bundle inspection found no dialogue gallery controls.

The review covers touch and keyboard advancement, reduced motion and widths of 320, 390, 430, 768 and 1280 px. The live Caravan test reopens a saved returning encounter and advances to the shipment decision. Representative captures include the [live Caravan](live-caravan.png), [Draconian greeting at 320 px](caravan-320.png), [Collector at 390 px](collector-390.png), [Wanderer at 430 px](wanderer-430.png), [Hexer at 768 px](hexer-768.png), and [Inferno at 1280 px](inferno-1280.png).

## Changed files

Production changes touch `src/game/{caravan,characters,collector,encounterDialogue,hexer,hunter,infernoDialogue,quests}.ts` and `src/components/merchant/MerchantScreen.tsx`. Development changes touch `src/dev/characters/{CharacterGallery.tsx,DialogueReview.tsx,gallery.css}`, `src/dev/merchant/stock.ts`, and the [gallery guide](../../character-previews/README.md). Verification lives in `src/game/encounterDialogue.test.ts`, `tests/dialogueReview.spec.ts`, and this directory.
