# 7F.4A · A firelit opening

Local development comparison starting from 6dec023. Use [the inspector](http://127.0.0.1:5174/pixel-lab) and watch `clips/rise.webm` first. The review folder is `artifacts/phase-7f4a/`. Pixel.pdf has bookmarked comparisons and links. Pixel.zip also contains full-size PNGs, WebMs, this guide, timing data and SHA-256 checksums.

## Decision

Choose **Medium scenery and foreground, Fine eyes, Simplified B and smooth light**. Use C for the opening. The fire gives the letters a clear origin. The floating I is already traveling left as the last letters lift almost vertically. This works with the off-center fire and requires no additional gesture. B is the natural reduced-motion alternative. The familiar isolated A mark retains the cleanest silhouette but lacks a sense of place.

Keep the 3.5 s timing. The clearing fades up over 600 ms. ROLL CALL enters from 600–1,200 ms. The seven Logo B glyphs leave at 900–1,500 ms, 100 ms apart. Each takes 600 ms with a quadratic ease out. The title holds from 2.1 to 3.2 s and fades over 300 ms. The actual departure renderer starts with a lit site, leaves crossed logs and ash, then draws the first dashed route. The reference seed coal-8 pairs a pine with houses in the Hypnotized Kingdom. The prototype always starts Orange with an ordinary fire, moon one and no discovered entities.

| Review | What to look for |
| --- | --- |
| [Opening A/B/C](http://127.0.0.1:5174/pixel-lab?compare=opening&phone=1) | Same geometry and clock. Use classic, fade, rise, fast, wide and still clips to compare motion. |
| [Camp grids](http://127.0.0.1:5174/pixel-lab?scene=camp&compare=grids&phone=1&ms=1300) | Medium retains the book binding and hammer outline. Coarse breaks the small eyebrow. |
| [Glow](http://127.0.0.1:5174/pixel-lab?scene=camp&compare=lighting&heat=3) | The stepped alpha bands draw attention to the edge of the glow. Prefer smooth falloff. |
| [Village](http://127.0.0.1:5174/pixel-lab?scene=map&seed=lantern-8&kingdom=draconian&edge=Village&compare=density&damage=122330&leg=6) | Change damage to 000000, 111110 or 333333 and leg to conquest. |
| [Travel](http://127.0.0.1:5174/pixel-lab?scene=map&leg=all&seed=lantern-8&damage=123330) | Six segments. Select quest, merchant or police to stop at a sign. |
| [White fire](http://127.0.0.1:5174/pixel-lab?scene=map&kingdom=vassalized&edge=Rocky+wilderness&seed=lantern-8&leg=conquest&heat=3&hue=white&damage=333333) | The ivory flag is still separate above the white core. Contrast is tightest here. |
| [Cast](http://127.0.0.1:5174/pixel-lab?scene=sheet&ms=2300) · [Wanderer](http://127.0.0.1:5174/pixel-lab?scene=eyes&actor=pilgrim&pose=pleased&compare=grids&large=1) | One curious pair turns into two delighted arcs. Check Severus’s lids and the Dealer’s asymmetry at small sizes. |
| [Dealer](http://127.0.0.1:5174/pixel-lab?scene=discovery&discovery=Dealer) · [Caravan](http://127.0.0.1:5174/pixel-lab?scene=visitor&visitor=caravan) | Existing Camp films. The settlement mode uses a controlled delivery example. |
| [Allied battle](http://127.0.0.1:5174/camp-review?reset&powerBattle=5-draconian-ally&pilot&pixelArt=fine&speed=sequenced) · [Engulfment](http://127.0.0.1:5174/camp-review?reset&identity=meter&level=3&pixelArt=fine&speed=sequenced) | Isolated campaign fixtures. Continue Free Play. Take the Deal in the second fixture. Only portraits opt in here. |

Controls write the URL. Select the scene first. Grid sets scenery, front independently controls gear and lettering, eyes sets portraits and watchers. Match follows grid. Use ms to freeze a frame, from to resume, stagger and flight in milliseconds, top in percent and pace as duration percent. The 390 control fixes each panel to 390 × 844. Clean hides the inspector, capture=1 also hides Skip, and Escape returns to controls. Fullscreen uses the browser API. The timeline samples presentation time. Some native portrait and dialogue transitions restart when a panel remounts. Use continuous clips to judge cadence.

## What changed

- The development entry loads src/dev/pixel/Lab.tsx only at /pixel-lab. ReviewEyes adds an explicit pixelArt option to /camp-review. No ordinary campaign route, Rive asset, gameplay command, save format, reward, POWER setting, revision registration or Guardian preview changed. Development remains 34, production and Daily defaults 23.
- Grid.tsx builds small periodic offset textures on dimension or layer changes. A tiled SVG displacement samples the center of each cell. There is no per-frame artwork export, decode, readback or full-screen canvas. Pitch at 390 px is 1.5, 2 or 3 CSS px, rounded to half physical pixels and scaled by the shorter dimension with a 2.5× bound. Half-step pitches can alternate physical widths. The first landscape pass lost the INFERNO counters at 932 × 430. Scaling from the smaller edge and lowering the mark four percentage points kept the moon clear and the letters distinct.
- CSS targets the existing scene groups, portrait wrappers, title ink, map terrain, route marks and sites. Light gradients remain continuous in the default view. The alternative quantizes Camp illumination. Detailed local flame halos embedded in the map artwork share the local sample grid. The original animation clocks, expressions and fire canvas remain in use. Functional labels and signs stay sharp.
- Camp uses intact F2, Balanced foreground, 115% ambient, six moons and four heat settings independent of the six palettes. Orange, Red, Blue, Green, White and Purple frames hold heat at 3. The meter and allied examples show existing campaign interfaces on controlled review saves. The opening and travel demonstrations are visual previews, with no campaign write.

## Map comparison

49 matched Chapter 3 maps per treatment, lantern-8 across every Kingdom and outskirts pairing. Full geography generates the seven stops on the 9 × 9 grid and evaluates Model B fire first. land.ts then projects marks and warmth by original index. No new RNG calls influence the campaign. B and C prefer detour barriers, alternate districts and vary motifs. A clearance limit can reduce enlargement near stops, road signs, segments, neighbors or the map edge.

| Composition | Mean groups | Mean scale vs source | Target maximum | Affected / combustible at severe conquest |
| --- | ---: | ---: | ---: | ---: |
| Existing | 19.92 | 100% | 100% | 679 / 786 |
| Simplified | 14.98 | 115% | 125% | 516 / 594 |
| Bold | 11.00 | 130% | 150% | 373 / 439 |

All three retain 22 motifs across the sample. B uses 1.7 local stroke units before scaling and C uses 1.95. The original uses 1.7 after scaling. Pine branches, paired roofs, bars, fields and blades use simpler paths until damage replaces them. Keep B. The village has enough roofs for the fire to spread visibly while an individual burning house reads at phone size. Bold makes isolated towers striking but can leave an unexplained bend or hide an intermediate relay. A preserves the most geographic evidence and has the smallest details. These are comparisons of drawn damage. The unchanged source model continues to own castle ignition, including Guardian-only ignition. No standalone flames are synthesized on omitted buildings.

## Measured behavior

Chromium on this machine, 390 × 844, DPR 1, one foreground page. Each navigation sampled the first rAF timestamp after the panel became visible, the next ten intervals, then 90 established intervals. These are browser scheduling samples. They include development module loading and test harness latency and cannot measure GPU presentation directly. Original and candidate used the same B layout for the map comparison. Medium used Fine eyes.

| Scene | First sampled frame in ms, original / candidate | Largest opening interval in ms, original / candidate | DOM elements, original / candidate |
| --- | ---: | ---: | ---: |
| Opening | 740 / 595 | 400.4 / 83.4 | 177 / 205 |
| Severe Camp | 494 / 479 | 16.8 / 16.8 | 201 / 229 |
| Speaking Caravan | 478 / 496 | 16.8 / 16.8 | 186 / 214 |
| Severe conquest | 495 / 495 | 66.7 / 33.3 | 511 / 539 |
| Moving map | 477 / 480 | 16.8 / 16.7 | 157 / 185 |

Every established sample set had a 16.7 ms median and 16.8 ms p95. None of the 900 established intervals exceeded 50 ms. The largest cold interval varied between passes. Original always loaded first, so there is no basis for claiming a startup improvement. The inspector bounds a single timeline advance to 100 ms to avoid losing the opening on a stall. Check cold GPU startup again on physical phones.

Five cycles of eyes → visitor → map → opening → Camp canceled the previous presentation 25 times. At Camp after GC, CDP reported one document, 1,407 nodes, 437 mounted elements and 349–354 listeners. JS heap ranged from 19.97 to 20.94 MiB and ended 0.55 MiB above the initial sample. The existing fire canvas is 320 × 480, approximately 600 KiB for a single RGBA buffer. No persistent extra canvas was mounted. At phone DPR 1, Medium and Fine use temporary 16 × 16 and 12 × 12 offset textures. The browser’s internal filter surfaces and GPU allocations are outside this measurement.

## Reproduce

Use the repository watch-free server on 127.0.0.1 port 5174 with HMR disabled. Refresh it after source edits. Use the independent supervisor and run one monitored workload at a time from the repository root. Prefix each command with `python docs/audits/memory-performance/monitor.py <unique-label>`. The production isolation case requires a fresh build.

```text
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
node scripts/build-server.mjs
node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/dev/pixel/ src/components/fireTrail.test.tsx src/dev/departure.test.ts src/dev/camp/clearing.test.ts src/dev/camp/discovery.test.ts src/dev/camp/visitor.test.ts src/dev/identity/identity.test.ts src/game/worldMap.test.ts src/dev/conquest.test.ts
node node_modules/@playwright/test/cli.js test phase7f4a.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts
python -X utf8 docs/playtesting/phase-7f4a/package.py
python scripts/repo-size.py
```

The browser spec owns the capture matrix and clip durations. It writes under artifacts only. The PDF builder needs PyMuPDF, Segoe UI, ffprobe and ffmpeg. It checks each page, bookmarks, local links, source timestamps, PNG content, video streams and ZIP checksums. Earlier proof frames are excluded.

## Remaining decisions

Before integration, review the small Dealer brow, Severus’s narrow slits, short-landscape lettering, white castle highlights and the small houses at the edge of a burning group. Fine preserves expressions best. In motion the sampling grid can change which edge pixels are lit, particularly on moving diagonal lids. Keep smooth lighting and test fractional browser zoom, rotation, mobile WebKit filter support, GPU startup and thermal behavior on real devices in 7G. After approval, a future integration could share the layer definitions with existing renderers, keep a vector fallback and bind the opening to the existing fresh-run presentation boundary. No change to home logo ownership, campaign data or encounter disclosure is needed. Comprehensive application and Worker suites remain assigned to 7H.


## Verification record

- TypeScript, optimized client and server builds passed. No inspector route or selector strings were found in the built JavaScript. Both experimental URLs served the ordinary guest landing screen against built assets.
- Nine focused unit files passed with **64 tests**. The three ROAD_STUDY opt-ins for broad geography, fuel and recorded R5 classifications stayed off. The dedicated 49-map matrix checked placements, retained indices, route and sign clearance, five fuel histories, pre-conquest and completed states.
- **10 distinct browser tests passed** across bounded batches. Seven phase tests covered the sheets, matching maps, real isolated portraits, sizing and control behavior, cleanup and timing, motion captures and production exclusion. Three prior regressions covered expression rendering, discovery suspension and Skip, plus visitor pause, rotation and visibility. The isolated campaign case ran twice because two filters matched it.
- Title bounds were checked across 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Additional Camp captures used DPR 1.25, 2 and 3. Unit pitch tests include a fractional width. The artistic choices rely on visual inspection alongside geometry assertions.
- The review contains 16 bookmarked PDF pages, 97 full-resolution screenshots and 12 recordings. The browser starts on a blank white page. Packaging removes only that lead-in, retains all subsequent frames including black fades and compares every decoded frame with the original capture. Raw takes and development proofs stay outside the ZIP.
- Resource monitor samples across development and verification recorded up to 1,796 MiB workload private memory, a minimum of 8,913 MiB physical RAM available, 53.0% maximum commit and at least 38,515 MiB remaining. Distinct high TCP ports peaked at 284. The separate watch-free Vite supervisor recorded a 322 MiB peak on the final server. No resource cutoff occurred. No new binary or generated capture is tracked.
