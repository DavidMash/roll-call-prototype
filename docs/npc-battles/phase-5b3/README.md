# Phase 5B.3 · Competitive battle resolution

[Open the local battle lab](http://localhost:4000/battle-lab). On a checkout without a running development server, run `npm run dev` and append `/battle-lab` to the URL Vite prints. The route is development-only.

## Playing and configuring a battle

Start with **Equal boards**. Click a Hand to play its displayed default combination, or first select Dice to narrow the legal combinations. Hover or focus a Hand for its projected Score and lead-change indication. A Manual Reroll uses the selected Dice. Select a single Die to access its applicable direct actions or choose a Magic outcome. Inspect either participant's Dice and scorecard at any time. The next participant takes control automatically.

Try **Early victory** to overtake a finished opponent and either claim immediately or play again. **Recovery and exhaustion** offers a choice between spending Refreshment and accepting the exhausted board. **Free Play chain** combines Curtain Call, Live Cargo, Jumping Bean and Double Time with human-only Burn It Down, Cherry Bomb and Hot Iron.

| Other preset | What to try |
|---|---|
| Beginner opponent | One Basic Die, six rank Hands and ordinary training |
| Police-inspired | Clockwork, a shorter scorecard and trained Pair |
| Enforcer-inspired | Kingpin, Double Time, Bootleg and trained scoring Hands |
| Player comeback | The opponent has finished on 40. The player has a trained Chance |
| Scorecard refresh | Both sides begin one eligible Hand away from 2 Temper and a fresh scorecard |
| Escape Rope | Use the held copy and inspect the Camp continuation |
| Exact tie | Both boards finish on entry. The human wins |
| Extreme scoring | Compare 406-digit totals and the exact 25% marker |

**Development controls** includes starting participant, seed, Reference Goal, the existing Dice tester editor for each side, training, available Hands, Gold, Temper and rerolls. The advanced JSON also supports fixed ranks, scores, used Hands, human Lives, Items and Flames. Apply to start a fresh encounter and share its URL. Reset starts the same configuration. Pips, Numbers and instant playback are available. Reduced motion defaults to instant playback. **Resolution diagnostics** shows both board statuses, exact scores, action sequence, events by participant and the settlement receipt.

## Resolution and ownership

`CompetitiveBattle` owns the single `ParticipantEncounter` from Phase 5B.2. Its constructor opens the human and opponent in deterministic order using the existing Roster, Bootleg, counter, attachment, roll and Free Play machinery. Either actor can be configured to go first. An opening takes no turn. Preparation, selection, preview and Hand scoring all use the same physical Dice and rules as ordinary play.

A submitted command carries encounter ID, participant ID, turn and accepted-command sequence. Selection also checks all participant-qualified Die references. Rejected commands cannot advance the sequence or consume a draw. Read-only inspection returns detached data. The opponent cannot activate Items or acquire human Flames. Dice with the same local ID have separate wallets, Rive contexts, opening cues, effects and physical inventories.

The synchronous resolver completes a command before the turn coordinator examines it. Only a manual PLAY spends the turn. Curtain Call on a preparation reroll, Jumping Bean, Live Cargo and retriggers are accounted for within the initiating command. A pending Hunter Pelt decision retains control, including the spent manual play, until the owning player resolves it. Playback consumes the resulting receipt separately. The displayed opening throw and later cues are filtered by encounter and owner. Restoration renders the settled state without replaying historical cues.

At the next safe boundary the coordinator alternates active participants or gives the remaining participant consecutive turns. A handoff changes neither faces nor resources. Completing an eligible scorecard uses ordinary refresh and its 2 Temper, including restricted scorecards and repeat cycles. Sustainable and Refreshment use their existing effect resolution.

## Exhaustion and recovery

1. A mandatory decision keeps its owner active. A legal manual Hand keeps the board active. Qualification considers the owner's available and consumed Hands, Jealous requirements, physical combinations, alternative qualification claims and the supported scoring-event budget.
2. If there is no Hand, examine usable rerolls, including Flywheel coverage and Heavy restraints. Check accessible Dice, physical face domains, Magic, Magnetic, available Clockwork steps, deployed Tanks, and genuine Free Play opportunities. An immobile Tank alone cannot keep a board alive. Releasing the final Heavy restraint still needs a subsequent roll to change face.
3. Try affordable face combinations using the existing Hand validator. The search models possible ranks and shared reroll costs. It never draws a future RNG result. It stops after 256 candidate projections. At that bound, remaining legal single-Die rerolls are optional and the player may decline. Multiple roll controllers, correlated rank changes and chains of discretionary preparations are approximations. This is a bounded playability test, not a perfect strategy search.
4. Check whether an available Chameleon can copy a majority rank to produce a legal Hand or recover a useful reroll. Try eligible Emergency Pack, Refreshment and Rewinder on a detached board to establish whether they restore a Hand, reroll opportunity or useful Chameleon invocation. Offer those choices and any held Escape Rope. Merely selecting Dice, inspecting a card, feeding a Furnace or raising a multiplier cannot postpone exhaustion. Lightning Strike needs a payable Manual Reroll and Dare Devil needs a playable Ultimate Hand. Neither independently rescues a board with no available reroll or Hand.
5. With no useful continuation, mark the board Finished automatically. Declining optional recovery also finishes that board. There is no ordinary Bust, automatic Life loss, pass or persistent finish action. The board's last score and faces remain inspectable.

## Results and Goal-dependent abilities

If both finish, compare the exact integer scores. A tie goes to the human. A human who matches or passes a finished opponent may claim or continue earning resources. An opponent ahead of a finished human wins automatically. Initial exhaustion uses the same rules. The score bar only shows share of total score, calculated by scaled integer division before converting the bounded percentage to a Number.

| Mechanic | Competitive behavior |
|---|---|
| Cherry Bomb | Awards the ceiling of two fifths of the configured Reference Goal. Direct Score cannot independently end a live board's post-Hand resolution |
| Burn It Down | Sacrifices the actor's current Score. Charge uses the usual investment scaling and the fraction of the Reference Goal, clamped to one |
| Jackpot | Awards the existing Gold per participating Jackpot Die when a genuine Hand starts tied or behind and ends ahead. Another crossing can pay again after the opponent recovers the lead |
| Hot Iron | The next genuine Hand consumes the armed Item. Crossing into a lead awards the existing 25 Temper. Retriggers are part of that Hand. A genuine Free Play can qualify |
| All In and Double or Nothing | Disabled. A ruling is needed on which score to compare, when the entire automatic package is complete, and whether a failed wager can undo an apparent lead. Full of Grace retains the scoped board's neutral ordinary last-Play danger policy |
| Reference Goal | Never controls victory, Round rewards, post-Hand rolls or scorecard refresh |

The peer score is fixed for the duration of a resolved command. Jackpot Gold and Hot Iron Temper are awarded after the qualifying Hand score is established. Neither reward changes the score used to decide that crossing. Ordinary Goal-based behavior is retained on unscoped boards.

Settlement commits one result with outcome, encounter identity and kind, turn, exact scores, Lives before and after, outstanding status and continuation. Defeat normally costs one Life using the shared clamped Life calculation. A configured zero-cost defeat is supported. Reaching zero routes to Game Over. Current Life Insurance pays for an ordinary Bust and the historical Bad Dream requires an ordinary checkpoint. Neither is a battle defeat prevention effect. A held Fairy can heal before a loss. Escape consumes one physical Escape Rope, preserves Lives and points the caller to Camp. A mandatory Trial or Round replacement can remain outstanding after escape or defeat.

Generic battle resolution creates no Camp stock, Interest, payout, Treasury reward, Inferno evidence or Chapter transition. Permanent Gold, Temper, Die changes, Hand Training and consumed Items remain observable. Bootleg copies and encounter-duration Hot Iron/Little Inferno buffs expire on close. Playbook retains its normal next-manual-Hand trigger. Temper earned remains in the actor's wallet. Existing Temper spending takes place at Camp. A live actor binding and actual continuation remain future integration work.

## Replay and isolation

The version-1 lab snapshot encodes the configuration, accepted commands and current qualified selection using portable exact JSON. Replaying these reconstructs turn ownership, both boards, pending choices, exhaustion and any final settlement. The lab writes to a dedicated tab session-storage key. It does not write ordinary runs, cloud saves, achievements, Daily or leaderboard state. A shared URL starts the same fixture from the beginning. Long command histories increase replay time and storage. Production battle persistence belongs to Phase 5B.6. Ordinary gameplay revision 17 and its save format are unchanged.

## Deterministic pacing study

[Study script](pacing.ts). Each preset used 24 seeds. The script chooses the first legal non-Chance Hand, falls back to Chance, rerolls the first legal Die when necessary, declines optional recovery and claims victory immediately when available. It has no search or opponent strategy. Its 100-decision diagnostic bound exists only in the script.

| Fixture | Median human / opponent Hands | Median / longest total Hands | Maximum solo Hands | Battles with refresh | Early claims | Exact ties |
|---|---:|---:|---:|---:|---:|---:|
| Equal boards | 9 / 9 | 18 / 21 | 1 | 0 | 11 | 1 |
| Beginner opponent | 6 / 5 | 11 / 19 | 1 | 6 | 22 | 0 |
| Police-inspired | 9 / 8 | 17 / 22 | 5 | 19 | 5 | 0 |
| Enforcer-inspired | 9 / 8 | 18 / 20 | 1 | 0 | 0 | 0 |
| Free Play chain | 8 / 8 | 16 / 18 | 2 | 0 | 0 | 0 |
| Both sides Chance-only | 50 / 50 at cutoff | 100 / 100 at cutoff | 0 | 24 | 0 | No settlements |

All 120 battles in the first five rows settled. They produced 145 finished boards out of 240, 38 early claims and one exact tie. The free-play build produced 11 additional genuine Hands during commands. The smaller six-rank scorecard sometimes refreshed but all 24 beginner matches terminated. These figures describe this policy's pacing. Human Item use, reroll choices and willingness to claim can change it.

**A Chance-only duel can continue indefinitely.** With a usable Basic Die, Chance always qualifies. Every play completes the sole Hand, awards 2 Temper, and restores Chance. Neither side needs a reroll and neither has to finish. All 24 runs reached the diagnostic cutoff, with 2,400 scorecard refreshes in total. No time limit, cycle limit or change to ordinary refresh has been added. Phase 5B.4 should exercise turn submission with terminating loadouts. Designing production opponents or limits for ongoing economic gains from renewable scorecards requires a separate decision.

## Verification and reproduction

| Check | Result |
|---|---|
| Unit and integration | 1,764 passed across 134 files, including 42 new competitive cases |
| Focused competitive, ownership and multi-Chapter engine tests | 117 passed |
| Lab browser | 11 passed on the local Roll Call development server, including actual canvas comparisons for two Dice sharing local ID zero in Pips and Numbers. Five viewport widths, a real opening, manual alternation, reload, Free Plays, recovery, defeat, escape, claim and a complete comeback |
| Ordinary matched replay | All ten comparisons matched Phase 5B.2 commit `ce1a2d3`, including 319 actions across eight Chapters, forged opening, Free Play, retriggers, Time Machine and retreat |
| TypeScript and production builds | Typecheck, client and server builds passed. The production bundles omit the battle lab and coordinator |
| Full application browser | 486 passed in 23.2 minutes. One additional canvas regression was added during the run and passed with the final lab suite (487 distinct passing cases overall). |
| Local Worker, cloud and Daily | 36 passed in 4.4 minutes |

```sh
npm run build
npx vitest run --maxWorkers 4
npx vitest run src/game/battle.test.ts src/game/participants.test.ts src/game/chapterContinuation.test.ts
npx playwright test tests/battleLab.spec.ts
npx playwright test
npx playwright test --config playwright.worker.config.ts --timeout 180000
python docs/npc-battles/phase-5b2/verify-equivalence.py ce1a2d3
npx esbuild docs/npc-battles/phase-5b3/pacing.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b3/pacing.mjs
node artifacts/phase-5b3/pacing.mjs
python scripts/repo-size.py
git diff --check
```

One concurrent default-worker unit run exceeded the existing five-second timeout on ordinary seeded Item acquisition. The complete suite passed with four Vitest workers and also passed at default concurrency once the concurrent build and focused verification finished. Both used the original timeout and assertions.

Generated logs, screenshots, recordings and raw pacing results are local under `artifacts/phase-5b3/`. The screenshot names include the viewport width. The human comeback recording is `recordings/comeback.webm`.

## Changed files and handoff

| Files | Responsibility |
|---|---|
| `src/game/battle.ts`, `battleAvailability.ts` | Competitive lifecycle, validated legal plays, bounded recovery, exact score comparison and replay |
| `src/game/participants.ts`, `participantScope.ts` | Scoped opening values, preview, recovery projection, reference and close |
| `src/game/effects.ts`, `engine.ts`, `items.ts`, `config.ts` | Shared Item/Flame dispatch, lead-change awards, reference math and Life-loss calculation |
| `src/main.tsx`, `src/dev/BattleLab.tsx`, `battleLab.css`, `battleFixtures.ts`, `src/DiceAnimationTester.tsx` | Development route, both Rive boards, diagnostic controls, fixtures and reusable Roster editor |
| `src/game/battle.test.ts`, `tests/battleLab.spec.ts` | Permanent engine and browser regression cases |
| `tests/helpers/visiblePipCount.ts`, `tests/riveMainGame.spec.ts` | Shared existing pixel-level Die verification with the ordinary Rive tests |
| `docs/npc-battles/phase-5b3/README.md`, `pacing.ts` | Findings and reproducible offline study |

A Phase 5B.4 controller can inspect a board, enumerate legal plays, preview a shortlist and submit a command with the captured actor, turn and sequence. It must also resolve mandatory and optional decisions. Use the same coordinator for both controllers. Durable production integration still needs a single live owner for human inventory and an encounter-specific continuation. The current fixture owns its input by value.
