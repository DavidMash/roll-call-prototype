# Roll Call · The Inferno across a campaign

Phase 7D.4C.2 · December 28, 2026 · local dev · base e4fcc66

## Executive review

A new game opens with the same ROLL CALL lettering as the landing screen. Orange sparks rise, the ivory title appears, then INFERNO lights from within. The first Kingdom has a name and a route but the numbered Chapter structure waits until the player has conquered it. At the second Kingdom, Chapter 2 appears before the first Inferno discovery.

The permanent change is visible in the fire. The count of successful Engulfments determines its color. The existing utilization model independently determines how much of a Kingdom burns. A White flame can be quiet or severe. The sixth Deal returns the color to Orange without resetting power.

**Recommendation.** Keep Logo B, the 3.5 second opening, the two-second Chapter reveal and internal transformation C. The strongest comparison is the same White and Purple castle at identical destruction. The ivory pennant reads against both thanks to its edge and the existing separation from the brightest particles. At phone scale the home sparks are small. Keeping them subordinate to the title leaves the primary actions easy to find.

Open the [fresh campaign](http://127.0.0.1:5174/camp-review?identity=new&seed=clock-22&reset&speed=sequenced), [first victory](http://127.0.0.1:5174/camp-review?identity=lastMove&pilot&reset&speed=sequenced), [Green Deal](http://127.0.0.1:5174/camp-review?identity=meter&level=3&reset&speed=sequenced) or [White castle](http://127.0.0.1:5174/camp-review?identity=win&level=4&pilot&reset&speed=sequenced). The [original comparison inspector](http://127.0.0.1:5174/identity-lab) remains separate.

## Presentation ownership

Development gameplay stays at 30. The optimized client, production rules and Daily default stay at 23. No game engine, commands, save format, payout, progression, artwork files, server code or replay inputs changed. The app reads the surviving level directly. No client preference stores a color. The role table in src/components/infernoPalette.ts is shared with the original studies. Decimal integer counts resolve modulo six, with Orange for invalid input. Color does not use Gold, multiplier, requested assets, lifetime records, intensity or a count of historical offers.

| Level modulo six | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Identity | Orange | Red | Blue | Green | White | Purple |

| Surface | Included | Deliberately independent |
|---|---|---|
| CampArrival, including discoveries and visitors | Existing hearth paint, sparks, smoke and local light, held to the current heat | F2 at 115%, balanced foreground, intact geography, sky, watcher shapes and crimson eyes |
| RunMapTransition and travel | Fire, ash, embers, halos and reflected edges on the existing map | Propagation B, path, triggers, Kingdom colors, landmarks and destinations |
| KingdomConquest and Celebration | The same palette on the completed scene | Variant C, pennant, King, results, rewards and acknowledgment |
| InfernoMeterScreen and EncounterEyes | Power-dependent fill, highlights, sparks and atmosphere. Tier flare pixels map by luminance through the selected palette. Orange uses the original tier asset | Lids, pupils, gaze, dormant track, checkpoint meanings, odds, countdown and numerical power |
| ChapterInferno and InfernoEvaluationScreen | Anonymous fire icon, Deal background hearth, committed transformation and multiplier light | Story accents, closing investment icon, semantic buttons, individual Flames, rarity, Firewood, Gold, Temper and warning colors |
| LandingScreen and OpeningMark | Living letters, small sparks and restrained ignition | ROLL CALL, account affordances, navigation, records and mode cards |

Camp and Deal use the existing bounded canvas fire. SVG adapters target specific authored paint attributes under a palette root. A replacement of the underlying literal SVG inks should include a new map and pennant comparison. Orange leaves the original map inks and heat-dependent hearth colors in place. The other palettes have distinct ramps, including cool graphite shadows under White. The tier effect has its own SVG transfer filter and retains the existing animated alpha mask. It does not recolor the whole character.

## Acceptance and restoration

The existing ENGULF_NOW command owns the payment, consumed assets, resulting level and multiplier. Only a live INFERNO_EVALUATED with a successful result and matching after-level supplies the before-level. DealLight latches it on the successful mount because the event queue can clear while the fire is still changing. The accepted and offered views have distinct keys. The normal Continue still advances the existing result. Skip only settles light and consumes trailing input. A restored result without the event paints the final state immediately.

The Standard blend is 2,000 ms, Accelerated 840 ms. The hottest part starts at 2% of the interval, core at 16%, body at 40%, rim at 53%, and the most distant light by 60%. Each channel mixes in linearized light. Reduced motion uses one stationary pose and a simultaneous blend. Instant paints the settled state. The frame loop pauses while hidden and drops its callback and listener on unmount. A refusal, cooldown, offer preview or restored completion cannot authorize another change. Time Machine reads the restored level, including when a newer Deal no longer belongs to that timeline.

## Which campaign owns the landing screen?

| Situation | Result |
|---|---|
| Ready guest or explicit local review with a playable normal slot | Current normal level |
| Authenticated owner | Wait for the matching resolved account and acknowledged normal run. Render that resumable level |
| Loading, failed session lookup, sign-in, mismatched account, unresolved conflict, unreadable or unavailable slot | Orange until ownership resolves. No save operation for decoration |
| Sign-out or replacement | Disqualify the previous authenticated run. A genuine replacement begins Orange |
| Offline | Retain identity only with resolved ownership and a matching acknowledged snapshot. A failed lookup falls back to Orange |
| Daily or Scenario in progress | Neither supplies a title color. The normal slot remains the source |
| No run, terminal, error or abandoned run | Orange |
| Reload, cloud restore or historical continuation | Derive from the winning resumable state, with zero as the missing-level fallback |

The mark pauses CSS activity while hidden or motion-reduced. It never requests sync or blocks entry. Unknown ownership can briefly show Orange before an asynchronous restore. No live account was used.

## Opening and Chapter inventory

The fresh entry flag and existing CHAPTER_STARTED presentation own the title. Fresh Free Play and compatible full Daily starts use it. The verified Daily start still owns timing. A restored run does not acquire a new initial roll or a pending title. Scenarios retain authored entry. Pre-23 historical playback retains its legacy splash. Newer ordinary games use the shared Prologue. Its existing completion guard releases the next presentation once. Skip targets the decorative layer. Standard holds the title for 3,500 ms before travel, Accelerated halves that, Instant proceeds immediately. Reduced motion removes the rising field. The brief home underlay is inert. No new command acknowledges a title.

First-Round HUD, resume card, travel heading, results, bust, shop and encounter headings suppress the redundant first Chapter identifier. Round, Goal, restrictions and Kingdom information remain. Illustrated Camp, Trainer, Dealer and Treasury retain their functional text. The first conquest keeps its Kingdom, reaction, ivory flag and explicit Continue but omits the Chapter completion line. History, achievements, record metadata, functional descriptions and authored Scenario labels remain independent. The second reveal uses the canonical name under warm ivory type, then the existing gift visit. Later modern Chapters reuse the two-second heading and opening Camp with their existing decisions and departures. No flavor line, added acknowledgment or change to Quest timing.

## Replay guide

Use the links in a fresh local browser context. Choose Continue Free Play unless starting a new game. Each identity link resets only the named review database. The URL drops reset on load so refresh exercises persistence. Remove pilot to play the Guardian yourself. With pilot, legal human moves are selected automatically by the existing development driver. The application owns their command processing. Speed accepts sequenced, accelerated or instant. Use the browser motion preference independently.

| Journey | Entry and actions |
|---|---|
| Opening and Skip | [Start](http://127.0.0.1:5174/camp-review?identity=new&reset&seed=clock-22&speed=sequenced). Choose Free Play, watch or skip, and reload to test continuation |
| First Round, Trainer and Dealer | [Round](http://127.0.0.1:5174/camp-review?identity=fresh&reset), [Continue from results](http://127.0.0.1:5174/camp-review?identity=receipt&reset), [Dealer](http://127.0.0.1:5174/camp-review?identity=dealer&reset) |
| First Guardian to Chapter 2 | [Final accepted move](http://127.0.0.1:5174/camp-review?identity=lastMove&pilot&reset). Continue through the pennant, next Chapter and discovery |
| First Flame | [Selection](http://127.0.0.1:5174/camp-review?identity=gift&reset), [investment](http://127.0.0.1:5174/camp-review?identity=invest&reset). Select the first offer and stoke twice |
| Later reveal and departure | [Chapter 3](http://127.0.0.1:5174/camp-review?identity=third&reset), [prepared Camp](http://127.0.0.1:5174/camp-review?identity=later&reset) |
| Other progression | [Smith](http://127.0.0.1:5174/camp-review?road&stop=smith&reset), [roadside assignment](http://127.0.0.1:5174/camp-review?pockets&until=onroad&reset), [Merchant](http://127.0.0.1:5174/camp-review?pockets&until=merchant&reset), [Item reward](http://127.0.0.1:5174/camp-review?pockets&until=reward&reset) |
| Rewind | [White timeline](http://127.0.0.1:5174/camp-review?identity=machine&level=4&reset&speed=instant). Use Time Machine from inventory. Refresh to see the restored Orange home |
| Fallback | [Terminal](http://127.0.0.1:5174/camp-review?identity=terminal&level=5&reset), [later level 11](http://127.0.0.1:5174/camp-review?identity=camp&level=11&reset). On the latter choose New Free Play and confirm for a fresh Orange title |

Continue at the meter before the five-second auto advance or let it proceed. Take the Deal or choose Not Yet. Reload during acceptance to see the committed color. In Camp choose Return to main menu to check the same color, then continue or replace it. Use the departure action on the road fixtures.

| Level | Deal | Home and Camp | Severe travel | Conquest |
|---|---|---|---|---|
| 0 | [Orange → Red](http://127.0.0.1:5174/camp-review?identity=meter&level=0&reset) | [Orange](http://127.0.0.1:5174/camp-review?identity=camp&level=0&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=0&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=0&pilot&reset) |
| 1 | [Red → Blue](http://127.0.0.1:5174/camp-review?identity=meter&level=1&reset) | [Red](http://127.0.0.1:5174/camp-review?identity=camp&level=1&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=1&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=1&pilot&reset) |
| 2 | [Blue → Green](http://127.0.0.1:5174/camp-review?identity=meter&level=2&reset) | [Blue](http://127.0.0.1:5174/camp-review?identity=camp&level=2&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=2&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=2&pilot&reset) |
| 3 | [Green → White](http://127.0.0.1:5174/camp-review?identity=meter&level=3&reset) | [Green](http://127.0.0.1:5174/camp-review?identity=camp&level=3&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=3&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=3&pilot&reset) |
| 4 | [White → Purple](http://127.0.0.1:5174/camp-review?identity=meter&level=4&reset) | [White](http://127.0.0.1:5174/camp-review?identity=camp&level=4&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=4&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=4&pilot&reset) |
| 5 | [Purple → Orange](http://127.0.0.1:5174/camp-review?identity=meter&level=5&reset) | [Purple](http://127.0.0.1:5174/camp-review?identity=camp&level=5&reset) | [Depart](http://127.0.0.1:5174/camp-review?identity=road&level=5&reset) | [Win](http://127.0.0.1:5174/camp-review?identity=win&level=5&pilot&reset) |

The local Worker test for independent normal and Daily histories uses disposable authenticated contexts on port 8787. An ordinary guest review link cannot issue a ranked Daily. For isolation use the Worker suite below. No production URL, credentials or live submission are needed.

## Campaign evidence

clock-22 at revision 30 supplies the balanced receipt, Dealer, Guardian and first gift checkpoints. castle-44 uses the right-hand policy for the later reveal and Camp. These are independent starts from accepted journals. The earlier Smith and Item checkpoints use the existing road and pockets registrations. The review recordings are continuous within each file. A cut between files does not imply continuity of a single save. The inspector, comparison grids and recordings have no authority over gameplay.

The five-campaign search used revision 30, right-hand policy, purchases enabled, the existing bounded journey to leg 19 and no scoring overrides. The policy prefers legal high scores in later Rounds and supplies a controlled decision time. It is not a human win-rate estimate.

| Seed | Cleared Rounds | Last phase | Successful Engulfments |
|---|---:|---|---:|
| clock-22 |15|Lost|0|
| castle-44 |13|Lost|0|
| castle-87 |18|Shop|0|
| dispatch-147 |14|Lost|0|
| roll-1ulvv9w-1gxjgop |12|Lost|0|

None of the eleven evaluation records reported a qualifying tier. The Deal controls instead use the existing tier-six evidence fixture and a specified prior level. Reward consumption, rejection, live multiplier, reload and pending decisions run through the ordinary engine. The tier-six factor need not equal the factor used to initialize a prior level. The six comparison columns are independent fixtures, not a claim that six consecutive Deals occurred naturally. Camp plates use an early seeded clearing with four watchers and injected prior progress. The controlled late Guardian and road use the existing high Training and severe evidence setup. The terminal and Time Machine cases likewise isolate ownership using controlled state.

## Capture and verification procedure

Use the repository dependencies and a single server on 127.0.0.1:5174. Use Vite createServer with watch null, hmr false, strictPort true and the same VITE_LOCAL_GUEST_PLAY define as tests/setup.ts. Restart after changing application code. The local review host writes its start epoch to server.json in the ignored evidence folder. Keep the server under separate supervision. The verified launch used artifacts/phase-7d4c2/watch.py and serve.mjs. The watchdog checks safety and private bytes every five seconds, exits at 1,500 MiB or the standard system limits, and accepts a stop file in that directory.

Run the following from the checkout with one workload at a time. Set ART only for evidence. The three media directories are raw, recordings and screenshots under artifacts/phase-7d4c2. The serial test writes the manifest and performance rows incrementally. Use fresh directories on a new capture pass. The catalog generator also needs the six historical PNGs identified in its archive table. The ZIP contains those references. They are explicitly dated historical sources, never current verification.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
$env:ART = '1'
$env:IDENTITY_SEARCH = '1'
python $m identity-types node node_modules/typescript/bin/tsc --noEmit
python $m identity-client node node_modules/vite/bin/vite.js build
python $m identity-server node scripts/build-server.mjs
python $m identity-commands node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/dev/identity --silent=false --reporter=verbose
python $m identity-film node node_modules/@playwright/test/cli.js test phase7d4c2.spec --config docs/playtesting/phase-7d3e3c/external.ts --workers=1 --trace off
python $m identity-owner node node_modules/@playwright/test/cli.js test cloudSave.spec -g "transformed Free Play" --config docs/playtesting/phase-7d3e3c/external.ts --workers=1
python $m identity-protection node docs/playtesting/phase-7b2/daily.cjs
python $m identity-worker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g "older devices silently resume|Daily sync preserves local|plays, resumes, finishes, ranks|account avatars"
python $m identity-review python -X utf8 docs/inferno/phase-7d4c2/review.py
```

The test driver records the isolated initial URL. Follow the steps above to advance it. Playback, orientation, the browser motion preference and elapsed time are specified in tests/phase7d4c2.spec.ts. No recorded videos, browser databases or raw checkpoints belong in Git.

## Diagnostic findings

- **Event lifetime.** The playback queue can finish before a two-second transformation. The before-level is captured once on the successful result. Reading a cleared event queue on every render could settle it too early. Reload intentionally does not create another live event.
- **Short displays.** The long Chapter heading reached 424 CSS pixels on a 375-pixel-high screen. The meter extended below short phone viewports. A second inspection at 2× density and 18 px root text found that a visible bounding box could still intersect the fixed Continue bar. The compact meter now uses side-by-side content on short landscape screens. The 667 × 375 capture includes an active Tip.
- **Flare isolation.** The transparent tier illustrations were still orange above a transformed meter. An SVG color transfer applies to the tier layer alone. White now retains layered light and shade. The eye artwork and the Orange source files are unchanged.
- **Historical presentation.** The new title initially intercepted older splash playback as well. The pre-23 branch retains the original splash and map heading. No historical commands have been reinterpreted.
- **Testing.** The first meter probe searched inside the meter for the fixed action-bar control. The first later-Chapter capture entered an already prepared Camp. The corrected tests use the portal and the unadvanced second victory. A rapid Skip locator also found inert departing home controls. It now targets the direct Skip child. The first continuous Trainer driver clicked during the release guard. It now waits for deliberate acknowledgment. A landscape trace archive failed to close, so the recording was repeated with redundant tracing off. The initial legacy journey required the same guest define as tests/setup.ts. The Worker avatar journey retained the obsolete first-Chapter resume label. Its rerun uses the actual Round label. Late TypeScript checking also caught two browser-only absolute test imports, now resolved by the browser at runtime.

## Scope of the evidence

The browser tests use a disposable profile and local data. Isolated campaigns use the real React application, play commands, IndexedDB persistence and settlement. [Parallel slots](http://127.0.0.1:5174/tests/fixtures/identity-slots.html) prepares Blue Free Play, White Daily and Purple Scenario snapshots. This is a local slot-ownership test, without a ranked entry. A separate mocked account test verifies a transformed Merchant save uploaded on one device and restored on another, including Scenario navigation and failed session lookup. Real local Worker coverage exercises ownership, cutoff, replay and cloud conflicts using its normal fixtures. This does not certify a live Google account or the color of a ranked campaign played to a natural Deal.

Representative desktop Chrome viewports were 320 × 568, 360 × 800, 375 × 667, 390 × 844, 412 × 915, 430 × 932, 667 × 375, 844 × 390, 932 × 430, 768 × 1024, 1280 × 800 and 1920 × 1080. The rotating test samples home lettering, opening, PLAY, Chapter heading, Camp, meter, result and conquest control. These are geometry checks rather than a complete visual certification at each size. The short landscape evidence also uses reduced motion. Browser lifecycle freezing simulates suspension. A real background eviction, mobile GPU, battery use, dynamic address bar and physical touch behavior still require hardware review.

The same browser runner intercepts requests to serve local dist files for optimized testing. It never sends a production request. Synthetic prior progress is installed in an isolated browser before loading the optimized Camp. A fresh optimized visit to a development path receives the ordinary application, without a fixture. No dev code is added to the optimized bundle for testing.

## Performance and lifecycle

Chrome, one browser worker, phone CSS viewport. Intervals are milliseconds from requestAnimationFrame, including the first callback. Heap is MiB after forced CDP garbage collection. Nodes count current elements. SVG counts descendants. Animations are Web Animations API snapshots, not the number of JS callbacks. metrics.json contains the raw samples, frame counts, intervals over 50 ms, ash element counts and cumulative browser script, style and layout durations.

| Sample | Median | p95 | Max | Heap | DOM | SVG | Canvas | Listeners | Animations |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|camp|16.7|16.7|16.8|22.0|190|136|1|330|0|
|red0|16.7|16.8|16.8|23.9|103|2|0|351|19|
|shop0|16.7|16.8|16.8|26.6|432|2|0|602|0|
|red1|16.7|16.8|16.8|24.6|103|2|0|351|19|
|shop1|16.7|16.8|16.8|27.0|432|2|0|602|0|
|red2|16.7|16.8|16.8|24.8|103|2|0|351|19|
|shop2|16.7|16.8|16.8|27.4|432|2|0|602|0|
|change|16.7|16.8|16.8|24.5|134|2|1|362|1|
|damaged|16.7|33.3|133.4|25.5|617|478|0|503|112|
|win|16.7|16.7|16.8|45.0|624|543|0|338|131|
|lastMove|16.7|16.8|50|48.1|219|139|0|481|1|
|discovery|16.7|16.8|16.8|46.0|249|187|1|473|0|
|production-home|16.7|16.8|16.8|7.1|70|2|0|345|19|
|title0|16.7|16.8|133.5|7.9|57|0|0|321|18|
|arrival0|16.7|16.8|17.9|9.8|239|57|5|588|5|
|dice0|16.7|16.8|16.8|11.2|415|2|5|610|0|
|returned0|16.7|16.8|16.8|10.5|73|2|0|346|19|
|continued0|16.7|16.7|16.8|11.2|73|2|0|346|19|
|title1|16.7|16.8|16.8|11.4|57|0|0|321|18|
|arrival1|16.7|16.8|16.9|12.1|239|57|5|588|5|
|dice1|16.7|16.8|16.8|12.7|415|2|5|610|0|
|returned1|16.7|16.8|16.8|12.0|73|2|0|346|19|
|continued1|16.7|16.8|16.8|12.2|73|2|0|346|19|
|builtCamp0|16.7|16.8|16.8|8.1|167|136|1|325|0|
|builtCamp1|16.7|16.8|16.8|8.1|167|136|1|325|0|
|builtCamp2|16.7|16.8|16.8|8.1|167|136|1|325|0|

Production-home through continued1 use locally built assets. The two passes start and replace a run, traverse the first map, activate Dice, return, continue and return again. The three builtCamp samples load a controlled guest checkpoint in new documents. The earlier rows use the full development app. Red and shop alternate within one document. Damage is an active departure, win is the settled conquest, lastMove samples early animated conquest, and discovery is the first Inferno reveal.

**Cold frames matter.** The preceding 7D.4C.1 inspector measured a 276.9 ms cold Camp interval and a 133.5 ms opening maximum. One earlier development capture here hit 450.4 ms on the first Camp callback, but the final development capture did not repeat it. Three optimized Camp documents peaked at 16.8 ms with the same 8.1 MiB heap and 325 listeners. The optimized opening had three intervals over 50 ms in the first pass, peaking at 133.5 ms. The repeat peaked at 16.8 ms. The first severe development departure hit 133.4 ms. A prior optimized run also showed a 184 ms home maximum and 155 ms arrival maximum. These spikes are intermittent. Loading, recording, compilation and cold rendering are not separated by this probe. There is no evidence to assign them specifically to palette math.

The old inspector home reference had 238 elements, 347 listeners and 18 animations. It is not a matched production benchmark. The optimized home has 19 animations. Returning to it drops all five Dice canvases. The title has a fixed field of 14 embers. The Demo hearth uses the original pool and one frame loop. Returning to the same transformed menu three times retained identical DOM, canvas and listener counts. Post-GC heap on those returns rose 23.9 to 24.8 MiB. Optimized home after continuation rose 11.2 to 12.2 MiB across two runs. This is too short to establish long-term retention. No GPU timing or complete browser-internal callback count was available. Recheck cold starts and longer sessions on hardware before considering optimization.

Relative to the preceding report, entry JS grew from 2,334.98 to 2,341.30 kB and gzip from 708.51 to 712.18 kB. CSS grew from 444.89 to 450.65 kB and gzip from 78.91 to 80.33 kB. The pre-existing large-chunk warning remains. No new runtime dependency, artwork binary, external analytics or audio.

## Results and remaining work

- **Commands and history.** The consolidated presentation and synchronization batch passed 190 checks in 20 files. The separate 7-file history, portable persistence, rewind, replay and achievement batch passed 101. Two opt-in ROAD_STUDY cases stayed off. The third opt-in was the five-seed search, run separately with its six accompanying transaction checks. The Cloud and Daily work used disposable identities and local infrastructure only.
- **Browser.** All 38 cases in the new file passed across bounded batches. These include 23 primary recording cases, the continuous onboarding and return captures, six accepted transformations with reload, the six-column surface comparison, refusal, double Skip, mid-blend interruption, terminal fallback, three-slot separation, high-density short landscape, all twelve rotating dimensions, rewind, browser freeze and optimized profiles. The earlier opening readiness check passed after a rapid double Skip, simulated suspension and reload. The revision 19 historical Chapter splash passed. The four prior Dealer, Inferno, Smith and historical Camp checks passed. The independent two-device cloud test passed. Two Tips journeys initially waited for a retired splash and manual map advance. Both passed after checking the actual Instant arrival, including reload, replacement and preference persistence.
- **Continuity.** The uninterrupted recording begins at clock-22, selects the highest displayed playable score each turn, commits through PLAY, continues the victory receipt and acknowledges the Trainer after the tap guard. It finishes with Training. The separate Dealer purchase, Forge access, active assignment, first Merchant purchase and first Quest Item checks passed. The first conquest showed no first-Chapter completion line. The next introduction displayed THE DRACONIAN KINGDOM. The castle-44 continuation displayed THE CORRUPTED KINGDOM.
- **Daily.** All 17 dedicated IndexedDB protection scenarios passed. Four focused Worker checks passed across the original run and avatar rerun, covering older-device resumption, Daily completion, replay, ownership, cutoff, conflicts, lost acknowledgment, sign-in, switching and the mobile HUD. No artificial public entries, deployment or migrations.
- **Build.** TypeScript, optimized Vite build, server build, source whitespace and repository size inventory completed. The built JS contains no identity-lab, identity-review- or camp-review registration. No new binaries or generated data are tracked. The catalog generator validates start timestamps, PNG decoding, every recording with ffprobe and full single-thread ffmpeg decode, page rasterization, links, bookmarks, text encoding and ZIP membership and CRC.
- **Resource policy.** Workloads ran sequentially with one browser worker. The highest measured private workload was 1,943 MiB, minimum available memory 9,156 MiB, minimum system commit headroom 41,356 MiB, maximum commit utilization 49.51% and maximum distinct high ports 275. The prior inspector peaked at 303 MiB. Review processes were stopped through the watchdog before replacement. Peak across new server generations was 336.67 MiB. Final PID 39572 reported 0 watched paths and HMR disabled. Final served modules included the isolated repository and tier transfer. No safety cutoff occurred.
- **Boundaries.** Complete Playwright and Worker matrices remain for Phase 7H. The five seeded runs do not prove normal Deal frequency. No balance change follows. No direct campaign or historical migration is pending. Retain a mobile check for short-screen flare clearance, White contrast and cold-start pacing. An integrated playtest that earns an unassisted Deal would strengthen the evidence.

## Artifact locations

The ignored folder artifacts/phase-7d4c2 contains Identity.pdf, Identity.zip, Review.md, metrics.json, the release-sized PNGs under screenshots, the comparison sheets under sheets and uninterrupted WebM files under recordings. The dated comparison plates are prior captures from 7D.3B, 7D.4B and 7D.4C.1. They do not establish current gameplay behavior. The new images come from the isolated app route. For motion start with onboarding.webm, first.webm, deal-green.webm, white.webm, return.webm and new-run.webm. The machine-readable index documents all other starting URLs.

## Change inventory

Runtime code is confined to App, main, the shared title, palette and fire styles, CampArrival, map transition, conquest, Inferno, landing, result, preparation and HUD components. Development study code reuses those pieces. The Camp review adapter, victory helper and identity checkpoints create disposable evidence. Browser and unit cases live in tests/phase7d4c2.spec.ts, tests/fixtures/identity-slots.html and src/dev/identity/campaign.test.ts. Existing cloud, Tips, opening, UI helper and Worker tests follow the new accessible labels. This report and review.py reproduce the evidence. No further development phase was started.
