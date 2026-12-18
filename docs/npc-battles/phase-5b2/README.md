# Phase 5B.2 · Participant ownership

Two independently initialized boards can roll, qualify Hands, score, spend resources and resolve Die effects in the same encounter. Both can own Die 0. Their first rolls and every subsequent command use the production resolver. The headless fixture exercises this boundary without creating a playable NPC encounter.

## Resolution and ownership

| Responsibility | Owner |
|---|---|
| Routing, optimistic sequence, ordered commands and results | One in-memory `ParticipantEncounter` |
| Physical collection, effective Roster, faces, attachments, Bootleg copies, runtime counters | Acting participant |
| Hand availability, training, selection, consumed Hands, scorecard cycle | Acting participant |
| Manual Rerolls, Gold, Temper, held Items, scoring packages and contributions | Acting participant |
| Queued rolls, retriggers, Free Plays, current PIPS, deferred effect choices | Resolver operating on the identified board. Cross-command choices remain on that board |
| Flames, PREY, Quest observations, ordinary settlement, Chapter progression and save slot | Human/ordinary adapter as applicable |
| Character identity, Favor and persistent character development | Existing run systems. A temporary opponent has no character progression side effects |

`dispatch` retains the ordinary action format, validation, clone/commit, checkpoints, history and settlement. The ordinary adapter and the scoped coordinator call the same `applyBoardCommand`. Both use the same physical roll pipeline, qualification, score preview, exact scoring implementation, Die effects, scorecard refresh and human post-action Quest helper. Opening uses shared Roster initialization, temporary effects, Flame setup and roll helpers. The scoped opening creates neither a map transition nor a checkpoint.

For a scoped command the submitting surface, envelope and expected encounter sequence must match. The coordinator validates against the intended board, resolves on an isolated working copy, verifies inventory integrity and commits one receipt. Failure discards that attempt. Inspection returns detached data. Selection and previews do not advance the command stream. Openings occupy the first two receipts. The encounter may accept commands from either actor in any order.

A qualified cross-surface reference is `{encounterId, participantId, dieId}`. The caller supplies the stable encounter ID and must give separate encounters different identities. Inside a validated action, local IDs refer exclusively to that actor's inventory. The existing internal Die owner tag `player` still distinguishes a collectible Die from a temporary Boss Die. Items retain the same local identity conventions.

### Goal and scorecard boundaries

The ordinary adapter still evaluates Goal, Bust, rewards and Chapter progression. Scoped boards never satisfy the ordinary Goal predicate and never enter ordinary outcome evaluation. A score crossing the legacy numeric target cannot terminate a roll chain. The resolver’s input and telemetry still use the existing `GameState`/`Board` shape, including its required target field. The coordinator does not create a competitive victory target.

Completing all structurally available Hands grants 2 Temper and refreshes the acting board. Sustainable can preserve a Hand and Refreshment restores consumed Hands through the existing rules. A six-Hand scorecard can refresh repeatedly. A single available Hand can therefore generate another 2 Temper each time it completes. This is repeatable across separate player commands. The resolver does not autonomously submit another manual play. A future controller needs an explicit decision to finish.

Winning-Hand Jackpot and Hot Iron have no winning Hand to trigger them here. Full of Grace has no ordinary last-play danger. Burn It Down, All In, Double or Nothing, Cherry Bomb, ordinary retreat, Life Insurance and similar outcome-dependent interactions need explicit battle semantics before they can be offered. There is no NPC access to the human's Flames, Quest inventory or wallet. Capture and delivery failure remain possible for an explicitly supplied human Quest.

### Randomness and playback

Ordinary RNG domain, addresses and draw order are unchanged. Scoped resolver draws use the run seed, a participant-prefixed domain, encounter ID, participant ID and the existing local address. Each board owns its ordinal counters. Advancing one board leaves the peer's next random result intact. Human Quest-specific helpers retain their original addressed RNG and can only observe the human workspace.

Playback and history events carry encounter and actor identity. The outer receipt supplies command order; inner sequence and playback IDs remain meaningful within an actor. Roster rendering filters events before selection highlights, PIPS pops, Rive triggers or face changes. Opening throw keys also include the actor and encounter. An actor-specific Rive provider scopes selection poses. Use one board surface/provider per actor and project each receipt separately. The existing ordinary HUD and analytics still consume a single ordinary run stream.

### Persistence

