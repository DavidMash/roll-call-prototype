# Phase 7D.2A.1 · At the edge of the light

**Recommend F2 with the Balanced foreground, default exposure and automatic distance.** The strongest evidence is the matched pine and house scene. The lowest branches and porch bracket the Trainer and Dealer. The Smith looks across the sack, and the Inferno still looms over the group. On the open riverbank and grassland the figures have fewer height cues and can still read as suspended eyes. Judge those scenes before approving a universal treatment.

[Inspector](http://127.0.0.1:5174/camp-lab) · [Compare three](http://127.0.0.1:5174/camp-lab?view=Compare&pause=1&left=pines&right=houses) · [Original B](http://127.0.0.1:5174/camp-lab?clean=1&frame=Original&left=pines&right=houses) · [F1](http://127.0.0.1:5174/camp-lab?clean=1&frame=F1&left=pines&right=houses) · [F2](http://127.0.0.1:5174/camp-lab?clean=1&frame=F2&left=pines&right=houses) · [F3](http://127.0.0.1:5174/camp-lab?clean=1&frame=F3&left=pines&right=houses)

[Clockwork geography](http://127.0.0.1:5174/camp-lab?view=Map&kingdom=clockwork&chapter=3&round=6) · [Severe map damage](http://127.0.0.1:5174/camp-lab?view=Map&seed=ember-5&kingdom=clockwork&chapter=3&round=2&edge=Woodland&scar=1&pause=1) · [Manual desert](http://127.0.0.1:5174/camp-lab?left=cactus&right=rock&clean=1) · [Watchers](http://127.0.0.1:5174/camp-lab?left=pines&right=houses&guides=1&pause=1) · [Open water](http://127.0.0.1:5174/camp-lab?left=water&right=grass&clean=1)

## Art review

| Treatment | Near ground and sky | Read at phone scale |
|---|---|---|
| Original | Complete map glyphs, stars among the eyes | Strong foreground. The eye line appears above the world. |
| F1 | Fewer planes, open roof and single tree, shallow light | Quietest. Low objects leave the watchers with less implied support. |
| F2 | Offset second trunk, projecting porch, ground contour, selective distant landmark | Best separation between the three planes. The middle remains readable within a glance. |
| F3 | Inward eaves, canopy, lower silhouettes and stronger peripheral falloff | Strongest shelter. Branch and roof lines can become busy when both sides are tall. |

All new studies retain the 35% sack and 65% fire anchors, the approved gear, six phases, sparks and smoke. The Dealer alone uses the alternate brow. Trainer and Smith use their plain and heavy shapes. Inferno keeps its existing crimson filter and larger scale. The stars stay high. Eye placement uses distances above the local floor and framing offsets independent of discovery state. Equipment, hearth and watchers remain separately transformable. The bottom margin is available for future review. There is no Continue button, arrival logic, emergence or service change.

### How geography becomes scenery

The same fitted landscape supplies both views. clearing.ts keeps the nearest group to the source, preferring a different second motif across the marker within 0.8 units of the next nearest distance. The two groups are ordered by x. Source 0 is arrival at marker one. Automatic source otherwise uses the previous Round. The distance option can show a faint third architectural feature from the same fitted map when one exists. Automatic mode reserves it for F2 district scenes. No extra gameplay random draws or writes.

Framing.tsx interprets all 24 map features in local inward-facing coordinates. Trunks and layered branches represent pine, pines and dead. Houses, barn, barracks and ruin use cropped eaves, wall corners and windows. Wall, prison, gate, watch, clock, gear, flag and formation use battlements, bars, arches, partial towers, mechanical arcs and standards. Grass, field, garden and mill use stalks, rails and cropped sails. Peaks and rock use sloping faces. Pond, water and reeds use shoreline reflections. Cactus is the 25th, manual-only motif. It never enters procedural selection. The paired map rings show the original source groups even with manual overrides.

The selector no longer accepts damage. Artwork.tsx retains intact historical symbols only. The Map-only example supplies a synthetic severe band to the real WorldMap for a completed stop, moving the map marker ahead to expose the scar. No severity goes to Scene.tsx. Flame ownership, scoring, district damage and utilization have no influence on Camp. No edits to src/game, the production map, assets or campaign screens.

### Rendering and controls

The inspector in CampLab.tsx offers frame=Original/F1/F2/F3, view=Compare/Scene/Map/Eyes, reach, ambient, shade and warmth percentages, far=0/1, guides=1, and the earlier seed, chapter, kingdom, edge, source, round, left, right, state, individual eyes, moon and fire controls. Frame defaults to F2 for new URLs. Old variant links opt into the historical scene. Use pause=1&ms=1250 to match the review. Double-click toggles clean view, Esc exits, up cycles framing and right cycles outskirts. Guides and controls stay outside clean captures.

Non-scaling strokes in camp.css keep thin lines across aspect ratios. Separate height limits for trunks, structures and low terrain limit stretching. SVG gradients fade the periphery and a mask darkens upper lines. Only the opacity of two warm edge groups follows the existing fire clock. No per-frame scenery rebuild, added particle pool or persistent listeners. Reduced motion holds the fire and lighting together.

## Reproduction

Use the checkout root, installed dependencies, Chrome and PyMuPDF. Stop the retained lab before using the default Playwright setup on 5174. Confirm PID and creation time first. For this local review, creating artifacts/phase-7d2a1/stop tells its monitor to close its own child. Use unique labels on repeat.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
python $m frameTypes node node_modules/typescript/bin/tsc --noEmit
python $m frameMap node node_modules/vitest/vitest.mjs run --maxWorkers=1 clearing.test worldMap.test mapLandscape.test
python $m framePrior node node_modules/@playwright/test/cli.js test phase7d2a.spec --workers=1 --grep-invert "review plates|uninterrupted clips"
$env:CAMP_MEDIA='1'
python $m frameReview node node_modules/@playwright/test/cli.js test phase7d2a1.spec --workers=1
Remove-Item Env:CAMP_MEDIA
python $m frameWeb node node_modules/vite/bin/vite.js build
python $m frameServer node scripts/build-server.mjs
python $m frameSize python scripts/repo-size.py
python $m frameBook python docs/camp/phase-7d2a1/review.py
~~~

tests/phase7d2a1.spec.ts records the full-resolution PNGs, URLs and seven WebMs. The default seed is roll-1ulvv9w-1gxjgop. The damage demonstration uses ember-5, Woodland, Clockwork, Chapter 3, first completed marker. review.py builds the bookmarked PDF, comparison PNGs and archive with this report. The old media jobs are superseded here. Their previous damage controls are retired.

[PDF](../../../artifacts/phase-7d2a1/Roll-Call-7D2A1.pdf) · [ZIP](../../../artifacts/phase-7d2a1/Roll-Call-7D2A1.zip) · [Portrait recording](../../../artifacts/phase-7d2a1/recordings/watchers.webm) · [Other recordings](../../../artifacts/phase-7d2a1/recordings/)

## Verification

- Source baseline 26ab2fb on dev. The inspector implementation is 47473c6, with compact-view eye clearance and the media and browser regressions in b07b77d. The production map, route registration, gameplay revision, world destruction, campaign, saves, Daily and cloud paths are untouched. No added binary dependencies.
- Nine Vitest checks across the selector, terrain fitting and world-map suites. The selector checks seven Kingdoms × seven outskirts × arrival and six destinations. It takes neither damage nor Chapter progression data. The map tests retain severe damage, Chapter 1 protection, save and rewind checks.
- The browser toggles a severely scarred map, checks the scar actually exists, and compares lossless pixels of the paused Camp before and after. Identical. All five discovery states preserve the environmental subtree and the earlier eye transforms. All 25 choices render. Eye guides are absent in clean view.
- Three frames × twelve CSS sizes for the matched pines and houses view. The test samples path geometry against the eye rectangles with a three-pixel margin, checks star placement and leaves the bottom 11% free of primary equipment. Sizes are 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Initial tablet inspection found the Trainer close to the tie. The final vertical clearance increases gradually over compact widths, without moving the foreground.
- Development iterations exposed a JSX delimiter error and unused preview test imports. Both were corrected. The first combined recording job timed out waiting for the woodland scene. The cause was not isolated. The final seven independent recording tests passed on a fresh server, including a 540×1170 portrait clip. Both old and new servers had HMR off, watch null and zero watched entries. Final runs used the normal Playwright configuration with global setup omitted to reuse the independently monitored server. For smaller batches select the new spec with -g "uninterrupted clip" and -g "review plates" separately, and use --grep-invert "review plates|uninterrupted clip" for the remaining tests.
- The final renderer observed 136 stage descendants including 135 SVG descendants (one is the embedded canvas). Reflection opacity changed under playback and the entire frame stayed identical under reduced motion. Existing Standard timing, independent blinks, pause/resume and canvas cleanup are covered by the earlier browser regressions.

- Final results were 9 focused unit/integration tests and 14 Playwright tests (2 prior, 4 new behavioral, 1 still capture, 7 clips). TypeScript and production client and server builds passed. No inspector markers in the three emitted JS bundles. Existing Vite loader and bundle size warnings remain. All seven VP8 clips decoded with ffmpeg. The repository size inventory found no duplicate binaries. The comprehensive application and Worker suites remain deferred to Phase 7H.
- Browser intervals over 8.1 seconds were 16.7 ms median, 16.9 ms p95 and 17.0 ms maximum. All four blinks observed. After 7, 14 and 21 changes of seed, Kingdom, watcher count and scene mounts, Chrome reported one document, 1,796 / 1,802 / 1,799 nodes, 352 listeners each and 18.47 / 19.03 / 19.08 MiB post-GC heap. Small bounded sample only. Contrast at low display brightness, physical-device suspension and mobile Safari compositing remain unverified.
- Sequential monitored verification through capture and builds peaked at 1,775 MiB private process tree, minimum available physical 10,346 MiB, minimum commit headroom 42,028 MiB, maximum commit utilization 48.69%, peak distinct high ports 363. No resource interruptions. The retained server is separately sampled every five seconds with an additional 1,500 MiB private stop. PID 25448, started Dec 27 at 23:30:51 EST on 127.0.0.1:5174. Initial / peak / post-test private 3.57 / 324.29 / 210.22 MiB and 247 post-test handles. Verified the revised height calculation in the served Scene module after restart.
- The review generator checks every source screenshot against the URL manifest, validates freshness against source and the capture test, reopens all bookmarked pages, rasterizes each comparison sheet and checks ZIP membership, CRC, embedded report and PDF bytes. Artwork and diagnostic logs stay outside Git.

The remaining decision is artistic approval of F2, particularly in open settings and the strength of edge lighting. No work on Phase 7D.2B is included.
