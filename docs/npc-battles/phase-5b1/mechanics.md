# Mechanics and objective compatibility

## Where the ordinary Goal enters gameplay

The score threshold is named `target` in the engine. Searching “Goal” alone misses termination decisions passed down as `winning`, the restrictions on trading and the settlement side effects. This inventory follows those derived values through the resolver. “Ordinary only” is the recommended initial battle policy; changes to an Item or Flame's meaning require design approval.

| Consumer and evidence | Ordinary behavior | Proposed competitive behavior |
|---|---|---|
| goals.ts getEncounterGoalBreakdown/getRoundGoalBreakdown; progression.targetForRound; bosses.bossGoalModifier; effects.startRound; engine.normalizeGameState | Scenario starting Goal, Chapter progression, neighboring Round bounds, Royal Bank/Quickdraw, Vault/Tightrope, Harvest/Marathon and Silencer feed the authoritative Goal, preparations and history. Restore can repair legacy targets. | Ordinary only. Preserve origin Chapter metadata. Give competitive rules no target field, including at restore. A reference for a particular ability, if approved, would be a separate input. |
| Resolver.addScore/evaluate; stats.rounds firstCrossedScore, clearMargin; Boss Warden preparation | Checks threshold, unlock condition, first crossing, boss-clear and final score | Replace with actor score update. Compare both boards for claim/settlement only. A lead while both boards are active has no terminal effect. |
| resolvePlay, play, resolvePostPlayRerolls, rollLiveCargo, drain, Magician recovery and Jumping Bean telemetry | Winning branches choose settle-context rolls, skip Live Cargo, affect subsequent Free Plays, scorecard refresh and evaluate timing. | Always finish a genuine nonterminal play and its gameplay rolls. Decide terminal status after the root action and required decisions. A newly acquired lead cannot cancel a roll or descendant. Suppress only work explicitly defined as post-encounter. |
| resolveCallerCall, resolveMiniBossHand, Bank recordTreasuryHand/bankReward, Treasury/Boss completion | Caller deadline considers an already cleared Goal; Bank awards discrete single-Hand/Goal bands. Other Treasuries can be triggered by plays but pay on clear. | Keep these in the suspended ordinary encounter. No implicit Bank bonus or Final Trial for winning a battle. |
| Cherry Bomb (activateItem) | Ceiling of two fifths of the Round Goal as exact score | Disable initially. A published fixed reference would require a new pricing/balance decision. Opponent score would make waiting profitable and can be zero. |
| Hot Iron and Jackpot (resolvePlay/resolveJackpot) | Winning-Hand Temper or scoring-Die Gold, including qualifying Free Plays | Disable the winning-Hand bonuses pending design. Finish, Claim and a tie are not scoring occurrences. Never pay every time the lead changes. |
| Burn It Down (burnItDown, RoundScreen) | Sacrifices score, derives Charge from sacrificed score / Goal | Disable pending an explicit reference rule. Sacrifice and Charge must debit the same participant. |
| All In, Double or Nothing (canOfferDoubleOrNothing, finalizeScorePackage, accept/declineDoubleOrNothing) | Compares temporary/package score against Goal, can retract awards, distinguishes cleared Rounds; offer allowed only below Goal | Disable All In pending a success condition. Double or Nothing needs a battle-specific offer/redemption window and journaled owner/decision. Never let an opponent's turn or presentation timer expire a human wager accidentally. |
| manualReroll, validateAction, itemSaleError/itemActivationError, score previews | Counts dead-board recovery on reaching Goal or recovering a playable Hand; blocks resolved-Round interactions; guarantees win preview from score + projected Hand | Gate by acting turn, decision lock, action capability and finished state. Display provisional lead or deficit separately. Reroll may yield Free Plays without consuming a manual turn. |
| refreshScorecardIfFilled, resolveBust, resolvePostPlayRerolls | Normally refills exhausted scorecards and grants 2 Temper below Goal. Lack of play/reroll can cost a Life and roll back inventory. | Explicit battle cycle/finish rule. Suppress normal refresh and its Temper for the initial fixture. Suspend Bust/Retreat/Life Insurance hooks. Sustainable and Refreshment still require a ruling on extra plays. |
| evaluate, continueRoundSummary, performInfernoEvaluation, ENGULFMENT evidence, Quest settlement | Clear pays base/rerolls/Interest/Temper/Overkill; sets Treasury paid flag, evidence cutoff and Chapter-ending decisions. Overkill uses excess score divided by Goal. | Ordinary only. Inferno evaluation uses eligible history and build evidence; do not admit battle Hands into the ordinary evidence window by giving them the same Round/attempt tag alone. |
| Board snapshots and reports | telemetry.boardSnapshot, rollback, engine score normalization, round_started/round_cleared/bust records, runHistoryV2Renderer/Export, debug and statistics | Keep historical target and old event types. Add battle score and outcome records keyed to encounter. Audit highest-score records, Scenario/Daily results, achievements and leaderboards for explicit inclusion policy before live use. AchievementBadge's progress target is a separate metric. |
| Goal presentation | TopHud, RoundScreen, RoundScoreTransfer, HandList via projected win/danger, BossPanel, RoundSummaryScreen, BustScreen, ScenarioCompleteScreen, terminal App message, tips/catalog, DebugPanel, DiceAnimationTester, handPlayback's failed board | Use two exact scores, marker and accessible lead for competitive play. Keep ordinary components for ordinary maps, Trials, summaries and tips. Leave tester's ordinary Goal mode available. |

