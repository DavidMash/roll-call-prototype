# Phase 5B.8 · Time Machine

Revision 18 changes the outcome of an existing journal command. New Free Play and Daily runs use the appended `chapter-rewind-v18` ruleset. Revisions 1–17 retain their original relocation, offers, build, relationship and Inferno semantics. Older saves have no reliable pre-decision snapshot, so they stay on their recorded ruleset. No storage schema bump or retroactive reconstruction.

## Boundary and ownership

After run start or settlement of the previous Chapter (including the Inferno), the resolver applies elapsed NPC growth and freezes the kingdom plan. Before the opening route, presentation or Quest draw, it captures one portable payload. Re-entry uses the same opening path. The Chapter check and elapsed-Chapter calculation prevent a second growth award. Chapter 1 still has no opening Quest.

| Owner | On use |
|---|---|
| Board and inventory | Restore opening Lives, Gold, Temper, roster, storage, Die IDs, effects, valuation, Training, unlocks, Items, Flames, investments, powers including Quicken and Flurry, cooldowns, Chapter lifecycle and map. Regenerate the first Round checkpoint when its roll occurs. Clear the discarded Bad Dream checkpoint. |
| Generation | Restore RNG state, round ordinals, offer IDs and repetition history. Seeded opportunities and decisions can recur. Choosing differently can change later outcomes. |
| NPCs and Quests | Restore growth, memory, Favor, exclusions, opportunities, education and voluntary usage. Truncate contracts to the immutable prior prefix. Reselect through the same registry. Current-Chapter Cargo, specimen decisions, PREY, Pelts, rewards, graduation and teaching commitments disappear. |
| Encounters | Restore opening routing and prior receipts only. Remove later obligations, retries, solo flags, continuations and team snapshots. A new attempt identity rejects old battle and planning results. The opportunity and roll seed stay stable. Existing gates still prohibit activation during battle or suspended settlement. |
| Audit | Restore compact gameplay statistics. Keep the append-only ledger, action, event and playback sequences. The Chapter restore range supersedes nested retention exceptions. Archived actions remain inspectable. Only canonical evidence contributes to current evaluation. |

The checkpoint excludes itself, prior Round checkpoints and complete ledger copies. Tagged portable JSON preserves exact integers even inside the legacy local JSON envelope. Quest and reward commands include the rewind number after travel. The UI rejects callbacks bound to a superseded state. The existing presentation queue replacement, event IDs and battle ownership checks still apply. No Worker can legally be awaiting a battle action at Camp activation.

## Consumption and acknowledgment

The same Legendary, Camp-only Item is consumed by the existing command. Remove its stable instance ID from the saved opening slots and carry forward the Item ID high-water mark. Moving the machine does not change the debit. A later acquisition disappears with its timeline, including when it replaced another Item. Other opening Items return. Earlier travel debits survive further rewinds. Replaying an acquisition opportunity may produce a new machine with a fresh ID. Invalid checkpoint resolution rolls back the whole command.

A positive rewind count adds the two authored lines to the next natural Chapter-ending introduction, once per visit regardless of travel count. The normal Skip and Continue controls apply. Reload inside the greeting restarts its local dialogue as for other greetings. The next Chapter replaces the count. No extra encounter, RNG draw or evaluation adjustment.

## Local review

