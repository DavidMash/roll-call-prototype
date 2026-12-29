# Phase 7D.2A · The clearing at night

**Recommend B with the plain eyes and default fire.** The closed book and metal hammer still read separately at 320 CSS pixels. A makes the fire and tied opening especially clear, but brings the handle close to the flame and crowds the tree line. C has the quietest sky. Its fine page lines and distant Smith are easiest to lose at phone size. The recommended setting is the inspector default only.

[Inspector](http://127.0.0.1:5174/camp-lab) · [A / B / C](http://127.0.0.1:5174/camp-lab?view=Compare&left=pines&right=houses&pause=1) · [Balanced, full screen](http://127.0.0.1:5174/camp-lab?clean=1&left=pines&right=houses) · [Eye studies](http://127.0.0.1:5174/camp-lab?view=Eyes) · [Clockwork source](http://127.0.0.1:5174/camp-lab?view=Map&chapter=3&kingdom=clockwork&round=6) · [Broken pines](http://127.0.0.1:5174/camp-lab?seed=ember-5&chapter=3&kingdom=clockwork&edge=Woodland&round=2&damage=3) · [First night](http://127.0.0.1:5174/camp-lab?chapter=1&state=0&round=2) · [Inferno present](http://127.0.0.1:5174/camp-lab?round=1&state=3)

The scene is an independent study for a future transition. No service, campaign screen, dialogue, save field, gameplay revision or input timing has changed. The production map module only exports existing vector path data. The new route in src/main.tsx is lazy and development-only.

## Visual construction

- src/dev/camp/Scene.tsx sizes its SVG to the actual container. A 560-unit minimum internal width keeps portrait objects large. Landscape expands toward 960 units with a height guard. The fire sits slightly below the sack on the same ground plane, centered at 65% and 35% respectively. A, B and C use 116%, 100% and 81% scale with corresponding changes to lighting and framing. The sky and the ground strokes leave the rest black.
- Artwork.tsx keeps the slouched sack, tilted book, grounded hammer and crossed logs in separate local coordinate systems with their origins near the ground. The fire-facing seams pick up warm highlights. Scene groups separate the sky and surroundings, hearth and watchers. They can fade independently.
- The six phases use two arcs with a moving terminator. Thin waxing crescent, wider crescent, first quarter, gibbous, nearly full and a larger full disk correspond to Rounds 1 through 6. No caption in the sky.
- The Trainer has calm cyan lids, the Dealer an uneven gold glance, the Smith a blunt amber cut. Alternate shapes add spectacles, a raised brow or angled lids. The higher, larger Inferno retains the existing gaze WebP and slit pupils with a crimson color filter. The same drawings serve both scales. Blink periods in discovery order are 5.9, 7.3, 10.8 and 6.5 seconds with different offsets and closures lasting 160–220 ms. No gaze tracking or routine speech.
- hearth.ts uses 260 deterministic parameter sets, a 320 × 480 transparent canvas and one clock per visible scene. At default it samples 118 flame squares, six fading gray smoke squares and seven sparks. The core narrows with height, the edges rise less and the heat palette moves from red to yellow. Smoke is a separate staggered upper phase for visual continuity. The maximum inspector load is 250 squares. The color, spread, height, speed, size, flicker and light radius defaults live in clearing.ts. No per-particle DOM, timer or gameplay random draws. Ambient paint is limited to roughly 30 Hz. Hidden, offscreen, paused and reduced-motion scenes stop scheduling frames. Unmount disconnects both observers and the visibility handler.

## Which places appear?

The inspector calls the same geography and landscape functions as the fitted map once per change of seed, Chapter, Kingdom or edge. The selector in clearing.ts receives that result and the existing chapterDamage band array shape. It takes the nearest group to the previous marker, or marker one on arrival. It prefers a different motif across the marker within 0.8 grid units of the runner-up distance, otherwise takes the runner-up. Left and right follow map x order. When both are on one side this is a framing choice, not a literal camera heading. White indicates the source on the map. Dotted rings identify the two groups before overrides.

The seven Kingdom and seven outskirts plates show why a Kingdom name alone would mislead. Clockwork Round 5 can supply a clock and a wall. A starting site may show only rocks or a river. The default respects the map's own outskirts choice. No new desert biome or Quest dependency. The repeated houses of Hypnotized use the existing row outline.

Damage controls simulate the selected completed stop's evidence only. The paired map identifies the arrival site before that clear. The Camp applies the existing scars function through the clear. Low damage allows small residual embers. Moderate damage dims and breaks lines, severe damage uses broken paths or longer gaps. No burnable neighbor means a band may show no difference. Manual side overrides are illustrative and explicitly bypass distance selection. Rock, peaks, water and pond never burn. Chapter 1 and opening Camps suppress damage. The inspector reads no private runs. The existing worldMap test exercises earned evidence, persistence and rewind.

## Controls and reproduction

CampLab.tsx and camp.css implement the controls. Presets replace the query. Change one setting to retain the rest. View Compare reads A to C from left to right. View Eyes reads Trainer, Dealer, Inferno, Smith from top to bottom, with primary, alternate and resting scale across. Map uses the same fitted terrain. Double-click or Esc exits clean view. Right arrow in clean view cycles outskirts. Use a wide window for the three-up view.

Copy the URL. The inspector supports seed, chapter, kingdom, edge, round, source (0 means arrival), left, right, density, damage, moon, moonlight, state (0–4), Trainer, Dealer, Inferno, Smith, alt, fixed (disable blinks), brightness, scale, variant, fire, particles, glow, smoke, sparks, reduced, pause, ms, view and clean. Boolean flags take 0 or 1. Use pause=1&ms=1250 for the matched stills. Pause freezes the current live frame. Editing capture time seeks. Reduced motion defaults to the browser preference.

From the checkout root stop the local review instance before Playwright, which owns port 5174 during the run. Use fresh monitor labels on repeat.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
python $m campTypes node node_modules/typescript/bin/tsc --noEmit
python $m campMaps node node_modules/vitest/vitest.mjs run --maxWorkers=1 clearing.test worldMap.test mapLandscape.test
$env:CAMP_MEDIA='1'
python $m campReview node node_modules/@playwright/test/cli.js test phase7d2a.spec --workers=1
Remove-Item Env:CAMP_MEDIA
python $m campWeb node node_modules/vite/bin/vite.js build
python $m campServer node scripts/build-server.mjs
python $m campBook python docs/camp/phase-7d2a/review.py
python $m campSize python scripts/repo-size.py
~~~

The media flag enables two capture tests in tests/phase7d2a.spec.ts in addition to the ordinary browser regressions. The default seed is roll-1ulvv9w-1gxjgop. The breakage comparison uses ember-5, Clockwork, Chapter 3, Woodland, stop one. review.py needs PyMuPDF. Use the [watch-free command](../../audits/development-server-memory/README.md) after verification, and restart after source edits.

[Review PDF](../../../artifacts/phase-7d2a/Roll-Call-7D2A.pdf) · [ZIP including captures and URL manifest](../../../artifacts/phase-7d2a/Roll-Call-7D2A.zip) · [Empty clearing](../../../artifacts/phase-7d2a/recordings/embers.webm) · [Blinking and smoke](../../../artifacts/phase-7d2a/recordings/watchers.webm) · [Changing outskirts](../../../artifacts/phase-7d2a/recordings/landscapes.webm) · [Reduced motion](../../../artifacts/phase-7d2a/recordings/still.webm). These files remain local.

## Verification · December 27, 2026

- TypeScript and both production builds passed. No Camp route, inspector labels or night-stage marker in the three emitted client scripts. Existing Vite native-loader and large-chunk notices remain. The first test draft needed a canvas type annotation, an explicit View label and a check of actual moon and landmark paths instead of the intentionally oversized light falloff.
- Nine tests passed across clearing.test.ts, worldMap.test.ts and mapLandscape.test.tsx. The new test crosses seven Kingdoms, seven outskirts and seven source choices (arrival plus six stops), confirms nearest inclusion, deterministic geography, stable identity across bands, Chapter 1 exclusion and matching map scars. In the ember-5 example only the pine group 1.41 units away breaks. The group 2.34 away stays intact.
- Four focused Chrome journeys passed, including both media jobs. Resized one scene through 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Checked object, eye, moon and environment bounds, unchanged reduced-motion canvas pixels, pause and resume. All four blinks observed. A separate live check selected Aftermath and Map on the retained server.
- After 7, 14 and 21 seed, Kingdom, watcher and Scene/Compare/Eyes/Scene cycles, Chrome reported one document, 1,661 nodes and 349 listeners each time. Post-GC heap was 18.25, 18.42 and 18.74 MiB. The small increase warrants no long-session conclusion. One active scene over 8.1 seconds measured 16.7 ms median, 16.8 ms p95 and 17 ms maximum browser frame intervals, distinct from the roughly 30 Hz fire redraw. The radial wash and canvas are the main changing surfaces. Three-up comparison runs three clocks. No per-frame React updates.
- Sequential monitor peak 1,615 MiB private tree, minimum available RAM 10,803 MiB, minimum commit headroom 41,753 MiB, peak commit 49.03%, peak distinct high ports 259. No resource stops. Final embedded Playwright/Vite PID 26908 started 21:53:37 EST, peak 540 MiB private. Local watch-free review PID 12920 started 21:55:55 EST, 127.0.0.1:5174, zero watched entries, HMR off, 121/297/262 MiB private before requests, after module requests and after browser review. Stop this instance before another test run or source change. Verify identity and creation time first.
- PDF reopened and rasterized all 39 pages with nine bookmarks. ZIP checked 64 members, CRC and source freshness, including 55 browser stills, three detail crops, URL manifest, PDF and four decodable 1080×780 WebMs. Repository size audit found no duplicate binaries. No new binary committed.
- Comprehensive app and Worker suites remain deferred to Phase 7H. These are desktop Chrome viewports. Check mobile Safari SVG foreignObject compositing, glow and perceived eye brightness on physical screens before integration.

## Next review

Confirm B, the unadorned Trainer versus spectacles, the Dealer brow, Smith lid weight, crimson tint and low ember visibility. For 7D.2B use the separate object groups and watcher artwork to test emergence, lighting, safe settling, scenery fade and acknowledgment. Keep the existing cinematic timing and motion preferences in view. Decide later how real Chapter evidence and discovery state enter a transition. This phase adds no discovery choreography or campaign wiring.