Ordinary gameplay stays at revision **17** with the existing save, replay and Daily schemas. Optional scope is absent on ordinary events and boards. The diagnostic opens no repository, save slot, account or cloud connection. A scoped workspace is rejected by ordinary state normalization and the local save writer. Its receipts and working state live only for the lifetime of the diagnostic. Closing it clears temporary Bootleg copies and rejects subsequent commands.

## Running the diagnostic

From the repository root, run:

```sh
npx vitest run src/game/participants.test.ts
npx vitest run src/game/chapterContinuation.test.ts
```

The fixture in [participantFixture.ts](../../../src/dev/participantFixture.ts) accepts independent loadouts, a seed and an optional Round number. Both Rosters start at physical ID 0. For example:

```ts
const human = participantLoadout([[['golden', 1]]]);
const opponent = participantLoadout([[['furnace', 1]]]);
opponent.gold = 3;
const test = participantFixture(human, opponent);
const feed = test.act('opponent', {type: 'FEED_FURNACE', dieId: 0, amount: 3});
if (feed.error) throw Error(feed.error);
test.inspect('opponent').board.gold; // 0
test.inspect('human').board.gold;    // 20
test.encounter.journal.at(-1);      // command, actor, events and V2 history
```

The permanent tests open and play every Die effect and check the peer's complete visible board and collection. Targeted tests additionally check exact Kingpin PIPS, independent Furnace/Golden wallets, Vintage/Black Market appreciation, Clockwork restoration, Bootleg chaining and expiration, Magnetic targeting, Conjoined, Hitchhiker, Cargo breakage during an active delivery, PREY and pending Pelt decisions, Collector specimens, local Item IDs, Flame isolation, qualified opening throws, and rendered PIPS/Numbers trays. They exercise duplicate, stale, malformed-scope and foreign references, interleaved actions, repeated restricted scorecard refreshes and nonmutating previews.

## Ordinary equivalence

[verify-equivalence.py](verify-equivalence.py) bundles the same [action driver](compare.ts) against the source of the local pre-extraction revision and the working tree. It uses a temporary archive under the ignored artifact directory and does not switch branches. Run:

```sh
python docs/npc-battles/phase-5b2/verify-equivalence.py efd5ae4
python docs/npc-battles/phase-5b2/verify-equivalence.py efd5ae4 --measure
```

All ten comparisons matched. Seeds `continuation-0/3/6/10` resolved 83, 79, 81 and 76 actions respectively. Each completed two Chapters and played a Hand in Round 13. The driver uses a fixed high Inferno multiplier to keep these integration paths short. The compared projections cover decisions, phases, physical Dice, score, Hand levels and use, currencies, Lives, Items, Quests, RNG ordinals, Chapter plans, Camp, Merchant, Inferno and playback event types. Additional fixtures compared forged opening rolls, Item arming, Curtain Call with a Heavy restraint, Kingpin retriggers with a 10⁸⁰ multiplier, Time Machine and retreat. These include runtime counters, checkpoint, detailed playback payloads and authoritative ledger events. Full hashes are generated locally.

## Performance

Milliseconds below are local medians after warm-up, with other verification processes running. The measurements distinguish a preview from a committed action with snapshots. Use [measure.ts](measure.ts) and [measure-ownership.ts](measure-ownership.ts) for reproduction.

| Ordinary operation | 5 Dice before / after | 7 forged Dice before / after |
|---|---:|---:|
| Qualification | .006 / .005 | .005 / .004 |
| Canonical preview | 1.477 / 1.856 | 2.640 / 2.603 |
| State and ledger clone | .194 / .301 | .494 / .484 |
| Resolver construction | .001 / .003 | .002 / .002 |
| Single event with board snapshot | .109 / .109 | .200 / .212 |
| Complete manual play | 4.244 / 3.699 | 14.220 / 14.330 |
| Event count | 16 / 16 | 45 / 45 |

With a seven-Die Bootleg chain and Kingpin/Double Time, opening both scoped boards took 3.098 ms, validating and previewing one candidate took .415 ms, and submitting it with 45 events took 14.784 ms. Five ordinary Dice took 1.322, .200 and 2.282 ms respectively. The scoped fixture has fewer available Hands than the ordinary benchmark.

