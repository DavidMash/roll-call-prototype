# Phase 5B.5B.2 — One gameplay board

[Play the preview](http://127.0.0.1:4007/battle-preview?character=Hunter&level=1&rivalScore=5&select=chance) · [Open the controller lab](http://127.0.0.1:4007/battle-lab)

Use the opponent's name or swipe left on the feedback strip. Select YOU, swipe right or use Return to your board. The number and bar open the score breakdown. The inventory opens player actions. The menu provides face style, Restart and Review controls. The normal view hides the old development strip. In a paused clean fixture choose Menu → Resume opponent. Open a new tab for an independent playthrough. Reload restores the current tab's accepted commands.

## Review links

| Scenario | Fixture |
| --- | --- |
| Standard, neutral, five Dice | [Round](http://127.0.0.1:4007/score-preview?standard) · [Battle](http://127.0.0.1:4007/battle-preview?character=Hunter&build=basic) |
| Developed, seven Dice with Items and Flames | [Round](http://127.0.0.1:4007/score-preview?developed) · [Battle](http://127.0.0.1:4007/battle-preview?character=Hunter&build=density&zone=80000) |
| Turn ownership | [Human](http://127.0.0.1:4007/battle-preview?character=Hunter&level=1) · [Opponent](http://127.0.0.1:4007/battle-preview?character=Hunter&level=1&first=opponent) |
| Manual inspection with a preserved Chance selection | [Start viewing Hunter and return to YOU](http://127.0.0.1:4007/battle-preview?character=Hunter&view=opponent&select=chance&rivalScore=5) |
| Signed score | [Lead](http://127.0.0.1:4007/battle-preview?character=Hunter&lead=65) · [Deficit](http://127.0.0.1:4007/battle-preview?character=Hunter&rivalScore=50) · [Exact tie](http://127.0.0.1:4007/battle-preview?character=Hunter&lead=25&rivalScore=25) |
| Projection | [Lead reversal](http://127.0.0.1:4007/battle-preview?character=Hunter&rivalScore=5&select=chance) · [Last Stand threat](http://127.0.0.1:4007/battle-preview?character=Hunter&zone=25&humanAP=3&select=chance) |
| Survival | [Recovery](http://127.0.0.1:4007/battle-preview?build=stand&zone=103&steps=chance&select=chance) · [Counterattack](http://127.0.0.1:4007/battle-preview?build=counter&steps=chance,ones,twos&flurry=1&select=chance) |
| Opponents | [Hunter with four AP](http://127.0.0.1:4007/battle-preview?character=Hunter&zone=1&steps=chance&pause=1&clean) · [Enforcer deployment](http://127.0.0.1:4007/battle-preview?character=Enforcer&first=opponent&seed=lab0&lead=90&steps=tank0,tank2,tank3&pause=1&clean) · [Police](http://127.0.0.1:4007/battle-preview?character=Police&view=opponent) |
| Upgrades | [Quicken V](http://127.0.0.1:4007/battle-preview?character=Hunter&q=5) · [Flurry earned](http://127.0.0.1:4007/battle-preview?build=cycle&q=2&flurry=1&steps=chance) · [All sources](http://127.0.0.1:4007/battle-preview?build=stand&q=1&flurry=1&steps=chance,chance) · [Thirteen actions](http://127.0.0.1:4007/battle-preview?build=stand&q=5&flurry=1&steps=chance,chance) |
| Stress cases | [Exact score inspection](http://127.0.0.1:4007/battle-preview?preset=Extreme+scoring) · [Long label](http://127.0.0.1:4007/battle-preview?character=Wanderer&lead=12345678901234567890) · [Maximum density](http://127.0.0.1:4007/battle-preview?character=Hunter&build=density&q=5&flurry=1&zone=80000&select=chance) |

## Implementation

The first reference was the actual Round. At 390 × 844 the original first-visit HUD was 50 px tall, the score sat at y=68 and the 56 px Dice started at y=662. At 1280 × 800 the HUD was 96 px tall, the score sat at y=120 and the 90 px Dice started at y=591. The first-visit Tip changed available card height. The matched fixtures below omit Tips and account controls in both views.

- **Player resources.** The shared GameplayHeader owns the existing Chapter indicator, currency, hearts, inventory slots, menu trigger, Flame badges and status area. The battle always passes the human board or its current playback frame. The ordinary wrapper still handles the account, Quest, inventory transactions, Goal and normal menu. The battle menu stays local. The existing HandScorecard, DiceRow, Rive provider, ScoreResolution, CollectibleDetails, FlameDetailsModal and glossary remain shared. The battle action tray adds the existing AP display to Mantine controls. The opponent uses the same space for eyes, rerolls and public status.
- **Score.** Exact signed human score minus opponent score drives both layouts of the header, irrespective of who is acting or visible. The shared scorePosition bounds a display coordinate. Distance from the midpoint controls the green or red tint. The neutral track, white diamond, center mark, stripes and hollow endpoint distinguish committed progress from a selection. Exact totals, Lead or Deficit, End Zone, distance to threatening Last Stand and recovery are inspectable separately. The projection uses the existing actor-specific preview, including Quicken and the optional Flurry cue. A threshold threat concerns the end of the turn. It cannot settle a battle.
- **Navigation.** The coordinator owns the turn. An independent React view selects the visible board. Both participant trees stay keyed and mounted in a clipped window. The hidden board is inert and outside the window. Both are inert during travel. Moving to the opponent translates the human board left and brings the opponent in from the right. A single gold outline tracks the selected button's offset and width through ResizeObserver. The central number paints above it. Shared easing runs for 210 ms manually or 350 ms automatically. Reduced motion and Instant relocate directly. Playback waits for the presented actor's last frame before transferring the view. Multiple actions by one actor leave it stationary. The existing opening events can later be presented in sequence by changing the view independently of the turn.
- **Ownership.** Inspection preserves the pending Hand and Die identities, AP, rerolls and scroll position. It suppresses the human projection while viewing the opponent. No inspection dispatches a gameplay command. Mandatory decisions block switching. Inventory inspection on an opponent board never exposes action controls. The status line identifies the actor independently of the selected button. The center and names are separate focusable controls.
- **Scope.** Gameplay revision 17 and existing save formats stand. No controller, battle command, score, AP, reward, RNG, artwork, Rive asset or ordinary encounter generation changed. The development Round comparison copies a detached opening loadout and inventory into an isolated ordinary run. It retains ordinary scoring, Hand ordering, target and Flame controls. The battle uses the real participant Hand list and its existing action menu. This is an equipment comparison, not a continuation between modes.

## Missing Dice investigation

The earlier capture helper accepted a single initialized surface. A resize changes the drawing buffer for the whole tray, then Rive repaints it. Initialization and surface sizing can both be true during the transparent interval. The prior side-by-side presets also divided the same desktop space between two trays. Replaying the previous presentation from `e214392` in memory reproduced the failure.

| Earlier presentation | Ready | Transparent in sampled frame | Until painted in that sample |
| --- | ---: | ---: | ---: |
| 390 px C | 7 | 7 | 32 ms |
| 1280 px B | 12 | 12 | 38 ms |

The [old early capture](../../../artifacts/phase-5b5b2/before/1280A-early.png) and [painted capture](../../../artifacts/phase-5b5b2/before/1280A-painted.png) show the difference. No restart, fallback renderer or extra roll was needed. Window resizing can still clear the buffer briefly. Normal board switches now translate fixed-size trays. The review helper checks alpha coverage in each visible Die's own bounds, excluding transparent overscan, before capture. Existing pip segmentation and the numeral comparison exercise actual artwork.

At 390 px a separate 50-switch run recorded 50 completed 210 ms rim transitions, 3,347 sampled incoming Die centers, zero blank samples and zero opening-roll phases. Sampling is a diagnostic, not an FPS benchmark. The focused reduced-motion run took 4.89 s for 50 Playwright switches including pixel assertions. All 11 instance identities and bindings remained unchanged. Instrumented canvas WebGL contexts stayed at two. Collected JS heap rose from 28.25 to 29.87 MB. A short Chrome sample cannot establish long-session mobile GPU memory use. These results support retaining both surfaces through inspection.

## Responsive measurements

Values are CSS pixels, **Round / battle**. Card reports top and height of the card panel. Die reports first physical target top and width. Play reports button top and height. Scroll reports internal overflow in the card panel. The ordinary desktop main area can also scroll above the fixed tray. No horizontal or document-height overflow was measured in the 32 matched views.

### Standard

| Size | HUD height | Score height | Card y,h | Die y,w | Play y,h | Scroll |
| --- | --- | --- | --- | --- | --- | --- |
| 320 × 568 | 48 / 44 | 39 / 81 | 98,283 / 135,227 | 395,46 / 400,46 | 485,72 / 490,72 | 0 / 90 |
| 360 × 800 | 50 / 46 | 42 / 85 | 104,501 / 141,441 | 623,46 / 624,46 | 717,72 / 718,76 | 0 / 0 |
| 390 × 844 | 50 / 46 | 42 / 85 | 104,545 / 141,485 | 662,56 / 663,56 | 761,72 / 762,76 | 0 / 0 |
| 430 × 932 | 50 / 46 | 42 / 85 | 104,633 / 141,573 | 750,56 / 751,56 | 849,72 / 850,76 | 0 / 0 |
| 768 × 1024 | 60 / 56 | 42 / 85 | 114,743 / 155,665 | 870,56 / 861,56 | 969,44 / 960,58 | 0 / 0 |
| 1024 × 768 | 96 / 92 | 66 / 85 | 186,294 / 193,305 | 559,90 / 555,90 | 706,52 / 710,44 | 0 / 3 |
| 1280 × 800 | 96 / 92 | 66 / 85 | 186,294 / 193,337 | 591,90 / 587,90 | 738,52 / 742,44 | 0 / 0 |
| 1440 × 900 | 96 / 92 | 66 / 85 | 186,329 / 193,437 | 691,90 / 687,90 | 838,52 / 842,44 | 0 / 0 |

### Developed

| Size | HUD height | Score height | Card y,h | Die y,w | Play y,h | Scroll |
| --- | --- | --- | --- | --- | --- | --- |
| 320 × 568 | 80 / 76 | 39 / 81 | 189,102 / 167,179 | 339,39 / 388,39 | 473,84 / 474,88 | 425 / 348 |
| 360 × 800 | 82 / 78 | 42 / 85 | 196,319 / 173,397 | 564,45 / 613,45 | 705,84 / 706,88 | 208 / 130 |
| 390 × 844 | 82 / 78 | 42 / 85 | 196,375 / 173,453 | 618,47 / 667,47 | 761,72 / 762,76 | 152 / 74 |
| 430 × 932 | 82 / 78 | 42 / 85 | 196,463 / 173,541 | 704,52 / 753,52 | 849,72 / 850,76 | 64 / 0 |
| 768 × 1024 | 91 / 87 | 42 / 85 | 205,622 / 186,634 | 870,56 / 861,56 | 969,44 / 960,58 | 0 / 0 |
| 1024 × 768 | 128 / 124 | 66 / 85 | 284,440 / 225,273 | 562,83 / 558,83 | 706,52 / 710,44 | 34 / 225 |
| 1280 × 800 | 128 / 124 | 66 / 85 | 284,440 / 225,305 | 594,83 / 590,83 | 738,52 / 742,44 | 34 / 193 |
| 1440 × 900 | 128 / 124 | 66 / 85 | 284,440 / 225,405 | 694,83 / 690,83 | 838,52 / 842,44 | 94 / 129 |

The battle reserves 4 px less in the HUD because its track sits with the signed score. Name targets are at least 36 px high on short phones and 40 px elsewhere. The score bar is also a button. AP has a fixed slot. Short screens require more scorecard scrolling than standard ordinary Rounds. The developed ordinary fixture includes Burn It Down, Charge and Bribery controls, which leave less space for Hands. The original eight-row mobile grid collapsed extra Hands. Extended cards with a ninth row now scroll with a minimum readable row height. Long effect labels retain their compact treatment and full details on inspection.

## Local evidence

| Build | 320 × 568 | 390 × 844 | 1280 × 800 |
| --- | --- | --- | --- |
| Five Dice | [Compare](../../../artifacts/phase-5b5b2/screenshots/standard-320-pair.png) | [Compare](../../../artifacts/phase-5b5b2/screenshots/standard-390-pair.png) | [Compare](../../../artifacts/phase-5b5b2/screenshots/standard-1280-pair.png) |
| Seven Dice | [Compare](../../../artifacts/phase-5b5b2/screenshots/developed-320-pair.png) | [Compare](../../../artifacts/phase-5b5b2/screenshots/developed-390-pair.png) | [Compare](../../../artifacts/phase-5b5b2/screenshots/developed-1280-pair.png) |

- [Preserved selection and moving rim](../../../artifacts/phase-5b5b2/recordings/inspection.webm) · [Lead reversal and NPC reply](../../../artifacts/phase-5b5b2/recordings/gameplay.webm)
- [Hunter](../../../artifacts/phase-5b5b2/screenshots/hunter.png) · [Police](../../../artifacts/phase-5b5b2/screenshots/police.png) · [Enforcer](../../../artifacts/phase-5b5b2/screenshots/enforcer.png)
- [Lead](../../../artifacts/phase-5b5b2/screenshots/positive.png) · [Deficit](../../../artifacts/phase-5b5b2/screenshots/negative.png) · [Score details](../../../artifacts/phase-5b5b2/screenshots/score.png) · [Last Stand](../../../artifacts/phase-5b5b2/screenshots/last-stand.png) · [Combined AP](../../../artifacts/phase-5b5b2/screenshots/ap-breakdown.png)

## Changed files

- Shared header and inventory in `src/components/TopHud.tsx` and `src/components/ItemInventory.tsx`. Extended scorecard constraints in `src/styles.css`.
- Matched fixture entry in `src/dev/ScorePreview.tsx` and `src/DiceAnimationTester.tsx`.
- Battle controls, layout, score and transitions in `src/dev/BattleLab.tsx`, `src/dev/BattlePreview.tsx` and `src/dev/battlePreview.css`.
- `tests/battlePreview.spec.ts`, `tests/scoreProjection.spec.ts`, `tests/unifiedBattle.spec.ts` and `tests/helpers/paintedTray.ts`.
- This file and adjacent `record.mjs`, `pairs.mjs`, `resize.mjs` and `switches.mjs`. All captures and raw logs are ignored.

## Verification

Fresh baseline and final Vitest runs passed 1,937 tests in 139 files. The focused engine run passed 294 tests covering ownership, competitive play, AP, Last Stand, upgrades, profiles, intelligence, Chapter transitions, scoring and projections. The ten ordinary traces matched `e214392`. Typecheck, client and server builds, and all 36 Worker, cloud and Daily tests passed. The compiled client and server contained neither the development routes nor the battle stylesheet.

The final full application Playwright run passed all 544 tests in 23.9 minutes, including six new unified interface tests. All 27 focused browser checks passed. A raw single-movement touch fling followed immediately by a tap sometimes delivered touchend without click in Chrome. Taps and continuous swipes are now separate sequences in the same test. The test retained the real inventory access check and passed six consecutive isolated runs. The former A/B/C layout assertions now check both participants, one visible board and inspection stability at the same sizes.

```sh
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/participants.test.ts src/game/battle.test.ts src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/combatProfiles.test.ts src/game/chapterContinuation.test.ts src/game/battleUpgrades.test.ts src/game/scoreProjection.test.ts src/game/scoring.test.ts
python docs/npc-battles/phase-5b2/verify-equivalence.py e214392
npx playwright test battlePreview.spec.ts scoreProjection.spec.ts unifiedBattle.spec.ts --output artifacts/phase-5b5b2/focus
npx playwright test --output artifacts/phase-5b5b2/full
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5b2/worker
git diff --check
python scripts/repo-size.py
```

Run the following from the checkout after the browser tests. The old-layout diagnostic reads the reference files through git show and starts a temporary server on port 4012. The two motion scripts expect a local dev server on port 4007 or an explicit REVIEW_URL.

```sh
node docs/npc-battles/phase-5b5b2/resize.mjs
node docs/npc-battles/phase-5b5b2/switches.mjs
node docs/npc-battles/phase-5b5b2/record.mjs
node docs/npc-battles/phase-5b5b2/pairs.mjs
```

## Review still needed

Check small-screen scrolling, the relatively small Police group in the action area and the 210/350 ms timings on physical touch devices. Chrome emulation does not verify a hardware screen reader. The battle introduction and subsequent expressive playback remain deferred.
