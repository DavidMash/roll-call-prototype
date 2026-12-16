# Cargo Dice · Phase 3A.3

Cargo Dice are permanent, composable collectible effects. Their only source in this phase is the local development tools. Ordinary Shop generation still uses the same ordered pool. The Caravan’s live Quest registry remains empty.

| Effect | Rule at level L | Default body / pips |
| --- | --- | --- |
| Live Cargo | An available Roster Die rolls after each of the first 3 × L qualifying Hands each Round. The opening roll leaves the allowance stocked. | #C0793B / #371D15 |
| Heavy Cargo | The first L Manual Reroll selections each release one restraint and hold the face. The following selection rolls normally. | #4C647C / #FFF8DE |
| Fragile Cargo | A physical participant in a Left Hand has a min(100%, 5% × L) break chance. A break converts its Fragile levels into Basic after scoring. Right Hands spend no break RNG. | #DEB173 / #462618 |

In revision 6, each Cargo component contributes **5 Gold per permanent level** to the ordinary sale price. The Caravan independently pays **10 Gold per returned level** after failure and **20 Gold per returned level** on success. Revision 5 runs retain their original economy. See the [Caravan shipment examples](../caravan/README.md#gold-and-balance). Its Forge weight starts at **5**, increasing by one per extra level. For example, combining distinct level-I Cargo effects costs 25 Temper before applicable discounts. Fusing two copies of one level-I effect costs 2 Temper under ordinary Fusion pricing. The catalog’s nominal 30 Gold purchase price is never offered in the ordinary Shop.

## Play the fixtures

The original Cargo fixtures exercise revision 4 sale prices. Use the live Caravan fixtures to review the current economy.

Run `npm run dev` and visit [Quest lab](http://127.0.0.1:5173/quest-lab). The lab uses its own IndexedDB database. Refreshing restores committed gameplay state.

- **Cargo · survival** starts with all five Roster faces showing two. Play Twos with the selected Fragile I + Clockwork I Die to see the reproducible survival. Play a Pair on a fresh fixture to see a safe Right Hand.
- **Cargo · guaranteed break** gives that same Die Fragile XX. Play Twos to see the packaging break and inspect Basic XX + Clockwork I. The Quest button shows the failed objective. Play to settlement exercises the existing fixture settlement. Chance is trained for a quick clear when advancing the Chapter.
- **Cargo · inventory and sale** starts in the Shop with an active contract, a spare Live Cargo Die in Storage, a Cursed Heavy Cargo + Hollow Die in the Roster, Temper, and a Clone Machine. Sell the spare to see a surplus sale. Inspect the sale of Heavy Cargo II for the shortage warning, then cancel. Cloning Heavy II first makes the original available for a surplus sale. Use the usual Shop slot controls and Forge sockets to move or combine Dice.
- [Cargo Dice editor](http://127.0.0.1:5173/cargo-dice) opens the existing Dice animation tester with editable levels, individual Cargo Dice, and a three-effect Cargo combination. Start the test Round to use its normal selection, scoring, reroll, and Die Details controls.

## Resolution and persistence

- Genuine Hands resolve once through the same Hand resolver for manual plays, Curtain Call, and Jumping Bean. Fragile uses the physical scoring participants, including a Hitchhiker who joined the Hand, and the existing `leftHand(hand)` classification, including virtual ranks. Conjoined, Lone Wolf, Jealous, and scoring retriggers preserve one break check per participating Die. An infected face suppresses Cargo when the Die participates. Infection received *after* scoring does not retroactively cancel that Hand’s check.
- Live spends its charge before issuing an ordinary effect-generated roll batch, before the normal post-Hand reroll. Magnetic, Clockwork, Tank, and Jumping Bean use their existing controller and reaction order. A deployed Tank can hold on a Live roll attempt. Free Plays can trigger Live again. Finite Live and Bean budgets decrease before new work is queued. Winning Hands skip the Live batch. Storage, Warden restrictions, and broken Brittle Dice use existing active-Roster eligibility.
- Manual Reroll pricing and Flywheel apply to the original selection. Each Heavy Die releases independently. Only genuinely rolling Dice enter the face-resolution batch, Curtain Call, Jump Start, or Magic selection. A held Die cannot earn Lightning Strike Charge. Opening, forced, and automatic rolls leave restraints intact. Rewinder restores refillable effect activations. Cargo’s scheduled Hand counter and paid restraint progress remain scoped to the Round.
- A Fragile break retains the physical Die ID, face, lineage, other effects, and their runtime. Existing Basic levels absorb the converted levels. The component change is also applied to the Round checkpoint. An active Caravan contract transitions once to objective failure. Settlement, Favor, rewards, and other Cargo remain available to the normal Chapter-end system.
- The two Round counters use the existing per-effect runtime. Permanent components, checkpoints, the Quest journal, and action history use the existing local, IndexedDB, and portable cloud formats. Fragile draws use the addressed `die.fragileCargo.break` domain and physical Die ID. Cargo adds no draws to a Cargo-free game. No save migration or new rules revision was needed. Replays of development runs require their fixture starting snapshot.
- The Rive view model receives each permanent component independently, including explicit zero for absent components. Unavailable preview counters receive −1. Exhausted or unlocked Round counters receive zero. A Heavy release sends its cue without a roll command. The Fragile break cue fires on the bound packaging before its new components and finish are written. Restored state initializes the artwork without replaying old cues. The supplied Rive binary was used as authored.

## Accounting for Phase 3A.4

`cargoInventory(inventory)` measures permanent Live, Heavy, and Fragile levels, total levels, physical Dice, and Cargo-only Gold value across Roster and Storage. `cargoValue(die)` prices just the Cargo components. Both work on Forged, Fused, cloned, retained, or Cursed Cargo. Die valuation shows the component amount independently from Forge complexity, Vintage, and Curse liability.

Use the requirement IDs `live`, `heavy`, and `fragile` on a Caravan contract. Its default progress projection reads ownership after each completed command. Character-specific `measure` hooks still take precedence, including the earlier lab fixtures that simulate their objectives. Only a confirmed sale crossing a required threshold or an eligible Fragile break commits failure. Staging Forge ingredients, moving Dice, opening the sale dialog, and canceling a sale preserve eligibility.

For Phase 3A.4, evaluate an accepted handover against one ownership snapshot. Calculate compensation from the Cargo component values of the surrendered Dice, then remove those Dice in one settlement transaction. The existing settlement receipt and frozen Item allowance can govern the payout, including cases where the player retained surplus or Cursed Cargo.

## Visual evidence

[Round with all three Cargo types](cargo-round.png) · [Fragile destruction in Numbers Mode](fragile-break.png) · [Mixed Cargo after a break](forged-survivors.png) · [Exhausted Live Cargo](exhausted.png) · [320 px Die Details](details-320.png) · [Mobile sale warning](sale-warning.png) · [Recorded break, roll and restraint release](cargo-playback.webm)


The pictured break is a live Rive canvas. The packaging is mid-destruction while the new Basic + Clockwork finish is visible. In the separate mixed-Cargo capture, the same process retains Live I, Heavy II, both restraints, the rope border, and the Clockwork attachment. Sampling the rendered Live canvas 36 times at 45 ms intervals showed its top edge moving across rows 29–34 of a 128-pixel sample when stocked. Every exhausted sample landed on row 32.

## Verification

| Check | Unchanged checkout `8ee5414` | Phase 3A.3 |
| --- | --- | --- |
| Typecheck and production build | — | Both passed. Vite reported its existing bundle-size warning. |
| Full unit and integration suite | 1,295 passed | 1,318 passed across 119 files |
| Focused Playwright | — | 23 passed, including all 11 new Cargo cases |
| Full Playwright | 356 passed, 6 failed | 366 passed, 7 failed, including a previously intermittent Inferno check. All 11 Cargo cases passed. |
| Local Cloudflare Worker | — | 26 passed with the normal 90-second test timeout, including fresh-device Cargo restoration through D1/R2 and oversized Daily sync. |

Six full-browser failures reproduced on the unchanged checkout. They concern the Dice editor’s pinned Rive digest, the Chameleon pip sweep, Large Straight playback timing, the one-Life and two-Life Bust score displays, and independent Rive playback cues. The seventh, the instant-speed Inferno countdown, also failed in **two of three** isolated repetitions on the unchanged checkout. It passed all three isolated repetitions on the implementation. The earlier [Quest foundations report](../quest-foundations/README.md) also records that intermittency. The full-suite comparison used frozen source snapshots. The authored Rive file and existing browser assertions are unchanged.

The Cargo checks cover rendered canvas pixels in Pips and Numbers Mode, the actual Round tray, IndexedDB restoration, the Forge, and Die Details at 320, 390, 430, 768, and 1280 px. The Worker ran locally with emulated D1 and R2. Its oversized Daily upload timed out during an earlier concurrent run and passed when the complete Worker suite ran separately.

## Changed files

| Area | Files |
| --- | --- |
| Catalog, economy, and copy | `src/game/types.ts`, `specialDice.ts`, `cargo.ts`, `forge.ts`, `diceEconomy.ts`, `dieFinish.ts`, `specialDiePresentation.ts`, `effectDescriptions.ts`, and `cargoCopy.ts` in the same directory. The approved copy moved from `src/dev/characters/cargoCopy.ts`. |
| Resolution, commands, and Quest state | `src/game/effects.ts`, `engine.ts`, `items.ts`, `resolution.ts`, `quests.ts`, and `runHistoryV2.ts`. |
| Rendering and gameplay UI | `src/RiveDice.tsx`, `src/game/riveDicePresentation.ts`, `src/App.tsx`, and `src/components/{RoundScreen,ShopScreen,DieTypeLabel,DieManagementPresentation,LightningStrikeModal,MagicRerollModal}.tsx`. |
| Development fixtures | `src/main.tsx`, `src/DiceAnimationTester.tsx`, and `src/dev/characters/{CargoDiePreview,CargoManifest,CargoWorkbench,QuestLab}.tsx`, `cargoFixtures.ts`, `questFixtures.ts`, and `questLab.css`. |
| Tests | `src/game/{cargo,RiveDice,dieFinish,specialDice,effectDescriptions}.test.ts`, `tests/cargo.spec.ts`, and `tests-worker/cloudflareWorker.spec.ts`. |
| Documentation | This report and its captures, and the shared-copy location in `docs/character-previews/README.md`. |