Hot Streak's target Hand, Fetch's physical target, Target Practice, the Inferno meter’s scale, selection targets, and asset-transfer destinations are distinct from the Round score threshold. `captureHandStart` includes target even for factors that do not read it. Drop the unused dependency from those factors when extracting the snapshot, and keep their unit tests.

## Die compatibility

Every row runs within the acting board unless an encounter explicitly authorizes an external effect. Resolved Die references include encounter, owner and local physical ID at shared boundaries. The permanent inventory and effective board differ; Phase 5A's distinctions must survive the split. The catalog is in `specialDice.ts`; source entry points include `effects.ts` resolveRoll/applyPostRollReactions, resolveScoreOccurrences, resolvePlay, manualReroll and `hands.ts` planQualification.

| Die effect(s) | Scope and consequence |
|---|---|
| Basic, Bonus | Natural and additive Pips in one Score. Bind the actor's face and effective levels. |
| Workout | Growth belongs to that physical Die’s encounter runtime and lasts across turns. |
| Vintage | Persistent earned value of the scoring physical Die. Retain copied Vintage overflow accounting for its holder. |
| Golden | Pays the earner’s wallet using its own per-encounter allowance. No ordinary payout summary for the opponent. |
| Weighted, Clockwork, Magic | Use actor's configured face pool, remaining controlled rolls, armed face and batch precedence. A turn handoff must not reset the counters. |
| Hitchhiker, Team Player | Only join or support members of the acting board. Include genuine participation for downstream scoring, appreciation and charges. |
| Magnetic | Scope anchor, subjects, held-face search and Flux Capacitor credit to one inventory; both ends of a rendered link need the same board namespace. |
| Jackpot | Winning-Hand dependency above. Author an end condition before enabling the bonus. |
| Chameleon | Mutates the actor's own physical face using the validated target and available uses. |
| Flywheel | Reroll cost belongs to the acting selection; a free eligible reroll remains a legal action even at zero paid rerolls. |
| Lone Wolf, Double Time | Retriggers alter an occurrence count within the Hand, never turn count. Solo selection excludes the spectator tray. |
| Curtain Call (`freePlay`), Jumping Bean | Genuine nested plays may score and mutate state before/after a reroll, including virtual rank Hands. Drain the actor’s queue fully. |
| Tank | Deployment/controller priority and one-per-Hand bonus belong to the holder. No implicit targeting of the opposing tray. |
| Mirror, Missing Link, Conjoined | Preserve exact claim provenance, charge consumption and the participant's allowed Hand list. Virtual contributors are distinct from physical participants. |
| Furnace | Feed from actor wallet; fuel and decay are tied to holder and resolved play. |
| Sustainable | Saves a Hand use. Decide the battle action limit separately from scorecard-use conservation. |
| Live Cargo, Heavy Cargo | Auto-roll after genuine Hand; restrain only Manual Rerolls. Scope active Roster, counter reset and events to encounter entry, not turn start. |
| Fragile Cargo | Left Hand break preserves physical owner and ID. Commit permanent component loss and eligible human Caravan failure atomically; copied-only break is temporary. |
| Jealous | Restrict this actor’s manual choice; existing single-Die automatic exemption remains. |
| Brittle | Broken state and bonus-Pips changes are local. Define a battle exit cleanup; never invoke ordinary clear just to repair it. |
| Greedy | Actor funds drain; preserve interactions with Furnace, Vintage and Grease the Engine on that actor. |
| Hollow | Suppress holder’s natural Pips; removal liability and Forge discounts remain inventory properties. |
| Pandora’s, Diminished | Resolve legal physical rank pool on each Die under existing caps. Asymmetric allowed manual Hands need not equal the set of rollable ranks. |
| Black Market | Genuine participation appreciates that physical Die once. No grant to opponent, wallet, clone or spectator. |
| Bootleg | Run the existing right-to-left pass once on each opening Roster. Never join arrays from both sides. Saved copy preserves source scope, effective abilities and independent counters. |
| Kingpin | Use current actor's exact running half-Pips at its occurrence. Never use opponent Pips, cumulative battle score, or a ratio projection. |

## Items, Flames and persistent consequences

An encounter should expose explicit action capabilities. Default NPC loadout has no access to run services. These are proposed eligibility groups, not balance changes.