The Phase 5B.1 exhaustive preview probe initially varied from 51.58 to 73.75 ms for 25 candidates while the browser suites were active. Three interleaved runs per implementation gave medians of **68.82 ms before and 68.57 ms after**. The five-Die, ten-candidate case measured 10.98 and 10.06 ms. The one-Die, two-candidate case measured .63 and .38 ms. The costly operation is computing many complete previews. A future controller should shortlist legal candidates before evaluating them.

To time the headless coordinator on this machine, use the existing esbuild dependency.

```sh
npx esbuild docs/npc-battles/phase-5b2/measure-ownership.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-5b2/measure-ownership.mjs
node artifacts/phase-5b2/measure-ownership.mjs
```

## Verification

| Check | Result |
|---|---|
| Unmodified revision-17 unit/integration baseline | 1,666 passed in 132 files |
| Updated unit/integration suite | 1,722 passed in 133 files |
| TypeScript and production builds | Typecheck, Vite client build and server build passed. Production bundles contain neither the diagnostic loadout nor its entry point |
| Focused ownership, scoring, Die effects, Rive and multi-Chapter engine suites | 180 passed, including 56 new ownership cases |
| Matched ordinary engine | Identical hashes in all four two-Chapter journeys and six targeted scenarios |
| Application Playwright | All 476 passed in the final full run (23.0 minutes), including the three multi-Chapter browser journeys |
| Local Worker, cloud, cross-device and Daily suite | 36 passed |

The first Worker run lost a saved Daily move when a source edit caused Wrangler to reload the local test server between devices. Its in-memory Daily prototype restarted and the second device received a newly created attempt. The full suite passed with the sources held fixed, including the original assertion for the exact restored action ID. No Worker, cloud or test expectation was changed.

The first browser run passed all 476 cases. A fresh application server then exposed an intermittent wait in the Tank visual test, the only failure in that run. The trace showed the browser test reading the current cue roughly every 1,010 ms during the score sequence. It could see the scoring beat, miss the short Tank payout beat and later see Tank Budge. The test now waits for the already installed per-Die browser observer to record the payout cue. It still measures the rendered cannon blast against the idle canvas, checks exactly one payout beat, verifies trigger order and delay, checks the blocked roll ID, and exercises both desktop and mobile. The corrected case passed three consecutive isolated executions and the final full browser run.

## Files and integration limits

| Files | Change |
|---|---|
| `src/game/participantScope.ts`, `participants.ts` | Identity, qualified references, Goal policy, actor lookup and transaction coordinator |
| `src/game/engine.ts`, `effects.ts` | Shared initialization, command routing, human Quest postprocessing, addressed draws and ordinary settlement boundary |
| `src/game/hands.ts`, `bosses.ts`, `items.ts` | Local available Hands, danger/capability checks and Item activation |
| `src/game/types.ts`, `telemetry.ts`, `runHistoryV2.ts`, `persistence.ts` | Optional ownership on snapshots/events and ordinary save guard |
| `src/game/openingThrow.ts`, `src/RiveDice.tsx`, `src/components/Die.tsx`, `DiceRow.tsx` | Scoped opening identity, highlights, poses, faces and cues |
| `src/dev/participantFixture.ts`, `src/game/participants.test.ts` | Headless diagnostic, integration and component tests |
| `tests/diceAnimationTester.spec.ts` | Synchronize the existing desktop and mobile Tank payout checks with the per-Die cue recording |
| `README.md`, `compare.ts`, `verify-equivalence.py`, `measure.ts`, `measure-ownership.ts` in this directory | Report, matched comparison driver and timing probes |

The shared resolver still expects a workspace shaped like ordinary game state. In the diagnostic its unused progression fields start neutral. Command transactions clone the actor's working state, including its local statistics. They do not clone the peer, a live human run or accumulated encounter receipts. Playback snapshots and repeated full previews remain expensive enough that speculative search should use read-only previews and an explicit work budget.

`useGame`, the ordinary Round HUD, reward animations, Run History rendering and achievement/Daily export still consume a single run. The scoped receipt contains the actor needed to route future presentation, but these ordinary consumers do not combine two streams. The diagnostic is the entry point for exercising two owners.

The next step is an encounter-level turn/finish policy consuming the settled receipt after all nested Free Plays and pending choices. A live human inventory must have one authoritative storage owner when mounted in a battle. The diagnostic owns its supplied loadouts by value and is unsuitable as a parallel, independently saved copy of a live run. Durable encounter receipts, cloud conflict handling, NPC persistence and battle-specific outcomes belong to later integration.
