# Phase 5B.4C · Combat profiles

Development battles only. Ordinary generation, saves, participant rules, AP, score multipliers, portraits and Rive artwork are unchanged. There is no character growth or production mapping from Chapter to opponent level.

## Play and inspect

Run `npm run dev -- --port 4002` from the checkout if the local server is stopped. Open [Battle lab](http://127.0.0.1:4002/battle-lab). Character loadout shows the approved portrait, effective effects, copy sources, deployment and Hand levels. Choose an archetype or personality and Generate opponent. Another loadout advances the gear key. Restore authored defaults uses the current character and level with standard gear. Generation starts a new fight and preserves the human configuration. Use Development controls for manual Roster, Training, rerolls, AP and Hands. Copy the resulting URL for custom builds. Existing manual presets and the separate controller selector remain available.

| Review | Playable fixture |
|---|---|
| Wanderer | [One Die](http://127.0.0.1:4002/battle-lab?character=Wanderer&level=1) · [Utility](http://127.0.0.1:4002/battle-lab?character=Wanderer&level=15) · [Developed](http://127.0.0.1:4002/battle-lab?character=Wanderer&level=30) |
| Police | [Recruit](http://127.0.0.1:4002/battle-lab?character=Police&level=1) · [Standard](http://127.0.0.1:4002/battle-lab?character=Police&level=10) · [Developed](http://127.0.0.1:4002/battle-lab?character=Police&level=30) |
| Hunter | [Two attacks](http://127.0.0.1:4002/battle-lab?character=Hunter&level=10&seed=lab0&first=opponent) · [Same gear, Soldier](http://127.0.0.1:4002/battle-lab?character=Hunter&level=10&seed=lab0&first=opponent&strategy=Soldier) · [Four AP](http://127.0.0.1:4002/battle-lab?character=Hunter&level=10&seed=lab0&zone=1) |
| Hunter variation | [Level 1](http://127.0.0.1:4002/battle-lab?character=Hunter&level=1&gear=a) · [Level 30 A](http://127.0.0.1:4002/battle-lab?character=Hunter&level=30&gear=a) · [Level 30 B](http://127.0.0.1:4002/battle-lab?character=Hunter&level=30&gear=b) |
| Enforcer | [Single Tank](http://127.0.0.1:4002/battle-lab?character=Enforcer&level=1) · [Partial formation](http://127.0.0.1:4002/battle-lab?character=Enforcer&level=10&seed=lab8&zone=500&first=opponent) · [Five matching Threes](http://127.0.0.1:4002/battle-lab?character=Enforcer&level=10&seed=lab86&first=opponent) |
| Pressure | [Fire early](http://127.0.0.1:4002/battle-lab?character=Enforcer&level=10&seed=lab0&first=opponent&lead=90) · [Enforcer Last Stand](http://127.0.0.1:4002/battle-lab?character=Enforcer&level=10&zone=1&seed=lab0) |

For either Adrenaline example pause automation, then play Chance. Step the reply. In the partial formation fixture allow the first turn to finish, then play Chance and Ones on successive turns to see all five deployed and firing. Reload keeps the current tab's battle and inspector. To reproduce a starting position use a fresh tab without copied session storage. The URLs specify creation parameters rather than mid-turn checkpoints.

## Authored progression

Each cell gives physical Dice in left-to-right order, then **Manual Rerolls / intelligence tier / preferred Hand level**. B = Basic, W = Weighted, C = Clockwork, M = Magic, H = Chameleon, O = Bootleg I, T = Tank. A missing suffix means I. U is Weighted or Clockwork. A star denotes a Forged addition.

| Level | Wanderer | Police | Hunter | Enforcer |
|---|---|---|---|---|
| 1 | B · 2/1/1 | B B B · 2/2/1 | M H C W · 3/2/2 | B B B B T · 6/3/1 |
| 3 | B2 · 2/1/1 | W B B · 3/2/2 | M H C W · 4/2/4 | B B W O T · 7/3/1 |
| 5 | B2 B · 2/1/2 | W W C B · 3/2/3 | M H C2 W · 4/3/6 | W W O O T · 8/3/2 |
| 10 | B2 B2 · 3/1/3 | W2 W2 C B2 B2 · 4/2/5 | M H C2 W · 5/3/10 | O O O O T · 10/3/3 |
| 15 | B3 B2 U · 3/2/4 | W3 W2 C2 B3 B2 · 5/2/7 | M2 H2 C2 W · 5/3/14 | O O O O T2 · 11/3/4 |
| 20 | B3* B3 U · 4/2/6 | W3 W3 C2 B3* B3 · 6/3/10 | M2 H2* C3 W2 · 6/3/18 | O* O O O T2 · 12/3/5 |
| 30 | B4* B3 U2 C · 4/3/9 | W4 W4 C3 B4* B4 · 7/3/14 | M3 H3* C3 W3 · 7/3/24 | O* O O O T3 · 14/3/7 |

Levels use the last reached milestone, including 30 above the range. From level 3 one seeded preferred Hand receives one extra level. Other nonpreferred Hands receive a quarter of preferred Training rounded up. At level 20 a seeded effect at level I becomes available, increasing to II at 30. The pools are Weighted/Flywheel for Wanderer, Magic/Flywheel/Chameleon for Police, Flywheel/Basic/Weighted for Hunter and Weighted/Basic for Enforcer. Adding the effect to the leftmost copy keeps it out of the copy chain. Variation at early levels can be limited to Training or absent.

`combatProfiles.ts` defines identity, portrait, stage, strategy, personality, Hand pool, AP and signature order. The generator takes character, positive integer level and equipment seed only. The `battle.equipment` namespace includes identity, exact level and separate utility, forge and training keys. Equipment never reads the human build. The battle seed drives actual rolls separately. Validation checks an authored allowlist, sizes, reachable Hand sizes, levels and copy order. Attachments and immobile effects are outside these pools. Manual diagnostics retain the general participant validator. Keep future King restrictions in encounter configuration, separate from reusable equipment and strategy.

## Controller and inspector

One Worker uses the existing public observation, legal plays, scoring previews and command validation. The base shortlist is 8, 16 or 25 plays by tier. Winning and survival checks can examine additional legal plays. Planning never samples future authoritative rolls. Personality controls risk and resource conservation. Archetype selects a tactical preference independently of equipment. AP below is ordinary / Adrenaline.

* **Beginner** · cautious, 1/2. Ranks, adding Pair and Three of a Kind when possible. Bank a high face instead of gambling the small reroll pool.
* **Soldier** · disciplined, 1/2. Ranks, Pair, Three and Four of a Kind and Full House as size permits. Train Fours through Sixes and the larger combinations. Protect a strong made group.
* **Rogue** · agile, 2/4. Ranks plus Pair, Three of a Kind and Small Straight. Train ranks. Compare distinct Hands on disjoint physical Dice, discount the follow-up, exclude independently rolling Live Cargo, and reevaluate after every action. Preserve the final AP for scoring when possible and take a useful refresh. The lab0 opener uses Chameleon and scores Fives then Sixes. A projected pair is an estimate, never an unconditional command queue.
* **Heavy Hitter** · bold, 1/2. Only Three, Four and Five of a Kind. Rank matches by playable score, size, high faces, deployment and potential Pips. Deploy matching Tanks separately at zero AP, group affordable unmatched rerolls and reassess. A deficit of half the End Zone puts a four-match under pressure, three quarters encourages any viable attack. Recovery and assured victory take priority. Matching Tanks deploy before evaluating a recovery shot. In lab0, three Fives stay put while Dice 1 and 4 reroll together. A 90-point deficit instead prompts immediate scoring.

Expand Decision inspector for the actual candidate scores, AP, pressure, required recovery, tier, objective, retained IDs, formation targets and available follow-up estimates. A complete five-Tank kind card flags renewable scoring. The battle snapshot carries deployment and physical IDs across turns. No independent target or hidden roll history is necessary. Paused stepping, Worker request invalidation and ordinary sequence validation protect against stale decisions.

## Tank findings

Bootleg copies right to left. Each physical Die has its own deployment. Deployment adds 20 Pips per Tank level and normally holds the face even on a paid reroll. Magic and Clockwork can supersede that hold, so neither is authored into this chain. Three matching deployed Dice can score once and still strand the higher entries if the last two never join them. Five matching deployments can score Five, Four, Three and Five again without losing the faces. Ordinary scorecard refresh remains intact. Two indefinitely matching boards could repeatedly counterattack. Keep explicit single-step diagnostics for synthetic guaranteed loops. Existing Chance-only and fixed Basic guards and the consecutive automation guard remain in place. No new turn limit applies to gameplay.

A diagnostic chain of four Bootleg II followed by Tank III on Sixes yielded effective Tank levels 48, 24, 12, 6 and 3. Four of a Kind scored 41,496. This is why the generated chain stays at Bootleg I. A complete formation is powerful but the opponent can force early fire before it develops. Treat symmetric renewable matchups and late equipment as design review items before production.

## Reproducible study

Run from the repository root, after installing project dependencies.

```sh
npx esbuild docs/npc-battles/phase-5b4c/api.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b4c/api.mjs
node docs/npc-battles/phase-5b4c/study.mjs
python docs/npc-battles/phase-5b4c/summary.py
```

The 1,008 main battles use all 28 profile milestones, three human builds, six paired seeds (`study-0` through `study-5` with corresponding `gear-N`) and both starting orders. Initial scores are zero. A tier-two Police controller runs the human board with one AP and three rerolls. The five ordinary Dice comparison uses untrained Hands. Intermediate uses Basic II, Weighted II, Clockwork and two ordinary Dice with level 3 Hands. Developed uses Basic III + Weighted II, Magic + Basic II, Double Time, Golden II and Kingpin with level 6 Hands. This tests fixed development bands, without imitating a full Chapter economy or a human adapting to tells. The extra 432 single-factor battles and 480 End Zone trials deliberately reuse some conditions. No battle reached the study-only 100-command limit.

### Main results at 100 points

Each row covers 252 battles. KO includes either loser. Stands and recoveries count individual NPC turns. Hands and Manual Rerolls are NPC means per battle. Final scores are means. Refreshes are events.

| Opponent | Wins | KO | Stands / recovered | Median / max turns | Hands / rerolls | Final NPC / peer | Refreshes |
|---|---|---|---|---|---|---|---|
| Wanderer | 47 (18.7%) | 218 | 231 / 55 | 5 / 23 | 2.79 / 1.20 | 171 / 379 | 5 |
| Police | 100 (39.7%) | 237 | 233 / 94 | 4 / 22 | 2.48 / 2.22 | 923 / 620 | 0 |
| Hunter | 137 (54.4%) | 218 | 176 / 87 | 3 / 21 | 4.37 / 2.01 | 1,131 / 746 | 14 |
| Enforcer | 119 (47.2%) | 205 | 224 / 137 | 5 / 16 | 0.87 / 6.46 | 2,389 / 607 | 0 |

The starter won 513/1,008 (50.9%). Overall 878/1,008 ended by KO. Both sides combined recovered on 667 of 1,545 Last Stand turns. A mean score can hide many zeroes and a handful of decisive hits.

| Opponent | Wins by milestone in order (36 each) | Wins vs basic / intermediate / developed (84 each) |
|---|---|---|
| Wanderer | 0, 0, 0, 0, 6, 18, 23 | 30 / 17 / 0 |
| Police | 0, 0, 2, 14, 23, 29, 32 | 46 / 41 / 13 |
| Hunter | 4, 6, 14, 22, 25, 30, 36 | 70 / 48 / 19 |
| Enforcer | 0, 4, 15, 21, 27, 24, 28 | 57 / 40 / 22 |

Hunter scored 1,101 Hands in 607 turns (1.81 per turn). He spent both AP on 409/431 ordinary turns and scored twice on 177/431. Across all turns he scored at least twice on 343/607. Full AP use includes preparatory actions, so double scoring is the stricter measure. Left Hands accounted for 838/1,101 plays and 268,528/284,931 points (94.2%). He spent all four AP on 164/176 Last Stands and survived 87/176. He can still lose a recovery race. High Training is the largest observed contributor.

### Level 10 controls

NPC wins out of 36 on identical seeds and builds. Each column changes one factor. Basic replaces all equipment with the same count of Basic I. Untrained clears Training. Alternate AP uses one for Hunter and two for Enforcer. Soldier keeps the NPC equipment, tier and personality.

| Opponent | Default | Basic | Untrained | Alternate AP | Tier 1 | Cautious | Soldier |
|---|---|---|---|---|---|---|---|
| Hunter | 22 | 20 | 4 | 18 | 23 | 23 | 23 |
| Enforcer | 21 | 8 | 17 | 28 | 16 | 21 | 9 |

Soldier nearly matched Rogue on Hunter equipment, while Soldier lost much of the Enforcer's advantage. These small paired samples demonstrate different choices and sensitivities. They cannot establish the optimal tier or prove that one strategy is generally superior.

### Enforcer pacing

Across the main grid he scored 129 triples, 91 fours and no fives. The small grid missed rare completed formations. The following level 10 extension uses 20 seeds per build in both orders (120 per row). Prep is median NPC turns before the first score including scoreless fights. Kind columns count Hands. Early counts battles with any score before all five matching deployments. Pressure counts the subset with a defensive shot under a recovery requirement or explicit abandonment. Hit is the mean strongest fully deployed Five of a Kind per qualifying battle. Survived means the player lived through the following reply or won. Renewed means another score after a card refresh with a completed formation.

| End Zone | Prep | 3 / 4 / 5 | Fully deployed | Early / pressure | Hit | Survived | Renewed | Max turns |
|---|---|---|---|---|---|---|---|---|
| 100 | 1.5 | 69 / 35 / 5 | 4 | 91 / 89 | 2,283 | 0/4 | 1 | 13 |
| 500 | 3 | 55 / 52 / 23 | 20 | 85 / 58 | 2,702 | 4/20 | 3 | 19 |
| 2,500 | 4 | 82 / 64 / 47 | 37 | 75 / 30 | 2,833 | 24/37 | 8 | 22 |
| 5,000 | 4 | 116 / 92 / 80 | 39 | 76 / 28 | 2,914 | 39/39 | 31 | 26 |

The normal threshold often forces defense before the intended spectacle. Very large thresholds allow repeated volleys. All 480 ended. A renewable board does not by itself imply an endless battle. No End Zone or scoring changes were made.

### Performance

Main study times in milliseconds, including concurrent local test load. The median / p95 / maximum planning times were 0.91 / 9.40 / 118.84. The longest measurement was level 30 Police. A previous pass measured 0.69 / 6.28 / 45.60. The prior 5B.4B 100% sample was 2.02 / 14.03 / 22.83 on a different mix. These are variable local measurements, with no clock-based action cutoff. The higher peak deserves profiling before production. The browser Worker stays in use.

Mean / maximum counts were 3.6 / 27 legal plays, 10.3 / 50 evaluations, 6.8 / 44 projections, 0.3 / 4 group forecasts and 0.9 / 20 follow-ups. Decisions with group forecasts measured 6.54 / 16.40 / 57.71 and decisions with Rogue sequences 5.64 / 12.50 / 54.47, including the whole decision. Enforcer planning was 0.28 / 2.01 / 12.44 and its command resolution including Bootleg/Tank boards was 2.05 / 6.76 / 20.81. These are inclusive samples, not component microbenchmarks.

## Files and verification

* `src/game/combatProfiles.ts` and `src/game/npcController.ts` define the loadouts and controller v3 tactics. Gameplay revision 17 is unchanged.
* `src/dev/battleFixtures.ts`, `BattleLab.tsx`, `CombatEditor.tsx`, `NpcControls.tsx` and `battleLab.css` connect the existing development route to the editor, portraits, Worker and inspector. The Last Stand banner waits for the animated score to match the actual lead.
* `src/game/combatProfiles.test.ts` and `tests/combatProfiles.spec.ts` cover milestone validity, isolation, actual legal actions, pressure, restoration, physical targeting, browser playback and speed equivalence.
* This directory holds the report, `api.ts`, `study.mjs` and `summary.py`. Generated output stays under ignored `artifacts/phase-5b4c/`. No new binary belongs in Git.

```sh
npm run typecheck
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/participants.test.ts src/game/battle.test.ts src/game/battlePressure.test.ts src/game/npcController.test.ts src/game/combatProfiles.test.ts src/game/chapterContinuation.test.ts
npx playwright test --output artifacts/phase-5b4c/full-results
npx playwright test battleLab.spec.ts battlePressure.spec.ts npcBattle.spec.ts combatProfiles.spec.ts --workers=1 --output artifacts/phase-5b4c/lab-results
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output artifacts/phase-5b4c/worker-results
python docs/npc-battles/phase-5b2/verify-equivalence.py ce1a2d3
python scripts/repo-size.py
git diff --check
```

Baseline 1,825 engine tests. Typecheck and both builds passed, with existing Vite loader and bundle-size warnings. 1,874 tests passed including 227 in the focused six files. Local Worker, cloud and Daily checks passed 36/36. Ten ordinary gameplay traces matched ce1a2d3, including forged opening, exact scoring, Item use, retreat and Time Machine. Multi-Chapter browser journeys covered Hunter restoration and two consecutive Chapters into Hexer and Hunter. The browser suite ran concurrently with the isolated battle lab on a separate port. A new speed test initially assumed Chameleon came before Fives. Both the ordinary command trace and browser showed Fives, Chameleon, Sixes. The test compares that exact order and serialized snapshots across all three speeds.

Local review materials include [Hunter](../../../artifacts/phase-5b4c/screenshots/hunter.png), [assembling](../../../artifacts/phase-5b4c/screenshots/forming.png), [firing](../../../artifacts/phase-5b4c/screenshots/fired.png), [pressure](../../../artifacts/phase-5b4c/screenshots/pressure.png) and the [recording](../../../artifacts/phase-5b4c/recordings/archetypes.webm). The browser tests also produce Hunter level and gear comparisons, Wanderer and Police previews at 320, 390, 430, 768 and 1280 px. Rive checks include painted opponent canvases and the existing physical pip and numeral comparisons.

The full application run passed 507/507 in 23.3 minutes. It started before the final two browser tests and banner refinement. The final focused run passed 33/33 in 2.3 minutes including those two cases and the corrected scoreboard capture. Counts overlap. Git whitespace checks passed and the repository scan found no new large files. The original localhost port 4001 stopped answering requests during verification. A separate loopback preview on port 4002 served all four opponents.

Proceed with development evaluation in 5B.4D. Before live play, review the gap between level 1 and developed builds, the Hunter's Training curve, the relationship between End Zone and formation time, and mirror-match termination. No production scheduling, growth or general combat balance changes were made.
