# Phase 5B.5B.3 — Battle entry and turn playback

## Review

Run the local Vite client on port 4008. A fresh tab starts a new fixture. Reload continues the accepted command journal in the current tab. Menu → Restart resets it. Press Enter, Space or the encounter surface to advance. Escape or Skip settles the entry. Menu → Review offers independent seeded replays, the opponent editor, expressions, speed, pause and step controls. Replaying a fixture replaces that tab's development session. It cannot write to an ordinary run.

### Complete encounters

| Opponent | Play | What to watch |
| --- | --- | --- |
| The Wanderer | [Human first](http://127.0.0.1:4008/battle-preview?character=Wanderer&level=1&intro=1) | Companion and first human announcement |
| The Police | [Short encounter](http://127.0.0.1:4008/battle-preview?character=Police&level=1&zone=10&intro=1) | Coordinated flankers and reactions |
| The Hunter | [Opponent first](http://127.0.0.1:4008/battle-preview?character=Hunter&level=1&first=opponent&intro=1&zone=100) | Reroll, projected Small Straight and return |
| The Enforcer | [Formation](http://127.0.0.1:4008/battle-preview?character=Enforcer&level=10&first=opponent&seed=lab86&zone=25&intro=1) | Four Bootleg copies, five deployments and Five of a Kind |

### Actions and playback

- Inspect a [Forged opening](http://127.0.0.1:4008/battle-preview?character=Hunter&level=30&intro=opponent&hold=2000) or [Enforcer copying](http://127.0.0.1:4008/battle-preview?character=Enforcer&level=10&intro=opponent&hold=2000). [Both rolls without dialogue](http://127.0.0.1:4008/battle-preview?character=Enforcer&intro=rolls&build=density) is the entry point for a future existing conversation.
- [Hunter's two actions](http://127.0.0.1:4008/battle-preview?character=Hunter&level=1&first=opponent&zone=100) and [four Adrenaline actions](http://127.0.0.1:4008/battle-preview?character=Hunter&zone=1&select=chance) use the live Worker. In the latter press PLAY. The Hunter answers and puts YOU into Last Stand.
- [Enforcer preparing](http://127.0.0.1:4008/battle-preview?character=Enforcer&seed=lab86&first=opponent&zone=25), [fire immediately after deployment](http://127.0.0.1:4008/battle-preview?character=Enforcer&seed=lab86&first=opponent&zone=25&steps=tank0,tank1,tank2,tank3,tank4), [multi-Die reroll](http://127.0.0.1:4008/battle-preview?character=Police&level=1&zone=10&select=pair) and [incoming End Zone threat](http://127.0.0.1:4008/battle-preview?character=Hunter&level=1&first=opponent&zone=10). Play the Pair to prompt the Police.
- [Human Last Stand](http://127.0.0.1:4008/battle-preview?build=stand&zone=103&steps=chance&select=chance), [counterattack](http://127.0.0.1:4008/battle-preview?preset=Counterattack&npc=Hunter&zone=4&intro=1), [manual inspection](http://127.0.0.1:4008/battle-preview?character=Hunter&view=opponent&select=chance), [developed player](http://127.0.0.1:4008/battle-preview?character=Hunter&build=density&zone=80000&lead=100).
- [Reduced motion](http://127.0.0.1:4008/battle-preview?character=Enforcer&intro=1&reduced), [Accelerated](http://127.0.0.1:4008/battle-preview?character=Hunter&intro=1&speed=Accelerated&first=opponent), [Instant](http://127.0.0.1:4008/battle-preview?character=Hunter&intro=1&speed=Instant&first=opponent). Append `&review` for the floating controls. `clean` hides them. Existing direct board fixtures without intro or banner intentionally enter at the settled position.

### Isolated presentation studies

These override only the announcement. They do not assign the turn or grant Adrenaline. Reload skips historical visuals. Use Restart for a repeat.

| Announcement | Study |
| --- | --- |
| YOUR TURN | [Regular](http://127.0.0.1:4008/battle-preview?banner=human&review) · [Last Stand](http://127.0.0.1:4008/battle-preview?banner=human&stand&review) |
| THE WANDERER | [Neutral](http://127.0.0.1:4008/battle-preview?character=Wanderer&banner=opponent&review) · [Engaged](http://127.0.0.1:4008/battle-preview?character=Wanderer&banner=opponent&expression=engaged&review) |
| THE HUNTER | [Confident](http://127.0.0.1:4008/battle-preview?character=Hunter&banner=opponent&expression=confident&review) · [Stressed](http://127.0.0.1:4008/battle-preview?character=Hunter&banner=opponent&stand&review) |
| THE POLICE | [Group response](http://127.0.0.1:4008/battle-preview?character=Police&banner=opponent&stand&review) |
| THE ENFORCER | [Delayed](http://127.0.0.1:4008/battle-preview?character=Enforcer&banner=opponent&stand&review) · [Immediate](http://127.0.0.1:4008/battle-preview?character=Enforcer&banner=opponent&stand&immediate&review) |

## Presentation and ownership

The existing battle constructor resolves both participants before the greeting. The preview saves the accepted snapshot immediately. The presentation hook walks the participant-tagged opening events in opponent then human order, preserving order within each group. It keeps both Rive trees mounted and uses the original physical targets. DiceRow completes the flight. There is a four-second watchdog in addition to its own asset-readiness fallback. Skip drops the cursor. Restore starts settled, including any temporary copies. The UI never resubmits a throw. The command sequence, AP, score, ownership and encounter RNG remain in the engine.

The opening uses the existing CharacterEyes entrance, a 190 ms reveal, the opponent roll and 750 ms hold (override with `hold` in milliseconds), a 350 ms slide, the human roll and the first banner. The header and pressure bar remain stationary. The first actor can be either side. A single overlay dims the board and announces each subsequent change of actor once the playback queue drains. A same-owner refresh, extra AP action, manual inspection, consecutive solo turn or settled result does not qualify. The banner spans 860 ms. Entry takes 150 ms, travel starts at 100 ms, the reaction at 235 ms and exit occupies the last 200 ms. Human announcements have no portrait. The current board stays inert during the transfer. Read-only inspection locks the Worker. The pending command's identity, sequence and turn are checked again before submission.

The NPC's signed advantage uses integer comparisons. Through 10% of the zone or when trailing, use neutral. Above that use engaged, with confident starting at 60% (override with `strong`). Last Stand takes precedence. The Hunter scans rapidly. Police flankers look inward. The Enforcer stays still then widens his eyes. The Wanderer and companion show concern. Relieved is available for isolated review. The delayed version gives the Enforcer a visible change in expression without extending the banner. Immediate works better for reduced motion.

Only a returned Worker action is presented. Physical targets appear together. Hand name, highlight and score projection follow at 205 ms. Only a clipped opponent row scrolls. The normal selection budget is 810 ms for a Hand, 310 ms for a reroll and 280 ms for preparation, scaled by 0.9 for Hunter, 1 for Police, 1.08 for Wanderer and 1.1 for Enforcer. A completed Enforcer Five of a Kind uses 940 ms before scaling. Accelerated scales these beats and the banners by 0.42. Instant bypasses them. Reduced motion suppresses sweeps and tosses. Visual stages, visibility and inspection locks affect playback only. Pause holds the cursor at stage boundaries. Already launched Rive animation may finish. Next stage can step through queued action events. Hiding the tab or changing speed can discard an unsubmitted intention and request a fresh deterministic decision.

## Interface findings

Both developed fixtures use the same loadout. The old battle action menu suppressed invalid commands, so zero score hid Burn It Down and empty Charge hid Arm Charge. Bribe was accessible through the menu. The board now shows owned interactive controls with engine validation and disabled reasons. Lightning Strike remains a targeted ability under Items and actions. Unresolved wager restrictions are unchanged. The participant's supplied Hand order previously differed from the ordinary unlocked-Hand order. The human display uses the ordinary catalog order with any extra participant entries retained. Legal action enumeration is unchanged. On desktop AP, reroll and Play use one centered grid with no artificial gap. The former permanent eyes have been removed from the opponent footer.

## Browser measurements

The five scripts of play below run real seeded participants and the Worker. The human takes the last playable row, which is a reproducible input policy rather than a strategic benchmark. All 15 runs settled. Within each trio the entire ordered command array, final signed score and outcome matched. Police ended at +17, Hunter at −621, Enforcer at −2,367, the reciprocal Last Stand at 0 and the longer Hunter match at +105. The long run includes Chameleon. The level 10 Enforcer uses seed `lab86`. See [review.mjs](review.mjs) for the other default seeds and fixture parameters.

All durations are wall-clock milliseconds in local Chrome. Actions count all accepted commands. NPC turns count distinct opponent turn numbers. CPU is the rounded sum of the Worker's returned decision durations, excluding thread startup. Opening includes reveal and hold. Travel overlaps openings and banners and must not be added again. Select includes the visible preparation and Hand anticipation windows. Scoring covers the PLAY event queue for either participant. Other covers queued non-PLAY events. Total spans the first observed interface through settlement, including test input, renderer scheduling, and recording holds of 1,600 ms to read the introduction and 420 ms per player selection on filmed runs. Instant and the long match have no recording holds. These single samples were collected during broader verification.

| Case | Speed | Actions | NPC turns | CPU | Opening | Banner | Travel | Select | Scoring | Other | Total |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| police | Standard | 6 | 2 | 12 | 3916 | 3658 | 1445 | 2956 | 5031 | 411 | 19349 |
| police | Accelerated | 6 | 2 | 13 | 1897 | 1582 | 612 | 1297 | 2042 | 188 | 10416 |
| police | Instant | 6 | 2 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 1359 |
| hunter | Standard | 7 | 1 | 28 | 4167 | 2710 | 1088 | 3125 | 7985 | 0 | 22046 |
| hunter | Accelerated | 7 | 1 | 27 | 2020 | 1201 | 462 | 1384 | 3277 | 0 | 11803 |
| hunter | Instant | 7 | 1 | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 1603 |
| formation | Standard | 8 | 1 | 37 | 4627 | 1825 | 1068 | 2798 | 4690 | 479 | 17914 |
| formation | Accelerated | 8 | 1 | 35 | 2182 | 840 | 485 | 1334 | 1934 | 268 | 9879 |
| formation | Instant | 8 | 1 | 35 | 0 | 0 | 0 | 0 | 0 | 0 | 995 |
| pressure | Standard | 4 | 1 | 4 | 2846 | 2666 | 1075 | 1521 | 2868 | 0 | 13085 |
| pressure | Accelerated | 4 | 1 | 4 | 1337 | 1151 | 451 | 673 | 1194 | 0 | 7474 |
| pressure | Instant | 4 | 1 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 763 |
| long | Standard | 22 | 5 | 47 | 4064 | 9967 | 3850 | 6732 | 18977 | 1211 | 43485 |
| long | Accelerated | 22 | 5 | 49 | 2060 | 4294 | 1648 | 3051 | 7694 | 467 | 19807 |
| long | Instant | 22 | 5 | 49 | 0 | 0 | 0 | 0 | 0 | 0 | 3110 |

The 22-action battle spent almost 10 s on announcements at Standard. Accelerated cut this to 4.3 s. I recommend keeping the full opening for first meetings, offering Accelerated for repeat battles and reviewing a shorter ordinary banner for long exchanges. Preserve the reaction beat on Last Stand. Controller decision time was under 50 ms in aggregate in these samples. Timing changes do not influence decision evaluation.

## Screenshots and recordings

The following optional links target ignored local artifacts. Chrome emulation covered 320 × 568, 360 × 800, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 800 and 1440 × 900. The Police group and Wanderer companion fit without cropping. The 320 px developed build still requires internal Hand scrolling. The banner never adds a row. Physical phones, audio and assistive hardware have not been tested.

- [Four expressions for each opponent](../../../artifacts/phase-5b5b3/screenshots/expressions.png) · [320 px Police](../../../artifacts/phase-5b5b3/screenshots/Police320.png) · [desktop attack](../../../artifacts/phase-5b5b3/screenshots/attack.png)
- [Introduction and both rolls](../../../artifacts/phase-5b5b3/recordings/entry.webm) · [Reduced motion](../../../artifacts/phase-5b5b3/recordings/reduced.webm) · [Settled copies](../../../artifacts/phase-5b5b3/screenshots/bootleg.png)
- [Police reaction](../../../artifacts/phase-5b5b3/recordings/police-group.webm) · [Enforcer delayed](../../../artifacts/phase-5b5b3/recordings/enforcer-delay.webm) · [Enforcer immediate](../../../artifacts/phase-5b5b3/recordings/enforcer-immediate.webm)
- [Complete Police battle](../../../artifacts/phase-5b5b3/recordings/police-Standard.webm) · [Four Hunter actions](../../../artifacts/phase-5b5b3/recordings/hunter-Standard.webm) · [Hunter accelerated](../../../artifacts/phase-5b5b3/recordings/hunter-Accelerated.webm)
- [Five deployments and attack](../../../artifacts/phase-5b5b3/recordings/formation-Standard.webm) · [Same battle accelerated](../../../artifacts/phase-5b5b3/recordings/formation-Accelerated.webm) · [Counterattack](../../../artifacts/phase-5b5b3/recordings/pressure-Standard.webm)

## Reproduction

Start Vite locally on 4008 or set REVIEW_URL. FILM includes short reading holds for video capture. The speed and case filters SPEEDS and ONLY are optional comma-separated lists. Run all three speeds before comparing the journals.

```powershell
$env:REVIEW_URL='http://127.0.0.1:4008'
$env:FILM='1'
node docs/npc-battles/phase-5b5b3/review.mjs
node docs/npc-battles/phase-5b5b3/measure.mjs
node docs/npc-battles/phase-5b5b3/portraits.mjs
node docs/npc-battles/phase-5b5b3/frames.mjs
node docs/npc-battles/phase-5b5b2/switches.mjs
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx playwright test --output artifacts/phase-5b5b3/full
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5b3/worker
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
git diff --check
python scripts/repo-size.py
```

## File inventory

- `src/dev/battlePresentation.ts` coordinates entry, timing, expression rules and turn announcements.
- `src/dev/BattleLab.tsx` supplies the initial journal, visibility handling and speed controls.
- `src/dev/NpcControls.tsx` presents the selected action before submitting it.
- `src/dev/BattlePreview.tsx` and `src/dev/battlePreview.css` implement the greeting, overlay, review tools, Hand ordering, Flame controls and layout adjustments.
- `src/dev/battlePresentation.test.ts`, `tests/battlePresentation.spec.ts` and `tests/battlePreview.spec.ts` cover the rules, real transitions and revised portrait placement. The hidden equipment editor still has its own reference portrait.
- This report plus `review.mjs`, `measure.mjs`, `portraits.mjs` and `frames.mjs` reproduce the evidence. No production assets, gameplay code, revision identifiers or save schemas changed.

## Rive and frame timing

The previous blank-canvas issue involved resetting a drawing buffer on resize. The new entry only changes visibility and transforms. The Enforcer test verifies four Bootleg bindings with copied Tank levels and checks actual painted trays before and after switching. The restored board retains all twelve target faces. The existing pixel and mode tests cover Pips and Numerals, including the appearances of both sides. A 50-switch animated run sampled 2,671 moving Die centers, with zero blanks, zero repeated openings and 50 completed 210 ms rim transitions. A separate 50-switch reduced-motion test retained all eleven instance identities and two observed WebGL contexts. Post-GC JS heap rose from 28.56 to 30.45 MB during that test. This short sample cannot establish long-term memory stability.

The 390 × 844 animated probe sampled 507 consecutive animation-frame intervals during movement without the full suite competing for time. Median was 16.7 ms, p95 50.1 ms and worst 133.4 ms. Under concurrent verification the corresponding values were 16.7, 66.8 and 150.1 ms. These are browser callback intervals, not GPU timing. Some frames still run long. Profile slower phones before fixing final motion timings.

## Verification

- The pre-change engine baseline was 1,937 in 139 files. The final suite passed 1,939 in 140 files. A focused ten-file run passed 296 covering participant ownership, battles, pressure, controller, upgrades, profiles, Chapter continuations, projections, scoring and the new timing rules.
- The complete application run passed all 553 tests in 26.7 minutes, up from the prior 544. All nine new presentation journeys passed. The Worker, cloud and Daily suite passed 36 in 4.4 minutes. Historical command restoration, opening skips, interrupted animation, emulated visibility loss and speed changes are covered.
- Early focused runs caught a late keyboard listener in the interruption test and an overly broad assertion that also counted the hidden equipment editor. The test now waits for and operates the greeting control and checks the visible interface and actual banner separately. Preselected board links start settled. A dedicated real opening journey exercises both flights.
- TypeScript, production client and server builds, ten matched ordinary simulations against `1e727b7`, Git whitespace and repository inspection passed. No newly tracked binaries or staged paths. Gameplay revision remains 17. Generated media and measurements are local only.
- Remaining review covers the similar engaged and confident Wanderer poses, long-turn pacing, short-screen scrolling, hardware accessibility and occasional slow frames. No cinematic outcomes or live competitive encounters are part of this change.
