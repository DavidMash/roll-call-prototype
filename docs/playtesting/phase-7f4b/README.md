# Phase 7F.4B · Firelit campaign

## Decision

Use medium scenery and equipment, fine eyes and smooth illumination in development Free Play from revision 34. The extra 15% height gives INFERNO a more legible silhouette at 844 × 390. The width, counters, Orange starting fire and clearance below the moon survive the change. Compare classic390 / tall390 and classic844 / tall844. The small watcher gaze shifts are still the least obvious detail.

The first view uses the run's actual Chapter 1 departure and moon, no watchers, balanced F2 and 115% surroundings. Camp fades in over 600 ms. ROLL CALL enters over the next 600 ms. Seven flights start at 900–1,500 ms with 600 ms travel each. Hold through 3,200 ms and fade through 3,500 ms. Accelerated halves the clock. Reduced motion fades stationary letters. Instant and restored entries use the existing bypass. Skip, restart and return remain under Prologue and the campaign playback queue.

## Rendering and corrections

- Shared Grid, Opening, land and art.css serve the campaign and inspector. Small periodic displacement textures follow viewport dimensions and DPR. The scope reaches portalled character artwork. Text, markers, scores, Dice and controls stay outside the illustrated selectors. Missing SVG filter support retains the original presentation.
- Simplified B keeps the original route, placement and clearance budget. Project marks and warmth by source index only **after** calculating Model B propagation on the full map. Refine selected roofs, pines, walls, ridges and ash strokes. The ivory flag has a dark under-stroke. Compare the paired village, peaks and white frames.
- The shared clearing passes the injected cinematic children, visibility and ceiling through to Scene. Early extraction hid the discovery layer. The regression checks now require the emerging artwork. The Orange identity variables also survive title opacity changes. The existing Camp film clears before the service menu. There was no separate illustrated menu backdrop to replace.
- The home mark keeps its existing Free Play ownership. Daily, Scenario and older run presentations retain their own behavior. No changes to rules, POWER, campaign randomness, saves, commands, revisions or live activation. No Guardian preview.

## Local review

Use the monitored watch-free server on port 5174. These reset only isolated development review slots. Select Free Play for the fresh seed or Continue Free Play for saved checkpoints. Acknowledge results when prompted.

- [New Free Play](http://127.0.0.1:5174/camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced) and [original](http://127.0.0.1:5174/camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced&art=original)
- [Trainer](http://127.0.0.1:5174/camp-review?identity=receipt&reset&pilot&art=integrated&speed=sequenced) and [Dealer](http://127.0.0.1:5174/camp-review?identity=dealer&reset&pilot&art=integrated&speed=sequenced)
- [Caravan](http://127.0.0.1:5174/camp-review?pockets&reset&results&leg=2&assignment=caravan&scene=full&art=integrated&speed=sequenced) and [Wanderer](http://127.0.0.1:5174/camp-review?pockets&reset&results&leg=2&assignment=pilgrim&scene=full&art=integrated&speed=sequenced)
- [Guardian](http://127.0.0.1:5174/camp-review?powerBattle=5-draconian-ally&reset&speed=sequenced&pilot), [White conquest](http://127.0.0.1:5174/camp-review?identity=win&level=4&art=integrated&pilot&reset&speed=sequenced) and [transformation](http://127.0.0.1:5174/camp-review?identity=meter&level=3&art=integrated&pilot&reset&speed=sequenced)
- [Inspector](http://127.0.0.1:5174/pixel-lab?letters=tall&ms=2380&phone=1) accepts letters=classic and outlines=baseline for the earlier treatments.

New, wide, reduced and instant are fresh coal-8 journeys. Trainer and Dealer use clock-22 campaign checkpoints. Other films are controlled campaign components, including an isolated severe visit without a pending visitor, an allied battle, late fire and conquest. Older Quest, Camp and meter fixtures opt into the art only via the review route. Paired title and map details use the inspector. The clips are separate uninterrupted journeys, not a single continuous playthrough.

## Focused verification

102 checks passed in 13 Vitest files. Four opt-in road and seed searches stayed off. All 21 integrated browser checks passed across bounded batches, including the 14 captures. Coverage includes the ordinary guest URL, fresh and resumed Free Play, home color reset, simulated suspension, rotation, repeated Skip, Instant, reduced motion and unavailable SVG filters. The opening matrix uses the twelve established sizes from 320 × 568 through 1920 × 1080 with DPR 1, 1.25, 2 and 3 distributed across them. Other scenes were sampled primarily at 390 × 844. Controlled cases use their own save seeds. The final conquest capture explicitly acknowledges earnings before observing the flag.

### Chromium frame intervals

390 × 844, original then integrated, same browser. Values are milliseconds. Median 16.7 and steady p95 16.8 in all 22 windows after excluding five startup frames. Maximum includes startup.

| Window | Original max | Integrated max |
| --- | ---: | ---: |
| First opening | 150.2 | 116.9 |
| Warm opening | 16.9 | 16.8 |
| Travel | 200.2 | 16.8 |
| Severe visit | 200.2 | 16.8 |
| Trainer, ordinary Camp, Caravan | 16.8 | 16.8 |
| Allied battle | 100.0 | 83.3 |
| Conquest | 66.8 | 33.3 |
| Transformation and return visit | 16.8 | 16.8 |

These are short animation windows after the scene selector appears. The recordings cover the full first departure. Browser caches and scene order preclude a cold GPU speedup claim. Two integrated opening frames and one battle frame exceeded 50 ms. Post-GC opening heap was 39.52 MiB versus 20.92 MiB original. The integrated opening also loads the illustrated Camp. The allied window reached 50.09 MiB. Five same-page Camp returns held at 140 elements, 223 DOM nodes, 352 listeners and zero mounted canvases. Heap rose from 24.25 to 25.34 MiB. This short check cannot rule out slow growth. See frames.json and cleanup.json for surface sizes and per-window counts.

Reproduce sequentially from the repository root with the supervised watch-free server running. Use the existing Playwright external config and one worker. The generator removes only leading blank browser frames and compares every remaining decoded frame. It renders every PDF page, checks bookmarks and links, and verifies the ZIP against SHA-256.

```powershell
python docs/audits/memory-performance/monitor.py f4bjourneys node node_modules/@playwright/test/cli.js test phase7f4b.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts
python docs/audits/memory-performance/monitor.py f4bpackage python -X utf8 docs/playtesting/phase-7f4b/package.py
```

Physical GPU stalls, fine eyebrow motion and fractional sampling on real devices remain for 7G. Comprehensive browser and Worker runs remain for 7H.

## Build and compatibility

TypeScript and both production builds passed. Six additional Playwright regressions passed covering mocked cloud ownership across devices, rewind, opening interruption and restoration, Daily and Scenario color isolation, rapid Skip and production-route isolation. No live accounts were used. The size scan found no duplicate binaries. Existing Vite chunk-size and config loader warnings remain.

Through the build and test batches the monitor observed 1,947.3 MiB peak private workload, at least 8,745 MiB available RAM, 49.21% peak commit utilization or less, 41,604 MiB minimum commit headroom and at most 280 distinct high ports. The independent review server peaked at 359.62 MiB during these checks. No thresholds were raised.
