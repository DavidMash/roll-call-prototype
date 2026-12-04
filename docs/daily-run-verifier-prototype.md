# Daily Run verifier prototype

This prototype is local-only. It does not add a public API, D1 schema, leaderboard, or deployment configuration.

## Replay inputs

The committed ledger chunks are sufficient to replay ordinary gameplay from a server-owned Daily Run definition:

- the definition fixes the seed, ruleset, game version, and starting setup;
- every accepted player and progression input is stored as an ordered `Action` in a ledger chunk;
- the engine owns RNG state and derives subsequent random values from the fixed seed and prior actions;
- Special Offer choices and rollback actions are ordinary actions, so Time Travel and Bad Dream reconstruct from the same stream; and
- exact scores remain `bigint` in engine state and are exposed as decimal strings.

The verifier must consume the append-only repository chunks, not `state.actionJournal`. Runtime compaction keeps only the latest 200 actions in that compatibility view, while the repository preserves the complete committed chunk sequence.

Speed Demon is the exception. `PLAY.decisionMs` is present in the committed action and therefore reproduces the browser result exactly, but it is measured with `performance.now()` in the browser. A ranked server cannot prove that value from the existing ledger. Before ranked Daily Runs include Speed Demon, either exclude the Flame from the fixed setup/reward pool or add server-verifiable timing evidence and define how offline play and device switches affect it.

## Prototype behavior

`server/dailyRunVerifier.ts` provides:

- a New York challenge boundary at 02:00, using 03:00 on the spring DST gap day;
- one in-memory attempt per account and challenge;
- ordered action batches with idempotency IDs;
- server receipt timestamps, with post-cutoff batches excluded;
- replay through the production `dispatch()` path;
- portable resume snapshots through `MemoryRunRepository`; and
- exact ranking by score, then furthest round, with dense ties.

The local Worker exposes this only below `/__local-test/daily-*`. Those routes exercise the same verifier inside Wrangler without creating a staging API.

## Local measurements

Wrangler measurements from the deterministic 2027-01-15 stream on the development machine:

| Stream | Actions | Whole replay | Continue from checkpoint | Verified result |
| --- | ---: | ---: | ---: | --- |
| Early | 12 | 39–43 ms | 4–6 ms from action 10 | score 58, round 1 |
| Representative run to loss | 78 | 160–171 ms | 22–28 ms from action 68 | score 237, round 4 |

These are two local samples, not production Worker CPU guarantees. The HTTP request containing the long comparison completed in 321–327 ms and deliberately performed both a full replay and a checkpoint comparison.

## Recommended next slice

Use a unique `(account_id, challenge_id)` attempt row and an idempotent batch table keyed by attempt and client batch ID. Record the server receipt time and action ordinal before the cutoff; an identical retry returns its original receipt even after cutoff, while a reused ID with different contents is rejected.

For live updates, continue from the last server-verified portable checkpoint rather than replaying the entire attempt on every batch. Store the checkpoint bundle in private R2 and CAS its pointer, accepted action ordinal, exact score text, score digit count, furthest round, and revision in D1. Keep received batches until their checkpoint is durable. At cutoff, include every unique batch whose server receipt precedes the cutoff, even if verification finishes later. Sort equal-length score strings lexicographically, then furthest round, and use dense ranking.

Observe new Daily Run actions only after the existing IndexedDB commit succeeds (`useGame`'s `onCommitted` boundary). Upload the newly committed chunk actions in order; do not read a score claim from the browser.
