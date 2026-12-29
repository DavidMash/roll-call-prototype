# Kingdom conquest · Phase 7D.4A

**Recommend C with flag B, local 60% darkness and Standard pacing.** On a tall phone the heading sits above the map and the figures below it. On wide screens the whole journey stays on the left. This gives the player a chance to see what happened to the Kingdom even after the accomplishments arrive. The inspector opens on cinematic B as a comparison baseline.

## Review on this checkout

- [Recommended live composition](http://127.0.0.1:5174/conquest-lab?layout=C&flag=B&shade=local&dim=60&speed=sequenced) · [Clean](http://127.0.0.1:5174/conquest-lab?layout=C&clean&speed=sequenced) · [Matched A / B / C](http://127.0.0.1:5174/conquest-lab?compare&at=5350)
- [Five visits](http://127.0.0.1:5174/conquest-lab?sequence&clean&preset=first&layout=C) · [First badge](http://127.0.0.1:5174/conquest-lab?preset=debut) · [Many awards](http://127.0.0.1:5174/conquest-lab?preset=many&at=5350) · [Extreme score](http://127.0.0.1:5174/conquest-lab?preset=extreme&at=5350)
- [Guardian ignition](http://127.0.0.1:5174/conquest-lab?preset=ignition) · [R5 Chapter 5](http://127.0.0.1:5174/conquest-lab?preset=r5c5) · [R5 Chapter 16](http://127.0.0.1:5174/conquest-lab?preset=r5c16) · [Route accent](http://127.0.0.1:5174/conquest-lab?flag=C&at=2370)
- Select a preset, edit fields and apply. Bands run from the first Round to the Guardian, with zero through three per destination. Blank castle and Guardian fields use the projection. Set count as well as selecting preferred badges. Exact integers accept up to 512 digits. Click a figure or badge for details. Use the slider or milestone buttons to share a frozen frame. Remove at to play. Clean removes controls. Fullscreen uses the browser API. The five-visit demo requires Continue at each stop.

Everything here is a development projection. The route is lazy-loaded behind DEV. No game store, command dispatch, live profile or award writer is connected. Changing the seed uses the existing addressed map generator. Neither the current run's RNG nor its history is passed in. Continue ends the preview or moves to the next fixture. Development stays at 30 and production and Daily defaults stay at 23.

## Direction and choreography

One WorldMap per scene, including the existing RoadArt, six completed segments, ashes, live sites and castle. The only additional illumination is CSS. No travel dot, new destination, particle engine or replacement artwork. Both trail snapshots use Model B on the same departure geography. The final tick resolves the Guardian site, including relay effects. An explicit castle override is an artificial contrast test. The intact preset uses this override. Chapter 1 stays peaceful.

The two R5 reconstructions lock seed, Chapter, identity and bands from [the prior projection](../phase-7d3b1/README.md). Both are 333333. Chapter 5 is Feudal, with 17 groups affected on approach and at rest and castle 2 → 3. Chapter 16 is Draconian, with 14 → 15 groups and castle 0 → 3. Figures and badges in all examples are fabricated for layout review. These scenes do not replay a private run.

| Standard clock | Visible beat |
|---|---|
| 0–1.15 s | Existing crowned King departure. The map begins returning at 1.01 s. |
| 1.52–2.14 | Route visible, final model applied at 1.70, newly lit castle fades in. |
| 2.01–2.85 | Extend pole, open cloth, settle to a small periodic flutter. |
| 2.85–3.83 | Unobstructed geography. The localized glint subsides. |
| 3.83–4.61 | Attenuation, heading, colored Kingdom and Chapter. |
| 4.57–5.35 | Hand and Gold, then optional badges. A groups the reveals earlier. |
| 5.35 onward | Explicit Continue. Ambient animation alone continues. |

Quick, Standard and Atmospheric use the same clock at duration factors 0.76, 1 and 1.29. Quick leaves less than three quarters of a second to scan the settled route. Atmospheric suits a first viewing but stretches repeated completions. Accelerated multiplies the selected duration by 0.42. Instant enters the settled state. Reduced motion keeps the fades and freezes ambient movement. Skip lands at the final state and rejects immediate follow-up activation for 440 ms. Repeated keys are ignored. The single frame loop stops when paused, hidden, complete or unmounted. Hidden time is excluded. Scrubbing also seeks the map animations.

## Comparisons

- A keeps the information compact. Its heading and values compete with the middle of the route. B has the strongest title hierarchy and makes good use of tall screens, but fires behind the Hand can distract. C preserves the most geography. On 320 × 568 the compact lines still cross the bottom of the map, especially with three named badges.
- Flag A is clear on sparse terrain. B briefly catches the eye near the castle without replaying the path. It is deliberately subtle over intense fire. C lightens existing dashes together and is easiest to miss on short routes. Keep the ivory cloth and dark keyline across all Kingdoms.
- The capture matrix compares uniform and local 45%, 60% and 75% across first, light, middle, severe, infernal, ignition, intact, rocks, village and woods. Uniform 75% loses the pennant and quiet scenery. At 45% hot sites compete with text. Local 60% preserves the perimeter in B and prioritizes the route in C. The local value describes the strongest portion of the gradient.
- Omit empty awards. Show names for one through three, then inspectable icons through five and an explicit overflow count opening every name. Keep exact Hand and Gold details inspectable. No secrets in the inspector. Before integration check badge touch spacing on real phones, low-contrast Kingdom colors and large accessibility fonts. The content region can scroll independently of the stationary action when necessary.

## Decisions for 7D.4B only

**Greatest Hand.** Use the surviving Chapter's ledger, including the human participant history merged by runBattle. Compare exact hand_scored score.awarded by package identity after removals and reversals. Include ordinary, Treasury, Guardian, Police, Enforcer, hostile Hexer and allied human packages, including genuine automatic Free Plays. Use individual finalized Hands, never a combined chain or NPC contribution. Keep the earliest surviving ledger sequence on ties. Recommend counting retained finalized scores even in failed attempts, excluding reverted packages and abandoned timelines. Use encounter, attempt and participant as well as package identity. Audit the nonQualifyingBattle flag separately because runBattle also marks additional encounters that are valid personal highlights. Do not change the narrower environmental and achievement eligibility tests.

**Gold.** Resolver.addGold updates stats.goldEarned and goldBySource. Snapshot source counters at Chapter entry and compare after the outgoing payout, reconciling against surviving credits. Include settled Treasury credits and balances once, Quest compensation, ordinary and Guardian payouts, Golden Dice, Jackpot, Interest and genuine Item income. Recommend including legitimate merchant and Item sale proceeds as realized income, subject to approval. Round summaries exclude itemSale and cannot simply be summed. Exclude opening cash, NPC wallets, reversed provisional earnings, refunds, theft and restitution. Never sum a credit, Hand side effect and receipt for the same transaction. Check restored source baselines at rewind.

**Badges.** server/gameplayAchievementEvidence evaluates both settled battles and cleared final Rounds with historical fallbacks. Include the victory itself. PlayerProfileModal reads the first pending notification and usePlayerProfiles acknowledges it by key. Pending delivery alone has no Chapter provenance. Correlate the existing award owner and key with mode, run, surviving timeline, Chapter and triggering action. Retain known prior ownership. Show only newly confirmed matches already available at reveal, never speculative secrets. Keep offline evidence pending through normal verification. Later confirmations can use the ordinary notification. Suppress matching popups while the celebration owns them and acknowledge only those actually presented. Never infer new awards from a profile diff, import unrelated modes or devices, revoke a surviving account award on rewind or teach the same badge twice. Where attribution is missing, omit the section and preserve normal delivery.

**Boundary.** Let final scoring, recovery and Last Stand settle first. runBattle distinguishes additional battles from clears, calls settleCompetitiveRound, commits the payout and records battle_settled. Bind one presentation to the winning Final Trial receipt and outgoing roundSummary. After the existing BattleFinish impact and King reaction, present the completed map before the existing summary continuation. Do not repeat the reaction, settle again or issue NEXT_CHAPTER on a timer. Use the outgoing Chapter plan, departure, chapterDamage with persistent history and final fireTrail. Resolver.openShop can enter the next Chapter, reserve presenters, start the Inferno visit and capture the new checkpoint in one transition. Keep evaluation, engulfment choices, first Flame and opening Camp downstream in their existing order. Keep save/cloud writes and Daily replay independent of rendering. A receipt-keyed local dismissal can tolerate replaying the visual on another device. If exactly-once cross-device acknowledgment requires an authoritative gate, version that state and command separately, preserve older replay, and attach it to the surviving timeline. No new rules revision is needed for a read-only overlay.

## Reproduce from the checkout

The review directory is artifacts/phase-7d4a. Reuse the current server if its source is current. For a new session with port 5174 free, use the existing watch-free launcher with its output path redirected. Preserve previous evidence before recapture. Use a second console for tests. Create the stop sentinel in the review directory to close that session.

~~~powershell
$out = 'artifacts/phase-7d4a'
$tools = 'docs/playtesting/phase-7d3e3c'
New-Item -ItemType Directory -Force $out
Copy-Item "$tools/serve.mjs" $out
(Get-Content -Raw "$tools/watch.py").Replace('artifacts/phase-7d3e3c',$out) | Set-Content -Encoding utf8 "$out/watch.py"
python -B "$out/watch.py"
~~~

Use unique monitor labels for subsequent executions. Run sequentially, stopping on any error. Opt in to media only for a new review.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m conquestTypes node node_modules/typescript/bin/tsc --noEmit
python $m conquestUnit node node_modules/vitest/vitest.mjs run --maxWorkers=1 conquest.test departure.test worldMap.test chapterMapLayout.test fireTrail.test mapLandscape.test
python $m conquestClient node node_modules/vite/bin/vite.js build
python $m conquestServer node scripts/build-server.mjs
$env:CONQUEST_MEDIA='1'
python $m conquestBrowser node node_modules/@playwright/test/cli.js test phase7d4a.spec --workers=1 --config docs/playtesting/phase-7d3e3c/external.ts
Remove-Item Env:CONQUEST_MEDIA
python $m conquestReview python docs/world-map/phase-7d4a/review.py
python $m conquestSize python scripts/repo-size.py
~~~

The package generator requires PyMuPDF, Consolas and ffmpeg/ffprobe. It checks application freshness against the monitored server start, decodes media, reopens the PDF, checks bookmarks and renders pages. Review.md adds direct local files and URLs. Sheet numbers follow PDF pages. The raw directory and transient browser diagnostics stay out of the archive and Git.

## Validation on Windows · 28 December 2026

- TypeScript and both production builds passed. Existing Vite native-loader and large-chunk advisories remain. The optimized client contains no conquest route, component or scene selector. Static diff confined to the DEV entry, new inspector, tests and this documentation. No new dependencies or binary assets. Read-only repo-size inventory completed.
- Six focused Vitest files, 52 passed. Three opt-in ROAD_STUDY generators skipped. The focused checks include both historical projections. A first check wrongly compared Chapter 16's reported approach count with the completed snapshot. Separate expectations now verify 14 and 15. TypeScript also caught an incorrect map field and an unused test import during development.
- Playwright in local Chrome, one worker. Three layouts at 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Checked content fit, action clearance and pennant bounds at 2× density. Media at 1×. Also exercised 22 px root text, touch detail and acknowledgment, pointer double Skip, keyboard repeat and Enter, visibility override, rotation while paused, resume, restart, sequence, overflow, Instant and reduced motion. Emulation does not establish physical cutout clearance, actual OS suspension, mobile thermal behavior or screen-reader quality. Verify those on hardware. Full application and Worker suites remain for 7H.
- Browser-clock measurements on the infernal C scene, including the King, corrected for the first observed timeline position, were 4.07 / 5.36 / 6.91 s for Quick / Standard / Atmospheric. Peak intervals 67 / 17 / 17 ms. First inspector navigation to SVG took 899 ms and repeat clean navigations to ready artwork took 771–852 ms on the running development server. These include browser and module overhead.
- Infernal B frame intervals in ms, median / p95 / max. Map return 17 / 17 / 17, resolution before hoist 17 / 17 / 17, hoist 17 / 17 / 117, hold 17 / 17 / 17, reveal 17 / 17 / 17, stationary celebration 17 / 17 / 17 across 616 frames. The initial profile also showed a single 133 ms hoist interval. No continuing stall at rest.
- Twelve alternating Kingdom changes, replays and skips returned to 806 DOM elements, 546 SVG descendants, 361 CDP listeners, 130 document animations and 92 spark/cinder elements on matched samples. Post-GC heap rose from 19.96 to 20.95 MiB, dropping to 19.11 MiB after Continue. At teardown 228 inspector elements, 352 listeners, zero SVG descendants, sparks and animations remained. CSS shadows and existing blended fire effects remain, with no added SVG filters. No GPU memory counter or long-duration device soak.

- Eight focused browser cases passed across the interactive, profiling and capture batches. A follow-up Long Animation Frame comparison found cold inspector gaps up to 233 ms, mostly before render, with no individually attributed long script at the hoist. Clean playback showed only an early loading entry. A later inspector restart showed none. Storage contained only the test sentinel. This leaves intermittent cold development-page stalls unresolved. Avoid attributing them to the pennant without a production-path trace.
- Monitored sequential batches before packaging peaked at 1,539 MiB process-tree private memory. Minimum available RAM 10,008 MiB, minimum commit headroom 40,648 MiB, maximum system commit 50.4%, peak 242 distinct high ports. No threshold interruption. Final independently monitored Vite PID 50960 started 18:44:02 Eastern on 127.0.0.1 port 5174, zero watched directories, watch null, HMR false, sampled peak 282.12 MiB, 247 handles after verification. Earlier tuning servers were stopped by their own sentinels.
- Local scope starts at f6944e8. Implementation 99e7a8c, tests and capture generator e8ce2a4. The only production entry file touched is src/main.tsx for the gated route. Approve the composition, timing, flag, failed-attempt and sale definitions and notification attribution before any integration.
