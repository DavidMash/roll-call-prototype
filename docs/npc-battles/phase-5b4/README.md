# Phase 5B.4 · Deterministic NPC intelligence

## Play the fixtures

Start the local game with `npm run dev` and open `/battle-lab` on the printed port. The current local server uses port 4000.

| Opponent | Authored equipment | Play |
|---|---|---|
| The Wanderer | One Basic Die and six rank Hands | [Wanderer](http://localhost:4000/battle-lab?npc=Wanderer) |
| The Police | Clockwork, two other Dice, a restricted scorecard and trained Pair and Chance | [Police](http://localhost:4000/battle-lab?npc=Police) |
| The Enforcer | Kingpin III and Double Time II on one physical Die, Bootleg, Golden and trained Hands | [Enforcer](http://localhost:4000/battle-lab?npc=Enforcer) |

A profile-only link loads that character’s equipment. Changing **Opponent controller** during a battle keeps the board and current resources. **Intelligence** independently selects the planning tier. Development controls still edit both Rosters, Hand Training, available Hands, resources, initiative and seed. Manual mode keeps both seats playable. Applying a configuration produces a shareable local URL. **Reset battle** returns to its opening.

- [Same equipment and tier, different personalities](http://localhost:4000/battle-lab?preset=NPC%20personality%20comparison&npc=Police&tier=2). At seed `personality-28`, Police play Small Straight using IDs 0, 1, 3 and 4. Enforcer at the same tier retains those Dice and rerolls ID 2. Pause or single-step each run to inspect the alternatives.
- [Partial Straight](http://localhost:4000/battle-lab?preset=NPC%20reroll%20study&npc=Police&tier=1). The real opening is 2, 3, 4, 5, 5. Inexperienced banks Small Straight. A deeper search can keep it intact and reroll the spare Five. Compare tiers using the same seed.
- [Guaranteed win](http://localhost:4000/battle-lab?preset=NPC%20guaranteed%20win&npc=Wanderer) and [comeback](http://localhost:4000/battle-lab?preset=NPC%20comeback&npc=Enforcer) begin with a finished human. A strict lead is required. Only the coordinator can settle the encounter.
- Add `&first=opponent` to a profile link to watch its opening turn. The headless study below operates both seats.

## Controller contract

`observeBattle` copies an explicit allowlist of public board fields, the peer score and finished flag, the coordinator’s decision stage and any mandatory Pelt identity. It replaces the private seeded encounter identifier with a neutral scope. The planning module receives this value and a profile/tier pair. It has no coordinator reference, command submission capability, seed, random-stream cursor, future schedule or action journal.

`planNpc` returns one proposed action and its evidence. The adapter submits that action with the encounter, actor, turn and sequence captured for the observation. Both players use the existing validator, scoring pipeline and settlement rules. The next command requires a new observation. Opponents cannot activate Items or inherit human Flames. Headless simulations can also drive the human seat, including a mandatory Pelt decision, an optional recovery or a secured victory claim.

### Scoring and strategy

1. Enumerate the active participant’s legal Hands, physical subsets and alternative qualification claims. Screen by trained multiplier and estimated Pips in Roster order, using effective Dice, deterministic contribution primitives and Kingpin’s running total. Keep most slots for the strongest estimates and reserve a third for different Hand types. Stable enumeration order breaks equal comparisons.
2. Evaluate up to 8, 16 or 25 immediate candidates through the canonical scoring preview. Qualification claims go through to the preview so a chosen Conjoined claim is reflected in the score. Exact integer scores and weighted integer utility are compared directly. Guaranteed retriggers are included. Uncertain triggers and Free Plays are separate from the guaranteed Hand contribution. Against a finished peer, scan any remaining legal combinations if the shortlist contains no winning play. Stop on the first guaranteed winning witness.
3. **Inexperienced** prioritizes immediate scoring and usually banks a valuable made Hand. **Competent** prices the remaining rerolls and the scarcity of scorecard entries. Near the end of a cycle, spending a hard-to-recreate Hand preserves easier entries. **Skilled** also values a second distinct Hand playable with unspent physical Dice and examines more reroll targets. That continuation is discounted and capped relative to the first Hand. Temper never contributes to the objective.
4. Prefer reroll targets outside the selected scoring combination, redundant ranks and lower-value equivalent Dice. Evaluate up to two, three or four targets, respectively. When there is no Hand, examine all affordable single-Die targets. Forecasts use visible physical outcomes, ordinary previous-face exclusion and Weighted probabilities, along with the Magic → Magnetic → Clockwork → deployed Tank priority. Magic can request a particular rank. Chameleon evaluates tied majority ranks with equal weight. No lookahead samples the live RNG.
5. Compare the weighted mean and upside against the best available play. Reserve costs double on the last paid reroll and disappear for a fully Flywheel-covered Die. The personality settings are upside weight / reroll reserve, in percentage points: Wanderer 10/28, Police 16/32, Enforcer 40/12. Trailing a finished peer adds 25 points of upside weight. These weights change decisions only. They confer no Die, scoring or resource bonuses.
6. Assess an affordable Furnace feed or Tank deployment by changing a detached counter and previewing the affected Hand. Heavy restraints release through ordinary commands. When the board needs multiple steps, the coordinator’s bounded exhaustion search supplies a reachable Die and optional Magic rank. The controller reevaluates after the actual roll. Genuine Free Plays and retriggers use the original engine; estimates for Curtain Call and Jumping Bean include a conservative rank contribution.

The search has no random tie-breaker. It uses a cache of hypothetical results within each decision. For a hypothetical board it screens combinations before validating and previewing the best legal candidate. The physical seven-Die limit bounds the exceptional guaranteed-win scan. Planning time never selects the winner.

### Playback, restoration and safety

Interactive planning runs in a dedicated module Worker. It has no live run reference. The adapter keeps at most one planning operation in flight, cancels abandoned work, and caches the latest completed decision for its battle and sequence. Standard and Accelerated reveal the selected physical Dice before submission. Instant, pause and single-step change playback only. Stale replies cannot submit an additional command.

The inspector retains twelve recent decisions in the lab’s tab-local session storage. Each record includes a deterministic identifier, action, physical targets, retained Dice, actual shortlist and utility, reroll estimate, policy weights, evaluation count, planning latency and reason. The existing lab journal restores committed actions. A page refresh during planning recomputes from that journal. It does not replay committed commands. The lab, worker and fixtures are excluded from production navigation and bundles. Gameplay revision 17, ordinary saves and Daily rules are unchanged.

The lab pauses automation on a Chance-only scorecard or when fixed Basic faces permanently qualify for every available Hand. A repeated visible position or 64 consecutive automated commands also pauses the driver for inspection. Single-step remains available. A diagnostic pause never changes score, ownership, exhaustion or outcome.

**One renewable participant can stall an otherwise finished battle.** A lone Hollow Die with Chance as its only Hand can repeatedly score zero and earn 2 Temper. Against a finished human on 1, the opponent never takes the lead or exhausts. A regression verifies twelve plays, 24 Temper and no settlement. A positive-scoring renewable opponent eventually beats a finite finished score; a renewable human may keep earning after Claim Victory becomes available. Production encounter authors need a loadout policy for these cases.

## Matched study

[Reproducible study](study.ts). The human seat uses the Competent Police policy on standard five-Die equipment. Each comparison uses 24 seeds, each played with both starting participants, for 48 games per row. All groups use the same encounter ID and seed addresses. The first five groups keep equipment identical; the final four use authored equipment or hold Enforcer equipment fixed. The 120-command simulation budget records an unfinished game separately and never settles it. Exhaustive small-board comparisons evaluate legal immediate Hands at actual decision points.

| Opponent configuration | Wins / 48 | Score min / median / max | Manual Hands | Rerolls | Refreshes | Finished boards | Median previews per command |
|---|---:|---:|---:|---:|---:|---:|---:|
| tier 1 | 24 | 82 / 256 / 474 | 449 | 143 | 0 | 26 | 8 |
| tier 2 | 24 | 80 / 249 / 474 | 442 | 144 | 0 | 26 | 8 |
| tier 3 | 20 | 94 / 223 / 393 | 446 | 144 | 0 | 34 | 8 |
| style Wanderer | 24 | 80 / 253 / 474 | 448 | 144 | 0 | 26 | 8 |
| style Enforcer | 24 | 80 / 253 / 474 | 448 | 144 | 0 | 26 | 8 |
| Wanderer | 0 | 9 / 15 / 33 | 204 | 144 | 2 | 48 | 4 |
| Police | 6 | 41 / 114 / 377 | 275 | 142 | 22 | 46 | 12 |
| Enforcer | 48 | 11572 / 20577 / 27037 | 386 | 144 | 0 | 42 | 9 |
| Enforcer gear only | 48 | 6244 / 15527 / 26437 | 389 | 143 | 0 | 39 | 19 |

Action counts and refreshes are totals for the opponent seat. All 432 games settled within budget. Each row had the same win count with either starting participant. Across 1,254 small-board manual decisions, exhaustive immediate previews found zero missed winning plays and zero higher immediate scores. These comparisons cover the sampled boards only.

With identical equipment and Police personality, the three tiers won 24, 24 and 20 games respectively. More planning did not reliably improve the result. Both policies on Enforcer equipment won every game, while the authored Enforcer raised the median score from 15,527 to 20,577. Equipment explains the large win-rate difference in this matchup.

| Measured planning fixture | Median ms | 95th percentile ms | Worst ms |
|---|---:|---:|---:|
| Wanderer | 0.47 | 1.16 | 3.27 |
| Police | 1.27 | 2.83 | 11.51 |
| Enforcer | 3.37 | 19.02 | 62.03 |
| seven Dice tier 1 | 22.22 | 34.8 | 56.75 |
| seven Dice tier 2 | 42.39 | 76.01 | 109.15 |
| seven Dice tier 3 | 57.81 | 103.84 | 163.73 |

Timings include candidate generation, scoring and forecast evaluation on the local machine, with verification suites running. They exclude rendering, animation delays and Worker startup. Expensive seven-Die decisions run off the browser main thread.

## Verification and review media

| Check | Result |
|---|---|
| Fresh baseline | 1,764 unit/integration and 487 application browser tests passed |
| Final full suites | 1,791 unit/integration, 495 application browser and 36 local Worker/cloud/Daily tests passed |
| Focused suites | 144 competitive, ownership, controller and multi-Chapter engine cases passed, including 23 controller cases. All eight NPC browser cases passed |
| Builds and determinism | TypeScript and client/server production builds passed. Ten ordinary replay comparisons matched the reference |
| Repository hygiene | Whitespace and repository-size checks passed. New recordings, screenshots and raw datasets remain ignored |

The full browser runs used isolated local ports. The local preview on port 4000 stopped serving HTTP with about 69 GiB of private memory. Restarting that Vite process with generated artifacts excluded from its watcher restored the preview. An early single-step test expected a Hand with paid rerolls still available. The NPC legitimately rerolled. The fixture now starts with zero rerolls to test the intended Hand transition, alongside separate coverage for stepping a reroll.

Recordings and screenshots are local under `artifacts/phase-5b4/recordings/` and `screenshots/`. The files named `Wanderer-320`, `Police-390`, `Enforcer-430`, `Police-768` and `Enforcer-1280` cover the three profiles, partial Straight, comeback and decision inspector. Additional standard-speed recordings are named Wanderer-standard.webm, Police-standard.webm and Enforcer-standard.webm.

```sh
npm run build
npx vitest run --maxWorkers 3
npx vitest run src/game/npcController.test.ts src/game/battle.test.ts src/game/participants.test.ts src/game/chapterContinuation.test.ts
npx playwright test tests/npcBattle.spec.ts
npx playwright test
npx playwright test --config playwright.worker.config.ts --timeout 180000
python docs/npc-battles/phase-5b2/verify-equivalence.py ce1a2d3
npx esbuild docs/npc-battles/phase-5b4/study.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b4/study.mjs
node artifacts/phase-5b4/study.mjs 24
python scripts/repo-size.py
git diff --check
```

## Files and handoff

| Files | Responsibility |
|---|---|
| `src/game/npcObservation.ts`, `npcController.ts` | Public observation, policies, legal candidates, forecasts and evidence |
| `src/game/battleAvailability.ts`, `participants.ts`, `playPreview.ts` | Reusable candidate iteration, recovery witness and explicit qualification choices in the existing preview |
| `src/dev/NpcControls.tsx`, `npc.worker.ts` | Controller selection, planning lifecycle, read-only inspector and safety controls |
| `src/dev/BattleLab.tsx`, `battleFixtures.ts`, `battleLab.css` | Existing lab integration, reproducible character scenarios and responsive controls |
| `src/game/npcController.test.ts`, `tests/npcBattle.spec.ts` | Controller, shared resolution and actual browser coverage |
| `docs/npc-battles/phase-5b4/README.md`, `study.ts` | Findings, comparison procedure and verification commands |

Planning is an estimate. It does not search entire future scorecards or every automatic cascade. Rerolls target one physical Die per command; coordinated simultaneous rerolls that evade a Magnetic controller are outside its evaluated tactics. Forecasts screen a single best projected physical combination per possible landed rank, so a complex Forged alternative may be underestimated. Exact winning checks use the current deterministic preview. Equipment level and available resources belong to the authored fixture. Character growth, production encounters, cooperative turns and NPC Item activation remain future work.

Phase 5B.5 can use the existing command receipts, visible physical targets and participant-qualified events for presentation. Continue playtesting equal-equipment choices before treating tier as a difficulty ranking.
