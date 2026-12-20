# Phase 5B.5C — Battle interface review

Development preview only. Gameplay revision 17, commands, settlement, save format and ordinary scoring remain unchanged. The shared Rive surface fix also applies to expanded ordinary trays.

## Playtest

Open [the preview](http://127.0.0.1:4008/battle-preview) and use Menu → Review → Playtesting to restart with a fresh build against the selected character. Direct links include introductions. The default End Zone is 100% of the referenced Chapter opening Goal. These are reproducible item and equipment samples. The lab starts at C1 R1 and does not simulate the journey or expenditure required to obtain them. Opponent level is independently configurable. Zone overrides in the films isolate particular pressure states.

| Build | Reference Chapter | Review focus |
| --- | --- | --- |
| [Early](http://127.0.0.1:4008/battle-preview?tour=early&character=Wanderer&level=1&intro=1) | 1 | Five starting Dice, no upgrades, ordinary scorecard |
| [Intermediate](http://127.0.0.1:4008/battle-preview?tour=intermediate&character=Police&level=3&intro=1) | 3 | Forged Dice, Training, three Items, Fat Cat and Burn It Down |
| [Heavy hitter](http://127.0.0.1:4008/battle-preview?tour=heavy&character=Enforcer&level=6&intro=1) | 6 | Right Hand Training, Weighted, Double Time, Kingpin, Hot Streak |
| [Rogue](http://127.0.0.1:4008/battle-preview?tour=rogue&character=Hunter&level=6&intro=1) | 6 | Left Hand Training, utility Dice, Quicken III and Flurry |
| [Economic](http://127.0.0.1:4008/battle-preview?tour=economic&character=Police&level=4&intro=1) | 4 | Golden, Black Market, Vintage and Vineyard |
| [Late](http://127.0.0.1:4008/battle-preview?tour=late&character=Enforcer&level=9&intro=1&select=chance) | 9 | Seven Forged Dice including Cargo, Contraband and Jealous, attachments, five Flames, two active Items, Quicken V and Flurry |

[Thirteen actions](http://127.0.0.1:4008/battle-preview?build=cycle&first=opponent&steps=chance&q=5&flurry=1&rivalScore=101&zone=101&pause=1) uses a deliberately renewable Chance fixture. Play the first Hand to take the capacity from 12 to 13. [Hunter pressure](http://127.0.0.1:4008/battle-preview?character=Hunter&zone=1&select=chance&intro=1) shows the four-action reply. [Enforcer attack](http://127.0.0.1:4008/battle-preview?character=Enforcer&first=opponent&seed=lab86&zone=25&intro=1) exercises the Tank formation.

## Journey and corrections

* Introduction → opponent reveal → both throws → turn. Keep one visible board, the human wallet and Items, YOU, the moving yellow outline and the human-perspective signed difference. The name buttons preserve keyboard focus during travel. Return moves focus out of the board that becomes inert. The read-only caption and return action remain on the opponent view. A pending selection survives inspection and the projection returns on the human board.
* During manual inspection, the screen appeared to lose the turn label in one transition capture. The settled DOM and rendered text confirmed the label remained present. A polite status now describes the settled turn, board, lead or deficit, acting AP, selected Hand, projection and most recent paid action. Intermediate counts stay out of that announcement. The score button retains the exact breakdown, including hundreds of digits. Final results use their existing live heading and modal focus boundary. Keyboard activation of PLAY requires a valid forecast. Disabled rerolls expose their current reason.
* Menu → Battle tips reuses glossary links and existing modal dismissal. Guidance prioritizes survival during Last Stand. The menu locks action progression. No automatic overlays, ordinary Tip storage or production triggers are involved. The live Tip system could eventually use a separate battle namespace and wait for idle play.
* At 320 × 568 the Bribe control previously occupied its own row. Short-screen Flame controls now share the row with Charge, leaving 143 px for the scorecard instead of 107 in the reference capture. The projected score and action row stay in place. A fade and chevron appear while Hands remain below. The five-Flame strip retains its accessible count and moves the redundant visible count out of the way at phone widths up to 380 px. PLAY uses dark text on teal. Desktop retains centered ordinary geometry.
* Switching after repeated viewport changes could leave five opponent Dice visibly stacked in the middle of the tray. A Rive resize can synchronously draw the entire tray before the per-Die camera is restored. Sleeping instances could retain that frame. Expanded trays now size the backing buffer directly at the current pixel ratio, install the correct physical camera before drawing, and ignore redundant geometry. The rotation regression samples alpha over each actual target. It failed at 1920 × 1080 before the correction. Physical bindings, artwork and authored triggers are unchanged.
* Paid actions retain yellow → red → green expenditure, numerical AP above four, source descriptions, separate rerolls and destination illumination. Last Stand doubles starting AP and Flurry adds one after the scoring action. Standard playback keeps contribution particles, PIPS, MULT, XMULT, human Charge, retriggers, transfers and the final differential in the existing order. Accelerated and Instant remain available. There is no new scoring model or shortening over a long fight.
* Keep the existing 1,250/1,500 ms human/opponent turn budgets, 1,750/2,000 ms Last Stands, 2,000 ms counterattack and delayed 235 ms NPC stress. Keep the expressive Wanderer and companion, Police group, alert Hunter and restrained Enforcer. The preview retains the recovery note, fracture on Knockout, comparison ending, tie explanation, exact totals, Battle Details and simulated Camp after Escape. No new consequence is applied on Continue.
* Interrupted presentations restore the command journal, skipping past cinematic effects. Checks include dialogue, opening, banners, worker planning, AP, scoring, Last Stand, reaction and Escape. Synthetic visibility changes, resize, speed and reduced motion changes, repeated reversal during inspection, and reload are covered in the specs and interrupt script. A Hunter planning reload reproduced the same two commands as the uninterrupted reference. Workers cancel stale listeners and validate the sequence and turn before submit. These checks do not establish device suspension or cross-device persistence.

## Local evidence

All media and raw measurements live under ignored `artifacts/phase-5b5c/`. Compare [before](../../../artifacts/phase-5b5c/screenshots/before.png) and [after](../../../artifacts/phase-5b5c/screenshots/after.png), [full density](../../../artifacts/phase-5b5c/screenshots/late-320.png) and [inspection](../../../artifacts/phase-5b5c/screenshots/inspect-after.png). The failed rotation is retained locally as `dense.png`. The dense test visits 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 768×1024, 1024×768, 1280×800, 1366×768, 1440×900 and 1920×1080 in one context. It verifies painted Dice on both boards, accessible PLAY and five Flame targets, focus, pressure geometry and the restored forecast. The separate ordinary comparison covers matched scoring, controls and visible transfers.

## Decisions for later phases

| Concern and location | Current behavior and impact | Decision |
| --- | --- | --- |
| Full of Grace, game/bosses.ts lastPlayDanger | No participant danger condition, so it cannot fire | 5B.7 define qualifying pressure or explicitly exclude |
| All In, game/effects.ts | Ordinary wager unavailable. An assumed payout could distort the differential | 5B.7 define stake and timing |
| Double or Nothing, game/effects.ts | No battle redemption. A future replay must keep command ownership | 5B.7 define failure and redemption |
| Lives, game/battle.ts and dev/battleFixtures.ts | Configured 0/1 defeat cost simulates protection. No real run recovery | 5B.6 choose protection priority and commit once |
| Renewable cards, game/battleAvailability.ts and battle.ts | A small scorecard can repeat and earn Temper | 5B.7 review reward eligibility and farming |
| Counterattack chains, game/battle.ts | Repeated End Zone reversals can extend a match | 5B.7 decide whether a stalemate policy is needed |
| AP scaling, game/battle.ts | Adrenaline doubles the modified budget, increasing wait time | 5B.7 review scaling with real builds |
| Flurry, game/battleUpgrades.ts | A positive manual contribution below 10% can refund once per turn. Large zones make this frequent | 5B.7 measure with actual Goals before changing thresholds |
| Quicken V, game/battle.ts and dev/battlePresentation.ts | Up to 13 actions with Adrenaline and Flurry. Full feedback lengthens turns | 5B.7 evaluate pacing and speed preferences |
| End Zones, dev/battleFixtures.ts and game/goals.ts | Preview scale is adjustable. Small demonstration zones exaggerate early pressure | 5B.7 choose Chapter and equipment calibration |
| Production continuation, dev/BattleLab.tsx and game/battle.ts | Journal and result belong to the local lab. No production reward route | 5B.6 define durable identity, idempotent settlement and return destination |

## Physical review checklist

1. On a small iPhone and Android phone, rotate during inspection, collapse browser chrome, and check safe areas, scroll edges, seventh Die, attachments, five Flame badges and action targets.
2. With VoiceOver or TalkBack, inspect the opponent, return, hear the selected projection and open Battle Details. Confirm one comprehensible announcement per change. Check external keyboard focus, text enlargement and reduced motion.
3. Background during Adrenaline and Charge, then resume and retry after OS eviction. Verify one action and no old opening throw. Repeat the long turn on battery power and look for heat, dropped frames or lost Rive contexts.

## Measurements

Windows Chrome, development React and browser viewport emulation. No CPU throttling. The final profile ran alongside other browser work, so treat the figures as observations rather than hardware targets. The profile counts frame intervals, tasks over 50 ms, observed new WebGL contexts, selected React render flags and post-GC CDP counters. It checks painted canvases at each stop. For the stronger individual camera check use the rotation spec. WebGL creation counts are cumulative within a document, not a GPU memory measurement.

| Dense Enforcer case | Frame p95 | Worst task | Heap | DOM nodes / listeners |
| --- | ---: | ---: | ---: | ---: |
| Before, 10 inspections | 383.7 ms | 577 ms | 29 MiB | 2,690 / 642 |
| After, 10 | 83.5 ms | 170 ms | 28 MiB | 2,723 / 650 |
| Following 40 | 66.7 ms | 129 ms | 30 MiB | 2,723 / 650 |
| Last 50 | 66.7 ms | 145 ms | 31 MiB | 2,723 / 650 |
| Full Hand after switching | 17 ms | 357 ms | 31 MiB | 2,710 / 793 |
| Sixth restart | 100.2 ms | 493 ms | 45 MiB | 2,701 / 636 |

The human scorecard received a new ordered board object on every render. That discarded expensive availability work. The selected preview was also recomputed across inspection and invalidated candidate Flame hints. Memoizing by physical board, selected action and command readiness preserves work through visual-only changes. The first ten switches still produced 50 preview renders and 100 each for scorecards and Dice rows, with fewer expensive recomputations. Long tasks remain during switching and load. The post-switch scoring sample went from 53 to 48 preview renders. At 10, 50 and 100 switches there were two observed GL contexts, 12 canvases, one document and no pending flight elements. The JS heap grew 3 MiB from 10 to 100. Across six reloads heap went from 27 to 45 MiB and plateaued after the second. DOM and listener totals stayed stable across reloads. The scoring listener spike deserves longer device profiling. This finite run cannot exclude slow leaks.

### Recordings

Elapsed time starts after advancing dialogue and includes opening, each automated selection hold, playback and the results hold. The 13-action sample starts in Last Stand and ends on transfer. Short battle zones accelerate the review. Times describe these fixtures only.

| Local recording | Viewport | Elapsed | Final sequence |
| --- | --- | ---: | ---: |
| [Early Wanderer](../../../artifacts/phase-5b5c/recordings/early.webm) | 320×568 | 22.5 s | 3 |
| [Defeat](../../../artifacts/phase-5b5c/recordings/defeat.webm) | 360×800 | 11.7 s | 1 |
| [Escape](../../../artifacts/phase-5b5c/recordings/escape.webm) | 375×667 | 9.5 s | 1 |
| [Hunter Last Stand](../../../artifacts/phase-5b5c/recordings/hunter.webm) | 390×844 | 46.9 s | 7 |
| [Rogue](../../../artifacts/phase-5b5c/recordings/rogue.webm) | 412×915 | 54.0 s | 9 |
| [Thirteen actions](../../../artifacts/phase-5b5c/recordings/thirteen.webm) | 430×932 | 73.7 s | 14 |
| [Reduced motion](../../../artifacts/phase-5b5c/recordings/reduced.webm) | 768×1024 | 14.9 s | 3 |
| [Counterattacks](../../../artifacts/phase-5b5c/recordings/chain.webm) | 1024×768 | 48.2 s | 8 |
| [Tank formation](../../../artifacts/phase-5b5c/recordings/formation.webm) | 1280×800 | 42.2 s | 8 |
| [Narrow victory](../../../artifacts/phase-5b5c/recordings/victory.webm) | 1366×768 | 11.7 s | 1 |
| [Police](../../../artifacts/phase-5b5c/recordings/police.webm) | 1440×900 | 21.6 s | 3 |
| [Full density](../../../artifacts/phase-5b5c/recordings/late.webm) | 1920×1080 | 125.6 s | 11 |

Recorded journey p95 frame intervals were 16.8–16.9 ms, with a 467 ms worst task and 423 preview renders for full density. In the separate matched Standard runs, total reported planning latency was 4–56 ms per journey. The Hunter stress reaction came 237 ms into a 2,046 ms announcement. The 22-command extended run spent 61.7 of 95.6 seconds on scoring. Full playback is expensive primarily in elapsed presentation time. Test the speed selector before considering any changes to the authored sequence.

The first recorder used the first matching Chance row on either board. That hit the hidden opponent in the renewable and chain fixtures. Both recordings were repeated using the human board. See longturn.log and chain.log for the successful captures. Full Standard matches at three speeds compare commands, score and outcome using the previous parity harness. The [ordinary](../../../artifacts/phase-5b5c/recordings/round-tally-1280.webm) and [competitive](../../../artifacts/phase-5b5c/recordings/battle-tally-1280.webm) tally resolved to 380 each. Other paired results were 25 basic, 53 with [Charge](../../../artifacts/phase-5b5c/recordings/battle-charge-390.webm) and 38 with [Flames](../../../artifacts/phase-5b5c/recordings/battle-flames-1280.webm).

## Files and reproduction

* src/dev/BattlePreview.tsx and battlePreview.css cover navigation, tips, semantics, forecast reuse and responsive polish. src/RiveDice.tsx owns tray cameras.
* src/dev/BattleLab.tsx and battleFixtures.ts support fixture selection. src/dev/battleTours.test.ts and tests/battlePolish.spec.ts cover opening, ownership, replay, layout, input and interruptions.
* This directory contains the report, metrics.mjs, profile.mjs, review.mjs and interrupt.mjs. The profile uses the same battle-review seed and density setup for before and after. BEFORE=1 selects the shorter protocol on a pre-change checkout. Keep the original baseline file when reproducing.

```powershell
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx playwright test --output artifacts/phase-5b5c/final-app
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5c/worker
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
node docs/npc-battles/phase-5b5c/profile.mjs
node docs/npc-battles/phase-5b5c/interrupt.mjs
node docs/npc-battles/phase-5b5c/review.mjs
$env:MATCHED='1'
node docs/npc-battles/phase-5b5c/review.mjs
Remove-Item Env:MATCHED
git diff --check
git diff --cached --check
python scripts/repo-size.py
```

The interruption probe expects a local server on port 4008 or REVIEW_URL. The profile and recorder start private servers on 4010 and 4009. ONLY accepts comma-separated recording names in the default review mode.

## Final verification and handoff

| Check | Baseline | Final |
| --- | --- | --- |
| Vitest | 1,960 fresh | 1,966 passed, including six build tests across four opponents |
| Application Playwright | 572 previously reported | 576 passed in 30.0 minutes, including four new regressions |
| Local Worker, cloud and Daily | 36 previously reported | 36 passed in 3.5 minutes |
| Ordinary reference traces against 1e727b7 | 10 | 10 matched |
| Competitive journeys | 18 | Six scenarios × three speeds matched |
| TypeScript, client and server builds | — | Passed |
| Index and working tree whitespace, repository size inventory | — | Passed |

The full runs include multi-Chapter, participant, controller, archetype, upgrades, pressure, projection, choreography, scoring, outcome and board navigation coverage. The clearance checks above cover desktop Chrome and emulation. See the [20-expression contact sheet](../../../artifacts/phase-5b5c/eyes.jpg) for 320 px turn portraits, with the Police flankers and Wanderer companion visible. The review scripts and new tests produce local evidence only. The two largest new local films were the 15.4 MB late build and 5.6 MB counterattack sequence. Neither belongs in the index.

Ready to plan production infrastructure in 5B.6. Start with durable command identity, interruption during planning and settlement, Life protection and continuation ownership. Require physical accessibility and sustained performance testing before shipping. No production battle registration or new balance decisions were made.
