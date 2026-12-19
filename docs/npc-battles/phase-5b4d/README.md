# Phase 5B.4D · Quicken and Flurry

Development prototypes in the [battle lab](http://127.0.0.1:4003/battle-lab). Start `npm run dev -- --port 4003` if needed. The human **Battle Upgrades** panel stages edits. **Apply & restart** creates a fresh fight and a shareable configuration URL. The live line and Hand projections use committed values. Reload restores this tab's last accepted commands and selection. Use a fresh tab for the original starting position.

## Fixtures

Remove `q` and `flurry` from any short link to replay the identical setup without upgrades. The exact End Zone can be set with `zone`. The lab's standard controls allow alternate starting AP, scorecards, Flame slots, NPC tiers and starting order. A generated `config` takes precedence over short parameters.

| Review | Playable links and actions |
|---|---|
| Standard player | [None](http://127.0.0.1:4003/battle-lab) · [I](http://127.0.0.1:4003/battle-lab?q=1) · [III](http://127.0.0.1:4003/battle-lab?q=3) · [V](http://127.0.0.1:4003/battle-lab?q=5) |
| With Flurry | [Alone](http://127.0.0.1:4003/battle-lab?flurry=1) · [I](http://127.0.0.1:4003/battle-lab?q=1&flurry=1) · [III](http://127.0.0.1:4003/battle-lab?q=3&flurry=1) · [V](http://127.0.0.1:4003/battle-lab?q=5&flurry=1) |
| Future Deal cards | [First acquisition](http://127.0.0.1:4003/battle-lab?rewards=1) · [II to III](http://127.0.0.1:4003/battle-lab?rewards=1&q=2) · [Maximum and owned](http://127.0.0.1:4003/battle-lab?rewards=1&q=5&flurry=1) |
| Specialization | [Right Hands](http://127.0.0.1:4003/battle-lab?build=right&q=3) · [Trained Left Hands with ordinary obtainable Dice](http://127.0.0.1:4003/battle-lab?build=left&q=3) · [Income](http://127.0.0.1:4003/battle-lab?build=income&q=5&flurry=1) |
| Exact scoring | [Pair](http://127.0.0.1:4003/battle-lab?build=pair&q=2&flurry=1) scores 24 → 6, earning one AP. [Extreme chain](http://127.0.0.1:4003/battle-lab?build=extreme&q=5) uses five Bootleg II copies before Kingpin 100. Play Six of a Kind. Synthetic arithmetic stress only. |
| Final AP | Play Chance for 6 at [60](http://127.0.0.1:4003/battle-lab?build=boundary&flurry=1) and [61](http://127.0.0.1:4003/battle-lab?build=boundary&flurry=1&zone=61). Only the latter refunds the last AP. [Seven plays](http://127.0.0.1:4003/battle-lab?build=cycle&q=5&flurry=1) uses a diagnostic Chance-only card. |
| Adrenaline | [Thirteen actions](http://127.0.0.1:4003/battle-lab?build=stand&q=5&flurry=1). Start with opponent Chance, then play human Chance repeatedly. [Rescue](http://127.0.0.1:4003/battle-lab?build=rescue&flurry=1) and [counterattack](http://127.0.0.1:4003/battle-lab?build=counter&flurry=1) start with opponent Chance, followed by human Ones, Twos and Chance. |
| Automatic scoring | [Jumping Bean](http://127.0.0.1:4003/battle-lab?build=jump&q=1&flurry=1) yields manual Chance 10 and a separate 1. [Double Curtain Call](http://127.0.0.1:4003/battle-lab?build=free&q=3&flurry=1) activates by manually rerolling the first two Dice together. |
| Rogue | [Hunter](http://127.0.0.1:4003/battle-lab?build=rogue&character=Hunter&level=10&zone=1600&q=5&flurry=1) · [Enforcer](http://127.0.0.1:4003/battle-lab?build=rogue&character=Enforcer&level=10&zone=1600&q=5&flurry=1) |
| Heavy hitter | [Hunter](http://127.0.0.1:4003/battle-lab?build=right&character=Hunter&level=10&zone=1600) · [Enforcer](http://127.0.0.1:4003/battle-lab?build=right&character=Enforcer&level=10&zone=1600) · [Forged stress](http://127.0.0.1:4003/battle-lab?build=forged&character=Enforcer&level=10&zone=1600&q=3) |

## Authoritative ordering

1. Human loadout carries optional `BattleUpgrades`. A positive competitive Reference Goal scopes Quicken to the human participant. The opponent cannot inherit the upgrade. No charge, inventory slot, Flame or Bonfire is involved.
2. At turn start compute (base AP + Quicken) × Adrenaline multiplier. The current game has no other persistent starting modifier. Earned AP goes outside the multiplier. Unused points expire. The turn-local Flurry flag resets only in the coordinator's turn initializer, including a new solo turn.
3. The existing resolver scores each Hand independently through Pips, Kingpin, retriggers, Training, MULT, XMULT and ordinary final rounding. The shared preview and finalizer classify with `rightHand`. For a positive Right Hand use the greater of 1 and the exact integer contribution shifted right by the Quicken level. Zero stays zero. Raw Pips, effect counts and other rewards retain their original computations. Lead-change and recovery checks see the adjusted contribution.
4. A PLAY command may produce many events. Inspect only HAND_SCORE_FINALIZED with manual playSource, excluding bonus scores, triggered Hands and card refreshes. On a positive contribution satisfying score × 100 < zone × 10, earn one AP once. The existing AP ledger records costs and earnings before exhaustion and Knockout checks. Mandatory decisions retain the same turn. If the participant is finished, a refund cannot create a legal move.
5. The displayed original and adjusted scores are projections. Potential Flurry indicates a qualifying projection, not a promise about automatic effects. Existing automatic rank plays are Left Hands. A direct resolver regression covers a genuine Right Hand Free Play independently.
6. Restoration replays the frozen battle configuration and accepted commands. The turn budget, spent flag and other receipts are reconstructed. Playback and speed controls never settle AP. Revision 17, ordinary saves, Inferno offers, permanent progression and NPC access remain unchanged.

Future permanent grants should increment Quicken sequentially and exclude it at V, and exclude owned Flurry. Costs, weights and tiers are open. For King's Share, first finish Quicken, then resolve any per-Hand diversion, then evaluate Flurry against the positive manual amount actually credited to the player, then check recovery. This is a proposed order only. Confirm how zero transfers and rounding should work before implementing it.

## Experiments

Run from the checkout. The bundler produces isolated 5%, 10% and 15% copies under ignored artifacts. Only the study copies change the constant. The lab always uses 10%.

```powershell
node docs/npc-battles/phase-5b4d/bundle.mjs
0..4 | ForEach-Object { node docs/npc-battles/phase-5b4d/study.mjs $_ }
python docs/npc-battles/phase-5b4d/summary.py
node docs/npc-battles/phase-5b4d/economy.mjs
```

The first 4,608 fights pair seeds upgrade-0 through upgrade-2 and gear-0 through gear-2, both orders, all four NPCs at levels 5 and 10, eight builds and all twelve upgrade settings. The two levels use normal Round 1 and 13 Goals of 100 and 1,600 respectively. This grid deliberately couples progression and Goal. A further 384 threshold and 168 single-factor/claim trials reuse the same seeds. The separate extension holds level 10 fixed across both Goals using 20 additional paired seeds.

Human decisions use the existing Skilled planner with Rogue priorities, adjusted canonical previews, disjoint follow-ups, recovery and a refund preference on the final AP when an immediate threat or assured recovery does not take priority. The policy uses visible information and reevaluates after each command. It can miss future combinations. No human reaction times, permanent NPC growth or randomized campaign purchasing are modeled. Battle duration is reported in participant turns and commands. The 140-command guard belongs only to the measurement script. No turn limit or forced stalemate resolution was added.

The basic build starts untrained. Balanced, Free Play and income builds use level 3 Hands. The Left and Right builds train their respective specialties to 6. Rogue uses rank level 10, Magic II, Chameleon II, Clockwork II, Weighted II and Double Time I. Forged combines Weighted, Basic, Magic, Double Time, Bootleg and Kingpin with level 6 Hands. Detailed gear and order live in `equipHuman`. The builds are prescribed snapshots, without a claim that every upgrade is affordable at either Chapter. The main grid omits Flames to isolate upgrades. The extension includes Minigun with 50 invested Gold.

### Main comparison

Each configuration includes 384 fights, 192 human starts. AP+ is the number of Flurry grants per fight. Threats count first-turn human pushes into Last Stand. Stands and recoveries count human turns. KO counts either participant losing by Knockout.

| Q | Flurry | Wins | KO | Recovered / stands | Threats | Median / longest turns | Mean actions | Manual Hands | AP+ | Unused AP |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | Off | 224 | 225 | 86/180 | 56 | 11/30 | 15.27 | 5.87 | 0 | 0.23 |
| 0 | On | 220 | 218 | 74/146 | 76 | 9/21 | 15.57 | 6.79 | 3.10 | 0.15 |
| I | Off | 204 | 197 | 49/114 | 64 | 9/24 | 15.44 | 6.58 | 0 | 0.42 |
| I | On | 200 | 178 | 50/88 | 64 | 7/15 | 15.03 | 6.84 | 2.48 | 0.80 |
| II | Off | 191 | 173 | 39/77 | 72 | 7/16 | 14.95 | 6.91 | 0 | 0.92 |
| II | On | 193 | 166 | 40/64 | 88 | 5/15 | 14.58 | 6.96 | 1.93 | 1.04 |
| III | Off | 189 | 159 | 34/58 | 88 | 5/14 | 14.95 | 7.46 | 0 | 1.25 |
| III | On | 182 | 151 | 30/48 | 88 | 5/16 | 14.53 | 7.42 | 1.54 | 1.33 |
| IV | Off | 179 | 150 | 32/51 | 80 | 5/16 | 15.18 | 7.88 | 0 | 1.72 |
| IV | On | 177 | 144 | 29/44 | 80 | 4/14 | 15.03 | 7.90 | 1.53 | 1.83 |
| V | Off | 176 | 145 | 28/51 | 84 | 4/14 | 15.20 | 8.26 | 0 | 2.08 |
| V | On | 175 | 137 | 23/40 | 88 | 4/15 | 14.91 | 8.24 | 1.47 | 2.29 |

| Build | Wins without upgrades | I | III + Flurry | V + Flurry |
|---|---|---|---|---|
| Basic | 10 | 8 | 2 | 0 |
| Balanced | 24 | 21 | 19 | 17 |
| Trained Left | 24 | 24 | 26 | 27 |
| Trained Right | 39 | 31 | 17 | 13 |
| Free Play | 23 | 20 | 19 | 18 |
| Forged | 47 | 47 | 48 | 48 |
| Income | 24 | 19 | 17 | 17 |
| Rogue | 33 | 34 | 34 | 35 |

Each build cell has 48 fights. The overall win rate falls from 58.3% to 45.6% with both upgrades at maximum while median turns fall from 11 to 4. Additional actions mostly compress a similar command count into fewer turns. The untrained and Right-specialized boards give up substantial damage. The high-end Forged board already wins almost everything, masking marginal changes.

Across the main grid, moving from neither upgrade to V with Flurry shifts average Left / Right contributions from 437 / 463 to 723 / 29. Mean Left / Right counts including Free Plays shift from 3.91 / 2.08 to 6.43 / 1.89. Manual Rerolls spent rise from 1.15 to 2.55. V with Flurry produced 217 Right Hands worth exactly one point. This includes ordinary divisions that yield one, so it is an upper bound on how frequently the floor matters. Preserve the minimum for now. Even a single point can buy another action, while zero cannot.

At level 10 against Hunter and Enforcer, the 12-case Rogue controls at III with Flurry yielded 4 wins. Replacing the Roster with ordinary Dice or removing Training yielded zero each. Four base AP without the penalty yielded 6 wins. Lowering intelligence to tier 1 yielded 4, replacing opponent equipment with ordinary Dice yielded 12, and raising the End Zone to 6,400 yielded 6. Treat these small controls as sensitivity checks. The full summary script groups by build, opponent, level, upgrades and starting side.

### Economy and Claim Victory

In the income subset with no upgrades versus V plus Flurry, spendable Golden income averaged 3.33 → 4.17 Gold, Vintage appreciation 6.12 → 10.71 and Black Market appreciation 33.75 → 53.33. Appreciation is prospective sale value. None of the main grid completed a scorecard. The opportunistic policy encountered no post-claim play in the small natural control, so a separate probe starts with an exhausted opponent and a legal victory claim.

* Ordinary income Roster, ordinary scorecard, greedily play the largest remaining group until there is no immediate Play. All four settings earned 4 Gold, 12 Vintage and 40 Black Market over ten Hands. With neither upgrade that required ten solo turns. With both it took two. Optional rerolls were deliberately omitted.
* Diagnostic Chance-only card, same income Dice. After 100 additional Hands the player could still claim. Golden II stopped at 6 Gold, Vintage II at 180 and Black Market I at 100 appreciation. Scorecard refreshes paid 200 Temper and could continue. The 100th play occurred on turn 100 with neither upgrade, 50 with Flurry, 17 with V and 15 with both.
* This is an existing renewable-card risk accelerated by AP. It does not establish infinite farming with an ordinary full player scorecard. Before production, decide whether post-claim rewards should continue and whether restricted renewable player cards can occur. No automatic victory or reward suppression was added.

The initial 5,160 runs included 80,517 commands across the grid and controls. The 4,608-fight grid's combined policy planning median / p95 / peak was 3.41 / 16.31 / 71.61 ms under concurrent local testing. Timing never affects action selection.

### Matched Hunter and Enforcer comparisons

The extension added 5,440 fights using seeds 3–22. All 10,600 fights finished within the measurement guard. The table holds each opponent at level 10. Each cell is wins out of 80, pairing two starting orders and two End Zones across the same twenty seeds.

| Player and opponent | No upgrades | III + Flurry | V + Flurry |
|---|---:|---:|---:|
| Rogue vs Hunter | 48 | 48 | 58 |
| Rogue vs Enforcer | 26 | 33 | 45 |
| Heavy hitter vs Hunter | 65 | 0 | 0 |
| Heavy hitter vs Enforcer | 42 | 13 | 10 |
| Trained Left vs Hunter | 3 | 0 | 0 |
| Trained Left vs Enforcer | 14 | 14 | 14 |

The optimized Rogue becomes competitive with the unpenalized heavy hitter (103 versus 107 wins in 160 fights). Those builds have different gear and Training. The within-row comparisons isolate the upgrade change. A diagnostic Right-only scorecard with Flurry fell from 56 to 5 wins out of 80 at 100 and from 50 to 4 at 1,600 when adding V. Extra AP rarely compensates for the penalty on that card.

**Starting side and equipment matter.** Across both opponents the Rogue improved from 36 to 72 wins in 80 fights at 100. Knockouts on the opening reply rose from 7 to 36 in 40 human starts, including all 20 against Hunter with both upgrades. At 1,600 wins fell from 38 to 31, with no opening reply Knockouts and Flurry on 99.4% of upgraded turns. Adding Minigun at 50 investment and holding Flurry on, going from zero Quicken to V changed wins from 56 to 77 at 100 and 46 to 61 at 1,600. All 40 upgraded openings at 100 resulted in Knockouts on the reply. Pairing advanced equipment with an early Goal is a stress test.

### Threshold sensitivity

These are grants per human turn and wins per 240 battles at III with Flurry across the three builds, both opponents and both orders.

| End Zone | 5% | 10% | 15% |
|---|---:|---:|---:|
| 100 | 40.9%, 81 | 46.4%, 81 | 47.8%, 81 |
| 1,600 | 99.1%, 36 | 98.7%, 27 | 98.7%, 41 |

The policy changes moves when a refund becomes available, so the turns being compared also change. The small reversal is possible even with a strictly increasing threshold. A near-certain refund can accompany a losing strategy. At V plus Flurry the mean AP spent per ordinary turn was 6.07 at 100 and 5.71 at 1,600. Peak spend reached seven ordinarily and thirteen in Last Stand. Test perceived wait length with humans.

Keep 10% and the approved penalties for prototype review. Quicken I has opportunity costs even on the broad grid. Before choosing Deal pricing, test early initiative, End Zones calibrated to equipment, and solo reward farming. Compare experienced human sequencing with the bounded controller. These are paired descriptive samples with correlated starts and prescribed loadouts. They cannot establish campaign-wide win probabilities.

## Files and verification

* Engine and previews in `src/game/` — `battleUpgrades.ts`, `battle.ts`, `participants.ts`, `participantScope.ts`, `effects.ts`, `playPreview.ts`.
* Terms in `src/game/glossary.ts` and `src/game/richText.ts`. Development UI in `src/dev/` — `BattleLab.tsx`, `BattleUpgradesPanel.tsx`, `battleFixtures.ts`, `battleLab.css`.
* Permanent coverage in `src/game/battleUpgrades.test.ts` and `tests/battleUpgrades.spec.ts`. Study and review files alongside this README — `api.ts`, `bundle.mjs`, `study.mjs`, `summary.py`, `economy.mjs`, `record.mjs`.

```powershell
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/participants.test.ts src/game/battle.test.ts src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/combatProfiles.test.ts src/game/chapterContinuation.test.ts src/game/battleUpgrades.test.ts
python docs/npc-battles/phase-5b2/verify-equivalence.py ce1a2d3
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b4d/worker-results
npx playwright test battleUpgrades.spec.ts battleLab.spec.ts battlePressure.spec.ts npcBattle.spec.ts combatProfiles.spec.ts --workers=1
npx playwright test --output artifacts/phase-5b4d/final-full-results
node docs/npc-battles/phase-5b4d/record.mjs http://127.0.0.1:4003
python scripts/repo-size.py
git diff --check
```

Final full application Playwright run passed 517/517 in 24.5 minutes. Git whitespace checks passed. Fresh unit baseline 1,874. Final unit and integration suite 1,920 passed, including 46 new cases. Focused engine suite 273 passed. Ten matched ordinary traces agreed with ce1a2d3. Typecheck and both production builds passed with existing Vite warnings. Local Worker, cloud and Daily tests passed 36/36. Focused battle browser suite passed 41/41 including eight new cases, using the local 4003 server. Tested widths 320, 390, 430, 768 and 1280. Repository size inspection found no new large files. Generated review materials remain ignored.

An earlier browser run was stopped to fix low projection text contrast on gold buttons. A browser assertion now checks the text color. In that interrupted run a native Camp drag highlighted Storage but left the Die in the Roster. The unchanged case passed three isolated repeats and passed in the final full run. The cause of that intermittent missed drop is unresolved.

### Optional local evidence

The browser tests regenerate [mobile reward cards](../../../artifacts/phase-5b4d/screenshots/deals-320.png), [desktop projections](../../../artifacts/phase-5b4d/screenshots/flurry-1280.png), [Last Stand](../../../artifacts/phase-5b4d/screenshots/adrenaline.png), [Hunter](../../../artifacts/phase-5b4d/screenshots/rogue-Hunter.png), [Enforcer](../../../artifacts/phase-5b4d/screenshots/rogue-Enforcer.png) and [Rogue playback](../../../artifacts/phase-5b4d/recordings/rogue.webm). The separate recording script captures [Deal cards, Last Stand and counterattack](../../../artifacts/phase-5b4d/recordings/upgrades.webm).
