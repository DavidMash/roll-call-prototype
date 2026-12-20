# Phase 5B.5B.4 — Battle climaxes and outcomes

## Playback contract

The development battle already settled through CompetitiveBattle.advance and settle. Its terminal HUD label had no dedicated result presentation. The difference meter clamped correctly, but the same filled endpoint could mean an ongoing action, an incoming Last Stand or a completed Knockout. This phase separates those moments. No revision, rules, saves, ordinary Round flow or NPC settings changed.

* **Pressure.** The display uses each participant’s exact score, including the in-flight score from useBattleTransfer. A committed award impacts only when its owner moves from below the End Zone to at least the End Zone against the other board. Cherry Bomb uses the committed SCORE_ADDED delta directly. No preview fires an impact. The needle remains in the human perspective. Left/red threatens you, right/green threatens the opponent. The 320 ms beat lets the endpoint pulse and small fragments finish before the next action or banner. Further points beyond that same boundary do not retrigger it.
* **Recovery.** The battle still owns the strict recovery calculation and AP. A 520 ms nonblocking note compares the previous requirement with the completed command, after playback, with no outstanding mandatory decision. A deficit equal to the zone still needs one point. Remaining Adrenaline stays available. A turn that goes directly into counterattack uses the combined banner. An earlier action that returns to safety can show its own small note before the next attack.
* **Handoff.** The existing coordinator presents a single incoming banner with counterattack and Last Stand together when appropriate. It retains the 235 ms NPC expression delay and existing red Adrenaline transfers. Standard budgets remain 1,250/1,500 ms for human/NPC turns, 1,750/2,000 ms for their Last Stands and 2,000 ms for counterattacks. No intervening announcements between AP actions.
* **Settlement.** Result display waits for the action queue, including AP flights, Rive cues, individual Hand tallies, multipliers, Charge, transfers, Free Plays and automatic events. The immutable outcome reason controls the 480 ms Knockout fracture. Ordinary comparison and automatic exhaustion use a restrained 220 ms hold. A character reaction runs for 1,150 ms or 1,440 ms with a line. A 1,050 ms title leads to details in the same dialog. Knockout emphasizes the reason before revealing the outcome. Ties say “Tied scores favor you.” A modal focus boundary blocks actions behind the result.
* **Consequences.** The result uses the two final scores and exact bigint margin. Expand Battle Details for unabridged values, including cases where two 406-digit numbers compact to the same label. Per-side statistics count finalized Hands including genuine Free Plays, rerolls, AP using the existing command costs, highest Hand and scorecard refreshes from accepted receipts. Signed human Gold and Temper changes compare the final wallet with the initial loadout. They include expenditure and are not an extra payout.
* **Lives.** The heart display shares the ordinary Bust helper. Only the engine applies the configured cost. One-time defeat can cost one Life or zero, with Game Over taking precedence at zero remaining. Recovery actions such as [Refreshment](http://127.0.0.1:4008/battle-preview?preset=Recovery+and+exhaustion) occur before settlement. There is no authorized post-defeat revival or retry in this system. Life Insurance is not an extra Life. Play Again and New Battle reset only the local development fixture.
* **Escape.** The existing Item command pays AP and consumes one copy. After its feedback, the board slips away for 260 ms, the rival glances for 920 ms and ESCAPED opens directly. Continue to Camp demonstrates the authorized destination inside the lab. No production navigation, victory, Life charge or encounter claims.
* **Lifecycle.** Skip or Escape during the outcome goes directly to results. Timers keep their elapsed time while hidden. Accelerated uses the existing rate, Instant and reduced motion go directly to a readable summary. Reload replays the saved commands to restore the coordinator, then mounts settled results without repeating scoring, reactions, charges or transfers. The expansion and mock Camp view are presentation-only. Reload there returns to the settled result. No persistent narrative state.

## Reactions and dialogue

The existing cosmetic observationDue hash uses seed, opponent, outcome and terminal turn for one in four eligible remarks. Append `&line=on` or `&line=off` for deterministic review. Escape is silent. The existing CharacterEyes SVGs keep their geometry. Reactions are from the character’s perspective.

| Opponent | Player wins | Player loses |
|---|---|---|
| Wanderer | Looks down, gently closes. “I’ve still got a lot to learn.” | Widens, lifts and settles. “Did I really win?” |
| Police | Flankers look inward, loosen and leave in sequence. “We’ll remember this.” | Synchronized, steady formation. “End of the road.” |
| Hunter | Opens in surprise then narrows. “Well played.” | Quiet, focused satisfaction. “Too slow.” |
| Enforcer | Brief disbelief then closes. “...” | Still stare. “Enough.” No debt is implied. |

## Playable review

Use a fresh tab for a new fixture, or Play Again after settlement. Identical URLs in one tab restore the current journey. These are legal endgame setups, not awarded results. Rows 24–25 use full generated NPC builds. In the chain, fixed 4, 5 and 6 faces and one unreachable Hand keep the card finite without disabling NPC safeguards.

| # | Standard playback | Action |
|---|---|---|
| 1 | [Human Last Stand](http://127.0.0.1:4008/battle-preview?finish=recover&character=Hunter) | The Hunter attacks first. Inspect the six points needed. |
| 2 | [NPC Last Stand](http://127.0.0.1:4008/battle-preview?finish=rebound&character=Hunter&select=chance) | Play Chance to put the Hunter exactly on the boundary. |
| 3 | [Narrow human recovery](http://127.0.0.1:4008/battle-preview?finish=recover&character=Hunter&steps=chance&select=chance) | Play the selected Chance for six. The deficit goes from 11 to 5 against a zone of 6. |
| 4 | [NPC recovery](http://127.0.0.1:4008/battle-preview?finish=rebound&character=Police&select=chance) | Watch the first responding Hand. |
| 5 | [Recovery with remaining AP](http://127.0.0.1:4008/battle-preview?finish=recover&character=Police) | Use Chance, then Sixes. |
| 6 | [Human counterattack](http://127.0.0.1:4008/battle-preview?finish=chain&character=Hunter&steps=chance,chance,sixes) | Play Sixes then Fives. |
| 7 | [NPC counterattack](http://127.0.0.1:4008/battle-preview?finish=rebound&character=Enforcer&select=chance) | Play Chance. |
| 8 | [Three alternating counters](http://127.0.0.1:4008/battle-preview?finish=chain&character=Enforcer&select=chance) | Use Chance, Sixes, Fives, Fours in order. |
| 9 | [Delayed Enforcer surprise](http://127.0.0.1:4008/battle-preview?finish=chain&character=Enforcer&steps=chance,chance,sixes,sixes&select=fives) | Play Fives. |
| 10 | [Enforcer knocked out](http://127.0.0.1:4008/battle-preview?finish=knockout&character=Enforcer&select=chance&line=on) | Play Chance. Two one-point responses cannot undo the lead. |
| 11 | [Human knocked out](http://127.0.0.1:4008/battle-preview?finish=knockout&character=Police&first=opponent&rivalScore=22) | Play Chance then Sixes. |
| 12 | [Win by one](http://127.0.0.1:4008/battle-preview?finish=win&character=Wanderer&select=chance&line=on) | Play Chance. |
| 13 | [Lose by one](http://127.0.0.1:4008/battle-preview?finish=loss&character=Police&select=chance&line=on) | Play Chance. |
| 14 | [Exact tie](http://127.0.0.1:4008/battle-preview?finish=tie&character=Hunter&select=chance) | Play Chance. |
| 15 | [Ordinary Life loss](http://127.0.0.1:4008/battle-preview?finish=loss&character=Enforcer&select=chance) | Play Chance. |
| 16 | [Protected loss](http://127.0.0.1:4008/battle-preview?finish=protected&character=Hunter&select=chance) | Zero Life cost. Play Chance. |
| 17 | [Final Life](http://127.0.0.1:4008/battle-preview?finish=terminal&character=Hunter&select=chance) | Play Chance. |
| 18 | [Escape Rope](http://127.0.0.1:4008/battle-preview?finish=escape&character=Hunter) | Open Items, use Escape Rope, then Continue to Camp. |
| 19 | [Force short remark](http://127.0.0.1:4008/battle-preview?finish=loss&character=Wanderer&select=chance&line=on) | Play Chance. |
| 20 | [Expression only](http://127.0.0.1:4008/battle-preview?finish=win&character=Hunter&select=chance&line=off) | Play Chance. |
| 21 | [406-digit comparison](http://127.0.0.1:4008/battle-preview?finish=huge&character=Enforcer&select=chance) | Play Chance and open details. |
| 22 | [Expanded results](http://127.0.0.1:4008/battle-preview?finish=win&character=Police&select=chance&details&line=on) | Play Chance. |
| 23 | [Quicken I and Flurry](http://127.0.0.1:4008/battle-preview?finish=recover&character=Hunter&q=1&flurry=1&zone=101&rivalScore=100) | Play Chance after the NPC. Six clears the exact requirement and earns +1 AP. |
| 24 | [Enforcer formation](http://127.0.0.1:4008/battle-preview?character=Enforcer&first=opponent&seed=lab86&zone=25&intro=1&line=on) | Advance the greeting and play the last green Hand each time. |
| 25 | [Hunter battle](http://127.0.0.1:4008/battle-preview?character=Hunter&zone=1&intro=1&line=on) | Advance and play the last green Hand each time. |

## Changes

| Paths | Responsibility |
|---|---|
| src/dev/BattleLab.tsx, src/dev/battleFixtures.ts | Review parameters, queue timing, controlled boards and Life cost |
| src/dev/BattlePreview.tsx, src/dev/battleScoring.tsx | Flight arrival, pressure, recovery, terminal mounting |
| src/dev/battleClimax.ts, src/dev/BattleFinish.tsx, src/dev/battleFinish.css | Outcome data, modal, particles, character expressions, details and continuation |
| src/components/BustScreen.tsx | Export existing hearts formatter unchanged |
| src/dev/battleClimax.test.ts, tests/battleFinish.spec.ts, tests/battlePreview.spec.ts | Engine replay, impact, recovery, outcomes, real animated elements, responsive checks |
| docs/npc-battles/phase-5b5b4/README.md, review.mjs | Review guide, isolated local capture and playback comparison |

## Local review media

These links are optional and local. Capture uses a separate Vite instance on 4009 with watching disabled so generated HTML traces cannot reload an ongoing take. Playwright records the actual animation clock without stepping, freezing or rescaling time. The driver allows 1.5 seconds to read an introduction and 420 ms to inspect a selected Hand before PLAY. The complete battles include both opening throws. Other endgames start at the prepared board.

| Example | Playback | Stills |
|---|---|---|
| Full Enforcer battle · human Knockout loss | [WebM](../../../artifacts/phase-5b5b4/recordings/formation.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/formation-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/formation-eyes.png) |
| Full Hunter battle · counterattack | [WebM](../../../artifacts/phase-5b5b4/recordings/hunter.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/hunter-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/hunter-eyes.png) |
| Enforcer knocked out | [WebM](../../../artifacts/phase-5b5b4/recordings/knockout.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/knockout-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/knockout-eyes.png) |
| Exact narrow recovery and second action | [WebM](../../../artifacts/phase-5b5b4/recordings/recovery.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/recovery-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/recovery-eyes.png) |
| Three counters, four separate endpoint hits and a tie | [WebM](../../../artifacts/phase-5b5b4/recordings/chain.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/chain-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/chain-eyes.png) |
| Wanderer · one-point victory | [WebM](../../../artifacts/phase-5b5b4/recordings/victory.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/victory-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/victory-eyes.png) |
| Police · one-point defeat | [WebM](../../../artifacts/phase-5b5b4/recordings/defeat.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/defeat-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/defeat-eyes.png) |
| Hunter · tied scores | [WebM](../../../artifacts/phase-5b5b4/recordings/tie.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/tie-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/tie-eyes.png) |
| Escape Rope | [WebM](../../../artifacts/phase-5b5b4/recordings/escape.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/escape-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/escape-eyes.png) |
| Police formation breaks | [WebM](../../../artifacts/phase-5b5b4/recordings/group.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/group-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/group-eyes.png) |
| Large exact values | [WebM](../../../artifacts/phase-5b5b4/recordings/huge.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/huge-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/huge-eyes.png) |
| Accelerated Knockout | [WebM](../../../artifacts/phase-5b5b4/recordings/accelerated.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/accelerated-results.png) · [Reaction](../../../artifacts/phase-5b5b4/screenshots/accelerated-eyes.png) |
| Reduced motion with entry | [WebM](../../../artifacts/phase-5b5b4/recordings/reduced.webm) | [Results](../../../artifacts/phase-5b5b4/screenshots/reduced-results.png) |

## Timing observations

Measured from DOM changes with performance.now in Chrome. Values include browser scheduling and rendering overhead. The duration of an individual video also includes initial page loading and the hold on the final result. These are representative measurements, not frame-time guarantees.

| Event | Observed |
|---|---|
| Standard first endpoint pulses | 297–321 ms |
| Standard recovery notes | 507–533 ms |
| Three successive counterattack plus Last Stand banners | 2,059 / 2,036 / 2,047 ms |
| Human turn / NPC turn in the complete Hunter and formation examples | 1,323 / 1,577 ms |
| Human / NPC Last Stand examples | 1,770 / 2,026 ms |
| Knockout fracture | 467–485 ms |
| Comparison hold | 200–225 ms |
| Reaction without / with line | 1,154 / 1,445–1,454 ms |
| Title until details | 1,056–1,066 ms |
| Escape from end of Item playback to summary | 1,172 ms |
| Accelerated fracture / silent reaction / title | 185 / 607 / 448 ms |
| Complete Enforcer / Hunter, first surface through settled summary | 41.87 / 46.75 seconds |

The Enforcer’s five-Tank attack produced 2,386 points. Two human Hands reached 19. The final deficit of 2,367 caused one Life loss. The short inverse fixture ended 6–2 after two recovery attempts. The comparison win was 6–5 with no fracture. In the chain the lead alternates +15, −6, +5, −4 and finally 0. The tie favors the human.

## Verification procedure

Run from the checkout in PowerShell. Local Chrome and the existing project dependencies are required.

```powershell
npm run build
npx vitest run --maxWorkers 4
npx playwright test --output artifacts/phase-5b5b4/final-app
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b5b4/worker
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
node docs/npc-battles/phase-5b5b4/review.mjs
$env:MATCHED = '1'
node docs/npc-battles/phase-5b5b4/review.mjs
Remove-Item Env:MATCHED
git diff --check
git diff --cached --check
python scripts/repo-size.py
```

The capture script retains the default battle-review seed except for lab86 in the formation fixture. MATCHED reuses the Phase 5B.5B.3B playback driver and assertions in phase-5b5b3b. It compares the accepted commands, NPC decision count, result label and displayed difference for six battles across three playback speeds. Its timing stops at settlement. The table above uses the separate outcome capture through the visible results screen.

Chrome emulation covers 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×800 and 1440×900. Checks include rendered Rive canvas pixels, animated transfer and impact particles, keyboard skip, touch expansion, reduced motion, scroll reachability, accepted commands on reload and exact score wrapping. No physical handset or native screen reader test. Evaluate the short endpoint burst and the legibility of full precision on physical screens before locking the design.

## Final results

The fresh pre-change unit baseline was 1,949. Previous browser and Worker totals were 566 and 36. The final build passed TypeScript, client and server compilation. All **1,960** unit and integration tests across 142 files, **572** application tests in 28.3 minutes and **36** local Worker, cloud and Daily tests in 4.2 minutes passed. The full suites include participant ownership, NPCs, competitive commands, archetypes, AP, upgrades, projections, scoring parity, Flames and choreography. All ten ordinary traces matched 1e727b7. All eighteen competitive journeys agreed across speeds. Both Git whitespace checks passed. No large new proposed binary or duplicate asset was found. Local media includes 13 WebMs and 25 PNGs.

Initial checks revealed that Playwright can miss brief bursts or consider their zero-size positioning containers hidden. The tests now sample animated children at frame cadence. The first application pass was stopped after the AP refill test reached its five-second banner expectation during the finishing transfer. It now requires the visible endpoint effect before the original banner and grant checks. This passed three isolated runs and the complete rerun. Final logs are complete.log, worker.log, unit.log, build.log, traces.log, capture.log, measure.log and size.log under the ignored review directory. Earlier app.log is the interrupted pass.

The changes are ready for review before Phase 5B.5C. Remaining decisions are visual tuning on physical devices and eventual encounter-specific destinations. The development-only generic battle has no claim to debts, confiscation, Quest or kingdom rewards.
