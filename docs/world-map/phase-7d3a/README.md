# Phase 7D.3A · Chapter departures

**For artistic review only.** Production 23 and development 25 keep the original six markers. No registration, accepted command, save, Daily, progression, balance or scheduling changes. See [encounter inventory, settlement risks, Item sources and Merchant study](encounters.md).

## Review

Start at the [inspector](http://127.0.0.1:5174/map-lab?road=1) or the [existing map lab](http://127.0.0.1:5174/map-lab). Apply reloads the query. Clean removes the controls. Use the same URL without clean=1 to inspect and replay.

- [Original and proposed](http://127.0.0.1:5174/map-lab?road=1&compare=1&round=6&progress=100&clean=1) and [historical playtest](http://127.0.0.1:5174/map-lab?seed=roll-1ulvv9w-1gxjgop&chapter=2&kingdom=militant&round=6&progress=100&clean=1)
- [First departure](http://127.0.0.1:5174/map-lab?road=1&chapter=1&clean=1), [Chapter 2](http://127.0.0.1:5174/map-lab?road=1&chapter=2&clean=1), [all six legs](http://127.0.0.1:5174/map-lab?road=1&chapter=5&all=1&clean=1)
- [Offer](http://127.0.0.1:5174/map-lab?road=1&chapter=5&event=quest&clean=1), [Merchant](http://127.0.0.1:5174/map-lab?road=1&chapter=5&round=3&event=merchant&clean=1), [Police](http://127.0.0.1:5174/map-lab?road=1&chapter=5&round=4&event=police&clean=1), [failed Run](http://127.0.0.1:5174/map-lab?road=1&chapter=5&round=4&event=failed&clean=1)
- [Mixed sequence](http://127.0.0.1:5174/map-lab?road=1&chapter=5&event=mixed&all=1&clean=1), [short stop](http://127.0.0.1:5174/map-lab?road=1&chapter=3&kingdom=draconian&seed=lantern-0&round=3&event=merchant&progress=50), [severe damage](http://127.0.0.1:5174/map-lab?road=1&round=6&damage=3&progress=100&clean=1)
- Append speed=accelerated or speed=instant, reduced=1, grid=1, edge=Village, scale=135, at=50 or hold=460. Progress is a paused percentage of movement. Scrubbing past a stop intentionally previews its settled side. Historical density and lighting studies remain in the existing inspector.

## Recommendation

Keep the square grid, the compact origin, 120% historical corner lights and the halfway stop. The fire's crossed logs, two angular colors, three sparks and warm radial glow distinguish it from individual damage flames at phone size. The existing ember motion and SVG art are shared. Mounting a complete Camp scene for a single icon would bring unnecessary effects and layers. No ambient adjustment was needed. The origin receives zero evidence, including under severe synthetic damage. The 667-wide landscape sample has the smallest type. Check the two-character sign on a physical phone before approval. Tall phones leave black space above and below the centered square.

[Departure generator](../../../src/dev/departure.ts) uses a private addressed stream per seed, Chapter and Kingdom. Retain the existing bend alternation, grid and canAppend constraints. Limit attempts to 40, prefer four-unit steps, allow five on every fourth attempt starting with the first, shorten following steps after a long leg, reserve reach to the castle and validate the final leg. A fixed transposable seven-point fallback is tested with zero budget. Existing geography still calls its own route, then the extracted decoration pass. Six-point paths still consider four detour chords. The same scenery stream, outskirts protection and landscape fitting remain independent of offers. Only the preview fits nearby groups to a 23-unit midpoint pocket, dropping undersized groups. Test the requested point first, then 45%, 55% and midpoint against markers and scaled scenery. No line bends.

[RoadLab](../../../src/dev/RoadLab.tsx) owns one movement clock, a separate decision gate and disposable state per leg. Context updates [RoadArt](../../../src/dev/RoadArt.tsx) without rebuilding terrain every frame. A single pulse of 460 ms (350–600 adjustable) interrupts 1,200 ms of travel. Accelerated halves both. Arrival holds 400 ms between demonstration legs. Instant bypasses travel, reduced motion steps between positions. Existing encounter components own their dialogue pacing. Skip advances to the decision or arrival. A 360 ms guard absorbs repeated clicks entering the decision. Visibility resets the time delta. Restart and unmount cancel animation frames and remove listeners.

[RoadStop](../../../src/dev/RoadStop.tsx) uses the Cartel and Police review states and live Merchant fixture with real dispatch. These are independent scenes, not one persisted campaign. Changing the map seed changes geography only. The Merchant still says Continue to Camp. Leaving resumes the road here. Selecting Run in failed leads into mandatory combat and ends the travel demonstration. No post-combat progression is simulated. The opening preview starts after the hypothetical title and ends at Round activation. All-leg mode omits playable Rounds. No account access or campaign save is required.

## Geography evidence

200 paired seeds per Kingdom, lantern-0 through lantern-199, Chapter 3 + index modulo 12, all seven outskirts. Study times include generation and scenery fitting on this host.

| Measure | Historical | Preview |
|---|---:|---:|
| Valid maps | 1,400/1,400 | 1,400/1,400 |
| Distinct paths | 1,360 | 1,396 |
| Segments | 7,000 | 8,400 |
| Mean / median / maximum length | 3.210 / 3.162 / 5 | 3.078 / 3 / 5 |
| Maps with consecutive lengths over four | 165 | 0 |
| Horizontal / vertical / diagonal | 1,259 / 1,204 / 4,537 | 1,488 / 1,495 / 5,417 |
| Left / down, including diagonals | 704 / 678 | 1,228 / 1,200 |
| Minimum spacing / unrelated segment clearance | 2 / 1.455 | 2 / 1.455 |
| Intersections or clearance failures below 1.42 | 0 | 0 |
| Detours with a nearby obstruction | 2,892/3,147 | 3,638/4,320 |
| Mean scenery groups | 19.981 | 19.919 |
| Fallback matches | 0 | 0 |
| Mean / max ms | 0.265 / 1.158 | 0.364 / 1.356 |

All three signs fit 8,400/8,400 legs at midpoint including reserved legs. Minimum computed free radius 23 SVG units against 22 required. This is geometric clearance, excluding incidental glows and damage sparks. Obstruction proxy counts a center within 0.65 grid units of the shortcut when the middle marker is over 1.35 from it. Coverage falls from 91.9% to 84.2%. More lateral turns and a higher proportion of unexplained detours are the main artistic tradeoff. Review those before adding scenery. The two-unit and five-unit fixtures in the PDF use Draconian lantern-0 Ch3 leg 3 and lantern-8 Ch11 leg 4.

## Verification and reproduction

From the checkout use the existing monitored workflow, one command at a time. Set ROAD_STUDY=1 for both opt-in studies. Prefix commands with python docs/audits/memory-performance/monitor.py and a unique label. Use the [watch-free review workflow](../../audits/development-server-memory/README.md) on loopback 5174, watch null and HMR false, restart after edits and check served RoadLab for Roadside encounter. The capture run used Chrome with the normal Playwright config except globalSetup omitted for the already running server and testDir pointed at tests.

```text
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run --maxWorkers=1 departure.test roadMerchant.test roadTime.test worldMap.test mapLandscape.test mapStudies.test clearing.test discovery.test chapterMapLayout.test
node node_modules/vite/bin/vite.js build
node scripts/build-server.mjs
node node_modules/@playwright/test/cli.js test phase7d3a.spec departureGuard.spec --workers=1
python docs/world-map/phase-7d3a/review.py
python scripts/repo-size.py
```

Set CAMP_MEDIA=1 for the browser command to include the two capture tests. The [browser generator](../../../tests/phase7d3a.spec.ts) and [guard scenarios](../../../tests/departureGuard.spec.ts) use disposable contexts. [Packaging](review.py) requires PyMuPDF and ffmpeg. Local artifacts/phase-7d3a contains Roll-Call-7D3A.pdf and .zip, 37 PNGs and nine WebMs. The script checks source freshness, page rendering, outline, full decoding and ZIP CRC.

- TypeScript, client and server builds passed. Existing Vite config-loader and large chunk warnings. No inspector route, road CSS hook, timeline label or departure RNG address in either optimized JS output. Historical six-stop campaign, rewind, reload, damage, Camp and inspector coverage included in 26 passing tests across nine files.
- Seven browser checks passed including the two media batches. Initial repeated Replay failed because the click guard covered the inspector after returning. Narrowing it to entering the decision restored all 12 cycles. Verified actual offer acceptance and decline, Merchant exit, Run outcomes, Instant gating, slider, restart, rapid clicks and simulated Chromium freeze/resume. Resized through 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Also checked the Skip target with 22 px stage text at 320. Physical device suspension and full OS text scaling remain untested.
- Across recorded map frames, including holds, median 16.7 ms, p95 16.8 ms, worst 17.3 ms. After 2/7/12 accelerated Police returns and forced GC, one document, 981 nodes, 332 listeners and 83 SVG descendants each time. Heap 19.54/20.48/20.76 MiB. Small growth in this short sample cannot establish long-run stability.
- Review server PID 38844, zero watched entries. Independent 5-second samples from 3.57 MiB at spawn to 354.10 peak and 211.54 at review. Monitored workload peak 1,262.26 MiB. Minimum available RAM 10,534 MiB, commit headroom 43,030 MiB, max commit 47.47%, TCP sample peak 294. No safety interruption. Git whitespace and ignored artifact checks and repository inventory completed. Full application and Worker suites deferred to 7H.

Next approvals concern lateral detours, the opening Police/Quest conflict, shortened delivery windows, Hunter reward feasibility and the Wanderer exception. Review scheduling and persistence independently of later inventory visibility. No subsequent phase started.