| Item family (items.ts and Resolver.activateItem) | Initial policy and decision |
|---|---|
| Battery Pack, Emergency Pack, Rewinder, Little Inferno | Good scoped tests. Apply to own Charge, battle-long rerolls, own spent Die counters or chosen Hand. Little Inferno's expiry needs an encounter exit. |
| Playbook, Whistle | If permitted, consume the actual human Item and persist the trained levels once. Use the participant’s trainable Hand set and Benchwarmer tie ordering. |
| Refreshment | Reopens used Hands; do not enable in a finite-board prototype until repeat/turn allowance is decided. |
| Cherry Bomb, Hot Iron, Life Insurance, Silencer, Escape Rope | Goal, clear, Bust, suppressible Boss, and Retreat dependencies respectively. Leave unavailable. An encounter-specific surrender/escape is a separate command with disclosed consequences. |
| Fairy in a Bottle, Firewood | Affect human Lives or lasting investments. Require an explicit battle permission and authorized beneficiary. |
| Tax Evasion, Time Machine, Discount Card, Growth Hormone, Clone Machine, Andre’s Hammer | Camp ownership and activation windows continue. Freeze Tax Evasion settlement duration until the next ordinary payout. Rewinding outside a battle must retain committed battle receipts. |
| Pelt and retired Lures | Pelt is contract inventory. Inferno Lure and Hexer Lure are revision-specific historical mechanics. None grants a battle action. Keep old decoding. |

| Flame group (flames.ts captureHandStart/handXMultContributions; Resolver charge, wager and sequence methods) | Multi-board requirement |
|---|---|
| Ultimate, Bench Warmer, Fetch, Target Practice, Hot Streak | Rank only the actor’s eligible Hands and search only their physical targets. Handle an unavailable target/empty eligible list. |
| Hail Mary, Full of Grace, Momentum, Third Rail, Jump Start, Power Surge, Potential Energy, All Hands on Deck, Flux Capacitor | Scope Charge, triggering plays, roll events, eligible rerolls and opening facts. Charge use and auto-roll gains cannot transfer to the next actor. |
| Minigun, Six Pack, Straight Shooter, Double Down, Three’s Company, Box Set, Top Down, Count Down | Per-actor streaks, setup/payoff stages and progress. Test restricted scorecards with unreachable payoff Hands. |
| Fat Cat, Vineyard, Lowball, High Roller, One Short, Missing Pair, Casual, Free Real Estate, Heavy Hitters, Frankenstein, Assembly Line, Gym Bros | Evaluate supplied selection, physical dice, encounter counters and play source. No opposing Dice in scoring enhancement counts. |
| Clean Sweep, Black Hole, Epinephrine, Punch Card | Actor’s cycle and opening facts; NPCs lack a player Camp receipt or implicit player Lives. Define absent capability as ineligible, and test very small Rosters. |
| Speed Demon, Hot Potato Clock, Dare Devil, Lightning Strike | Scope timer/target, legal decisions, predictions and rerolls. Freeze human time at decision boundaries; deterministic NPC decision time requires a rule. |
| Burn It Down, Double or Nothing, All In | Objective-dependent applicability above. Disable until designed. |
| Grease the Engine, Bribery | Budget comes from acting wallet. Keep spending attributed once when Greedy interacts with the same spend. |

**Recommended persistence contract for design review.** Real human Item consumption, permanent face or effect rewrites, appreciation, legitimate Die Gold and approved training should carry out once. Keep temporary copies, uses, rolls, selections, encounter Charge, used Hands, score and unspent battle rerolls in the battle context. Ordinary Interest, Tax Evasion ticks, Treasury awards, automatic scorecard Temper, Inferno evidence and Chapter advancement remain in ordinary settlement. Encounter consequences own confiscation, escape, defeat, rewards and any Life change. Do not apply automatic Bust rollback after a loss.

For a Police interruption, save a typed resumption point identifying whether the ordinary Round has started, its existing roll/counter/RNG state and outstanding decision. Prefer a boundary with no unfinished score package. If a battle transforms a physical Die, reconcile the resumed projection by ID and apply the approved counter policy; never overwrite the transformation with an older copy. For an Enforcer at Chapter settlement, hold the originating contract/settlement ID and reward continuation. Apply the result once before the appropriate existing payout or destination. Human Fragile loss, active Item duration, PREY movement/capture and ordinary score qualification are separate hooks. Decide explicitly whether hunting is permitted and whether a Police battle replaces or supplements the associated Round. In neither model does one opponent Hand mean an extra elapsed ordinary Round.

Two indirect consumers deserve explicit fixtures. Full of Grace reads `bosses.lastPlayDanger`, while Hail Mary reads zero remaining Manual Rerolls. Keep the latter actor-local. Gate Full of Grace until its “last play” meaning on a battle scorecard is approved; it must never predict an ordinary Life loss. On the server, `gameplayAchievementEvidence.ts` consumes a cleared `round_attempt_finished` with a Boss. A battle winner must have a distinct event kind so an Enforcer victory cannot accidentally count as a scheduled Final Trial.
