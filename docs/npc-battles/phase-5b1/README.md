# Phase 5B.1 · Independent participant architecture audit

**Recommendation:** keep one run, one validated command stream and one authoritative encounter coordinator. Extract an explicitly participant-scoped board resolver from the existing resolver. Begin with ordinary-play parity and a development fixture containing two separately owned boards. Do not instantiate a second complete run for the opponent.

Revision 17 already supports exact scoring, ordered physical Dice, different scorecard shapes, independent effect counters, and reproducible action replay. Most **leaf rules** can be shared directly. The **orchestration** cannot: today the resolver awards points, spends a single wallet, checks a compulsory Goal, mutates run history and may enter Camp while resolving one Hand. Counting reusable lines of code would obscure that boundary. This audit changes documentation and adds a local diagnostic only.

- [State ownership and coupling inventory](ownership.md)
- [Goal dependencies, all Die effects, Items, Flames and consequences](mechanics.md)
- [Implementation roadmap and acceptance gates](roadmap.md)
- [Reproducible diagnostic](probe.ts)

## Current path and proposed boundary

```mermaid
flowchart LR
  Input[Human UI or recorded Action] --> D[engine.dispatch]
  D --> V[normalize and validate]
  V --> R[execute on cloned GameState]
  R --> P[Resolver.play and rollBatch]
  P --> S[Score occurrences and exact arithmetic]
  P --> E[evaluate / resolveBust / rewards]
  R --> L[Run session and ledger chunk]
  R --> B[Board snapshots and projected playback]
```

`GameStateBase extends Board` in `src/game/types.ts`; Board contains Chapter and run-facing data as well as one tray, wallet, score and phase. Inventory instances are canonical; the active tray is a projection rebuilt by `syncActiveDiceProjection`. The projection also admits temporary encounter props. Selecting two different trays in React would leave commands, history, payouts, random addresses and item use pointed at the same authority.

```mermaid
flowchart TD
  Run[Run: progression / experienced history / human build] --> E[Encounter: rules / participants / turn / continuation]
  H[Human controller] --> C[Scoped command validation]
  N[NPC controller] --> C
  C --> E
  E --> A[Acting board resolver]
  A --> B[Board-local inventory / scorecard / counters / scoring]
  A --> W[Authorized participant wallet and persistent mutations]
  E --> X[Explicit encounter effects and settlement receipt]
  X --> Run
  E --> J[Single ordered ledger with actor and targets]
  J --> U[Read-only actor views and playback]
```

### Alternatives

| Criterion | A · participant-aware rewrite | B · independent board engines | C · incremental scoped context |
|---|---|---|---|
| Refactor and ordinary risk | Move most Board fields and callers up front; highest initial regression surface | Reuse dispatch twice cheaply only by constructing two complete GameStates; removing run services from each is a substantial extraction | Introduce a narrow view at the first shared mutation points; measure ordinary parity after each extraction |
| Scoring and effect compatibility | Excellent with typed actor state | Local effects work; stock resolver still enters ordinary payout and uses wrong Goal semantics | Same scoring functions and effects for both controllers; force economy/terminal writes through typed ports |
| Determinism, replay and save | One atomic state; broad early schema change | Two histories, clocks, retries and commit order to reconcile; costly on crash between actions | One journal and one commit per accepted command; actor and turn in the envelope. Ordinary save shape can initially stay intact |
| Type safety and maintenance | Strong final model, many simultaneous field moves | Good local isolation, fragile coordination and doubled policy adapters | Strong only if helpers cannot access ambient GameState. Avoid mutable “current player”, proxy fallback or swapping arrays on the run |
| Performance | Two boards in state; avoid cloning both into every presentation beat | Two ledgers, checkpoints and full snapshots carry unnecessary run data | Local views and actor-only event projections; one canonical peer record, no speculative whole-run cloning for AI |
| UI and automated tests | New selectors everywhere immediately | Easy separate previews, hard integrated controls/replay | Provide board-specific read models once; ordinary adapter supports differential tests and existing UI |
| NPC, cooperation and cross-board effects | Good eventual fit for any controller and shared objective | Independent score engines are attractive for a duel, awkward for atomic transfers, assistance or shared objectives | A single coordinator authorizes cross-owner events; objective and controller are independent of board identity |

