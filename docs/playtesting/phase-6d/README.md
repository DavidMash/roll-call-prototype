# Phase 6D · The Inferno and Flames

Local development on dev, revision 22. No changed gameplay predicates, prices, scoring, rewards, random draws, save schema or production activation.

## What changed

- **N07a–c**. Final Camp now says VISIT CAMPFIRE. Discovery uses narration and firelight. The first personal line precedes the eyes and name. Subsequent visits use one line. Help waits for a Deal before explaining Deals. An unused fire’s meter and contextual tips no longer name the speaker.
- **N08a–c**. Choose a Flame keeps the existing offers, rarity, details, skip and explicit replacement confirmation. The shared rule explains inactive Embers once. Each card compares trigger and full strength without eyes or a greeting. See the [complete 47-Flame comparison](flames.md).
- **N09a–b and N19a**. Camp and the new gift mount the same FlameInvestment and InvestmentCard. They share the current and proposed effect, Charge ceiling including other Flames, wallet before and after, progress toward 100G, +10 Temper, quick spends of 1G and up to 5G, and an exact whole-Gold slider. The quick buttons buy their labeled amount directly. The orange action commits the slider. Info keeps timing, tie and conditional details accessible. At Camp the player can repeat purchases across owned Flames. A gift allows only the new instance and one purchase or Not now. Zero Gold bypasses this step.
- The existing STOKE_FLAME transaction commits before animation. The gift retains its disabled prior board and transfer target through the Gold flight. Skip snaps to the committed state. Next Chapter waits for outstanding playback. Camp retains the activated control as its particle target. The closing receipt shows the invested total, remaining Gold and any Bonfire award. Reload reads the committed stage without spending again.

## Recognition

VisitEntrance in ChapterInferno reuses EncounterIntro. Standard timing is 250 ms fade, 2 s line, 1.25 s reveal and 250 ms exit. Two-beat narration holds the second line for 2.25 s. Skip uses the shared keyboard and pointer guard. Reduced motion keeps reading time. Instant advances automatically. The development fast preview uses the shared 0.42 timing factor.

infernoStory reads the existing evaluateEngulfmentOffering with owned instance IDs, the Guardian evidence cutoff and canonical clears in this Kingdom. It compares surviving human awards with their recalculated scores without the applicable effects, including spent Charge. It weights within each Round and combines Round factors geometrically. Abandoned timelines, failed attempts, forfeited Score and nonqualifying battles do not count.

**The first evaluated factor above neutral ×1 at the meter’s 12-place precision earns recognition.** Ownership, theoretical strength, Gold invested and Charge generated alone prove nothing. A trigger that adds no realized Score after rounding does not qualify. Requiring ×15 and three clears would conflate the reveal with the Deal. Those gates remain on Deals. Even a small genuine improvement can earn recognition. This is the design choice to review in playtesting.

ADVANCE_INFERNO_VISIT records the evaluated power. Canonical evaluated history survives subsequent weaker visits. Prior displayed power and completed Deals also support compatible saves. No new flag, clock, RNG stream or replay command. A still-uncommitted entrance can restart after interruption. A completed one resumes at its next decision. An old incomplete history without any surviving evidence cannot establish past recognition.

The existing meter, checkpoints, eyes after recognition, Die contribution, multiplier and reward claim flow remain. A qualifying first evaluation goes directly from the reveal through the meter to the Deal. Acceptance lists the irreversible cost and keeps the multiplier and rewards. Declining keeps the assets and goes to the gift. Chapter visits can qualify again next Chapter. The older per-Round path retains its three-Round frozen cooldown. Neither path adds a spoken acceptance or farewell.

## Complete Chapter encounter copy

The deterministic choice hashes seed, campfire and Chapter. Existing contextual greeting keys take precedence on recognized returns. Older greeting keys remain valid for save validation.

|Moment|Narration or dialogue|
|---|---|
|Discovery|Your campfire suddenly flares up. / You peer into the lapping flames. Something is offering you power.|
|Temptation|The flames rise again. / Something stirs beneath the embers. / The fire burns a little brighter tonight. / The embers pulse with unfamiliar warmth.|
|First recognition|So. You know how to use them.|
|Increased power|Now we’re getting somewhere. / You have my attention. / Again.|
|Neutral after recognition|You could do more. / What are you holding back?|
|Other return|Show me what you’ve done.|
|Repeated declines|Still determined to do things your way?|
|One Heart|One Heart left. What will you risk?|
|Collector|What would he give for one of my Flames?|
|Hexer|That persistent little creature.|
|Delivery|And what have you brought me?|
|Kept Cargo|You kept the cargo. What else will you keep?|
|Hunt|You’ve acquired a taste for the hunt.|
|Time Machine exception, anonymous preface at the natural visit|Messing with time can be a powerful thing... / Let's see how powerful those flames of yours are.|

## Actual playtest and controlled continuations

