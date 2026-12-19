# Phase 5B.5B.1 — Score bar projections

The production Goal bar now shows the current playable Hand. The competitive version and all fixture URLs remain development-only. No rules revision, storage fields, commands, NPC policy, RNG or scoring awards changed.

## Review

Use the local server on port 4006 or substitute the origin of a development Vite server. The ordinary links wrap the Dice Animation Tester in a fresh isolated Round. Restart returns to the same preselected board. The production bar is also available by selecting a playable Hand in ordinary Free Play.

| Goal example | Setup |
| --- | --- |
| [Partial](http://127.0.0.1:4006/score-preview?partial) | 38 + 19 against 95. Select Sixes and tap a selected Die to compare legal subsets. |
| [Exact](http://127.0.0.1:4006/score-preview?exact) | 38 + 19 against 57 |
| [Overshoot](http://127.0.0.1:4006/score-preview?over) | 38 + 19 against 39 |
| [Small](http://127.0.0.1:4006/score-preview?tiny) | A 0.02 percentage point gain |
| [Huge](http://127.0.0.1:4006/score-preview?huge) | Synthetic 10^405 Inferno multiplier |
| [Uncertain follow-ups](http://127.0.0.1:4006/score-preview?uncertain) | Jumping Bean, manual Hand only |
| [Forged and multi-stage](http://127.0.0.1:4006/score-preview?forged) | Basic, Double Time, Kingpin, Clockwork and Magic. Press PLAY to see retriggers. |

Use the circular restart button to replay a battle that has already advanced in this tab. A/B/C switch layouts. Select the pressure meter for exact totals and the unbounded projected differential.

| Battle example | What to inspect |
| --- | --- |
| [Behind](http://127.0.0.1:4006/battle-preview?character=Hunter&rivalScore=45&select=chance) | −45 to −20 |
| [Cross center](http://127.0.0.1:4006/battle-preview?character=Hunter&rivalScore=5&select=chance) | −5 to +20 |
| [Ahead](http://127.0.0.1:4006/battle-preview?character=Hunter&lead=15&select=chance) | +15 to +40 |
| [Threat](http://127.0.0.1:4006/battle-preview?character=Hunter&zone=25&humanAP=3&select=chance) | Exact End Zone with AP to spare |
| [NPC](http://127.0.0.1:4006/battle-preview?character=Hunter&level=1&first=opponent&zone=100) | Standard motion shows the selected attack before resolution |
| [Partial recovery](http://127.0.0.1:4006/battle-preview?build=stand&steps=chance&select=chance) | Need 11, project 9, still need 2 |
| [Exact recovery](http://127.0.0.1:4006/battle-preview?build=stand&zone=103&steps=chance&select=chance) | Deficit 111 falls to 102, just outside the End Zone |
| [Counterattack](http://127.0.0.1:4006/battle-preview?build=counter&steps=chance,ones,twos&flurry=1&select=chance) | Trained Chance crosses both center and the opposite boundary |
| [Quicken and Flurry](http://127.0.0.1:4006/battle-preview?build=pair&q=2&flurry=1&select=pair) | Pair scores 24 ÷ 4 = 6. Potential AP refund shown separately. |
| [Free Plays](http://127.0.0.1:4006/battle-preview?build=free&select=chance) | Current Hand excludes future bonus Hands |
| [Developed Roster](http://127.0.0.1:4006/battle-preview?character=Police&build=density&q=5&flurry=1&zone=80000&select=chance) | Seven Dice, Flames, Items, Training and full scorecard |

## Implementation and evidence

### Goal

The existing validated `RoundScreen` equation is the only source of the amount. A layout effect publishes the exact endpoint to the sibling HUD through `RoundScoreTransfer`. Physical selection, qualification, effects, board state and decision time already drive this equation. Invalid, cleared and zero-score selections have no projected segment. The HUD keeps the committed fill and accessible progress value and adds a patterned span with an endpoint. A green cap indicates reaching the Goal. Only real outcome events can start the victory pulse.

The endpoint is committed score plus the preview contribution. Display coordinates use bounded integer ratios in hundredths of a percent. The end can exceed 100% internally. The segment starts at the score currently displayed by the existing transfer playback. A submitted PLAY holds the endpoint through the scoring sequence and point flight. The committed fill consumes it as real scoring arrives. Another command does not inherit a PLAY preview. There is no new timer for settlement.

Grouped integers with 31 or more digits in the Goal and play equation get a compact four-significant-digit display. The underlying exact strings remain in the accessible displays and titles. Abbreviation truncates for presentation only. On a 320 px phone this keeps a 406-digit multiplier from pushing the PLAY control offscreen.

### Competitive

`CompetitiveBattle.preview` delegates through the active participant scope to the same canonical scoring calculation. The selected Hand's adjusted contribution changes the signed lead in a temporary calculation. The shared `scorePosition` handles the only coordinate conversion. The committed white diamond stays in place until a real score frame. A striped interval and hollow endpoint use the participant's color. A larger outline remains visible when the positions nearly coincide. Manual opponent inspection hides the forecast on the single-board view and preserves the human selection.

`recoveryNeeded` measures the projected deficit from the acting participant's side. Exactly on the boundary still requires one point. A lead at the far boundary indicates potential pressure at turn resolution. No projection ends a turn, promises a Knockout or grants AP. The actual turn and AP indicators retain their current values. Flurry eligibility comes from the existing manual Hand preview. Instant and reduced motion avoid projected movement animations.

The controller exposes only the selected PLAY during its existing intention interval (240 ms standard, 55 ms accelerated, omitted at Instant). That action supplies the selected row, Dice and scoped forecast. No candidates or worker deliberation are rendered. Playback retains the endpoint until the presented contribution catches up or the queue finishes. The forecast is ephemeral. Restoring an unplayed selection can recalculate it without replaying a prior action.

### Preview accuracy

The comparison against the developed Clockwork Final Trial exposed a real pre-existing disparity. Chance projected 657,339 while the resolver awarded 328,670. The preview used the presence of a numerical rank as a proxy for Hand section. The Pendulum and legacy Quickdraw now use the same Left/Right classification as resolution. This also handles unranked Left Hands such as Odds and Evens. The resolver's penalty and all reward rules stay unchanged.

The canonical preview includes known PIPS, current faces, Training, Playbook, qualification effects, applicable retriggers, Hitchhiker, Tank, Kingpin, MULT, XMULT, Flame factors, Inferno and the final competitive Quicken adjustment. Random future rolls and genuine follow-up Free Plays are excluded. A seeded Jumping Bean regression projects 10, then resolves the 10-point manual Hand and a separate 1-point bonus. The number describes the selected Hand, never a guaranteed chain total. An unresolved qualification choice, a changed board or elapsed Speed Demon decision time can still change the eventual amount. The patterned segment follows the current equation without sampling future RNG. Actual receipts always take precedence.

## Local review media

The following optional links point into the ignored review directory. The browser specification captures the stills. Run the recording script with Chrome and a local development server to regenerate the clips. Set `REVIEW_URL` if using a different origin.

- [Mobile Goal](../../../artifacts/phase-5b5b1/screenshots/ordinary-partial.png), [desktop Round](../../../artifacts/phase-5b5b1/screenshots/ordinary-desktop.png), [changed Dice](../../../artifacts/phase-5b5b1/screenshots/ordinary-dice.png), [exact Goal](../../../artifacts/phase-5b5b1/screenshots/ordinary-exact.png) and [selection to scoring video](../../../artifacts/phase-5b5b1/recordings/goal.webm)
- [Lead reversal](../../../artifacts/phase-5b5b1/screenshots/reversal.png), [NPC attack](../../../artifacts/phase-5b5b1/screenshots/npc.png) and [duel video](../../../artifacts/phase-5b5b1/recordings/duel.webm)
- [Two points short](../../../artifacts/phase-5b5b1/screenshots/short.png), [exact recovery](../../../artifacts/phase-5b5b1/screenshots/recover.png), [counterattack](../../../artifacts/phase-5b5b1/screenshots/counter.png) and [Last Stand video](../../../artifacts/phase-5b5b1/recordings/survival.webm)
- Full scorecards at 390 px [A](../../../artifacts/phase-5b5b1/screenshots/390-A.png), [B](../../../artifacts/phase-5b5b1/screenshots/390-B.png), [C](../../../artifacts/phase-5b5b1/screenshots/390-C.png) and at 1280 px [A](../../../artifacts/phase-5b5b1/screenshots/1280-A.png), [B](../../../artifacts/phase-5b5b1/screenshots/1280-B.png), [C](../../../artifacts/phase-5b5b1/screenshots/1280-C.png)

## Files touched in this phase

| Area | Paths |
| --- | --- |
| Production calculation and presentation | `src/game/scoreProjection.ts`, `src/game/flames.ts`, `src/components/RoundScreen.tsx`, `src/components/RoundScoreTransfer.tsx`, `src/styles.css` |
| Isolated Round fixtures | `src/main.tsx`, `src/dev/ScorePreview.tsx`, `src/DiceAnimationTester.tsx`, `src/useDiceTesterGame.ts` |
| Competitive display and selected NPC intent | `src/dev/battleProjection.ts`, `src/dev/BattlePreview.tsx`, `src/dev/battlePreview.css`, `src/dev/BattleLab.tsx`, `src/dev/NpcControls.tsx` |
| Tests and evidence | `src/game/scoreProjection.test.ts`, `tests/scoreProjection.spec.ts`, this report and adjacent `record.mjs` |

## Verification

- Fresh unit baseline of 1,922. Final run passed 1,937 tests in 139 files. The 294 focused checks include Chapter continuations, participant ownership, battle resolution, Last Stand, NPC decisions, archetypes, upgrades, scoring and projections.
- All 10 matched ordinary gameplay traces agreed with revision 17 at `5f1aa8b`. The comparison checks gameplay outputs. Projection tests separately compare the displayed calculation against committed scoring.
- Typecheck and both production builds passed. Neither development preview route was found in emitted production JavaScript.
- All 36 local Worker, cloud and Daily cases passed. The initial application run had 536 passes and two failures. Both Classic reduced-motion exact-target assertions caught premature abbreviation of a 25-digit total. The formatter now preserves those digits and has an additional boundary assertion. The two original playback tests and six focused projection cases passed together after the fix. The final complete application run passed all 538 cases in 23.1 minutes.
- Browser coverage includes 320 × 568, 360 × 800, 390 × 844, 430 × 932, 768 × 1024, 1280 × 800 and 1440 × 900, with keyboard, touch emulation and reduced motion. Standard, accelerated and instant playback converged to the same result. The fixtures also passed a separate navigation and PLAY check after restarting the local review server with file watching disabled.
- Whitespace and size checks found no new large assets or staged changes. Media and raw logs remain local.

```sh
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/participants.test.ts src/game/battle.test.ts src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/combatProfiles.test.ts src/game/chapterContinuation.test.ts src/game/battleUpgrades.test.ts src/game/scoreProjection.test.ts src/game/scoring.test.ts
python docs/npc-battles/phase-5b2/verify-equivalence.py 5f1aa8b
npx playwright test scoreProjection.spec.ts --output artifacts/phase-5b5b1/focused
npx playwright test --output artifacts/phase-5b5b1/full
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5b1/worker
node docs/npc-battles/phase-5b5b1/record.mjs
git diff --check
python scripts/repo-size.py
```

## Remaining review

At very large scales, different exact values can share a compact label. Use the exact readout or title for a close comparison. The pressure meter can show two coincident positions when both deficits exceed the visible range. The exact recovery text is especially important in that case. Review the larger hollow outline at 320 px and the brief NPC intention interval on physical devices before deciding on choreography. No final layout was selected.