**Choose C as the migration path toward A's explicit ownership.** Pure board calculations should have B's isolation without two full engines or two sources of run truth. Long term, ordinary Rounds can use a single participant internally for shared play, roll and score resolution. Converting every ordinary phase, historical Board snapshot or UI screen into an encounter union now adds risk with little benefit. Keep ordinary rules, replay adapters and progression behind their existing entry points until measured parity warrants another step.

### Proposed types (illustrative, not a persistence schema)

```ts
type ActorId = string
type DieRef = { actor: ActorId; dieId: DieId }
type Rules =
  | { kind: 'ordinary'; target: ExactScore }
  | { kind: 'competitive'; first: ActorId; tieWinner: ActorId }
  | { kind: 'cooperative'; objectiveId: string }

interface BattleParticipant {
  id: ActorId
  controller: { kind: 'human' } | { kind: 'npc'; profile: string; version: number }
  inventoryOwner: string
  score: ExactScore
  allowedHands: HandId[]
  consumed: HandId[]
  rerollsRemaining: number
  runtime: DieRoundState
  finished: boolean
  // Also own the effective tray, Hand levels, scoped abilities and turn-spanning effects.
}
interface EncounterCommand {
  encounterId: string
  actor: ActorId
  turn: number
  expectedActionId: number
  decisionId?: string
  action: BoardCommand // explicit allowlist; excludes Camp and run-management commands
}
```

Encounter state also needs a stable origin and occurrence ID, actor order, active actor, turn phase, whether a manual play was spent, pending decision plus resume step, scoped random ordinals, settlement identity and typed continuation. Persist one copy of an owned inventory; resolve a participant's inventory reference inside a transaction. Check the acting principal independently of the submitted ID. An ordinary ability receives only its owner's view. A future Curse, companion reroll or suppression is a separate authorized operation containing source actor, target actor and target instance, validated and journaled in the same transaction. Never infer permission from matching numeric IDs.

## Turn resolution and finishing

`Resolver.play` orders physical Dice and creates a root score package and parent/child play identities. `resolvePlay` snapshots starting values and qualification, applies before-score actions, scores physical occurrences/retriggers, updates Hand use and progression, resolves modifiers and permanent changes, then processes post-play rolls. Live Cargo can roll an unplayed Die; Jumping Bean can enqueue a genuine Free Play and follow-up roll. Curtain Call can play **during a manual reroll**. `drain` can re-enter `play`; the root package then finalizes wagers. Several nested paths call `evaluate` today. Returning from one Score, the first call to evaluate, a visible score animation or even a root Free Play is insufficient evidence of a spent manual turn.

```mermaid
stateDiagram-v2
  [*] --> Initialize
  Initialize --> Choose: both openings committed once / choose first actor
  Choose --> Resolve: validated preparation or play
  Resolve --> Decision: mandatory choice remains
  Decision --> Resolve: matching owner and decision ID
  Resolve --> Choose: root resolved / manual Hand still available
  Resolve --> Handoff: manual Hand spent / all consequences settled
  Choose --> Handoff: finish or proven exhaustion
  Handoff --> Choose: next unfinished actor
  Choose --> Settle: claim with finished opponent and strict lead
  Handoff --> Settle: both finished
  Settle --> Resume: consequence receipt committed
  Resume --> [*]
```

- Initialize both boards once in specified order, including local opening rolls and resulting chains. At a stable boundary, route mandatory decisions to their owner before offering discretionary actions. Persist each cross-command decision. Do not persist a live JS call stack.
- Allow preparation actions while the active actor can act. Consume one turn only for the accepted **manual** Hand. After the outer command, require an empty queue, no active score package/parent play, and no mandatory pending choice before advancing. Keep optional decision windows explicitly open, passed or closed. A pending Hunter Pelt disposition must never be presented to the other actor.
- **Proposed exhaustion rule:** if a playable Hand exists, offer play or Finish. If none exists, check for at least one immediately legal, state-changing recovery action using current availability and cost, including free Flywheel, an eligible Item, Chameleon, legal reroll or enabled Flame. A Magic arm with no possible subsequent roll, a reversible toggle, target browsing, or unusable Gold does not count. If the check is inconclusive, offer Finish and legal interaction. Auto-finish only when no productive option is available. No search through hypothetical future rolls; explain the reason on the board. Never finish with an unresolved mandatory action.
- Once one actor finishes, the remaining one takes consecutive turns. If strictly ahead of the finished opponent, offer Claim Victory or continued play; the default NPC claims immediately. When both finish, compare exact scores. Award a tie to the human under initial rules, including 0–0. A player tied with a finished opponent can finish; a tie alone does not satisfy early claim.
- The ordinary full-card reset awards 2 Temper and restores Hands. Sustainable, Refreshment and returning-Hand mechanics can prolong play. Recommend one finite card cycle, no automatic refresh reward, and explicit review of extra uses for the first duel. Require a deterministic encounter action/turn backstop for future repeating combinations. This is a **design decision**: an initial one-Hand-per-category rule changes the value of some legitimate effects.
- The existing 1,000-event resolution guard in `Resolver.emitRecord` and Contraband preflight bound different work. Neither bounds an entire sequence of independently legal controller commands. Track no-progress actions within a turn, cap controller proposals, supply Finish as fallback, and bound new setup/chain work before allocation. On a technical guard failure, stop with diagnostics at the last committed boundary; never silently score a partial command or declare a participant defeated.