[Free Play seed](http://127.0.0.1:5174/?seed=roll-1ulvv9w-1gxjgop). The private revision 21 replay also requires the original choices. A118–121 reproduced discovery, Minigun / Box Set / Full of Grace, and 5G from 15G for Box Set (×1.55 on the payoff). The Chapter 2 evaluation was ×1. The second selection included Epinephrine and Third Rail. A294 invested 45G from 95G, giving ×1.1125 Charge per Rolled 3. By the terminal Bust at Round 17 the eligible clears showed actual power above ×1. **The recording never reached recognition.** The next opportunity would have been the Chapter 3 ending if qualifying evidence survived. The examples below are controlled fixtures, without extrapolating an actual victory.

## Local review

- [Discovery and first selection](http://127.0.0.1:5174/inferno-lab?scene=first) · choose a Flame and press End on the slider for a Bonfire. [Accelerated](http://127.0.0.1:5174/inferno-lab?scene=first&fast)
- [No utilization](http://127.0.0.1:5174/inferno-lab?scene=unused) · [first recognition at ×2 without a Deal](http://127.0.0.1:5174/inferno-lab?scene=weak) · [recognized return](http://127.0.0.1:5174/inferno-lab?scene=return)
- [First recognition plus Deal](http://127.0.0.1:5174/inferno-lab?scene=tier1) · choose NOT YET or TAKE THE DEAL. [Requested Die and rewards](http://127.0.0.1:5174/inferno-lab?scene=die) · [strong evaluation](http://127.0.0.1:5174/inferno-lab?scene=tier6) · [legacy frozen cooldown](http://127.0.0.1:5174/inferno-lab?scene=cooldown)
- [Time Machine](http://127.0.0.1:5174/inferno-lab?scene=travel) · Use Time Machine then Review Chapter ending.
- [Developed choices](http://127.0.0.1:5174/inferno-lab?scene=developed) · [full slots](http://127.0.0.1:5174/inferno-lab?scene=full) · [empty wallet](http://127.0.0.1:5174/inferno-lab?scene=noGold)
- [New Third Rail](http://127.0.0.1:5174/inferno-lab?scene=rail) and [Camp Third Rail](http://127.0.0.1:5174/inferno-lab?scene=campRail) · select 45G in each. [Quicken I and Flurry](http://127.0.0.1:5174/inferno-lab?powers=0) · [Quicken V](http://127.0.0.1:5174/inferno-lab?powers=4)


## Review evidence

Optional local files under the ignored artifacts/phase-6d directory. Baseline and updated screens use the same archived choice. Standard recordings use the game’s normal controls. The Deal recording continues the meter manually and skips the following NPC after the Deal.

|Journey|Evidence|
|---|---|
|390 × 844, original|[Selection](../../../artifacts/phase-6d/dBase/phase6d-recorded-Box-Set/selection.png) · [investment](../../../artifacts/phase-6d/dBase/phase6d-recorded-Box-Set/investment.png)|
|390 × 844, discovery through Box Set|[Selection](../../../artifacts/phase-6d/dShow/phase6d-recorded-Box-Set/selection.png) · [investment](../../../artifacts/phase-6d/dShow/phase6d-recorded-Box-Set/investment.png) · [video](../../../artifacts/phase-6d/dShow/phase6d-recorded-Box-Set/video.webm)|
|375 × 667, recognition and restore|[Reveal](../../../artifacts/phase-6d/dShow/phase6d-campfire-weak/reveal.png) · [video](../../../artifacts/phase-6d/dShow/phase6d-campfire-weak/video.webm)|
|1280 × 960, Deal to rewards and Chapter 3|[Offer](../../../artifacts/phase-6d/dShow/chapterInferno-Deal-record-763cc-a-Deal-with-a-requested-Die/deal.png) · [video](../../../artifacts/phase-6d/dShow/chapterInferno-Deal-record-763cc-a-Deal-with-a-requested-Die/video.webm)|
|320 × 568, matched Third Rail|[Camp](../../../artifacts/phase-6d/dShow/phase6d-same-Third-Rail-card-in-both-contexts/campRail.png) · [gift](../../../artifacts/phase-6d/dShow/phase6d-same-Third-Rail-card-in-both-contexts/rail.png) · [video](../../../artifacts/phase-6d/dShow/phase6d-same-Third-Rail-card-in-both-contexts/video.webm)|
|768 × 1024, Bonfire|[100G and Temper](../../../artifacts/phase-6d/dShow/phase6d-lab-Bonfire-pays-T-9cddc-inishes-before-continuation/video.webm)|

Short phones scroll within the game to reach lower actions. The 320px comparison checks identical card text, effect and wallet. The 430 × 932 case checks a seven-digit wallet. Keyboard End, tap, inspection, reload, reduced motion, accelerated entrance, Instant and double-input cases supplement Standard video. Physical devices and screen-reader speech still need hands-on review.

## Reproduction

Use PowerShell at the repository root with the review server stopped during browser automation. Choose fresh monitor labels. The archived tests skip when the private file is absent. Setting FLAME_COPY_REVIEW=1 exports the card comparison to the existing ignored artifacts/phase-6d directory.

```powershell
$mon='docs/audits/memory-performance/monitor.py'
python $mon reviewBuild cmd /d /c npm run build
python $mon reviewUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/flame src/game/battleFlames src/game/chargeFamily src/game/handFamilyFlames src/game/inferno src/game/engulfment src/game/chapter src/game/encounterDialogue src/components/ShopPresentation.test.tsx src/cloud/cloudSync.test.ts src/game/runHistoryV2 src/tips server/dailyRunVerifier.test.ts
python $mon reviewBrowser node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6d/reviewBrowser tests/phase6d.spec.ts tests/phase6b.spec.ts tests/phase6c.spec.ts tests/chapterInferno.spec.ts tests/infernoPowers.spec.ts tests/chapterRewind.spec.ts tests/currencyTransfers.spec.ts tests/flames.spec.ts -g "phase6d|Flame investment holds|Third Rail|Inferno transaction|Inspect and accept|Inferno preface|1G keyboard|Flame reward fills|Fire Keeping renders|right-hand Stoke|Stoke affordability|either 1G|Chapter-end Flame Gift|single line, skip protection|Standard King followed|Inferno Quicken|full fire|reduced motion reconciles a Stoke" --timeout=15000
$env:NODE_OPTIONS='--max-old-space-size=1408';python $mon reviewCloud node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 --trace off --output artifacts/phase-6d/reviewCloud -g "older devices silently resume|plays, resumes, finishes, ranks"
python $mon reviewSize python scripts/repo-size.py
git diff --cached --check
```

## Verification and limitations

- TypeScript and production client and server builds passed. Vite still warns about bundle size. No release or configuration change.
- 465/465 focused tests across 33 files passed with one Vitest worker. The catalog test covered zero and all 100 whole-Gold totals for every Flame. Matching transactions with and without story selection produced the same state. Replay through all 475 archived actions measured **×1.203043** on the available Chapter 3 clears. This is a retrospective calculation, not a completed evaluation.
- 45 distinct browser cases passed across overlapping single-worker batches. The final media batch passed 33/35 initially. The two cases passed together on rerun after aligning the Charge wording and counting the persisted STOKE_FLAME journal entry instead of the compacted per-Round array. The last-wallet test also verifies the total investment, zero Gold and exact saved instance. The 8-case copy batch passed, as did a 13-case batch including fresh legacy Chapter 1 into a restored Hunter Quest. Earlier checks caught a missing previous evaluation in the return fixture, a synthetic clone missing ledger evidence and a skip click colliding with the double-tap guard. The guard remains enabled.
- Both isolated Worker tests passed, covering Free Play and Daily device recovery, server submission, rank, ownership and cutoff. No live account access. Full application and Worker suites deferred to the next integration milestone. Recognition restoration was exercised through local persistence and replay. The cross-device checks cover the underlying save transport, without a dedicated remote recognition journey.
- Peak monitored workload private memory 1,876 MiB (local Worker), minimum free RAM 9,664 MiB, peak system commit 40,350 of 81,904 MiB, maximum sampled high TCP ports 477. TIME_WAIT increased from 32 to 105. No workload crossed a safeguard. Separate pre-existing Vite PID 8396 on port 4000 measured 4,268 → 4,443 MiB outside the monitored workloads and was left alone. Phase 6C’s local review server was replaced. Phase 6D’s watch-free guest Vite on 127.0.0.1:5174, PID 11208, started Dec 23 at 12:09:46 local time and returned HTTP 200. At the closing snapshot it held 292 MiB and 1,699 handles.
- Staged whitespace and artifact checks passed. Repository inventory found no new large or duplicate binaries. All 13 media links resolve locally. No review media, private archive, logs or builds staged.

Additional focused commands for the copy, persistence and historical flow checks follow.

```powershell
python $mon reviewText node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6d/reviewText tests/inferno.spec.ts tests/newPlayerExperience.spec.ts tests/flames.spec.ts tests/rewardFlowUpdate.spec.ts tests/phase6d.spec.ts -g "Inferno keeps the Flame message|Inferno tip pauses|Flame selection explains Charge|Third Rail investment, rolled|Flame reward fills|Flame selection claims|large wallet|same Third Rail card" --timeout=20000
python $mon reviewFlow node node_modules/@playwright/test/cli.js test --workers=1 --trace off --output artifacts/phase-6d/reviewFlow tests/phase6b.spec.ts tests/phase6d.spec.ts tests/inferno.spec.ts tests/chapterInferno.spec.ts tests/chapterContinuation.spec.ts -g "Inferno transaction|lab Bonfire|Inspect and accept|frozen Inferno Deal|rejected Inferno meter|fresh Chapter one|narrow mobile layout|campfire weak|recorded Box Set|Flame investment holds" --timeout=18000
```
