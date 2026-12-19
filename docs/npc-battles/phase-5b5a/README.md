# Phase 5B.5A — Competitive battle interface review

[Open the comparison](http://127.0.0.1:4005/battle-preview) · [Diagnostic lab](http://127.0.0.1:4005/battle-lab)

Run Vite locally on port 4005 or substitute your development origin. Pick A, B or C to keep the same battle and selection while comparing layouts. Open **Review** for the scene, playback and build controls. Restart with the circular arrow to repeat the fixture. Use a real viewport for exact measurements. The mobile links constrain the stage on a wide monitor. Desktop links need at least 960 CSS pixels.

## Design choice

The score differential takes the place of the ordinary Goal. Keep YOU on the right and the opponent on the left, with a separate indication of turn ownership and viewed board. Preserve room for the real scorecard, physical Dice and controls. No player portrait or new character art.

| Layout | Composition and tradeoff | Local capture |
| --- | --- | --- |
| [Mobile A · Compact](http://127.0.0.1:4005/battle-preview?surface=mobile&layout=A) | Eyes above the opponent's Dice use space occupied by the player's kit on the other board. Most room for Hands. | [390](../../../artifacts/phase-5b5a/screenshots/390-A.png) |
| [Mobile B · Portrait header](http://127.0.0.1:4005/battle-preview?surface=mobile&layout=B) | Eyes remain attached to the opponent's name. Stronger identity during long human turns. | [390](../../../artifacts/phase-5b5a/screenshots/390-B.png) |
| [Mobile C · Immersive](http://127.0.0.1:4005/battle-preview?surface=mobile&layout=C) | A centered portrait hangs over the contest. Good group visibility, less direct association with the left score. | [390](../../../artifacts/phase-5b5a/screenshots/390-C.png) |
| [Desktop A · Symmetrical](http://127.0.0.1:4005/battle-preview?layout=A) | Both scorecards and Rosters stay visible. Easy to compare resources and see the turn change. | [1280](../../../artifacts/phase-5b5a/screenshots/1280-A.png) |
| [Desktop B · Player focused](http://127.0.0.1:4005/battle-preview?layout=B) | The human gets most of the width. Tighter opponent scorecard, useful with a limited Hand list. | [1280](../../../artifacts/phase-5b5a/screenshots/1280-B.png) |
| [Desktop C · Shared stage](http://127.0.0.1:4005/battle-preview?layout=C) | One board at a time with room around the Dice. Less competing information, but comparisons take an extra switch. | [1280](../../../artifacts/phase-5b5a/screenshots/1280-C.png) |

Recommend A on phones and A on desktop. Decide whether persistent eyes merit the lost rows, whether simultaneous boards should begin at 960 px and whether long scorecards should keep natural page scrolling. Review the pace of the announcement and recovery feedback before refining reactions. All six options remain available.

## Playable scenes

These links use real command prefixes. Paused scenes hold the NPC for inspection. Resume to let the controller choose the next action. Restart if a previous session has progressed beyond the linked scene.

- [Human turn](http://127.0.0.1:4005/battle-preview?character=Hunter&first=human)
- [Read-only inspection](http://127.0.0.1:4005/battle-preview?view=opponent&character=Hunter)
- [Four to five AP · play Chance](http://127.0.0.1:4005/battle-preview?build=cycle&q=3&flurry=1)
- [Hunter](http://127.0.0.1:4005/battle-preview?character=Hunter&level=10)
- [Police](http://127.0.0.1:4005/battle-preview?character=Police&view=opponent&layout=C)
- [Wanderer](http://127.0.0.1:4005/battle-preview?character=Wanderer&level=1&view=opponent)
- [Enforcer](http://127.0.0.1:4005/battle-preview?character=Enforcer)
- [Hunter Adrenaline](http://127.0.0.1:4005/battle-preview?character=Hunter&zone=1&steps=chance&pause=1)
- [Enforcer forming](http://127.0.0.1:4005/battle-preview?character=Enforcer&first=opponent&seed=lab0&steps=tank0,tank2&pause=1)
- [Enforcer ready to fire](http://127.0.0.1:4005/battle-preview?character=Enforcer&first=opponent&seed=lab0&lead=90&steps=tank0,tank2,tank3&pause=1)
- [Opponent turn](http://127.0.0.1:4005/battle-preview?character=Hunter&first=opponent&pause=1)
- [Four AP](http://127.0.0.1:4005/battle-preview?humanAP=4)
- [Quicken V](http://127.0.0.1:4005/battle-preview?q=5&flurry=1)
- [Flurry](http://127.0.0.1:4005/battle-preview?build=pair&q=3&flurry=1&steps=pair)
- [Last Stand](http://127.0.0.1:4005/battle-preview?build=stand&q=5&flurry=1&steps=chance)
- [Recovery](http://127.0.0.1:4005/battle-preview?build=rescue&flurry=1&steps=chance,ones,twos,chance&pause=1)
- [Counterattack](http://127.0.0.1:4005/battle-preview?build=counter&flurry=1&steps=chance,ones,twos,chance&pause=1)
- [Knockout](http://127.0.0.1:4005/battle-preview?build=rescue&steps=chance,ones,twos)
- [Automatic victory](http://127.0.0.1:4005/battle-preview?preset=Early+victory&steps=sixes)
- [Extreme](http://127.0.0.1:4005/battle-preview?preset=Extreme+scoring)
- [Density](http://127.0.0.1:4005/battle-preview?build=density&character=Police&q=5&flurry=1&zone=10000)

Hunter starts with two AP, four under Adrenaline. Resume the ready Enforcer to watch the Tanks fire. Quicken V gives six normal AP. In Last Stand play Chance to turn 12/12 into 12/13, reducing the recovery requirement from 11 to 2. Play Chance again to recover. Open the score bar in Extreme for the full 406-digit value. Append `&numbers=1` for Numbers Mode.

## Interaction and rules

The lab supplies both participant boards, seeded actions, NPC planning, playback and build editing. The preview uses a separate tab session and controller preferences. It never writes to ordinary run storage. URL scenes execute through the coordinator. Reload reconstructs committed commands. No production entry, migration or gameplay revision change. An obsolete development replay containing a manual victory command should be restarted.

- Use the name or score buttons to inspect and return, or swipe horizontally from open space. A pressed button shows the viewed board. The marker and explicit turn text show control. The opponent's Hand and Die details are read-only. Returning preserves the human selection. Hidden boards are inert. Inspection is quicker than turn transfer and silent.
- Score frames use the acting participant's event board and the coordinator's exact differential. Only the bounded meter position is converted for display. The bar clamps visually and exact values remain inspectable. The announcement follows playback. One-board turns slide, two-board turns change emphasis. A second action or consecutive turn by the same side keeps the board in place.
- Filled and hollow diamonds show remaining and spent AP through four total. At five or more, the numeric fraction persists for the rest of that turn. Capacity includes earned AP. Flurry changes the denominator immediately. Last Stand replaces the status line with the exact deficit, emphasizes the threatened endpoint and marks Adrenaline AP. Recovery keeps spare actions. Reversal moves pressure to the other side.
- Automatic victory is the only rule change. The shared advance path honors mandatory choices, failed Last Stand and double exhaustion before settling when the finished opponent cannot beat YOU. Ties favor YOU. A finished human loses only to a strictly higher score. The winning action keeps its earnings. No extra action, prompt or NPC claim remains.
- The renewable Chance regression starts at 1 Temper and reaches 11 on the fifth six-point Hand against 30. The tie closes play and 100 further attempts earn nothing. Tests also cover an initial tie, replay, recovery and a mandatory full-inventory Pelt decision that must settle before victory. Earlier Claim Victory studies describe the historical rules at `5f1aa8b`.

## AP source refinement

Select the AP counter on either board for the source totals. The compact fraction above four AP uses the next source to spend as its diamond. The accessible name includes remaining and total AP, each relevant source and the next one spent.

| Source | Appearance | Review |
| --- | --- | --- |
| Base and Quicken | Green, hollow after spending, refills on the next turn | [Spent outlines](http://127.0.0.1:4005/battle-preview?build=cycle&q=2&steps=chance) |
| Adrenaline | Red with a dash, disappears when spent | [Full](http://127.0.0.1:4005/battle-preview?build=stand&q=1&steps=chance) · [Partly spent](http://127.0.0.1:4005/battle-preview?build=stand&q=1&steps=chance,chance) |
| Flurry or another grant | Yellow with a plus, disappears when spent | [Bonus](http://127.0.0.1:4005/battle-preview?build=cycle&q=2&flurry=1&steps=chance) |
| All three | Play Chance twice to see yellow give way to red and then green | [Combined](http://127.0.0.1:4005/battle-preview?build=stand&q=1&flurry=1&steps=chance,chance) · [Breakdown](../../../artifacts/phase-5b5a/screenshots/ap-breakdown.png) |

The existing action cost consumes available bonus first, then Adrenaline, then recurring AP. Grants arrive after the triggering cost. One presentation counter tracks unspent bonus because total spent and earned alone cannot determine the order. Command replay reconstructs it for either participant. No separate saved fields, change to spendable AP, or effect on NPC planning. Temporary slots remain reserved after disappearing. New turn and grant animations respect Instant and reduced motion.

## Geometry

CSS pixels in Chrome. Goal measures the ordinary resolution area. Header includes both identities, meter and status, excluding review controls. Document heights include the collapsed review toolbar. Triples are A / B / C.

| Viewport | Goal | Header | Extra height | Standard document | Dense document |
| --- | ---: | --- | --- | --- | --- |
| 320 × 568 | 39 | 88/121/121 | 49/82/82 | 697/730/730 | 907/940/940 |
| 360 × 800 | 42 | 88/121/121 | 46/79/79 | 800/800/800 | 914/947/947 |
| 390 × 844 | 42 | 88/121/121 | 46/79/79 | 844/844/844 | 920/953/953 |
| 430 × 932 | 42 | 88/121/121 | 46/79/79 | 932/932/932 | 932/960/960 |
| 768 × 1024 | 42 | 91/117/132 | 49/75/90 | 1024/1024/1024 | 1024/1024/1033 |
| 1024 × 768 | 66 | 91/113/111 | 25/47/45 | 768/778/776 | 957/988/986 |
| 1280 × 800 | 66 | 91/117/132 | 25/51/66 | 800/800/800 | 966/992/1007 |
| 1440 × 900 | 66 | 91/117/163 | 25/51/97 | 900/900/900 | 992/1018/1064 |

At 390 the ordinary starting scorecard with a Tip measured 434 px, compared with 462/429/429 here. The 56 px action strip stays within reach. Seven Dice reduce the target from 72 to 51 px at 390 and from 58 to 41 at 320. At 320 allow vertical scrolling and check the smallest targets on a real phone. No horizontal document overflow in the matrix. The dense fixture combines seven Dice, Forged and temporary effects, level 20 Training, three Flames, active Items, large balances and Quicken V. The Enforcer's limited Hand list uses the entire card width.

Keyboard buttons, focus and Escape, touch, read-only switching, 125% zoom, reduced motion and both face modes were exercised. Turn text, silhouettes and AP fractions supplement color. The accessible AP label gives both numbers. Instant and reduced motion suppress movement. Contrast was reviewed visually, with no formal accessibility certification.

## Rendering comparison

Run `node docs/npc-battles/phase-5b5a/review.mjs` for the local Chrome sample and pressure recording. Each run switches boards 16 times after openings. Heap is collected JS memory in MiB before and after switching. Frame and switch columns are 95th percentiles in ms. Switch measures readiness plus two frames, excluding the remainder of the CSS transition.

| Width | Layout | Heap | Frame | Switch |
| ---: | --- | --- | ---: | ---: |
| 390 | A | 25.8 → 26.2 | 16.8 | 51.7 |
| 390 | B | 25.9 → 26.2 | 16.9 | 52.6 |
| 390 | C | 25.9 → 26.2 | 33.4 | 53.8 |
| 390 | Remount experiment | 23.8 → 24.6 | 33.3 | 100.4 |
| 1280 | A | 26.0 → 26.3 | 16.9 | 50.7 |
| 1280 | B | 26.0 → 26.3 | 16.8 | 52.2 |
| 1280 | C | 24.9 → 26.1 | 33.3 | 52.5 |

Median frame gap was 16.7 ms throughout. Both boards kept nine physical Dice canvases (12 dense) with nine distinct identities across standard switches. Two distinct WebGL contexts were observed per page via HTML canvas instrumentation. Dice paint was checked on the actual 2D surfaces including different faces per side. The temporary single-board experiment ended with five canvases but created 77 across the switches. Omitting a board before opening playback completed stalled the queue. Retain both boards and their participant-specific targets, with visibility handling for hidden surfaces. The small JS saving from remounting does not justify the delay or identity risk. Desktop Chrome at phone dimensions cannot establish device GPU cost, thermal behavior or sustained mobile frame rates. Recheck on physical phones.

## Optional local evidence

[All comparison images](../../../artifacts/phase-5b5a/screenshots/) · [Inspection and Hunter turn](../../../artifacts/phase-5b5a/recordings/turn.webm) · [Pressure, reversal and Tanks](../../../artifacts/phase-5b5a/recordings/pressure.webm) · [Raw timings](../../../artifacts/phase-5b5a/timing.json)

## Changed files

- `src/main.tsx` gates the development route. `src/dev/BattleLab.tsx`, `NpcControls.tsx` and `battleFixtures.ts` share fixtures, playback and controller configuration.
- `src/dev/BattlePreview.tsx` and `src/dev/battlePreview.css` implement the review surface. `src/components/HandList.tsx` supports optional read-only inspection.
- `src/game/battle.ts`, `npcObservation.ts` and `npcController.ts` implement automatic settlement and retire the claim action.
- `src/game/battle.test.ts`, `battlePressure.test.ts`, `battleUpgrades.test.ts`, `tests/battleLab.spec.ts` and `tests/battlePreview.spec.ts` cover settlement, AP, recovery and the interfaces.
- This report and `review.mjs` are the only new review documents. Binaries stay in the ignored artifact directory.

## Verification

Revision 17. Fresh baseline of 1,920 unit and integration passes. Prior reported browser and Worker baselines were 517 and 36.

```sh
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/participants.test.ts src/game/battle.test.ts src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/combatProfiles.test.ts src/game/chapterContinuation.test.ts src/game/battleUpgrades.test.ts
npx playwright test battlePreview.spec.ts --output artifacts/phase-5b5a/focused
npx playwright test --output artifacts/phase-5b5a/full
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5a/worker-results
python docs/npc-battles/phase-5b2/verify-equivalence.py 5f1aa8b
node docs/npc-battles/phase-5b5a/review.mjs
python scripts/repo-size.py
git diff --check
```

Typecheck and both builds passed. The existing Vite configuration and chunk warnings remain. No battle review route or preview module marker appeared in the production JavaScript. 1,922 tests passed across 138 files, including 275 focused engine checks. The 36 local Worker, cloud and Daily cases passed. All ten ordinary gameplay traces matched the pre-change checkout.

All 529 application browser tests passed in 23.5 minutes. The focused run passed 12/12 in 46.2 seconds. A separate cross-check against the review server passed the 11 battle cases but timed out entering ordinary Free Play. Its guest flag was boolean instead of the string expected by the ordinary login gate. The normal Playwright server sets that flag correctly. Use the test command above to regenerate the ordinary Round reference.

No new binaries are tracked. The repository inspection and whitespace checks passed. Local Git reported its usual line-ending conversion advisories.

### Follow-up verification for AP sources

After the initial full run, the AP refinement passed typecheck, client and server builds, all 1,922 unit and integration tests and all 15 preview cases on the restarted review server with the corrected guest flag. The new checks include actual grant and refill animation events, restoration without replay, source depletion, stable slot positioning, opponent Adrenaline and the five-point threshold. Whitespace and artifact checks passed. The full application and Worker counts above predate this follow-up.