## Controller and performance

`hasLegalCombination`, `planQualification`, `activeEncounterDice`, `resolveManualRerollCost`, `canonicalPlayPreview` and `validateAction` are the starting points. Check the final command even after generating a candidate. `legalHandCombinations` currently calls `handOptions` for all eligible Hands then computes previews inside a sort comparator. Rank Hands can enumerate all nonempty matching subsets. Truncating the sorted result would bound neither allocation nor preview cost. Qualification can also demand explicit claims. An NPC needs a bounded generator, not simulated dispatch with access to the run seed.

1. Build a read-only decision view with visible faces, own counters, public scores/finished flags and known cost/rule data. Exclude seed, stream state, upcoming offers, other hidden state and future roll outcomes.
2. Generate candidates by Hand: include required Dice, canonical minimal/legal and maximal selections, and a small set of distinct qualification claims and high-impact order-sensitive alternatives. Keep physical scoring order. Generate incrementally, stop before materializing all subsets, cache one preview per (board revision, Hand, IDs, claims, timing rule). Start benchmarking with 32 previews and at most two speculative reroll proposals per decision; these are proposed controller budgets, not player limits.
3. Rank by exact score plus deterministic policy comparisons. Conservative protects scarce Hands; aggressive prefers high-ceiling Hands; reroll-efficient preserves charges; opportunistic values visible setup, persistence or a claim; inexperienced searches fewer combinations. Reroll estimates use known face distributions or a fixed analytical heuristic, with no access to future draws. Break ties by stable Hand order and slot/ID order. Explore seeded variety only with a dedicated decision domain.
4. Submit one validated action, await its authoritative commit, then reassess. Do not plan past a random result. Yield between batches or use a local Web Worker if profiling calls for it. A wall-clock deadline may yield calculation, never select a different command. Bound repeated zero-cost state transitions, including different selections yielding the same substantive board.

### Isolated diagnostic

The seeded tester ran Chance through ordinary dispatch on **two independent GameStates** per fixture. Scores and random state agreed, the second input remained unchanged, both boards had Die 0, and repeated candidate previews left the serialized input unchanged. This demonstrates isolation of separately supplied inputs, not that one existing Resolver can safely switch participants. Each sample enumerated combinations for each available Hand and previewed each once. Fifteen timed passes followed one warm-up; no future RNG inspection. Node timings on this workstation include concurrent baseline tests and are illustrative.

| Dice | Build | Candidates | Median pass | Partial participant JSON | Settled Chance |
|---:|---|---:|---:|---:|---:|
| 1 | Ordinary | 2 | 0.46 ms | 693 B | 4 |
| 5 | Ordinary | 10 | 7.74 ms | 1,369 B | 13 |
| 7 | Bootleg II with Kingpin II + Black Market neighbors | 25 | 60.38 ms | 8,304 B | 17,382 |

The byte sample includes inventory, runtime, levels, used Hands, score and rerolls; it excludes controller, ledger, quests, event snapshots and transport framing. The seven-Die pass already exceeds a 60 Hz frame budget. This is a CPU baseline, not a mobile or two-board GPU benchmark. For Phase 5B.4 additionally profile matching ranks, constrained Hands, large exact scores, complex Boots, preview counts and peak memory. Reuse `docs/audits/phase-4f/journeys.ts`, `matched.mjs` and the browser automatic-action helper as comparison policies, not a second engine.

Reproduce from the checkout after creating the ignored output directory:

```powershell
New-Item -ItemType Directory -Force artifacts/phase-5b1 | Out-Null
npx esbuild docs/npc-battles/phase-5b1/probe.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b1/probe.mjs
node artifacts/phase-5b1/probe.mjs
```

