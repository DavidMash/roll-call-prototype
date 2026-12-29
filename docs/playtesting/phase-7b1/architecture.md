# From input to the next decision

## Two layers of authority and three presentation paths

The game has one main rules implementation. It also has three ways to decide **when the player sees its result**. Previous consolidation reused the visible row, buttons and parts of the scoring choreography. It left the parents in charge of which actions enter those rows, what happens after acceptance and which events ever reach the renderer. That explains why fixes keep stopping at a mode boundary. A shared button cannot restore an event or callback its parent discarded.

### Ordinary play

1. App owns the active slot and transient Selection. RoundScreen, HandList, DiceDock and DiceRow derive candidate inputs from a presented board. selection.ts normalizes physical IDs, hands.ts resolves shape, boss exclusions and claims. playPreview.ts evaluates a hypothetical package. A preview has no authority to spend.
2. App.submit routes the current action through useGame. engine.ts dispatch normalizes, validates and executes applyBoardCommand through effects.ts Resolver. Rejection must leave state, RNG, spending and queue unchanged. Accepted commands mutate the next board, not the React selection. Roll batches come from the seeded engine. Opening animation has no permission to reroll.
3. Resolver owns physical occurrences, enhancement and temporary effect state, Training, Charge, exact score arithmetic, wallet changes and emitted facts. finishPlayerAction can open a decision or complete a Round. The resulting state, event sequence and ledger chunk are different representations. The player may still see an earlier event board after the action is committed.
4. useGame indexes the projected events. projectHandPlayback, playbackBoard and rollBatchPresentation feed the displayed state. RoundScoreTransfer owns the final transfer and outcome callback. App coordinates separate currency transfers, menu state, tips, encounters and post-action selection. React unmount is not gameplay rollback.

### Duel

1. runBattle.ts prepares terms, participant equipment, origin and Trial. battlePersistence.ts opens a journal and reconstructs a CompetitiveBattle from its captured configuration and accepted steps. App → KingTrial.session → AlliedStage → BattlePreview is the campaign path for both solo and allied play, including street fights. The src/dev location is misleading. BattleIntegration → BattleLab is a separate integration fixture.
2. BattlePreview maintains a local Hand, Dice and qualification choice. AlliedStage owns board projections, queue and NPC schedule. Its select callback is empty. Only the BattleLab comparison path mirrors IDs into the participant selection. battleAvailability generates legal packages. The coordinator checks turn, actor, sequence, cost, remaining options, decision state and effects before ParticipantEncounter validates the underlying board action. A human cannot submit on the inspected board merely because it is visible.
3. participants.ts applies a scoped action to a cloned participant board with Resolver, then records scoped events and history. peerThreshold subtracts friendly contributions from the opposition. Quicken, AP, Flurry, Last Stand, tribute and legal recovery affect play above the common arithmetic. reachedRoundGoal excludes participant boards. A personal score crossing a Round Goal does not end combat.
4. AlliedStage.accept stages payment and battleFrames, or drops frames for Instant. battlePresentation owns the entrance, turn calls, view and pause gates. battleScoring uses common event projection, contributions and its own differential. BattleFinish owns the outcome. The coordinator decides victory before the player acknowledges settlement. runBattle reconciles the campaign participant and transaction consequences. Never award a second payout on animation completion.

### Allied play

TeamBattle keeps three independent boards and a team lead. AlliedStage reuses the duel queue, controller timers, payment and opening handoff. It switches from submit(command) to human(ticket, action) or accept(response). BattlePreview is reused. Its allied select callback is empty, so local UI selection matters even more. A teammate can act after individual exhaustion. Shared recovery, turn order and individual attribution cannot be inferred from the visible board. Scope identity by encounter, attempt, member and physical ID. Include command sequence and presentation generation for transient work. Two boards can both own Die 1.

### Durable path

useGame queues the session and immutable ledger chunks via runRepository.ts. IndexedDB commits precede the sync notification. An accepted in-memory command, durable local action, server acknowledgment, archived journal and submitted Daily result are five different milestones. saveTransfer and reconcileSave compare portable chunks and state. Normal cloudSync and the separate useDailyRun hook have different pending-write owners. server/dailyRunVerifier.ts reconstructs from trusted revision, validates envelopes and opponent policy and checks history continuity. Daily eligibility cannot be inferred from a readable local save.

Replay the recorded action with its original rules and controller configuration. Restore a pending decision before auto-advancing. Time Machine and Bad Dream can restore an earlier board without an ordinary roll event. Escape and mandatory retry may retain equipment while changing presentation lifetime. Discard only transient choices and callbacks for the abandoned scope. Never reconstruct a prior participant from today's equipment generator. The Phase 7A history-compaction finding is another reason not to use a UI queue as the archive.

## The seams worth keeping

Board rules and exact previews remain in game modules. Battle and TeamBattle own competitive legality, initiative, turns, AP, team aggregation, End Zones, recovery, exhaustion, counterattacks and settlements. Keep separate campaign, duel and team adapters. Share a small action description, selection reconciliation, physical face settlement, a playback preference mapping, numeric display and completion callbacks. Do not create one screen with three sets of conditionals, migrate the entire dev directory, or store renderer internals in the journal.
