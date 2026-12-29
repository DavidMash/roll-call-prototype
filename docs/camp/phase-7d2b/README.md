# Phase 7D.2B · Things we brought with us

[Inspector](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Trainer&speed=sequenced) · [Nine visits and reveals](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Sequence&clean=1&left=pines&right=houses&ambient=115&speed=sequenced) · [Visit only](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Visit&prior=4&clean=1&speed=sequenced)

**Keep the four timings and review the 115% surroundings.** The original F2 light remains the default. Six short forks on the near pine help distinguish it from an angular cliff. At 115% the inward branches read earlier, while the clearing remains black. At 120% the window starts to pull attention away from the Dealer. The difference is small. The adjustment affects masked peripheral linework only.

[Original](http://127.0.0.1:5174/camp-lab?left=pines&right=houses&pine=0&clean=1&pause=1) · [115%](http://127.0.0.1:5174/camp-lab?left=pines&right=houses&ambient=115&clean=1&pause=1) · [120%](http://127.0.0.1:5174/camp-lab?left=pines&right=houses&ambient=120&clean=1&pause=1)

## Watch at phone scale

| Discovery | Standard target / measured ms | Accelerated measured ms | Burst squares or sparks / SVG descendants | Read |
|---|---:|---:|---:|---|
| [Trainer](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Trainer&clean=1&speed=sequenced) | 2800 / 2819 | 1201 | 10 / 129 | The book straightens and the cyan eyes hold as it falls. A closed cover keeps the first reveal quiet. |
| [Dealer](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Dealer&clean=1&speed=sequenced) | 3050 / 3069 | 1301 | 19 / 148 | Two jolts and the raised brow give the lift some mischief. The initial vertical lift brushed the Trainer. The final arc moves 39 scene units inward. |
| [Inferno](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Inferno&clean=1&speed=sequenced) | 3650 / 3670 | 1551 | 52 / 190 | Near-extinction is the strongest beat. The red eyes rise with the fire. Keep the silent gap before the eruption. |
| [Smith](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Smith&clean=1&speed=sequenced) | 3000 / 3019 | 1284 | 23 / 170 | The held swing and brief recoil sell the weight. Judge the strike at normal speed before shortening the hold. |

Times span active playback through the first observed ready frame. Reading time is independent. The compact gaze shift is secondary, particularly on the Inferno. Compare [still pupils](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Smith&pause=1&at=1050&react=0&clean=1) and [reaction](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Smith&pause=1&at=1050&react=1&clean=1). Check peripheral contrast on dim physical phones before adopting a new brightness default.

## Inspector contract

- Only the existing lazy development Camp lab imports these components. No campaign schedule, service entry, persistent discovery flags, commands, sound, or changes to the world map, gameplay revision, Daily or cloud. F2/B retains the existing fire and six moon phases. The sequence holds one geographic setting for comparison.
- discovery.ts defines shot order, lengths and normalized beats. Cinema.tsx owns the visible-time clock, acknowledgment gate and one-shot destination callback. A shot has one current frame request. Visibility changes reset the frame anchor and unmount cancels callbacks and disconnects size observers. The existing scene clock runs its own fire and watcher animation. Awakening.tsx samples existing prop transforms, gaze and a fixed geometric burst directly from progress. Scene.tsx fades the original layers together under the same newly opened eyes. No gameplay RNG.
- Device speed supplies the default. Override with speed=sequenced, accelerated (42% duration) or instant. reduced=1 independently replaces trajectories and particles with light and opacity. A visit takes 1500 / 630 / 0 ms or immediate Continue. Discovery Skip settles to the service screen. Key repeat is suppressed, the button stays put, and a 320 ms guard separates acknowledgment from reveal and adjacent shots. The last screen is a simulated destination with Replay.
- Use the individual film slider or milestones for exact Standard milliseconds, for example [the strike](http://127.0.0.1:5174/camp-lab?view=Cinema&film=Smith&pause=1&at=1470). Prior watchers follow discovery order unless overridden. Sequence sets its own counts and requires four acknowledgments. In clean view press P to pause, R to restart and Escape for controls. Copy a paused milestone URL for repeatable stills. Live pause retains elapsed time in memory.


## Verification and reproduction

From the repository root use Python, Node, Chromium, ffmpeg/ffprobe and PyMuPDF. Use fresh labels on repeats. Stop the existing lab first if using the normal Playwright setup. For this review only, artifacts/phase-7d2b/stop is the sentinel for the independent monitor. Verify ownership before stopping. The retained lab runs with watch null, zero watched entries and HMR disabled. Restart after edits. This run used the standard Playwright configuration with global setup omitted to reuse that server.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
python $m campTypes node node_modules/typescript/bin/tsc --noEmit
python $m campRules node node_modules/vitest/vitest.mjs run --maxWorkers=1 discovery.test clearing.test worldMap.test mapLandscape.test
python $m campPrior node node_modules/@playwright/test/cli.js test phase7d2a --grep-invert "review plates|uninterrupted clip" --workers=1
$env:CAMP_MEDIA='1'
python $m campFilms node node_modules/@playwright/test/cli.js test phase7d2b.spec --workers=1
Remove-Item Env:CAMP_MEDIA
python $m campWeb node node_modules/vite/bin/vite.js build
python $m campServer node scripts/build-server.mjs
python $m campSize python scripts/repo-size.py
python $m campDecode python -B docs/camp/phase-7d2b/finish.py
python $m campBook python -B docs/camp/phase-7d2b/review.py
~~~

The capture spec uses the inspector default seed roll-1ulvv9w-1gxjgop with pines and houses for the matched studies. The screenshots have individual URLs in urls.json. The 11 recordings use 540 × 1170 except 10 (844 × 390) and 11 (1280 × 800). The sequence holds each explanation for 2.55 seconds before the test clicks. Single introductions hold for at least three seconds. Only browser startup before the clearing is trimmed. Capture and packaging are opt-in.

### Focused checks

- The longest introduction was checked at 16 and 20 px root size across 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. All four trajectories were sampled in Standard portrait (390×844) and Accelerated landscape and desktop (844×390, 1280×800). No prop or emerging eye bounds escaped. Measured button heights were at least 44 px. Earlier tests also checked 25 motifs, framing clearance, map damage isolation, independent blinking and scene shutdown.
- The browser checked paused seeking, reduced-motion geometry, rotation, simulated visibility loss, focus, repeated input, Skip and separate keyboard confirmation, Instant explanation and ordinary bypass. Physical phone suspension, touch ergonomics and Safari compositing still need device review.
- A first timing run included a 434 ms cold-start frame gap (Trainer 3153 ms). The final cadence run releases a loaded, paused stage, matching the recording procedure. It measures animation rather than module loading. A first test assumed an explicit matrix on the untouched sack. An absent SVG transform now counts as the identity in that assertion. Early TypeScript diagnostics for declaration order and unfinished test imports were resolved.
- Frame interval median 16.7 ms and p95 16.8 ms in all twelve trajectories. Standard maxima in cast order were 16.8, 33.4, 16.9 and 50 ms. Graphic counts above exclude the outer SVG. The ordinary canvas draws at most 131 particles by default in addition to the listed bursts. At 5 / 10 / 15 restart-and-skip cycles, post-GC heap was 19.10 / 19.22 / 19.25 MiB with one document, 2114 nodes and 367 listeners each time. This short Chromium sample cannot predict longer mobile sessions.

- TypeScript, optimized client and server builds, 11 focused Vitest cases and 22 Playwright cases passed across the final focused batches (6 earlier, 4 behavioral, 1 plates and 11 recording cases). All three client JS files were clear of Camp inspector markers. Existing Vite config-loader and bundle-size warnings remain. No added dependency, binary or duplicate binary. Comprehensive application and Worker suites stay deferred to Phase 7H.
- Monitored workload peak 1601 MiB private, minimum available RAM 10706 MiB, minimum commit headroom 42864 MiB, maximum commit utilization 47.67%, peak 353 distinct high ports. No safeguard interruptions. Independent Vite PID 15732 started Dec 28 2026 at 00:02:57 EST on loopback 5174. Initial / peak / post-capture private 3.57 / 388.85 / 225.45 MiB, 247 handles after capture. Confirmed the served pause marker and revised Dealer transform before recording.
- Implementation 04f9699 and capture tests aefe248 on dev. No registration outside the inspector. The package generator checks source freshness, image membership, bookmarks, ZIP CRC and embedded PDF and report. All 11 VP8 recordings decoded successfully. The 33.08-second sequence includes reading time and acknowledgment.

[Bookmarked catalog](../../../artifacts/phase-7d2b/Roll-Call-7D2B.pdf) · [Complete archive](../../../artifacts/phase-7d2b/Roll-Call-7D2B.zip) · [Recordings](../../../artifacts/phase-7d2b/recordings/) · [Full-resolution stills](../../../artifacts/phase-7d2b/screenshots/)
