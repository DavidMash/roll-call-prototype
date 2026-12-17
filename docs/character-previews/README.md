# Character encounter review · Phase 3A.1

From the checkout, run `npm run dev -- --port 5173 --strictPort`. [Open the local gallery](http://127.0.0.1:5173/character-gallery). Select a portrait to enter its encounter, use **Next line** to advance dialogue, and use the footer to replay an entrance, hold a pose or watch an exit. The preview selector switches characters. Escape returns to the gallery.

[Before and after, six portraits at the same scale](media/before-after.png) · [Gallery overview](media/gallery.png) · [Equal-scale comparison including the Hexer](media/comparison.png) · [Entrance and idle recording](media/encounters.webm)

| Portrait | Visual and motion cues |
| --- | --- |
| [The Caravan](media/caravan.png) | Five amber pairs surround a tilted speaker. A squint at the back and round eyes low in the frame break up the group. Members arrive, glance and blink at different times. |
| [The Cartel](media/cartel.png) | Two crimson flankers emerge before the broad, low-set leader. Sloping lids, inward glances and infrequent blinks keep the formation disciplined. |
| [The Collector](media/collector.png) | Unequal golden eyes lean closer to inspect the player. A single ring and handle frame the larger pupil. |
| [The Gambler](media/gambler.png) | Swept emerald lids frame diamond pupils. A quick shift of gaze and a one-sided wink give the expression its rhythm. |
| [The Broker](media/broker.png) | Fine cyan spectacles bridge two level, narrow eyes. The gaze moves slowly beneath a single cyan frame. |
| [The Wanderer](media/pilgrim.png) | Soft ivory lids droop above a smaller pair of eyes. The lead pair looks down and holds a long, prayer-like blink. |
| [The Hunter](media/hunter.png) | Angular ochre lids, slit pupils and a broken scar line frame a gaze that tracks, stops and snaps to a new point. |
| [The Hitman](media/hitman.png) | Two thin, pale slivers sit almost motionless. One stays in shadow. The slight change in aperture carries the expression. |
| [The Police](media/police.png) | A cap brim identifies the speaking officer. Red-lit and blue-lit flankers scan inward under a slow change in illumination. |
| [The Enforcer](media/enforcer.png) | Heavy red lids echo the Cartel. The pair opens at a distance and advances over 3.4 seconds to nearly fill the frame. |
| [The Hexer](media/hexer.png) | The original painted eyes, independent pupils, idle bob and speaking chuckle provide the reference performance. |

Additional pose captures show the [pleased Caravan](media/caravan-pleased.png), [speaking Collector](media/collector-speaking.png) and [approaching Enforcer](media/enforcer-approach.png).

## Delivery composition

[Open the Caravan delivery offer](http://127.0.0.1:5173/character-gallery#shipment). The fixed shipment asks for at least two Live Cargo Dice, one Heavy Cargo Die and one Fragile Cargo Die by Chapter’s end. The expected payment for those four Cargo levels is 80 Gold under revision 6. The standard reward reads **Choose 1 of 3 Items**. The [High Risk fixture](http://127.0.0.1:5173/character-gallery#shipment-high-risk) uses the existing two-selection High Risk configuration and warns that Busting fails the Quest. Accept and Decline change the preview response and the Caravan’s expression. Reset offer lets a reviewer try the other response.

The three illustrations are settled renders of the supplied Die artboard. Select any die to open Die Details. The preview starts at level 1. Changing the preview level updates the die art, effect values and terminology in the modal. Live Cargo gains three automatic rolls per level. Heavy Cargo requires one unlocking Manual Reroll per level. The −1 remaining-count inputs display a fully stocked die. The asset and WASM runtime load locally. The page can scroll to the controls on short phones.

Fragile Cargo has a 5% break chance per level when the die is played in a Left Hand, including a Left Hand Free Play. Right Hands are safe. Breaking permanently converts every Fragile Cargo level on the die into a Basic level, preserves all other forged effects, and fails an active Caravan delivery Quest.

For Phase 3A.3, classify the played Hand with the existing `leftHand(hand)` helper in `src/game/hands.ts` before considering a break. Skip the break check entirely for Right Hands so they consume no break-related RNG.

[320 px](media/shipment-320.png) · [390 px](media/shipment-390.png) · [430 px](media/shipment-430.png) · [768 px](media/shipment-768.png) · [1280 px](media/shipment-1280.png)

[High Risk on mobile](media/high-risk-390.png) · [High Risk on desktop](media/high-risk-1280.png) · [Cargo Die Details](media/cargo-details.png)

## Rendering notes

The live Hexer centers a WebP image inside SVG on a near-black screen. Two dark circles move independently of the painted lids. The whole pair bobs, and the second line adds a short chuckle and recenters the pupils. Its idle performance has no authored blink. The opening holds black for 600 ms, gives the first line 3.2 seconds and the second 2.2 seconds, then removes the eyes for the reveal. Reduced motion shortens those three beats to 50, 900 and 900 ms. The responsive name and dialogue use the game type family and centered layout. The live screen supports click, keyboard advance and Skip, with a Mantine Continue button at reveal. The Inferno supplies the other reference for layering lids, separate pupils and pose-specific imagery.

The new renderer composes pairs on a shared 480 × 174 SVG stage. Each eye uses a solid lid, a dark rim and a clipped geometric pupil. Each member has an aperture, depth, tilt and entrance cue. Nested groups let gaze, blink, expression and whole-pair motion run independently. Accessories belong to specific speakers. CSS runs the motion, and offscreen cards and hidden tabs pause. Reduced motion presents stationary expressions and an immediate exit. The reference preview uses the real Hexer component and its original speaking animation.

## Files

- `src/main.tsx` gates the lazy-loaded development route.
- `src/components/characters/portraits.ts`, `CharacterEyes.tsx` and `characterEyes.css` contain the roster, authored silhouettes, accessories and motion.
- `src/dev/characters/CharacterGallery.tsx` and `gallery.css` contain the comparison and encounter layouts, navigation and controls.
- `src/dev/characters/CaravanShipment.tsx`, `src/game/cargoCopy.ts` and `src/components/characters/CargoDiePreview.tsx` contain the delivery fixtures, level-aware descriptions and Rive bindings.
- `src/components/DieDetailsDialog.tsx` shares the game’s Die Details layout with the preview.
- `tests/characterGallery.spec.ts` exercises the gallery, responsive layouts, motion, controls and rendered Cargo canvases. Playwright writes fresh captures to its per-test output directory.
- `docs/character-previews/media/` holds the reviewed images and recording.

## Verification

Typecheck, production build and all 1,277 unit and integration tests passed. All 11 focused browser tests passed, including the gallery, original Hexer, live Die Details and nested glossary interactions. Playwright checked all portraits at 320, 390, 430, 768 and 1280 px. At each width it opened all three Cargo dice, changed the level, checked scaled copy and returned keyboard focus to the die. The stationary Hexer produced byte-identical portrait captures before and after the refinement. The production client excludes the gallery.

For design review, check the small companion and the Hitman at phone size, then compare the Caravan and Cartel arrivals in motion. Their timing is as important to recognition as their silhouettes.

The [dialogue review](http://localhost:4000/character-gallery#dialogue) includes the Wanderer's current name and spoken lines. The original portrait capture predates the rename.
