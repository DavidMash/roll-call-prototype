# Phase 5D · Chapter travel

[Fresh Free Play](http://localhost:4000/?seed=clock-22) · [Map inspector](http://localhost:4000/map-lab?seed=trail-5&kingdom=feudal&chapter=3&round=6) · [Revision 19 comparison](http://localhost:4000/?seed=clock-22&legacyCampaign=19)

Use a fresh browser profile to keep another Free Play save intact. The inspector can show any palette at any Chapter, including combinations outside campaign eligibility. Select a seed, Chapter, outskirts, Round or damage level. Replay travel, toggle the grid and hidden connections, or read the validation status and coordinates.

| Interactive example | Capture viewport | Local crop |
|---|---|---|
| [DRACONIAN](http://localhost:4000/map-lab?kingdom=draconian&seed=trail-0&round=1) | 320 × 568 | [Map](../../../artifacts/phase-5d/screenshots/draconian.png) |
| [CLOCKWORK](http://localhost:4000/map-lab?kingdom=clockwork&seed=trail-1&round=4) | 390 × 844 | [Map](../../../artifacts/phase-5d/screenshots/clockwork.png) |
| [HYPNOTIZED](http://localhost:4000/map-lab?kingdom=hypnotized&seed=trail-2&round=3) | 768 × 1024 | [Map](../../../artifacts/phase-5d/screenshots/hypnotized.png) |
| [CORRUPTED](http://localhost:4000/map-lab?kingdom=corrupted&seed=trail-3&round=6) | 1280 × 800 | [Map](../../../artifacts/phase-5d/screenshots/corrupted.png) |
| [VASSALIZED](http://localhost:4000/map-lab?kingdom=vassalized&seed=trail-4&round=5) | 430 × 932 | [Map](../../../artifacts/phase-5d/screenshots/vassalized.png) |
| [FEUDAL](http://localhost:4000/map-lab?kingdom=feudal&seed=trail-5&round=6) | 1440 × 900 | [Map](../../../artifacts/phase-5d/screenshots/feudal.png) |
| [MILITANT](http://localhost:4000/map-lab?kingdom=militant&seed=trail-6&round=4) | 375 × 667 | [Map](../../../artifacts/phase-5d/screenshots/militant.png) |

Local evidence includes the [unrevealed start](../../../artifacts/phase-5d/screenshots/fresh.png), [short mobile layout](../../../artifacts/phase-5d/screenshots/short.png), [rewind](../../../artifacts/phase-5d/screenshots/rewound.png), [castle arrival](../../../artifacts/phase-5d/screenshots/castle.png), [Chapter 2 after Camp](../../../artifacts/phase-5d/screenshots/after-camp.png) and [uninterrupted tablet travel](../../../artifacts/phase-5d/recordings/travel.webm). The recording advances the Feudal inspector through all six stops at standard speed. Mixed damage in the inspector is illustrative. The desktop Camp case uses a prepared road-10 Chapter 2 boundary and ×20 Inferno with real scoring. The clock-22 browser test starts at the title, dispatches ordinary actions to the final Camp, grants a test Time Machine, rewinds through the Item UI and replays to the Guardian.

## Rules and persistence

- Fresh development Free Play uses revision 20 because guaranteed opening contact changes deterministic decisions. Chapter 1 remains quiet. Later Chapters bypass only the empty roll. Existing registry weights, eligibility, exclusions and single-use opportunity records still apply, including the Hexer. An empty pool proceeds to Round 1. Production and public Daily defaults remain 18. Existing development revision 19 retains its schedule and historical map. No save schema change.
- The same Chapter plan controls all six destinations. Camp entry updates the authoritative node without a travel presentation. Round retries and outstanding Guardian retries skip repeat travel. Travel takes 1.2 seconds inside the existing skippable three-second map. Only completed and incoming connections render. Inspection pauses auto-continue. Instant and reduced motion show settled geometry.
- Independent addressed map streams use seed, Chapter and Kingdom. Choose four points on the 9 × 9 lattice in at most 40 attempts, then use a validated fallback. Edges span 2–5 units with 2–4 preferred. Check crossings, collinear reversals, two-unit destination spacing and 1.42 units of unrelated marker clearance. Alternate dominant bend and use disjoint consecutive outskirts choices. Terrain first fills detour shortcuts, then samples up to 180 positions for at most 32 features with 0.78 segment and 1.2 marker clearance. The square SVG and buttons share coordinates on every screen.
- No geography or damage arrays are saved. The current destination and canonical human clears reconstruct the display. Reuse Inferno score weighting and historical Flame/Charge identity, including snuffed sources. Ignore removed packages, pre-Burn Score, abandoned attempts and nonhuman evidence. Multiply realized Flame impact by the committed Inferno multiplier, capped for visual classification at the top band. Chapter 1 and multipliers ≤1 stay intact. Above 1 shows one fire, ≥2 shows two and ≥15 shows four. The highest band follows the offering threshold. Moderate and high damage affect scenery within 1.55 and 1.94 grid units respectively. These provisional thresholds have no gameplay effects.

## Files and reproduction

Map generation and evidence are in src/game/{worldMap,engulfment}.ts. Scheduling and revision checks touch quests, effects, rulesRevision, engine, bosses, runBattle, useGame, App, BossEncounterScreen, KingTrial and king. RunMapTransition hosts WorldMap and worldMap.css. main registers WorldMapLab only in development. Regression changes cover worldMap, guardians and engulfment, with older browser traces explicitly pinned in chapters, bossProgression, browser and guardians.

Run one command at a time from the repository root with unique monitor labels.

```powershell
$mon='docs/audits/memory-performance/monitor.py'
$files='worldMap chapterRewind chapterHexer chapterMapLayout chapterInferno chapterContinuation chapters quests kingdoms teaching treasuries merchant guardians engulfment flameEngulfmentUpdate infernoInsights infernoPowers infernoRewards encounterRoutes battlePersistence persistence useGamePersistence runHistoryV2Pass3 npcProgression intervention'.Split(' ') | ForEach-Object { "src/game/$_.test.ts" }
python $mon travelUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1 @files --silent=false
python $mon travelBuild cmd.exe /d /c npm run build
python $mon travelUI node node_modules/@playwright/test/cli.js test tests/worldMap.spec.ts tests/chapters.spec.ts tests/browser.spec.ts tests/bossProgression.spec.ts tests/guardians.spec.ts tests/chapterRewind.spec.ts -g 'short viewport|seven landscapes|fresh development|travel playback|restored Chapter two Camp|Chapter splash leads|desktop Chapter map|local route transition|successful normal encounter|development Free Play|Camp Item restores' --workers 1 --trace off --output artifacts/phase-5d/browser
python $mon travelSize python scripts/repo-size.py
git diff --check
```
