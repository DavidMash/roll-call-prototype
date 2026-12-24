# Phase 6F.2 · The living map

The Chapter map now uses the approved B composition and 120% lighting in campaign play. The [6F.1 comparisons](../phase-6f1/README.md) remain available in the development inspector. This addresses the scenery density, scale and grid observations in [N14](../../playtesting/phase-6a/notes.md). The rule for when the world changes still comes from the [5D evidence model](../phase-5d/README.md).

## Review locally

[Campaign with the playtest seed](http://127.0.0.1:5174/?seed=roll-1ulvv9w-1gxjgop) · [Adopted Militant](http://127.0.0.1:5174/map-lab?damage=0) · [Previous](http://127.0.0.1:5174/map-lab?density=A&light=off&damage=0) · [Original B](http://127.0.0.1:5174/map-lab?density=B&damage=0) · [Historical A/B/C](http://127.0.0.1:5174/map-lab?compare=1&damage=0) · [Repeated homes](http://127.0.0.1:5174/map-lab?kingdom=hypnotized&seed=row-1&edge=Village&damage=0) · [Burned farms](http://127.0.0.1:5174/map-lab?kingdom=feudal&seed=land-2&chapter=3&edge=Farmland&damage=3&round=6) · [Moderate damage](http://127.0.0.1:5174/map-lab?kingdom=militant&seed=land-5&chapter=3&edge=Woodland&damage=2&round=6)

Use a fresh browser profile for a new campaign. A seed reproduces geography, while decisions determine damage. The lab is independent of saves. Use Composition to switch styles, Lighting for off, reduced, historical, approved or increased, and the existing grid, replay, progress and clean controls. Explicit density=A/B/C retains the previous comparison geometry. Damage previews use the new damage treatment. All lab controls stay behind the existing DEV route.

Local [PDF](../../../artifacts/phase-6f2/Roll-Call-6F2.pdf) and [ZIP](../../../artifacts/phase-6f2/Roll-Call-6F2.zip) include 37 labeled sheets in 11 sections. A–H use browser-rendered atlas comparisons including all seven previous and adopted designs, 100/120/150% light, four damage levels and 800px landmark details. I–K use the real campaign shell, including [before/after Chapter 3](../../../artifacts/phase-6f2/sheets/I3.png) and [landscape correction](../../../artifacts/phase-6f2/sheets/K4.png). The ZIP adds full-resolution stills, a configuration manifest and five recordings.

- Inspector [Chapter 1](../../../artifacts/phase-6f2/recordings/route.webm), [later travel with damage](../../../artifacts/phase-6f2/recordings/fire.webm) and [reduced motion](../../../artifacts/phase-6f2/recordings/reduced.webm) advance all six destinations. They isolate map travel and omit intervening gameplay.
- Campaign [Treasury](../../../artifacts/phase-6f2/recordings/treasury.webm) and [castle](../../../artifacts/phase-6f2/recordings/castle.webm) start from reconstructed Camp decisions, use Standard playback and end at the player decision.

## Color and composition

The lower-left Treasury light at 24% 74% starts at 15.6% opacity and fades to transparent at 43% of the farthest-corner radius. The upper-right Guardian at 78% 22% starts at 16.8% and fades at 42%. These are the two static historical circles on #090d10, with only their intensity multiplied by 1.2. The actual Chapter plan supplies the colors throughout travel. The gold #ffe181 Treasury symbol identifies the destination type across all Treasuries. The Mint's green #64CEA7 is its own primary. Both mappings are intentional in the existing code. Special icons now use radial backing that fades out by 72% instead of a dark rectangle. Numbered stops retain 78% backing.

Treasury and Kingdom columns are independent catalogs, not fixed pairings.

| Treasury | Lower left | Kingdom | Upper right | Environmental cues |
|---|---|---|---|---|
| Royal Bank | #E4B840 | Draconian | #22C7E8 | Enclosed barred blocks, gate and tower neighbors |
| Tax Office | #32B982 | Clockwork | #D4A352 | Gear and clock pairs, aligned plots |
| Gold Mine | #C87C50 | Hypnotized | #B962EE | Repeated rows of three identical cottages |
| Royal Vault | #759FCA | Corrupted | #98B745 | Pools beside bare trees and broken roofs, in original cool/green ink |
| Royal Mint | #64CEA7 | Vassalized | #985ACD | Banners above small homes, gates beside flags |
| Archive | #D1BE95 | Feudal | #DBB15E | Plots at mill bases, barns beside fields |
| Foundry | #EE8144 | Militant | #BD4351 | Aligned barracks and flag formations, crenellated walls with towers |

RunMapTransition memoizes a cosmetic pass over the existing geography. mapLandscape.ts relates plots within 1.95 grid units, keeping outskirts and districts separate. Clockwork and Militant attempt half-unit alignment only when safe. Related paths share an origin and inverse stroke adjustment. A group can contain several structures. Inspector and campaign now use the same React sizing and light implementation. No new assets or random draws.

The original route and candidate ordering remain intact. Wide groups shrink before crossing the border, another group or the road. The scaled envelopes leave 39 SVG units around stops, 13 along all segments including future ones, and 3 between groups. Existing detour midpoint barriers get first choice and may shrink to 80%. Crowded sites can be skipped. The comparison uses the same road-0 through road-39 samples, Chapters 1–40 for each Kingdom.

| Metric | 6F.1 | Adopted |
|---|---:|---:|
| Routes passing | 280 | 280 |
| Mean B groups | 19.99 | 19.975 |
| Mean scale | 130.45% | 130.44% |
| Occupied detour midpoints | 608/680 raw candidates | 598/680 fitted (87.9%) |
| Mean / median / max leg | 3.282 / 3.162 / 5 | unchanged |
| Fallback matches | 0 | 0 |

Ten raw midpoint candidates did not fit. The count measures exact centers, not every obstacle near a shortcut. No destinations moved. The 9×9 grid, six stops, seeded outskirts, Quest independence, repetition guards, straight dashes and 1.2 s movement plus 0.2 s arrival remain intact.

## Local destruction and replay

chapterDamage remains authoritative. Only committed qualifying human usage on completed sites counts. The renderer independently suppresses Chapter 1. Above ×1 a single tip appears by the stop. At ×2 two tips accompany one nearby eligible landmark within 1.55 units. At ×15 three tips accompany up to two within 1.94. The old fourth marker tip has shifted toward the landscape. If no landmark qualifies, only the site burns. Fire centers avoid the travel line, including its moving diamond. The study found space for three tips at all 1,400 departure sites.

Nearest-first selection is stable. Overlap uses maximum damage once per landmark. Faint interrupted outlines mark moderate damage. Severe damage removes branches, roof sections, crenellations, blades or field rows, with broken strokes on other structures. Warm embers distinguish player damage from inherent Corrupted decay. Water, rock, ponds and peaks do not burn. Reduced motion preserves static flames. No new save field, progression rule, gameplay RNG call or replay command. Development Free Play remains revision 22. Production default 21 and historical rulesets are unchanged.

The private revision 21 archive was replayed before actions 50, 190 and 401, then NEXT ROUND was pressed in the application. All three original routes matched. First three completed sites at the Round 4 review point:

| Chapter | Outskirts | Damage | Route |
|---|---|---|---|
| Clockwork · Archive | Foothills | 0, 0, 0 | (0,0) (0,2) (0,5) (4,5) (6,5) (8,8) |
| Militant · Mint | Riverside | 0, 0, 0 despite Flame ownership | (0,0) (5,0) (5,5) (7,4) (6,8) (8,8) |
| Corrupted · Tax Office | Village | 1, 1, 1 | (0,0) (1,3) (4,3) (2,5) (6,5) (8,8) |

Moderate and severe examples are separate inspector fixtures. No events were added to the archive. The first Inferno discovery and evaluation code are untouched.

## Presentation and verification

Portrait and desktop retain the centered square, header and separate inspection buttons. The first 844×390 replay with the Flame strip clipped the bottom of the atlas and both controls. Short landscape now places the information alongside a 202px square. Captured widths at 320×568, 390×844, 430×932, 768×1024 and 1440×900 were approximately 292, 362, 402, 733 and 566px. Tall phones retain generous dark space. Keep that space for now and review perceived brightness and small landscape details on physical devices.

- TypeScript and production client/server builds passed. Existing Vite config and chunk-size warnings remain. 73 tests passed in seven files including route, rewind, Quest, Kingdom, local cloud sync and server Daily replay. No live account operations. The first new unit filename was outside discovery and was corrected to .test.tsx.
- Three baseline replays passed. Seven of eight first-pass responsive cases passed. After the clipping fix all eight passed on a restarted server, plus two arrival recordings. Five existing map browser cases passed including the new landscape regression, keyboard inspection, fresh entry, Time Machine, reload, committed damage and castle arrival. The account and Worker suites beyond the focused local checks remain deferred to integration.
- 64 inspector configurations, repeated travel, controls, scrub/reload, viewport changes and reduced motion checked in Chrome. Four 1.45 s replay windows produced 88 frames each, p95 16.7–16.8 ms. After warmup, 796 DOM nodes, 341 listeners, 138 SVG descendants and 19 animation objects were stable. Post-GC JS went from 18.98 to 19.32 MB. No accumulating SVG trees observed. Bounded desktop measurements cannot establish long-session or mobile GPU behavior.
- Roll Call loopback guest Vite was verified by checkout, command line, process creation and idle listener before replacement. First updated PID 53504 peaked at 288 MiB. Final PID 19580 started 2026-12-23 15:42:48 EST with watch null, zero watched entries and HMR off. Checked served TSX, landscape and CSS including the new grid before captures. Independent initial/peak/final private memory 121/309/213 MiB, final 262 handles. Sequential workload peak 1,453 MiB private, minimum available RAM 9,962 MiB, peak commit 39,708 of 81,904 MiB, peak 285 high ports. Repository-size scan, archive CRC and whitespace checks passed. Generated evidence stays ignored.

## Reproduction

Use the [watch-free guest command](../../audits/development-server-memory/README.md) once and restart after application edits. Replace the PID and labels as needed. The wrapper samples that separate process and invokes the established repository monitor. The archive is required only for campaign replays. A full rebuild of the historical plates also needs prior0–2 captured with MAP_BEFORE=1 on 6cffb2c and the retained first-pass clipped.png. These private inputs are not tracked.

~~~powershell
$d='docs/world-map/phase-6f2'
$a='artifacts/phase-6f2'
$server=19580
python $d/monitor.py $server reviewTypes node node_modules/typescript/bin/tsc --noEmit
python $d/monitor.py $server reviewClient node node_modules/vite/bin/vite.js build
python $d/monitor.py $server reviewServer node scripts/build-server.mjs
python $d/monitor.py $server reviewTests node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/components/mapLandscape.test.tsx src/dev/mapStudies.test.ts src/game/worldMap.test.ts src/game/kingdoms.test.ts src/game/chapterRewind.test.ts src/cloud/cloudSync.test.ts server/dailyRunVerifier.test.ts
python $d/monitor.py $server reviewCampaign node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/final -g 'view [0-7]'
$env:FILM='1'
python $d/monitor.py $server reviewFilm node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/film -g 'view [89]'
Remove-Item Env:FILM
python $d/monitor.py $server reviewAtlas node $d/capture.mjs
$env:PYTHONPATH='artifacts/phase-6e3/lib'
python $d/monitor.py $server reviewBook python $d/package.py
~~~

Packaging uses Pillow, ReportLab and Windows Segoe UI. Existing tests/worldMap.spec.ts ran through an ignored copy with relative imports and the Phase 5D output path redirected to preserve prior evidence. No rollout or deployment.
