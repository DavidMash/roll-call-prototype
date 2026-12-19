# Competitive pressure · Phase 5B.4B

Development only. Run `npm run dev` and open `/battle-lab` on the printed port. The links below use the local Roll Call server on 4001. Use Development controls to edit the participant resources, base AP, starting side, Reference Goal, End Zone percentage or exact threshold. An exact threshold takes priority. Editing the percentage clears that override. Apply configuration starts a fresh encounter. Reset repeats the seed. Reload restores the accepted commands, selection and AP from this tab. Controller, tier and speed can be changed independently.

## Review paths

| Fixture | Steps |
|---|---|
| [Default](http://localhost:4001/battle-lab) · [Two AP each](http://localhost:4001/battle-lab?humanAP=2&opponentAP=2) · [Six vs one](http://localhost:4001/battle-lab?humanAP=6&opponentAP=1&scale=125) | Play Hands or select Dice and reroll. Compare both action budgets with the persistent reroll pools. |
| [Two against one](http://localhost:4001/battle-lab?humanAP=2) · [One-action reroll](http://localhost:4001/battle-lab?humanAP=1) · [One-action Item](http://localhost:4001/battle-lab?preset=Item%20turn&humanAP=1) | Select 1–3 Dice and reroll, or use Cherry Bomb to transfer control. |
| [Item turn](http://localhost:4001/battle-lab?preset=Item%20turn) · [Free Play](http://localhost:4001/battle-lab?preset=Free%20Play%20chain) | Activate Cherry Bomb then Hot Iron, or reroll Die 0 for Curtain Call and play a Hand. |
| [Counterattack](http://localhost:4001/battle-lab?preset=Counterattack) | Play Chance for six. Answer with Sixes, then Chance. The first reply survives and the second threatens the player. Play Sixes for a final tie. |
| [Alternating](http://localhost:4001/battle-lab?preset=Alternating) · [Four AP](http://localhost:4001/battle-lab?preset=Four%20AP) | Play Chance. Alternate Sixes and Chance on the renewable boards, or inspect the opponent's doubled two-AP start. |
| [Two Hands](http://localhost:4001/battle-lab?preset=Two%20Hands&npc=Police) · [Exact boundary](http://localhost:4001/battle-lab?preset=Exact%20boundary&npc=Police) | Play Chance. Two Threes worth six points combined leave a deficit of five or six respectively. Only the first survives. |
| [Clockwork](http://localhost:4001/battle-lab?preset=Last%20reroll&npc=Police) | Play Chance. A reroll turns Five into Six and the NPC scores on its last AP. |
| [Escape](http://localhost:4001/battle-lab?preset=Escape%20pressure) | Play Chance as the opponent, then use Escape Rope during Last Stand. |
| [Keep Fives](http://localhost:4001/battle-lab?preset=Keep%20Fives&npc=Enforcer) · [Heavy release](http://localhost:4001/battle-lab?preset=Group%20reroll&npc=Police) | Inspect decision 1. The first keeps IDs 2 and 4. The second releases both restraints before using Magic. |
| [Extreme](http://localhost:4001/battle-lab?preset=Extreme%20scoring) · [Hollow](http://localhost:4001/battle-lab?preset=Zero%20loop&npc=Police) | Inspect the unclamped difference, or single-step the zero-score diagnostic. |

## Coordinator contract

The active participant owns the turn budget. Base AP defaults to one. The start calculation adds the modifier (currently zero), then doubles that sum once on Last Stand. Mid-turn grants add to that fixed starting total. The lab command-indexed `grants` fixture exercises this boundary without adding a permanent upgrade. Budgets must be positive safe integers and leave room for doubling and grants. No six-point engine cap applies.

1. Validate scope, turn, command sequence, pending decisions, AP and the ordinary resolver's resource and targeting rules. Previews, selections and invalid commands never spend AP.
2. Resolve the command in the participant engine, including scores, transformations, automatic rolls, Free Plays and retriggers. Record the charge only on success. A manual Hand, Item or Manual Reroll costs one. Lightning Strike calls the Manual Reroll pipeline once. Dare Devil's separate forced roll, other Flame abilities, paid Furnace changes and individual Die abilities cost zero AP. Flywheel covers the ordinary per-Die resource, never AP. A grouped reroll uses one AP even if every target only releases a restraint.
3. Apply grants, refresh availability, and wait for any mandatory Pelt decision even at zero remaining AP. Its separate replay command is free. Optional recovery can still be declined. Escape consumes one copy and ends at Camp without Life loss. The human may claim a tie or lead against a finished opponent.
4. At zero AP or actual exhaustion, fail Last Stand first if still in danger. Otherwise compare two exhausted boards (human wins ties), or award defeat if the finished human trails. A surviving actor with points and actions keeps playing. At handoff discard unused AP, skip a finished peer, and open a new Last Stand only for an actionable peer facing a lead at least as large as the zone. A finished attacker can still threaten the other side. Starting fixture scores alone do not trigger a turn-end check.
5. Settlement closes once with the existing Life protection and continuation. Reasons distinguish knockout, exhaustion, comparison, claim and escape. A stale or duplicate command cannot pay, spend or close again.

The zone defaults to the Reference Goal. Percentage scaling rounds upward to whole points. The meter clamps 50 + 50 × (human − opponent) / zone to 0–100, rounded to four decimal places with integer arithmetic. Only the bounded result becomes a Number. For the threatened actor, recovery requires max(0, deficit − zone + 1) net points. A deficit of 15,000 at 10,000 requires 5,001. Reaching safety early retains the rest of the Adrenaline turn. The preview is a projection, since follow-up effects can change the result.

Lab snapshot format 2 reconstructs the budget and pending turn from configuration and accepted commands. Old development snapshots start a fresh fixture. Ordinary gameplay revision 17, storage, Daily rules and production entry points are unchanged.

## Controller and design limits

The inspector reports actual AP before and after commitment (expired AP counts as zero), AP cost, ordinary reroll cost, simultaneous target forecasts and the selected action. Controller v2 observes current AP, signed lead, zone, required points and public board data. It checks decisive wins against a finished board and scans beyond its shortlist for immediate survival. It considers two distinct Hands on retained Dice, discounts preparation on the final AP, and scores again after each commitment. During a final threatened action only the potential automatic score contributes to a reroll forecast. If no Hand or alternative exists and a reroll is compulsory, the legal roll still resolves before the knockout. No pass action was added.

The planner considers matching ranks, straight runs, made Hands and valuable faces. It validates physical selections and prices through the resolver. It evaluates at most tier + 1 group candidates with seven deterministic stratified projections per group. Single-target plans still handle precise Magic choices. The projections estimate future opportunities, with no access to future rolls. They can miss correlated outcomes, later transformations or better multi-step sequences. Timing and playback speed never enter the policy.

Keep Cherry Bomb and Burn It Down tied to Reference Goal while investigating zone scale independently. Jackpot and Hot Iron still use the approved lead change, even if the lead is later reversed. Keep All In and Double or Nothing disabled. A future victory wager should specify a stake and escrow it until settlement, including explicit tie, Escape and protection rules. Crossing a zone alone cannot award a victory wager.

### Renewable configurations

A sustained positive advantage can now force a knockout. Renewable scoring alone cannot guarantee termination. Equal fixed Sixes and Chance can counterattack forever at zone six. A lone Hollow with Chance alone can produce zero Score and two Temper per refresh while trailing a finished board. The latter is a resource exploit in a custom fixture. A different board can score zero temporarily and still have a useful future roll. Do not infer exhaustion from a streak or a repeated score.

The lab pauses automatic Chance-only and fully renewable fixed Basic configurations before acting. Step NPC still permits investigation. Repeated visible states and 64 consecutive automated commands are diagnostics only. No cutoff, exhaustion, payout or loss follows from a pause. Exclude renewable-only authored boards from production until a rule for stalemates is approved. No named controller loadout requires a guaranteed loop.

## Reproduction

Run from the checkout. The original Phase 5B.4 bundle was captured before editing because those local changes had no independent commit. The two bundles, logs, raw results and review media stay under ignored `artifacts/phase-5b4b/`. A fresh checkout without that original bundle needs the Phase 5B.4 sources to regenerate it with the same entry point and output name `before.mjs`.

```powershell
npx esbuild docs/npc-battles/phase-5b4b/api.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b4b/after.mjs
node docs/npc-battles/phase-5b4b/study.mjs
node docs/npc-battles/phase-5b4b/study.mjs --ap
python docs/npc-battles/phase-5b4b/summary.py
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/battle.test.ts src/game/participants.test.ts src/game/chapterContinuation.test.ts
npx playwright test battlePressure battleLab npcBattle
npx playwright test
npx playwright test --config playwright.worker.config.ts --timeout 180000
python docs/npc-battles/phase-5b2/verify-equivalence.py ce1a2d3
python scripts/repo-size.py
git diff --check
```

## Changed files

- `src/game/battle.ts` owns AP, score projection, recovery and outcomes.
- `src/game/npcObservation.ts` and `npcController.ts` provide public inputs, tactics and grouped forecasts.
- `src/dev/BattleLab.tsx`, `NpcControls.tsx` and `battleFixtures.ts` expose the scenarios, controls, diagnostics and meter.
- `src/game/battle.test.ts`, `battlePressure.test.ts`, `npcController.test.ts`, `tests/battleLab.spec.ts` and `tests/battlePressure.spec.ts` verify engine and browser behavior.
- This directory contains the report, `api.ts`, `study.mjs` and `summary.py`.

## Matched results

The main comparison uses ten seeds (`matched-0` through `matched-9`), both opening orders, seven matchups and Reference Goal 100. A Police tier 2 controller drives the human side. The opposing side uses the same equipment with Police tiers 1, 2 or 3, each of the three named profiles with its own equipment, or the same Forged Kingpin/Bootleg, Clockwork/Double Time and Live Cargo build on both sides. Each row contains 140 battles. Same board seeds and identical encounter IDs hold initial rolls constant. The old and new policies and turn rules change together, so their effects cannot be separated by the old/new comparison alone.

| Rules | Human wins | Starter wins | Turns mean / median / max | Commands mean / median / max | Manual Hands per battle | Reroll resources per battle | Dice per reroll |
|---|---:|---:|---|---|---:|---:|---:|
| 5B.4 | 90 | 70 | 17.4 / 19 / 24 | 23.3 / 25 / 30 | 16.8 | 5.91 | 1.00 |
| 75% | 72 | 74 | 10.9 / 10 / 23 | 12.2 / 11 / 26 | 9.0 | 4.49 | 1.48 |
| 100% | 70 | 72 | 12.1 / 11 / 26 | 13.3 / 13 / 27 | 9.9 | 4.58 | 1.47 |
| 125% | 71 | 75 | 12.9 / 14 / 26 | 13.9 / 14.5 / 26 | 10.4 | 4.66 | 1.47 |

| Rules | KO / exhausted boards or claims | Battles with Last Stand | Survived / total stands | Counterattacks | Opening threats | Planner ms median / p95 / maximum |
|---|---:|---:|---:|---:|---:|---|
| 5B.4 | 0 / 140 | 0 | — | 0 | 0 | 2.06 / 9.96 / 31.36 |
| 75% | 94 / 46 | 111 | 95 / 189 | 42 | 30 | 2.15 / 14.40 / 51.32 |
| 100% | 78 / 62 | 94 | 86 / 164 | 34 | 26 | 2.02 / 14.03 / 22.83 |
| 125% | 72 / 68 | 83 | 69 / 141 | 19 | 23 | 1.94 / 14.78 / 40.59 |

These are wall-clock planner timings under concurrent local test load. Durations use turns and commands rather than animation speed. All sampled sides scored on a manual Hand. Item activations were zero because no Items were supplied to autonomous runs. Manual fixtures separately cover activation and Escape. All 620 main runs, including 60 additional two-AP comparisons, and all 400 dedicated AP runs finished before the study-only 100-command diagnostic.

At 100%, human wins out of 20 were 11, 8 and 8 against tiers 1, 2 and 3 with otherwise identical equipment. They were 20 against the Wanderer loadout, 15 against Police and zero against the Enforcer. Enforcer battles lasted two or three turns. All 20 symmetric Forged fights ended in knockouts with a median of five turns and accounted for all 34 counterattacks. These small tactical samples suggest that equipment dominates the aggregate. They cannot establish a reliable ranking of intelligence tiers.

**AP isolation.** Using 100 seeds and both starting orders at 100% with identical Basic equipment and controllers, the opponent won 113/200 with one AP and 114/200 with two AP. The starter won 101/200 and 102/200 respectively. Changing AP flipped 21 results, but only one win net. Median turns fell from 20 to 13, average commands from 19.69 to 18.21, and opening threats rose from 2 to 22. Knockouts rose from 74 to 75. The starting side's doubled initial budget matters more for early pressure than this sample's final win rate suggests. Do not generalize that result to Forged builds.

Keep **100%** for development. Compared with 75% it preserves more exhaustion wins and reduces opening threats. Compared with 125% it permits more counterattacks and keeps the median shorter. Test high-output equipment separately before changing any thresholds. No balance or ordinary gameplay changes were made outside the competitive lab.

## Verification

| Check | Result |
|---|---|
| Fresh pre-change unit / integration baseline | 1,791 passed |
| TypeScript, client and server builds | Passed, existing Vite configuration and bundle size warnings |
| Final unit / integration | 1,825 passed |
| Participant, competitive, pressure, NPC and multi-Chapter subset | 178 passed |
| Application Playwright | 501 passed in 21.8 minutes, up from the supplied 495 |
| Battle lab, NPC and pressure browser subset | 25 passed. The six pressure cases passed again with the final inspector assertions. |
| Local Worker, cloud and Daily | 36 passed |
| Ordinary engine equivalence | All ten traces matched ce1a2d3 |
| Repository checks | Whitespace clean. Generated review evidence ignored. No new binary assets. |

The full browser run overlapped final fixture and diagnostic refinements. The affected lab tests were separately exercised on an isolated Vite server with file watching disabled. An auxiliary run initially addressed a different project on port 4000 and was stopped. A parallel test against the watched preview on 4001 timed out waiting for painted pips during concurrent builds and browser activity. Both isolated and full runs passed the physical pip check unchanged. No underlying Rive fault was confirmed. The initial grouped-action test read the latest decision instead of the expanded first decision. It now checks the expanded record.

Optional local evidence includes the [counterattack recording](../../../artifacts/phase-5b4b/recordings/counter.webm), [simultaneous rerolls](../../../artifacts/phase-5b4b/recordings/group.webm), [320 px](../../../artifacts/phase-5b4b/screenshots/counter-320.png), [desktop](../../../artifacts/phase-5b4b/screenshots/counter-1280.png) and [decision inspector](../../../artifacts/phase-5b4b/screenshots/group.png). The same journey ran at 390, 430 and 768 px with touch, keyboard, reduced motion and reload.

The lab is ready for Phase 5B.4C experiments. Keep the renewable configurations diagnostic-only. Review stalemate handling and high-output builds before enabling production encounters.
