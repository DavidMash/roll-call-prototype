# Phase 6F.1 · Light and landscape

**Recommend B at historical intensity for the next review.** The larger clock faces, flags and barns read sooner at phone size. The Militant landscape still has a river and a mountain between the player and the Treasury. C gives the clearest isolated silhouettes but loses much of that context. Nothing has been enabled in campaign play.

## Review

[Open inspector](http://127.0.0.1:5174/map-lab?damage=0) · [Compare all three](http://127.0.0.1:5174/map-lab?compare=1&damage=0) · [A](http://127.0.0.1:5174/map-lab?density=A&damage=0) · [B](http://127.0.0.1:5174/map-lab?density=B&damage=0) · [C](http://127.0.0.1:5174/map-lab?density=C&damage=0) · [Grid](http://127.0.0.1:5174/map-lab?grid=1&damage=0) · [Diagonal](http://127.0.0.1:5174/map-lab?round=5&density=B&edge=Woodland) · [Heavy damage](http://127.0.0.1:5174/map-lab?round=6&damage=3&density=B) · [Unlit](http://127.0.0.1:5174/map-lab?light=off&damage=0)

The URL follows the controls. Use seed, chapter, kingdom, treasury, edge, round (1–6), damage (0–3 or mix), density, scale (80–200), light (off/reduced/historical/increased), progress (0–100 over travel plus arrival) and grid/future/compare/clean (1). Replay returns to live CSS time. Escape leaves clean mode. Comparison locks preset scales and stacks on narrow screens. Defaults reproduce the second Chapter at Round 4 with illustrative mixed damage. Clear damage to study the geometry alone.

Local [bookmarked PDF](../../../artifacts/phase-6f1/Roll-Call-6F1.pdf) and [ZIP](../../../artifacts/phase-6f1/Roll-Call-6F1.zip) contain 32 pages across A lighting, B Kingdoms, C playtest, D color, E outskirts, F destruction and G responsive views. The ZIP adds native PNG sheets, 73 pairs of atlas and viewport captures, historical frame, controls, URL manifest and [travel](../../../artifacts/phase-6f1/recordings/route.webm), [escalating fire](../../../artifacts/phase-6f1/recordings/fire.webm) and [reduced motion](../../../artifacts/phase-6f1/recordings/reduced.webm) clips. All use real browser renders. The clips advance the six destinations through the inspector with Woodland barriers, including diagonal movement. No saved run is needed.

## Recovered light

Git history locates the two gradients in bc32f11, src/styles.css and src/components/RunMapTransition.tsx. Original accents came from the scheduled Mini-Boss and Boss screen themes. By 35ca721 the component preferred Treasury and Kingdom primaries. Sheet A1 runs that revision's twelve-slot component and CSS with current imported helpers and a synthetic Round 10 event in isolation. The historical shell scaled to 900 × 560 maximum, with a 780 × 390 track and compact padding on small screens. The whole panel entered over 360 ms with a 6px shift and slight scale. The light itself was static.

The procedural map arrived in b100ad2. The old declaration survives underneath the opaque world-travel and atlas backgrounds. The inspector applies both original CSS circles to the square atlas, in normal source-over order on #090d10. Treasury at 24% 74% starts at 13% opacity and fades linearly to transparent at 43% of the farthest-corner radius. Guardian at 78% 22% uses 14% and 42%. Reduced and increased multiply both opacities by 0.6 and 1.5. Off uses the campaign #030608. The changed aspect ratio brings the halos closer to the route. No extra animation, filter, blend mode or gameplay input. Lights persist past the Treasury. Reduced motion retains the static colors.

Treasury primaries in bank/tax/mine/vault/mint/archive/foundry order are #E4B840, #32B982, #C87C50, #759FCA, #64CEA7, #D1BE95 and #EE8144. Kingdom colors below follow guardian(id).primary. Mint against Militant gives the best two-pole separation. Bank with Clockwork reads as one warm field. Increased intensity makes the dark squares under special icons conspicuous, particularly on bright cyan. Reduced nearly loses the Mine against Militant. Keep historical as the reference.

## Scenery and identity

One SVG group may include several trees, peaks, houses or flags. The inspector uses the original ordered scenery, preserving early shortcut candidates and skipping crowded sites for larger art. Conservative radius estimates limit enlargement against the outer edge, all six sites, future segments and earlier groups. Wide groups cap at 148%. Inverse pen adjustment maintains 1.7 SVG units. No second placement algorithm or extra random draw. The clearance readout uses campaign center distances. Tests additionally check the enlarged envelopes on B and C.

| Variant | Target · observed mean | Readability and atmosphere | Geography and damage |
|---|---|---|---|
| A | Up to 32 at 100% · 29.23 at 100% | Most intricate DOS texture. Thin small objects sometimes look like punctuation at 320px. | Strong repetition and many local damage targets. Militant water competes with the road. |
| B | 20 at 135% · 19.99 at 130% | Landmark interiors survive phone scaling. Dark gaps separate roads and flags. | Enough connected scenery for rivers, settlements and damaged neighbors. Still some crowded wall pairs. |
| C | 14 at 165% · 14 at 150% | Boldest signs and most open black space. Large walls sometimes rival a stop. | Excellent individual mountains but fewer cues linking them. Fewer damaged neighbors weaken gradual change. |

| Kingdom | Mobile reading without titles |
|---|---|
| Draconian #22C7E8 | Cyan bars and gates make imprisonment readable in B. A's prisons can resemble fences. |
| Clockwork #D4A352 | Gears and clock faces are the strongest distinctive motif. C makes clocks especially legible. |
| Hypnotized #B962EE | A best preserves the deliberate repeated rows. Sparse garden grids can look like windows. |
| Corrupted #98B745 | Bare limbs and irregular pools read well in B. Scorched ruins can resemble the starting architecture. |
| Vassalized #985ACD | Gates overlap Draconian imagery. C can lose flags, leaving color to do too much work. |
| Feudal #DBB15E | Mills and plots read in B. Farmland on both ends makes the outskirts boundary subtle. |
| Militant #BD4351 | Flag formations distinguish it from other walled realms. B retains barracks without crowding the short diagonal. |

Woodland and Foothills explain a detour immediately. Riverside needs multiple strokes to imply a bank. Grassland and Rocky wilderness leave the largest perceptual gaps. Village and Farmland can resemble the capital. The original generator tries a wall, pines or peaks on the chord midpoint when the middle stop deviates by more than 1.35. In 680 such bends, 608 had a group at that midpoint. This measures occupancy, not whether players recognize a barrier. The fixed route stays clear without illustrating the future road. Keep this inexpensive rule pending review.

## Geography and fire

[Playtest N14](../../playtesting/phase-6a/notes.md) and [reconstruction](../../playtesting/phase-6a/experience.md) match roll-1ulvv9w-1gxjgop. Clockwork / Archive / Foothills has 31 groups, Militant / Mint / Riverside 30 and Corrupted / Tax Office / Village 30. C1–C3 compare unlit and A/B/C at Round 4 with identical undamaged evidence, not historical screenshots. C4 shows (0,0) → (5,0) → (5,5) → (7,4) → (6,8) → (8,8). At action 191 only 5, 5 and √5 were visible. These fill a lower-right L, then turn abruptly. Each of eight intervals spans 52/560 of the square. At 390px the route occupies only 290px, leaving about 50px per side. Standard markers are about 30px and special markers 37px. The short diagonal is about 81px before endpoint clearance. Continuous scenery gives no lattice cues. The longer remaining diagonal returns toward the castle. Keep the layout and hide the grid.

Study in src/dev/mapStudies.test.ts uses road-0 through road-39 at Chapters 1–40 for each Kingdom. All 280 routes passed. Of 1,400 legs, 109 measured 2, 462 above 2 through 3, 614 above 3 through 4 and 215 above 4 through 5. Mean 3.282, median 3.162, maximum 5. Per layout, 49 (17.5%) had consecutive legs over 4, 249 (88.9%) moved left or down at least once, 53 (18.9%) had nonneighbors within 2.5, and 227 (81.1%) left at least one off-axis corner five units or more from the polyline. That last proxy measures open route space, often filled by terrain. Zero matched the forced fallback. No route change recommended.

Campaign chapterDamage still uses canonical human evidence only. Chapter 1 stays intact. Above ×1, from ×2 and from ×15 give one, two and four flames. Moderate and severe mark nearby groups within 1.55 and 1.94 units. F1–F2 use synthetic bands on completed sites only. One orange tip survives the Mint wash, though the Treasury tile masks its base. Four tips remain legible near the castle but dominate when every stop burns. Charred trees already break into stumps. Other features share a broken structure, occasionally incongruous for water. Consider retaining a recognizable outline before adding more glow. No damage changes made.

## Checks and reproduction

Only src/dev/WorldMapLab.tsx, mapStudies.ts and mapStudies.css affect previews. The DEV branch of src/main.tsx lazy-loads the lab. No inspector tokens found in built JS. No campaign writes, rule change, new stream, save change or revision bump. Existing map, Quest, Guardian and rewind tests exercise the shared generation path. Revision 22 is unchanged. The castle browser journey explicitly exercises historical revision 20.

- TypeScript passed after import and tuple typing fixes. Production Vite and server builds passed with existing config and bundle warnings. Four focused Vitest files passed 32 tests. Five browser map cases passed across runs. Four passed initially. The old rewind test asked Instant to show special travel and omitted Begin Battle. Updated tests/worldMap.spec.ts to use Standard for that final leg, verify the arrival and enter Horatio. Isolated rerun passed. Existing rewind, position and five-segment assertions retained.
- Chrome captured 320×568, 390×844, 430×932, 768×1024, 1440×900 and 844×390. All captured squares and stop bounds passed, with no overlapping stop pairs or document overflow. Clean screens omit campaign chrome. Landscape is height-limited. Resize, toggles, travel scrub at 700 ms, reload and reduced motion checked. Reduced motion suppressed atlas animations. No physical-device GPU or OLED test. Comprehensive browser and Worker suites deferred to integration.
- Four 1.45 s replay windows (off, historical, increased, historical) each showed 88 frames with p95 around 16.8 ms. After the first replay, 668 DOM nodes, 340 listeners, 89 SVG descendants and eight CSS animation objects remained stable. Post-GC JS rose from 19.07 to 19.37 MB over those windows. No accumulating SVG tree observed. Rounds and replay deliberately remount the map to reset the 1.2 s travel plus 0.2 s arrival. Static lights add no filter. This short sample cannot establish long-session stability.
- Verified previous idle review owner before replacement. Roll Call guest Vite PID 12684 started 2026-12-23 15:15:00 EST, loopback 5174, HMR off, watch null and zero watched entries. Checked live modules before capture. Private memory 123 MiB initially, sampled peak 326.4, final 221.7 with 262 handles. Monitored batches peaked at 1,220 MiB private, minimum free RAM 10,227 MiB, maximum system commit 41,383 / 81,904 MiB and 257 high ports. No threshold crossed. Repository size scan and ZIP integrity passed. The initial ZIP check needed reopening in read mode. Final labels use explicit UTF-8.

From the repository root use the [watch-free launch](../../audits/development-server-memory/README.md) once. Restart after source edits. Replace the process ID below with that server's PID. Use fresh monitor labels. Python needs psutil, Pillow and ReportLab, with the latter two available locally under artifacts/phase-6e3/lib. The assembly uses Windows Segoe UI.

~~~powershell
$d='docs/world-map/phase-6f1'
$server=12684
python $d/monitor.py $server f1NewStudy node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/dev/mapStudies.test.ts src/game/worldMap.test.ts src/game/kingdoms.test.ts src/game/chapterRewind.test.ts
python $d/monitor.py $server f1NewCapture node $d/capture.mjs
$env:PYTHONPATH='artifacts/phase-6e3/lib'
python $d/monitor.py $server f1NewBook python $d/package.py
~~~

The wrapper calls the repository monitor and samples the separate server during each batch. Browser regressions ran from an ignored copy of tests/worldMap.spec.ts with relative imports and output paths redirected so Phase 5D evidence stayed intact. Use one Chrome worker and the existing base URL. Build commands via the same monitor were node node_modules/typescript/bin/tsc --noEmit, node node_modules/vite/bin/vite.js build and node scripts/build-server.mjs.

**Decisions for review** · Approve the lighting strength and density separately. Decide whether preserving more repeated houses in Hypnotized and keeping distinct damaged silhouettes deserve later work. No campaign adoption, artwork revision or route adjustment in this phase.
