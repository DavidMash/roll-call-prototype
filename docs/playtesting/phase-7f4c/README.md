# Phase 7F.4C · Ink and illumination

## Recommendation

Choose **Hybrid** for the next designer review. Keep the large, rounded ROLL CALL silhouette and the seven small hand-built INFERNO glyphs. Use native landmarks and the original animated character paths. Keep atmospheric light smooth. The experiment is off in ordinary campaigns. Development stays at 34 and production and Daily at 23.

Start with gallery.html at 1×. Choose the same subject on both sides and enlarge to 4× or 8× to see individual source pixels. The PDF shows composition. Use the PNGs for edge judgments. The recordings show timing. No video frames were used for color measurements.

| Surface | Decision from the captures |
| --- | --- |
| Title | D makes the white R too square and alters the familiar counters. Hybrid keeps the curve. Native INFERNO retains a clearer E, R and O at the small height. Keep the approved 115% height, Orange first fire and 3.5 s opening. |
| Map | D and Hybrid make the pines, roofs, crenellations and open tower doors easier to identify. The two house sizes give the village more depth. C is useful for new line art but merges some bars and small windows. Keep the native castle and ivory pennant under review at the smallest scale. |
| Damage | Broken trees and ruined structures use distinct authored silhouettes. Multiple building families currently share one ruin. Give the mill and tower individual burned silhouettes before broad adoption. The footprint remains attached to the existing feature and its fire. |
| Camp | Keep the original tied sack, book binding and angled hammer under a finer physical stroke policy. D includes authored book and hammer studies. The native book needs a cleaner spine at its resting angle. No new menu illustration. |
| Eyes | Keep canonical geometry, timing and colors. The Dealer needs the asymmetrical arch and the Wanderer needs one continuous arc per eye. D's hand-built brow looks heavy. Prefer the coverage version. Check tiny moving pupils on actual displays. |
| Atmosphere | Retain gradient masks, halo, reflected light, authored transparency and particle fades. Hardening these would flatten the distance between the fire and watchers. |

## How the edge gets soft

1. The browser rasterizes paths and font outlines into coverage samples. A partially occupied pixel is already present before the grid runs. With shadows disabled, the unfiltered ROLL CALL region had 1,944 partial pixels. The isolated Dealer composition had 310.
2. The existing displacement tile changes the sample location. A half-covered source pixel can fill a virtual cell. Its channels do not encode which object owns the sample. The same title crop after A had 2,158 partial pixels. The Dealer retained 310. A displacement pass alone cannot guarantee a hard edge.
3. Alpha thresholding changes coverage. Low-alpha premultiplied RGB may have already lost precision, and adjacent pigments can already have mixed. B's output included wrong RGB values even with binary alpha. Assigning the intended pigment to the resolved mask avoids relying on reconstructed edge RGB.
4. Local transform, filter resolution, fractional origin and browser compositing matter after geometry is authored. An early native reference produced 1,196 partial samples at DPR 1. An explicit final mask and flat pigment per material removed those samples. D's complete white word still had 290 partial pixels on this browser. Actual full scenes also contain legitimate light, interior colors and fades.

### Approaches

- **A** uses the 7F.4B displacement textures, with half-device-pixel rounding. For layer tests glow is switched off separately.
- **B** filters the word, glyph, equipment object, landmark or eye composition separately with a discrete half-alpha cutoff. A thin stroke missed by the initial sample cannot be recovered by this pass.
- **C** resolves eligible static paths at four samples per axis against transparency. Fills use half coverage. Lines use a cutoff scaled by stroke width relative to pitch. Occupied spans become cached SVG paths. Dashed damage retains the original stroke route. Animated paths stay live, use selective physical-pixel edge rendering or a finer cutoff and retain their animation containers. No full-frame CPU pixel loop runs.
- **D** uses integer pen definitions, connected steps and horizontal runs. The finite atlas covers all 24 map families plus destination, gear and eyebrow examples. Native letters inherit the existing containers, colors and transforms. Other animated materials use C. The atlas stores geometry only.
- **Hybrid** uses D's map and small letters, C's eyes, Camp hardware and main title. Native runs stay in object coordinates. Anchors, clearance, layers, winding, colors and Model B propagation come from the map. Only individual art elements are replaced in the lab. The inspector restores styles and removes inserted nodes on cleanup. Before integration, move the inspector's DOM adaptation to declarative sprite slots. Avoid copying these overrides into gameplay.

