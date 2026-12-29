# Roll Call • 7F.4D • Hybrid campaign artwork

New development Free Play uses the approved Hybrid composition at revision 34. The home mark follows the existing identity owner. The opening starts Orange, runs for 3.5 seconds at Standard speed, and hands control back to the existing map. The production and Daily defaults stay at 23. No game rules, progression, saved fields, commands, random draws or replay evidence changed.

## Review

Open [a new run](http://127.0.0.1:5174/camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced) and choose Free Play. [The previous renderer](http://127.0.0.1:5174/camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced&renderer=baseline) uses the same seed. These links use disposable review slots. The reset parameter clears that review slot on entry. For checkpoints, press Continue Free Play and acknowledge results where present.

- [Trainer after victory](http://127.0.0.1:5174/camp-review?identity=receipt&reset&pilot&art=integrated&speed=sequenced), [Dealer](http://127.0.0.1:5174/camp-review?identity=dealer&reset&pilot&art=integrated&speed=sequenced), [Inferno](http://127.0.0.1:5174/camp-review?stop=inferno&reset&art=integrated&speed=sequenced), [Smith](http://127.0.0.1:5174/camp-review?stop=smith&reset&art=integrated&speed=sequenced)
- [Four watchers](http://127.0.0.1:5174/camp-review?identity=camp&level=2&reset&pilot&art=integrated&speed=sequenced), [Caravan](http://127.0.0.1:5174/camp-review?pockets&reset&results&leg=2&assignment=caravan&scene=full&art=integrated&speed=sequenced), [Wanderer](http://127.0.0.1:5174/camp-review?pockets&reset&results&leg=2&assignment=pilgrim&scene=full&art=integrated&speed=sequenced)
- [Guardian](http://127.0.0.1:5174/camp-review?powerBattle=5-draconian-ally&reset&speed=sequenced&pilot), [Scorched approach](http://127.0.0.1:5174/camp-review?identity=road&level=2&reset&pilot&art=integrated&speed=sequenced), [Peaceful conquest](http://127.0.0.1:5174/camp-review?identity=peace&reset&pilot&art=integrated&speed=accelerated), [White conquest](http://127.0.0.1:5174/camp-review?identity=win&level=4&reset&pilot&art=integrated&speed=sequenced), [Engulfment](http://127.0.0.1:5174/camp-review?identity=meter&level=3&reset&pilot&art=integrated&speed=sequenced)
- [Flat materials](http://127.0.0.1:5174/pixel-lab?proof) and [4C inspector](http://127.0.0.1:5174/pixel-lab?method=Hybrid&ms=2380&phone=1)

The new departure is a fresh run. Trainer and Dealer use seeded clock-22 checkpoints. Smith and Inferno use the established discovery journey stops with the integrated visual switch. The initial attempt to reuse the Dealer checkpoint policy for both later stops did not reach their films. Visitors, developed Camp, POWER, high fire, conquest and Engulfment use controlled checkpoints and the actual application components. Older fixtures opt into the artwork explicitly. These captures demonstrate presentation and do not establish natural encounter frequencies. The peaceful capture uses Accelerated because the Standard battle exceeded the initial 40-second fixture wait.

## Drawing and motion

- React context supplies the same decision to the landing logo, prop slots and map. The existing body scope covers portalled portraits. The application supplies paths directly. The inspector retains its own historical comparisons. The previous capability checks and historical renderer remain available.
- The finite line catalog compiles once into horizontal SVG runs. There are 24 landscape families plus the castle, pennant, site and accessory paths. Eleven separate damaged drawings replace the old generic collapse at damage stages 3 and 4. Look for the splintered tree forks, exposed mill post, village doors, clock face and separate gate breach. Simplified B still selects up to 15 anchors subject to clearance. Model B computes marks and reflections on the full geography before projecting the selected indices.
- Filled spans occlude the gear behind the sack. A stepped rope and knot, cover, spine, page lines, metal caps, timber and end grain have separate inks. The existing animation owns the transforms, including the original book and hammer pivots. Native paths move continuously. Sampling the stepped paths through the displacement grid a second time broke roof and book lines. Removing that pass, resolving coverage on individual materials and scoping the legacy ash stroke restored those contours.
- Rounded ROLL CALL retains its shape and gets a hard coverage cutoff. INFERNO uses seven-column glyphs inside the existing animated letter spans with the approved height. Keeping the SVG viewport open prevents fractional clipping of the outer columns. Soft glow, the six palettes, F2 framing, 115% brightness, four fire intensities and the independent Camp canvas remain separate. The foreground, moon and scenery retain their original placement.
- The animated character paths retain their timing and identities. Thin features use the Fine grid with a one-third coverage cutoff. The Dealer uses exactly two physical inks. An antialiased black ellipse over an opaque gold shape yields opaque mixed RGB, which an alpha test alone cannot correct. A local red-channel selection restores black or #FFDB47 before group opacity and surrounding illumination. Other portraits keep their authored interior colors. The Dealer eyebrow remains asymmetric. No effect targets controls, Dice, scores, POWER or ordinary copy.

## Pixel checks

The proof page uses the shared artwork on transparency, deep blue-black and saturated magenta. At DPR 1, 1.25, 1.5, 2 and 3, 60 region checks covered the Dealer, gear, scenery and title. At DPR 1, relying on crispEdges alone left 750 partially covered gear pixels and 7,037 map pixels on the initial proof. A material-local alpha cutoff removed those fringes. Opening the glyph viewport removed the remaining 125 partial title pixels at DPR 1. The final flat proofs had zero partial alpha and zero colors farther than one channel value from their palettes. One-code rounding from premultiplied color conversion remains counted separately in materials.json. Dealer and title matched exactly. The limits apply to the flat materials. The surrounding darkness, halos, settlement fades and reflected light intentionally create intermediate colors.

Review the lossless PNGs at native scale or use the offline gallery. The 4C gear source is the inspector with lighting off. The new crop uses the same inspector camera and lighting with campaign sprite slots. The [six-leg comparison](http://127.0.0.1:5174/docs/playtesting/phase-7f4d/travel.html) uses a controlled Clockwork map with seed lantern-8 and damage bands 123333. Its accelerated sequence of departures is an inspector demonstration. The road and win takes show the campaign path. The previous home, opening, departure, Dealer and White conquest comparisons use the campaign renderer switch. Continuous recordings include the browser startup and use original capture compression.

## Isolated Chromium comparison

Each renderer ran in a fresh Chromium process at 390 × 844 with matching playback, URLs and scene order. Both use the same application build, so the baseline also loads the finite shared module. This isolates the rendering cost and does not measure pre-change bundle weight. Input order, network cache, OS scheduling and GPU warm-up limit single-sample comparisons. The reported p95 excludes the first five frame gaps, while maximum includes them.

| Observation | 4B renderer | Hybrid |
|---|---:|---:|
| Initial JS allocation at first navigation, MiB | 23.62 | 23.79 |
| Cold opening ready from navigation, ms | 830 | 941 |
| Cold opening largest gap, ms | 483.7 | 400.3 |
| Warm opening ready from navigation, ms | 628 | 626 |
| Warm opening largest gap, ms | 16.8 | 16.8 |
| Opening post-GC, MiB | 21.33 | 21.42 |
| Severe Camp post-GC, MiB | 40.23 | 40.22 |
| Discovery post-GC, MiB | 43.41 | 43.37 |
| Visitor post-GC, MiB | 46.27 | 46.25 |
| Guardian post-GC, MiB | 50.34 | 50.36 |
| Guardian p95 / max, ms | 33.3 / 83.4 | 16.8 / 100.1 |
| White conquest p95 / max, ms | 16.8 / 83.4 | 16.8 / 66.7 |
| First / repeated Camp post-GC, MiB | 41.03 / 41.06 | 41.00 / 41.04 |
| Five returns home post-GC, MiB | 43.05 → 44.28 | 43.03 → 44.29 |

Hybrid p95 was 16.8 ms across all eleven windows, including travel and Engulfment. Both renderers had a conspicuous initial interruption. The cold measurement includes startup work and cannot attribute the gap solely to GPU rendering. Physical mobile testing should examine cold starts, short landscape glyphs, the smallest watcher pupils, moving prop edges, White fire contrast and simultaneous competitive animation.

At each of five home returns Chromium reported one document, 531 listeners and zero canvases. Hybrid held at 174 elements and 801 nodes, the previous renderer at 141 and 768. Hybrid opening used 10 SVG elements and 10 filters versus 2 and 8, with one fire canvas each. The extra SVGs are seven living letters and one definition container. The shared atlas is a finite module of path strings. It holds no DOM references or per-frame geometry history. Only small periodic displacement textures are memoized per active viewport. Both cases grew about 1.25 MiB across five returns, so the earlier 21 versus 40 MiB observation is consistent with comparing different loaded scenes. This bounded run cannot exclude longer-term growth.

## Reproduce

Use the repository's monitored, watch-free development server on 127.0.0.1 port 5174 with HMR off. Run each command sequentially from the repository root. The updated 4B campaign suite owns the original journey assertions, matched renderer captures, fresh-process measurement, material plates and additional stops.

~~~powershell
python docs/audits/memory-performance/monitor.py f4dreview node node_modules/@playwright/test/cli.js test phase7f4b.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts
python docs/audits/memory-performance/monitor.py f4dinks python docs/playtesting/phase-7f4d/materials.py
python docs/audits/memory-performance/monitor.py f4dpack python -X utf8 docs/playtesting/phase-7f4d/package.py
python docs/audits/memory-performance/monitor.py f4dgallery node docs/playtesting/phase-7f4d/gallery.cjs
~~~

The archive includes the original WebM streams, lossless browser captures, exact replicated-pixel details, raw frame and cleanup measurements, region counts and SHA-256 manifest. Extract it before opening index.html. Select new for the full opening, receipt for Trainer, opening for the Inferno discovery, meter for Engulfment and win for the White victory.


## Verification

- 105 focused Vitest passes across 14 files. Four opt-in study and search cases stayed skipped (ROAD_STUDY and IDENTITY_SEARCH). Coverage includes geography, propagation, sprite generation, campsite framing, visitor and discovery timing, ownership, competitive checkpoints, conquest and rewind.
- 31 focused Playwright passes in the final batches. These comprise 19 capture and comparison journeys, three responsive and suspension journeys, one isolated performance comparison, one material-plate test, one six-leg test and six existing restoration and production checks. Local mocked ownership, Time Machine, guest reload, rapid Skip, fallback and production isolation passed. One browser worker ran at a time. The controlled six-leg sample showed 0, 0, 0, 0, 3 and 7 selected landmarks affected.
- The final Dealer campaign crop moved from 157 RGB colors including 615 pixels outside the two inks to exactly two colors and zero off-palette pixels. Black includes the background. The color count alone does not measure gaze quality.
- Phone widths 320, 360, 375, 390, 412 and 430, landscapes 667 × 375, 844 × 390 and 932 × 430, tablet 768 × 1024 and desktops 1280 × 800 and 1920 × 1080 passed the opening bounds and cancellation checks. White conquest retained an outlined ivory flag at 320 × 568.
- TypeScript, client and server builds, whitespace and repository inventory passed. Existing build warnings concern chunk size and future native Vite configuration support. No new binary assets. The server on loopback used watch null and HMR false. Through the final rendering runs the largest monitored batch used 1,780 MiB private memory. Minimum available RAM was 8,842 MiB, maximum commit 47.83%, minimum commit headroom 42,734 MiB and peak high ports 401. The separate Vite peak was 389.14 MiB. No safeguard interrupted a workload.
- Physical mobile validation remains assigned to 7G. Full application and Worker suites remain deferred to 7H. No balance, save, economic or competitive investigation was performed.