## Determinism, persistence and replay

Use existing addressed RNG with new, revisioned namespaces. Keep ordinary domains/ordinals unchanged. Separate encounter occurrence, NPC template/Roster, each participant's opening, manual roll batch and randomized effect, and optional decision variety. Include stable encounter ID, actor, turn or opening sequence, reason, local entity and per-domain ordinal as appropriate. Identical die IDs or equal turn numbers in successive encounters must not alias. Render time, animation count, wall-clock NPC think time and cosmetic randomness cannot advance gameplay streams.

**Replay choice:** recomputing decisions alone is small but policy changes invalidate old runs. Recording explicit NPC commands alone reproduces the sequence, but a Daily verifier that merely checks legality would accept intentionally weak substituted moves. Recommend a hybrid: journal actual actor, command/claims, turn, expected version and controller policy version. Reapply commands for playback. The trusted Daily verifier reconstructs each decision from the same permitted observations and pinned policy and rejects mismatches or missing mandatory NPC commands. Record seeds/addresses already needed for simulation rather than speculative candidate trees. Human Speed Demon timing is journaled today; fix an NPC timing input by rule, never CPU speed.

Use the existing `IndexedDbRunRepository` atomic session + ledger chunk, portable tagged decimal codec, cloud prefix/revision conflict checks and Worker Daily replay. Validate both inventories, scoped references, active actor, pending decision, monotonic turn and settlement receipt on import and dispatch. On refresh during NPC animation, display the committed faces and authoritative score, discard stale presentation cues, and schedule exactly one pending decision from the restored actor/version. Concurrent devices may independently propose the same move: compare expected action/encounter/turn at commit; the loser loads the accepted suffix. Never merge boards or wallets field by field. Save live decisions, not controller tasks or timers.

Checkpoint capture today includes a Board and the physical inventory, whereas experienced history/Quest facts live beyond that snapshot. Define battle entry, consequence commit and typed resume as explicit boundaries. Atomically apply permanent costs and transformations to the owner and any rollback protection required by the origin. Rewinder restores eligible counters on the active actor; it is not a replay rewind. Disable Time Machine during battle. Following settlement, it must preserve spent copies, earned value, failures and the encounter receipt and must not open the same occurrence again. Test interruption of a Round separately from Chapter-end settlement. Use a new gameplay revision when live rules change; introduce no migration in this audit. Keep working revision 17 and prior Daily paths where practical. See [portable envelope guarantees](../../portable-run-snapshots.md) and [cloud conflict handling](../../account-cloud-saves.md).

## React, Rive and accessible presentation

`App.tsx` chooses a mode-specific `useGame`; mounting another instance as the enemy would create another persistence/input lifecycle. `RoundScreen` installs a window Enter listener, `ScorecardAvailabilityPlaybackGate` caches one interactive board, and selections and scorecard-row test IDs are currently unqualified. `RiveDice.tsx` already shares the parsed file and accepts a presentation ID; each mounted Die still has its own canvas, renderer, view-model instance and effects. `riveActivePoses` returns maps keyed by a local numeric Die ID. `CurrencyTransfers` finds the first matching document-wide Die and `RoundScoreTransfer` finds the first Goal bar. Two equal local IDs will misroute a transfer even if React keys are unique.

- Use one game subscription, actor-scoped read models and board container refs. Key each die/attachment/cue by encounter, actor, physical ID and presentation surface. Scope anchors and focus to that container. Keep one command dispatcher and one active human keyboard handler. Disable opponent action handlers while allowing read-only inspection. Reset cached availability on actor change.
- Desktop: two complete interactive RoundScreens would double controls, listeners, canvas load and snapshot work. Start with full active board and compact opponent tray/scorecard, optionally showing both full read-only boards at wide widths after profiling. Share the Rive file and preserve stable actor-local instances. Do not treat an invisible board as free.
- Mobile: keep one active tray mounted and both scores/identity in a compact header. On handoff move out/in consistently, announce “YOUR TURN” or the NPC name via a polite live region, and move focus to an appropriate heading or first legal human action. Reduced motion swaps directly. Use reachable touch targets and keep Finish/Claim distinct. Mount incoming dice at their committed faces, without an opening-roll or Bootleg cue. Two mounted boards switched by CSS cost memory even if drawing pauses; use intersection awareness plus explicit suspension/unmount and measure cleanup.
- Score bar: NPC label left, human right. Define the geometric mapping explicitly: show human **share** as the right-hand segment, with its boundary at `100% − humanShare` from the left; if the specified **marker position** is displayed on a left-origin axis, place it at `humanShare` and label it as player advantage, separate from segment width. Obtain sign/lead from exact comparison and exact difference. At 0–0 return center. Round the **bounded** basis points `(10000n * human + sum/2n) / sum`, then convert only that bounded result to Number. Probe covered 0–0, 400-digit equality, 3:1, 1:3 and a one-point lead too small to move a pixel. Use existing exact score formatting, full values on inspection and accessible lead text. Confirm marker orientation in the prototype.
- Sequenced, accelerated and instant playback consume the same committed ledger and actor-tagged events. Never drive a command from the end of a Rive animation. Use playback barriers for human readability only; batch announcements, allow skip, and present unanswered decisions at all speeds. Profile two maximum trays on actual mobile/desktop: live canvas count, view-model allocations, frame time, memory after repeated switches and listener cleanup. Current runtime is Rive canvas; verify actual backend/context reuse before assuming any WebGL-context allowance.