The shared grid accepts optional finishing nodes and integer-device-pitch rounding. Existing users omit both. At 390 CSS px and DPR 1, Fine moves from 1.5 to 2 physical pixels with integer alignment. At DPR 1.25, Medium rounds 2.5 to 3. This trades a small change in density for fewer alternating column widths. Small objects can still land between device pixels after transform. The live scene zoom magnifies layout. Use the local PNG loupe or offline gallery for true nearest-neighbor display and a one-source-pixel grid.

## Pixel checks

The transparent reference includes a cut-out, circle, diagonal, thin curved line, small eye, adjacent boundaries and overlap. The validation counts partial alpha in a transparent browser PNG and checks every final pixel against the two assigned colors plus black, white or magenta. It compares the positions of both pigments across backgrounds. A scene with intentional light is never tested against this flat palette.

| DPR | A partial | B partial | B off-palette on black | C and Hybrid partial / off-palette |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1,423 | 0 | 106 | 0 / 0 |
| 1.25 | 2,413 | 0 | 44 | 0 / 0 |
| 1.5 | 2,907 | 0 | 374 | 0 / 0 |
| 2 | 2,713 | 0 | 71 | 0 / 0 |
| 3 | 4,325 | 0 | 90 | 0 / 0 |

C and Hybrid share the calibrated reference implementation. Both preserved the two masks on all backgrounds. Hybrid's separate unlit title and Dealer crops each had zero partial alpha at 390 × 844, DPR 1. They still have multiple opaque RGB values. These measurements do not establish perfect color ownership on every moving painted surface.

## Interactive review

The lab uses URL parameters. Select the 390 preset for matched panels and pan horizontally. Set time with the scrubber or ms, then switch method without losing the timestamp. Use the local PNG inspector to sample RGB and alpha. Files stay on this device. Lighting hides atmospheric fields, glow controls lettering and portrait bloom. Some embedded fire effects and gradients remain part of their original layers. The flat reference is the controlled no-light test.

