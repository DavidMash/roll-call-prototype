# Verification and changed files

All workloads ran locally and sequentially. One worker per suite. No deployment, external data or new tracked media.

| Check | Result |
|---|---|
| npm run build | TypeScript, client and server passed. Existing large chunk advisory and Vite native config compatibility warning remain. |
| c4unit | 1,103 passed across 55 files in 77.41 s. Includes relationship, growth, Quest, dialogue, Merchant, Chapter, combat, encounter routing, persistence, account synchronization and Daily verifier coverage. |
| c4web | 4 passed in 11.7 s. Initial keyboard test targeted the button's inner text span. Targeting the accessible button exercised Enter successfully. Touch at 320 px, alternate Chapter decision, repeat receipt, reload and battle IndexedDB restore passed. |
| c4pre / c4post | All 10 ordered hashes identical using separately bundled pre-edit and final working trees. Forged opening, armed Item, Free Play, Kingpin retriggers, Time Machine, retreat and continuation seeds 0/3/6/10 (83/79/81/76 actions through Round 13). |
| Source and media | git diff --check passed. Size inventory ran. Bundles, test output and monitoring logs ignored. No new production binaries. |

The comparison checks gameplay fields including Quest state, RNG, economy, plans, Merchant and event types in the journeys. It intentionally excludes new NPC metadata. Additional tests cover seven classes, immediate reversal after clamping, sparse initialization, fractional development and absence, atomic rejection, fresh-device guest-to-account transfer, legacy ledger inspection, settled success and failure, suspended review and Trial retry replay using the local battle verifier. No Daily command exposes the hypothetical rules. These are local checks without any live account or production verification. Full application Playwright and full Worker suites are deferred to the next major integration milestone per the resource policy.

## Resource observations

371 process-tree samples across the monitored checks, including pilots. Peak sampled private memory 1,397 MiB. Minimum free RAM 16,229 MiB and commit headroom 55,748 MiB. Peak distinct high TCP ports 210 and peak system TIME_WAIT 99. Review Vite on port 4000, PID 8396, start 1797773580, moved from 2,484 to 2,548 MiB private and 1,567 to 1,575 handles. One listener and no connected sockets for this PID at both endpoints. This short interval cannot establish a leak. The same pre-existing Vite processes remained. No safeguard tripped.

## Reproduction from the repository root

Use unique labels on each repeat. For a before/after comparison run the bundle and node commands on each source version and compare the two monitor logs. The recorded baseline used the original dirty checkout.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$a='artifacts/phase-5b7c4a'
New-Item -ItemType Directory -Force $a
python $m rel-before
python $m rel-build cmd.exe /d /c npm run build
python $m rel-unit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/encounterRoutes src/game/participants src/game/npc src/game/combatProfiles src/game/equipmentGrowth src/game/goals src/game/chapters src/game/chapterContinuation src/game/charge src/game/flame src/game/handFamilyFlames src/game/score src/game/scoring src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle server/daily src/game/relationships src/game/merchant src/game/quests src/game/hunter src/game/caravan src/game/collector src/game/hexer src/game/chapterHexer src/game/chapterInferno src/game/encounterDialogue src/game/rollback
python $m rel-web node node_modules/@playwright/test/cli.js test tests/npcProgression.spec.ts tests/relationships.spec.ts --workers 1 --trace off --output "$a/browser"
python $m rel-pack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b2/compare.ts --bundle --platform=node --outfile="$a/review.cjs"
python $m rel-compare node "$a/review.cjs"
python $m rel-size python scripts/repo-size.py
git diff --check
python $m rel-after
```

## Phase inventory

* src/game/relationships.ts defines owners, classifications, evidence and policy queries.
* src/game/npcProgression.ts adds atomic resolution, compact memory, validation and detached opening projection.
* src/game/quests.ts, hunter.ts and effects.ts under src/game share balance handling and retain the outgoing Merchant shelf summary.
* src/dev/NpcProgressionLab.tsx, src/dev/RelationshipReview.tsx and src/dev/relationshipFixtures.ts expose only sandbox scenarios.
* src/game/relationships.test.ts, src/cloud/cloudSync.test.ts and tests/relationships.spec.ts cover engine, transfer and browser behavior.
* docs/npc-battles/phase-5b7c4a contains README.md, audit.md, proposals.md and verification.md.

This lists work for this phase only. Files from prior local phases remain in place.