## Decisions to settle before live characters

1. What ends repeated card cycles? Approve finite initial boards and the interaction with Sustainable, Refreshment, board-refresh Temper and optional continued play after an opponent finishes.
2. Does a Police confrontation suspend an existing Round, replace it, or occur before its opening? Which counters/Charge resume and which permanent changes, Quest hooks, time-based Items or losses carry out? Define Enforcer settlement/resumption independently.
3. Approve battle treatment of Cherry Bomb, Jackpot, Hot Iron, Burn It Down, wagers, Full of Grace, time-based Flames and voluntary retreat. Specify battle capabilities visibly before entry.
4. Define persistent gains and anti-farming rules, NPC resources and stakes, and which results count for achievements, Daily ranking, Inferno and Hunter PREY. Avoid tuning prices or adding a notional Goal to answer these questions.

**Cooperative outlook.** A one-Die Wanderer can own Ones–Sixes, an independent consumed set and persistent upgrades while the encounter objective aggregates both participants’ contributions. Keep controller, participant, faction and beneficiary separate; a helper may act without changing who owns a Die. A future gift/trade needs an atomic transfer receipt, uniqueness/rekey policy and removal of stale attachments, references and progress totals. Give a persistent NPC a character record outside temporary encounter boards. Decide companion progression scope before serializing it. These are seams for later work; no trade or cooperative implementation is required in 5B.2.

## Verification on the Phase 5A checkout

| Command | Audit result |
|---|---|
| `npm run build` | TypeScript typecheck, production client build and production server build passed. Vite printed its existing forward-looking native-config-loader warning. |
| `npx vitest run --maxWorkers=3` | 1,666 unit/integration tests passed in 132 files, including the multi-Chapter engine suite, qualification, exact scoring, Contraband, persistence and Daily replay. |
| `npx playwright test chapterContinuation.spec.ts contraband.spec.ts rive handPlayback.spec.ts` | 27 passed, including three multi-Chapter journeys, actual Rive canvas/playback checks and the Contraband fixtures. |
| Two Phase 5A Camp browser cases | Both passed in a separate standard two-worker run. Native drag checks the pointer's actual target before release. The 390 px Item sale waits for the independent Camp unlock transaction before selling. |
| `npx playwright test --config playwright.worker.config.ts --timeout=600000` | All 36 local Worker/cloud/Daily tests passed against the local build. |
| Isolated Node probe | Three independent-state/preview samples and five exact ratio checks passed. |

This is a targeted browser baseline. The entire 476-case application browser suite was not rerun for this documentation audit. Phase 5A reported 474 passes in its full run and passing focused reruns of the other two. Dual-board device performance, real NPC scheduling and battle restoration remain future prototype measurements. No production code, balance, persistence contract, gameplay revision, Rive asset or test expectation was changed for this audit. The pre-existing Phase 5A working tree was retained. Raw logs and the bundled diagnostic are under ignored `artifacts/phase-5b1/`.

The relevant precedents are the [Contraband composition and compatibility report](../../contraband/phase-5a/README.md), [scoring pipeline](../../scoring-audit.md), [Quest continuation rules](../../quest-foundations/README.md), [Chapter-opening restoration failure](../../stabilization/phase-4g1/README.md), [settlement and Interest rules](../../stabilization/phase-4g2/README.md) and [artifact policy](../../stabilization/phase-4g2/repository-hygiene.md).
