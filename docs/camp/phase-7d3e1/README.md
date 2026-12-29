# Camp visitors | Phase 7D.3E.1

**Inspector only.** The ordinary visit, four discoveries and roadside introductions keep their own paths. Development Free Play stays at revision 29 and the current production and Daily defaults stay at 23. No new game commands, rewards, save fields, NPC decisions, audio or binary assets.

## Review

[Visitor controls](http://127.0.0.1:5174/camp-lab?view=Visitors&speed=sequenced&round=6) · [Six in sequence](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=Sequence&left=pines&right=houses&speed=sequenced&clean=1) · [Ordinary Camp](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Visit&prior=4&left=pines&right=houses&speed=sequenced&clean=1)

| Clean Standard visit | Environment | Recording |
|---|---|---|
| [The Caravan](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=caravan&left=pines&right=pine&side=Left&clean=1&speed=sequenced) | Five pairs entering through the pines | caravan.webm |
| [The Cartel](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=cartel&left=gate&right=wall&heat=3&side=Right&clean=1&speed=sequenced) | Three pairs against the severe fire and stonework | cartel.webm |
| [The Hunter](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=hunter&left=water&right=grass&side=Left&clean=1&speed=sequenced) | Open bank with few depth cues | hunter.webm |
| [The Collector](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=collector&left=houses&right=barn&side=Right&clean=1&speed=sequenced) | Monocle against the village | collector.webm |
| [The Wanderer](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=pilgrim&left=pines&right=houses&side=Right&clean=1&speed=sequenced) | Companion stays at the original offset | pilgrim.webm |
| [The Hexer](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=hexer&left=watch&right=gate&side=Left&clean=1&speed=sequenced) | Original green eyes beside a fortified gate | hexer.webm |

[Quick](http://127.0.0.1:5174/camp-lab?view=Visitors&pace=Quick&left=pines&right=pine&side=Left&speed=sequenced&clean=1) · [Atmospheric](http://127.0.0.1:5174/camp-lab?view=Visitors&pace=Atmospheric&left=pines&right=pine&side=Left&speed=sequenced&clean=1) · [Guides](http://127.0.0.1:5174/camp-lab?view=Visitors&guides=1&at=1340&pause=1&side=Right) · [Reduced motion](http://127.0.0.1:5174/camp-lab?view=Visitors&reduced=1&clean=1) · [Partial settlement](http://127.0.0.1:5174/camp-lab?view=Visitors&visitor=collector&sample=partial&speed=instant)

Use View → Visitors. Entrance accepts Auto, Left or Right. Pacing and playback speed are independent. The URL stores choices, including seed, source destination, Kingdom, outskirts, manual scenery, heat 0–3, moon 1–6 and discovery state 0–4. The presets load their original scenes, so switch back to Visitors after choosing one. Use the timeline or milestone buttons to freeze a frame. The time coordinate is milliseconds at the selected pace before playback acceleration. In clean mode P pauses, R restarts and Escape restores controls. Tab reaches Skip. Enter or Space also skips from the focused stage. The sequence holds each intermediate line for 2.4 seconds and leaves the last one visible. Replay with R. Individual films hold indefinitely.

## From the edge of the clearing

The inspector passes its live Scene into VisitorFilm, with the same F2 lighting at 115%, balanced foreground, moon, procedural landscape, fire, equipment, blink clock and watcher positions. The new layer moves a single CharacterStage portrait including the original SVG ensemble or HexerEyes. No change to the underlying portraits. The portrait enters on the same plane as the watchers. It traces a shallow arc over the equipment before taking its place on black. Its name appears below the eyes, then the pair moves up slightly to give the existing line room. A fixed Skip target disappears at handoff. No unidentified dialogue, roadside replay, Quest notification or transaction.

| Standard ms | Direction |
|---|---|
| 0–600 | Ordinary Camp. No incoming identity. |
| 600, 800, 955, 1120 | Trainer, Dealer, Smith and Inferno turn their pupils toward the entrance. Mirrored pupils get opposing local offsets for the same world direction. |
| 1400–1660, 1440–1790, 1480–1930, 1640–2090 | Dealer, Trainer, Smith and Inferno withdraw into shadow. Each recedes up to 19% in scale. |
| 1670–2080 | The visitor fades in at small scale. The last red eyes outlast the other watchers. |
| 1610–3010 | Eased approach with a damped vertical step limited to 0.8% of height. Wide screens reach the high part of the path earlier to clear the fire. |
| 3000–3500 | Camp fades. The visitor reaches full scale. |
| 3500–3700 | Uppercase identity in the existing accent color. |
| 3940–4350 | The title and eyes make room for identified speech. The line begins at 4110. |

Auto ranks the two nearby motifs by visual density, preferring open water or grass over architecture or pines. Ties use a local hash of seed, Chapter, source, Kingdom and outskirts. A tight edge starts closer to the center. This is a composition heuristic, not a collision solver for arbitrary inspector overrides. The guides show the center route, introduction crosshair, watcher boxes and foreground outlines. The clean view removes guides.

## Presentation boundary

The film receives identity, direction, timing, motion settings, scene and line. One animation-frame clock updates transforms and opacity. A resize observer reprojects the path without seeking. Hidden tabs cancel the clock and reset the frame baseline on resume. Unmount removes the observer, frame and visibility listener. The existing Camp and portrait own their local animation cleanup. Accelerated uses the shared 0.42 factor. Instant opens directly on the identified line. Reduced motion holds the portrait stationary, delays its fade until the watchers are nearly gone and suppresses gaze, steps, scale changes and idle animation.

Only VisitorPreview constructs a disposable Chapter 5 assignment using the existing development fixture. Full, partial and failed samples use the prepared contract dialogue where available. The Hexer has no dedicated settlement line, so the inspector borrows the existing receipt fallback from App. Some contracts legitimately share wording across samples. The sample label describes the fixture input, not a new outcome rule. Read-only settlement opens the existing busy QuestEncounter with a no-op submit for inspection. Escape returns to the line. This separate inspection can reconstruct the details surface. During the cinematic itself the eye node is continuous.

Any later integration should supply the actual pending presenter and appropriate line after Round 5 results. Use the single onDialogue notification to expose the identified interaction. It must not accept a handover or credit a reward. Keep the regular visit timer off while the film owns the stage. Leave acceptance, payment, departure, applicable Item selection, final Camp entry and restoration with campaign orchestration. The inspector-only sequence callback must not enter that path.

## Pacing review and measurements

**Recommend B, Standard.** On the matched pine approach, Quick moves from the first recognizable group to a fading environment in under a second. The Dealer's departure can be easier to spot than the earlier glance. Standard gives the player time to follow the gaze and distinguish the smaller eyes before the name. Atmospheric gives the Inferno a particularly readable exit, but the longer center hold adds little once the visitor is identifiable. Use a single pace across all six. The left entrance reads especially well over the quiet sack. On a short landscape screen, the highest severe-fire sparks can pass close to a peripheral eye on the right. The solid flame and equipment stay below the crossing. Review this combination and the subtle phone-scale pupils before choosing any further changes.

| Chrome capture | First name frame | Identified line settled |
|---|---:|---:|
| Quick | 2,519 ms | 3,136 ms |
| Standard, each of six after browser warmup | 3,520 ms | 4,370 ms |
| Atmospheric | 4,521 ms | 5,622 ms |
| Accelerated Standard | 1,501 ms | 1,852 ms |
| Reduced motion Standard | 3,520 ms | 4,370 ms |

Times measured from the first animation frame with a mounted film, rounded to milliseconds. Standard identity starts at 3,500 ms in the controller. The browser probe samples the first frame past that point. The phone captures use 390 × 844. Landscape uses 667 × 375. Review sequence.webm for continuity, caravan.webm against quick.webm and atmospheric.webm for pacing, then landscape.webm, accelerated.webm, reduced.webm and skip.webm. The uninterrupted recording includes browser navigation. The browser probe tracks the first film in a sequence and separately waits for every visitor's identified line in order.

- A fresh browser showed the mounted scene after 847–930 ms and a single long interval of 434–450 ms in three cold Caravan measurements, including one with recording disabled. The clock caps large deltas at 100 ms. Cold identity therefore started at 3.85–3.87 seconds. The cause is not isolated. The review recording follows a separate cold pass in the same browser process. Check first-use performance again on hardware before integration.
- The six warm individual films mounted 779–845 ms from navigation. Median 16.7 ms, p95 16.8 ms. Warm maxima were 16.8 ms except the Hunter at 50 ms. At the first sample after 2,120 ms, the live Camp and portrait together occupied 200–317 DOM elements and 139–258 SVG descendants. The severe Cartel case had 266 and 207 respectively. These are samples, not allocation totals.
- After 5, 10, 15 and 20 restart, scrub, resume and double-Skip cycles, post-GC heap was 21.03, 21.22, 20.81 and 21.43 MiB. The full inspector held one document, 2,552 CDP nodes, 381 JS listeners, 594 document elements and 255 SVG descendants at each checkpoint. Leaving Visitors removed the stage, canvas and portrait. The short series showed stable counts and modest heap variation. It cannot establish long-session behavior.
- Monitored peak workload private memory was 1,647 MiB. Minimum available RAM 9,246 MiB, minimum system commit headroom 41,624 MiB, maximum commit utilization 49.18%, highest sampled high TCP port count 218. No safety interruption or threshold change. Replaced the previous phase's identified watch-free process via its stop sentinel. Pilot PID 25844 peaked at 325.2 MiB. Final loopback PID 29920 started 13:54:52 local on 28 December 2026, zero watched directories, HMR off. Private memory peaked at 307.89 MiB and settled near 220 MiB with 247 handles. Served VisitorFilm source was verified after restart.

## Verification and reproduction

- TypeScript, production Vite client and server builds passed. The initial type pass caught a missing explicit portrait pose. The resolved pose is idle. The client retained its chunk-size advisory. The static production smoke initially reached the normal sign-in gate without a live API. Re-running with the established guest parameter showed Free Play and no inspector. No visitor-film or camp-lab marker in built JS.
- Twelve focused unit checks passed including sample preparation across the six visitors, mirrored geometry, pacing order and discovery regressions. Four existing Camp discovery browser checks passed for bounds, motion, suspension, rotation, Skip, acknowledgment and teardown.
- Nineteen distinct new browser cases passed across focused batches including cold, 13 recorded, milestones, responsive, controls, repetition and production. Checked 120 combinations of five moments, two routes and twelve sizes. The widest group entered from the right and the Hunter from the left. Confirmed gaze, gear clearance, focus, text bounds, centered identity, disabled ordinary timer, freeze and restore, Instant and no action on Skip. Also captured group entry from both sides.
- Sizes in CSS pixels were 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Root text enlarged to 130% at 320 and 667. Browser emulation does not reproduce physical suspension or all OS text settings. Full application Playwright and Worker suites remain deferred to Phase 7H.
- Source changes stay in src/dev/camp, tests/phase7d3e1.spec.ts and this report directory. Git whitespace and the repository size/duplicate audit passed. No tracked media, private data or new dependencies. The package contains 24 rendered and bookmarked pages, 56 original PNGs, 13 decoded WebMs and this report. The generator compares file times to the server start and checks the archive CRCs.

Run from the checkout. Use one monitored watch-free Vite server at 127.0.0.1:5174 with server.watch null, HMR false and strictPort true. The local watch.py checks the independent server every five seconds with a 1,500 MiB cap and the repository system safeguards. Create artifacts/phase-7d3e1/stop to end it. Use fresh screenshots, recordings and raw directories beneath that ignored folder. The local external.ts imports ../../playwright.config and exports its options with globalSetup undefined and testDir '../../tests'. server.json records the server start as Unix seconds in start. Repeated captures use the same seed roll-1ulvv9w-1gxjgop unless overridden.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m vecheck node node_modules/typescript/bin/tsc --noEmit
python $m veunits node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/dev/camp/visitor.test.ts src/dev/camp/discovery.test.ts src/dev/camp/clearing.test.ts
python $m vebuild node node_modules/vite/bin/vite.js build
python $m vebackend node scripts/build-server.mjs
python $m veold node node_modules/@playwright/test/cli.js test phase7d2b.spec --workers=1 --config artifacts/phase-7d3e1/external.ts -g "introduction bounds|real time trajectories|suspension, rotation|repeated restart"
$env:CHECK_VISITOR_BUILD='1'
python $m vefilms node node_modules/@playwright/test/cli.js test phase7d3e1.spec --workers=1 --config artifacts/phase-7d3e1/external.ts -g "record "
python $m vechecks node node_modules/@playwright/test/cli.js test phase7d3e1.spec --workers=1 --config artifacts/phase-7d3e1/external.ts -g "milestones|responsive passages|pause, visibility|repeated rehearsal|built client"
Remove-Item Env:CHECK_VISITOR_BUILD
python $m vepackage python docs/camp/phase-7d3e1/review.py
python $m veinventory python scripts/repo-size.py
~~~