- [A through Hybrid](http://127.0.0.1:5174/pixel-lab?compare=methods&phone=1&ms=2380) · [Play Hybrid](http://127.0.0.1:5174/pixel-lab?method=Hybrid&scene=opening&phone=1)
- [Village](http://127.0.0.1:5174/pixel-lab?scene=map&edge=Village&leg=6&damage=000000&seed=lantern-8&kingdom=draconian&compare=methods&phone=1&ms=2380) · [White conquest](http://127.0.0.1:5174/pixel-lab?scene=map&leg=conquest&damage=333333&hue=white&heat=3&method=Hybrid&phone=1)
- [Unlit Dealer](http://127.0.0.1:5174/pixel-lab?scene=eyes&actor=Dealer&compare=methods&phone=1&glow=off&ms=2380) · [Delighted Wanderer](http://127.0.0.1:5174/pixel-lab?scene=eyes&actor=pilgrim&pose=pleased&method=Hybrid&phone=1)
- [Hardware](http://127.0.0.1:5174/pixel-lab?scene=camp&compare=methods&phone=1&lighting=off&ms=2380) · [Coverage plate](http://127.0.0.1:5174/pixel-lab?scene=reference&compare=methods&phone=1&glow=off&ms=0)
- [Isolated competitive portrait](http://127.0.0.1:5174/camp-review?reset&pixelArt=fine&speed=sequenced&powerBattle=5-draconian-ally&pilot&method=Hybrid). Continue the review Free Play. This opt-in route applies the eye filter only. Its Rive canvases remain untouched.

## Reproduction

From the repository root with the supervised watch-free Vite instance on 5174, run sequentially with separate monitor labels. The offline test expects the generated package. The film test records the live inspector with controls hidden. The home example uses the living LandingMark in isolation. Gallery images are deterministic lab frames. The competitive PNGs are captured through the existing board.

```powershell
python docs/audits/memory-performance/monitor.py edgeShots node node_modules/@playwright/test/cli.js test phase7f4c.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts --grep-invert "offline package"
python docs/audits/memory-performance/monitor.py edgeMeasure python -X utf8 docs/playtesting/phase-7f4c/measure.py
python docs/audits/memory-performance/monitor.py edgePack python -X utf8 docs/playtesting/phase-7f4c/package.py
python docs/audits/memory-performance/monitor.py edgeGallery node node_modules/@playwright/test/cli.js test phase7f4c.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts -g "offline package"
```

The film export strips only the blank leading browser document. Every retained decoded frame must match its capture. The archive checks page rendering, bookmarks, links, PNG dimensions, capture timestamps, ZIP CRCs and the SHA-256 manifest. The working media directory and test logs are ignored.

## Verification and limits

- The clean starting point was dev at 6f3319a. The development revision remains 34. Production and Daily remain 23. There are no changes to campaign progression, settlements, map generation, save or replay data, NPC POWER, scoring, economy or Rive rendering.
- TypeScript, the optimized client build and server build passed. The existing chunk-size warning remains. The optimized route test ignored inspector parameters. Ordinary opening, reload, rapid Skip and SVG fallback were exercised without any experimental method.
- 66 unit tests passed in ten focused files. Three opt-in ROAD_STUDY cases remained off. Browser coverage includes all five methods, the portal-free flat target, isolated layers, real competitive presentation, selector isolation, matched layouts, CSS transforms, simulated page magnification, rotation, six inspector sizes across five DPRs, and the existing twelve-size ordinary campaign opening regression.
- First runs exposed an SVG bounding box compatibility error. Computing bounds from x, y, width and height restored the tiny static path rasterizer. The earlier C path parser clipped the first command in serialized CSS path data. A browser assertion now requires the changed map geometry to be present. The original hard occupancy test also caught the extra edge coverage at final composition. Its strict palette and mask assertions remain in place.
- The standard illustrated viewer still determines scene timing. Inspector control changes rebuild the review frame. The map uses the same seeds and projected propagation. Existing particles and highlights are layered in place. Final filter cost is browser-dependent. Chromium's simulated zoom is not a substitute for desktop browser-zoom or hardware testing. Test Safari and mobile GPUs, small eyebrow motion, shimmer during fast scaling and repeated cold transitions before integration.
- Full application and Worker suites remain for 7H. No physical hardware study, campaign activation, deployment or production account access was performed.

### Exact observations and cost

At y=246 the baseline R edge occupied x=88–89 with #7f8483 between #020a07 and #f8f9fa. Hybrid produced #f7f9f9 at those two columns, then #f8f9fa. This removes the gray band with a one-code-value residual. The left boundary stayed at x=88 over the 38 tested rows and the minimum stem width remained 14 pixels. The isolated brow crop fell from 78 partial samples to zero. With fractional alignment the unlit Dealer frame contained 20 distinct colors versus 14 with integer alignment. A fractional transform brought these to 21 and 16. A separate emulated 125% viewport zoom had 19. These counts include intentional pupil colors.

An additional continuity test detected one empty column in the thin reference stroke at DPR 1, 1.5 and 3. The stage enlarged the SVG beyond its viewBox. Using the actual screen transform for the coverage step restored the line. All five DPRs now pass both the strict background checks and the interior-column check. The last edit only affects the reference target. Its panels and measurements were recaptured. The generator checks earlier frames against the identical non-reference source in 1685bd3.

| Inspector sample | A | C | Hybrid |
| --- | ---: | ---: | ---: |
| First opening ready, ms | 850 | 477 | 399 |
| Repeat opening ready, ms | 41 | 38 | 22 |
| Worst frame interval, ms | 16.9 | 50.0 | 33.3 |
| Final Camp elements / listeners | 515 / 381 | 545 / 381 | 545 / 381 |
| Final Camp post-GC heap, MiB | 20.8 | 20.9 | 40.0 |

The same Chromium process visited A, C and Hybrid in order. Ready includes waiting for the first selector after navigation and triggering the scene. It excludes navigation time. These are cache-sensitive samples, not a speed ranking. All 27 windows had 16.8 ms steady p95 after five startup frames. The longest C frame was during the visitor. The longest Hybrid frame was during the first opening. Samples included travel, static infernal conquest, Camp, animated eyes, discovery, visitor and repeat visits. One zero-area loupe canvas and up to one fire canvas were mounted. The atlas contains 15,577 path characters. C peaked at 20 cached geometries and 19,751 key and path characters, with a 96-entry limit. Hybrid skips the static coverage cache on these journeys.

Hybrid's two Camp measurements held at 545 elements and 381 listeners. Post-GC heap went from 38.4 to 40.0 MiB and the document count stayed at one. The elevated absolute reading deserves another isolated-process check before adoption. There is no evidence here of growth proportional to the number of sprites. This short run cannot exclude a slow leak.

Workloads ran sequentially with one browser or unit worker. Through the rendering and comparison checks peak workload private memory was 2,498 MiB, minimum available RAM 9,285 MiB, peak commit 51.66%, minimum commit headroom 39,596 MiB and peak high TCP ports 400. Independent watch-free Vite peaked at 347.79 MiB on the profiling instance. No safety interruptions.