- [Camp and Inferno](http://localhost:4000/inferno-lab?scene=travel) · Use Time Machine, then Review Chapter ending. The lab fast-forwards the Trial to its normal evaluation gate.
- [Unlearn Pair](http://localhost:4000/inferno-lab?scene=unlearn) · Travel from the last Camp and revisit the same teaching offer.
- [Undo graduation](http://localhost:4000/inferno-lab?scene=graduate) · Earlier lessons persist. The final lesson becomes available again.

The lab supplies the Item and accelerated setup. The mobile browser journey also uses the ordinary inventory, saves and reloads through the app. No production registration changed.

## Guardian integration

Register the Guardian through the existing Chapter plan and encounter route after capture. Use the stable opportunity for equipment and assistance rolls and the attempt ID for commands. Enable the approved competitive reward and teaching registries consistently at trusted run creation and Daily replay. Verify final Camp rewind after allied victory, defeat, solo retry and Escape Rope against the actual Guardian before enabling those paths.

## Verification

- Production typecheck, Vite client and server passed. Vite emitted its large chunk warning.
- 619 tests in 30 files passed. Coverage includes transferred local and portable saves, simulated account sync and injected local Daily replay. No live services used. Real Pelt delivery, two teaching journeys and an interception exercise the settlement boundaries. The intervention test resets an injected usage record and compares seeded eligibility. Existing allied scheduling and recovery tests run separately.
- 17 distinct browser tests passed. Three Chapter rewinds, four historical time-travel Dice checks and ten Treasury checks. The first seven passed again on the final build sources. Comprehensive Playwright and Worker suites deferred to integration.
- Ten ordinary comparison digests matched the Phase 5B.7D baseline. Five raw digests differed only by the recorded rulesRevision. For comparison only, replace the serialized revision 18 field with 17 in the projection just before hashing. No gameplay data was normalized.
- The monitor stopped one early group at the 8 GiB free memory guard (lowest sample 7,971 MiB). After headroom recovered, sequential checks peaked at 1,861 MiB private across a workload tree, 408 MiB for a renderer. Minimum commit headroom 41,357 MiB. Peak sampled local TCP ports 273. Existing review Vite PID 8396 grew from 3,368 to 3,474 MiB private, listening only at both endpoints. Two samples cannot establish sustained growth. No test server left running.
- Whitespace and repository size inventory passed. No new tracked binaries. Optional local clips show [mobile Camp and reload](../../../artifacts/phase-5b8/clips/chapterRewind-Camp-Item-re-98c29-pter-one-once-across-reload/video.webm), [Pair reset](../../../artifacts/phase-5b8/clips/chapterRewind-lesson-is-offered-again/video.webm) and [Inferno acknowledgment](../../../artifacts/phase-5b8/clips/chapterRewind-Inferno-pref-c3f0c-to-the-natural-introduction/video.webm).

Run individually in PowerShell with adequate headroom. The comparison generator embeds its seeds. Review fixtures use chapter-rewind, teaching-7 and teaching-1.

```powershell
$mon='docs/audits/memory-performance/monitor.py'
$a='artifacts/phase-5b8'
python $mon rewbuild cmd.exe /d /c npm run build
$tests="kingdoms treasuries chapterInferno chapterHexer merchant contraband itemRewards itemSelling itemOfferConversions runRepository chapterRewind caravan collector hunter quests cargo encounterRoutes npcProgression relationships battlePersistence intervention teamSchedule teaching infernoPowers persistence useGamePersistence engulfment runHistoryV2Pass3".Split(" ")|%{"src/game/$_.test.ts"}
python $mon rewfinal node node_modules/vitest/vitest.mjs run --maxWorkers=1 $tests src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts
$env:RECORD_REWIND='1'
python $mon rewclips node node_modules/@playwright/test/cli.js test tests/chapterRewind.spec.ts tests/timeTravelDice.spec.ts --workers 1 --trace off --output "$a/clips"
python $mon rewhist node node_modules/@playwright/test/cli.js test tests/treasuries.spec.ts --workers 1 --trace off --output "$a/hist"
python $mon rewordinarypack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b2/compare.ts --bundle --platform=node --outfile="$a/ordinary.cjs"
python $mon rewordinary node "$a/ordinary.cjs"
python $mon rewsize python scripts/repo-size.py
git diff --check
```

## Changed files

Historical scenarios that assert retained builds and receipts explicitly select revision 17. Their assertions are unchanged.

- `src/` · `useGame.ts`
- `src/cloud/` · `cloudSync.test.ts`
- `src/components/` · `ChapterInferno.tsx`
- `src/dev/` · `campaign.ts`
- `src/dev/characters/` · `caravanStart.ts`, `collectorStart.ts`, `hexerChapterFixtures.ts`, `hunterFixtures.ts`, `itemSaleFixtures.ts`
- `src/dev/inferno/` · `InfernoLab.tsx`, `fixture.ts`, `rewind.ts`
- `src/dev/merchant/` · `liveFixture.ts`
- `src/game/` · `chapterRewind.test.ts`, `chapterRewind.ts`, `contraband.test.ts`, `effects.ts`, `encounterRoutes.test.ts`, `engine.ts`, `engulfment.ts`, `infernoDialogue.ts`, `itemRewards.test.ts`, `itemRewards.ts`, `items.ts`, `merchant.test.ts`, `quests.ts`, `relationships.ts`, `rulesRevision.ts`, `runBattle.ts`, `runHistoryV2.ts`, `runHistoryV2Renderer.ts`, `runHistoryV2Timeline.ts`, `runRepository.test.ts`, `types.ts`
- `tests/` · `chapterRewind.spec.ts`, `timeTravelDice.spec.ts`
