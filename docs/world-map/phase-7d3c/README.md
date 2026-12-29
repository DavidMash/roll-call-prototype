# Phase 7D.3C | Roadside encounters and regional firelight

Fresh development Free Play uses revision 27. Production and the issued Daily default remain on 23. From Chapter 3, leaving Camp can interrupt one journey once. The player resolves the encounter and continues toward the original destination, including a Treasury or King. No production registration, new dependency, schema migration or live account access. Keep the existing future SQLite 0013 and D1 0016 migration requirements.

## Departures and collisions

The engine checks the departing wallet and equipment on NEXT_ROUND or NEXT_CHAPTER. The same pure prediction in game/roadside.ts protects special preparation. The accepted command records an unresolved offer, gate or battle. The shop.road marker closes Camp actions and spends that leg's opportunity even when the player buys nothing. After resolution ResumeRoad continues automatically. Ordinary opening offers use the existing Chapter presenter and Quest commands. No second patrol roll follows receipt of Cartel cargo on that journey.

| Competing events | Resolution |
|---|---|
| Mandatory map debt and detection | Enforcer alone, even if the original goods have gone. Preserve later scheduled stops. |
| Authored exceptional routing | Keep the authored encounter. No new optional roll on top. |
| Police and opening presenter | Police first. Allow one displaced opening on Round 2. |
| Police and delayed Quest or Merchant | Police only. The delayed opportunity expires. A later eligible Merchant draw remains possible. |
| Delayed opening and Merchant | Reserve Round 2 for the opening. An unsuitable presenter can leave it empty. |
| Ordinary opening | Use existing weighted selection, rarity, relationship and previous presenter checks. No Merchant draw on Round 1. |
| Already visited, retry, bust, pending gate, noncampaign or participant | No new discretionary interruption. |

Chapters 1 and 2 retain the existing discoveries and allow legitimate mandatory consequences and Item sources. Caravan deliveries, Cartel deliveries and Collector review may be offered one leg late. Keep Wanderer teaching, Hunter hunting and the Hexer's special interaction on the original opening only. Delayed selection uses the existing seeded selector with current eligibility. An incompatible selection expires rather than forcing a different assignment. Voluntary allies remain separate. Quest settlement still occurs at its existing point.

Police use the existing detection and flight streams with the destination Round. The Treasury exemption remains. Surrender confiscates applicable active goods. A failed escape starts the Police battle. A victory suppresses further patrols. Enforcer debt uses its own obligation even with an empty manifest. Repossession includes eligible stored goods. Selling, storing or forging alone creates no new debt or dialogue. Existing Cartel retaliation on failed settlement with sufficiently low Favor still occurs there. A future Camp visitor must enqueue the mandatory map stop when that settlement moves. The pre-castle collision is a controlled insertion of that obligation.

**Interpretation for review.** A roadside fight is additional. Preserve combat, Temper, confiscation, Life consequences and applicable escape outcomes. A surviving player resumes the journey without an ordinary Round payout or loss of the scheduled destination. Historical patrols can replace a Round. Revisions through 26 retain their original scheduling.

## Merchant study

Conditional percentages given no earlier visit, eligible departure and no higher priority event. The last column is provisional. The extra chance is deliberately small because a continuous 40 Gold already yields 87.04% before the castle.

| Gold | R2 | R3 | R4 | R5 | R6 |
|---|---:|---:|---:|---:|---:|
| Below 40 |0|0|0|0|0|
|40–59|10|20|40|70|15|
|60–79|20|30|50|75|20|
|80–99|30|40|60|80|25|
|100+|40|50|70|85|30|

Each row uses the same 20,000 seeds road-0 through road-19999, Chapter 3 plus index modulo 10. First successful addressed road.merchant draw by Chapter and leg wins. Theory is one minus the product of conditional miss probabilities. Counts are first appearances. Mean excludes misses. Blocked legs use zero chance. These are controlled wallets, not predicted player behavior.

| Gold or pattern | R2 | R3 | R4 | R5 | R6 | Miss | Observed % | Theory % | Mean Round |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Previous fixed after R3–5, columns show completed Round|0|6702|6602|6696|0|0|100|100|4.000|
|0 or 39 each|0|0|0|0|0|20000|0|0|—|
|40|2001|3591|5750|6051|378|2229|88.855|88.984|3.956|
|60|4096|4821|5522|4158|275|1128|94.36|94.4|3.560|
|80|6140|5615|4926|2663|152|504|97.48|97.48|3.234|
|100 or 250 each|8109|5985|4069|1555|72|210|98.95|99.055|2.964|
|20/40/60/80/100|0|3984|8019|6376|475|1146|94.27|94.4|4.177|
|60/30/20/30/20|4096|0|0|0|0|15904|20.48|20|2|
|20/25/35/40/45|0|0|0|13962|899|5139|74.305|74.5|5.060|
|30/60/39/39/39|0|6000|0|0|0|14000|30|30|3|
|40, R5 occupied|2001|3591|5750|0|1283|7375|63.125|63.28|3.602|
|40, R6 occupied|2001|3591|5750|6051|0|2607|86.965|87.04|3.911|
|40, R2 occupied|0|3984|6414|6726|413|2463|87.685|87.76|4.203|

An opening Quest alone costs no draw. Police, mandatory debt or displacement can remove the eligible leg as modeled above. At 40 Gold the castle recovers 378 visits or 1.89 percentage points. Keep these rates for playtest. Carrying extra Gold improves timing but never guarantees a visit. Shelf construction, specialty pricing, benefits and purchase limits remain separate. Matched offers were identical after changing only qualifying Gold to 250. A repeated purchase command was rejected.

## Presentation and restoration

The dashed line stops halfway for an unidentified Quest, Merchant or hostile sign. Standard takes 600 ms to the stop, holds the sign about 460 ms and uses the established fade and introduction. The remaining half takes 600 ms with a 300 ms arrival hold. Accelerated shortens travel, Instant removes decorative travel and reduced motion uses settled positions. Skip only completes presentation. The original interaction still owns acceptance, purchase, surrender and battle decisions.

Revision 27 extends the departure ruleset with road-v27. Existing journal, portable snapshot and Chapter rewind mechanisms carry the committed encounter, displacement flag and spent opportunity. No animation timers enter gameplay state. Reload can settle presentation without reproducing its precise frame. The unresolved choice remains. The Final Trial cannot open through a pending road stop. Reconstruction uses the shared street battle launch. Normalized replay compares the journal after replacing only the separately allocated ledger UUID.

Model B keeps the same realized contribution and geographic evidence. Overlapping amber-to-crimson pools connect burning clusters as destruction builds. The severe example still leaves cool negative space below the route. Ash retains subdued fragments of the original strokes and the spent crossed logs have a clearer pale edge. The ivory pennant grows 15% with a dark outline in both endings. The flag remains a preview. No conquest sequence was added.

## Local review

Choose Continue Free Play and depart. Reset applies to the named disposable review store. [Fresh campaign](http://127.0.0.1:5174/?guest=1&seed=castle-87) · [Historical](http://127.0.0.1:5174/?guest=1&legacyCampaign=26&seed=castle-87) · [Chapter 1](http://127.0.0.1:5174/camp-review?routes&reset&stop=chapter) · [Chapter 2](http://127.0.0.1:5174/camp-review?routes&reset&stop=opening)

Reconstructed castle-87 gameplay through the campaign engine supplies [Caravan](http://127.0.0.1:5174/camp-review?routes&reset&journey=quest) and [no Merchant](http://127.0.0.1:5174/camp-review?routes&reset&journey=absent). Other controls modify the departure wallet, equipment, Item or queued obligation before normal dispatch. Failed flight uses road-0.

[40 Gold](http://127.0.0.1:5174/camp-review?routes&reset&journey=floor) · [100 Gold](http://127.0.0.1:5174/camp-review?routes&reset&journey=early) · [Castle purchase](http://127.0.0.1:5174/camp-review?routes&reset&journey=castle) · [Police](http://127.0.0.1:5174/camp-review?routes&reset&journey=police) · [Failed flight](http://127.0.0.1:5174/camp-review?routes&reset&journey=failed) · [Enforcer](http://127.0.0.1:5174/camp-review?routes&reset&journey=debt) · [Collision](http://127.0.0.1:5174/camp-review?routes&reset&journey=collision) · [Displacement](http://127.0.0.1:5174/camp-review?routes&reset&journey=defer) · [Time Machine](http://127.0.0.1:5174/camp-review?routes&reset&journey=rewind)

[Maximum destruction inspector](http://127.0.0.1:5174/map-lab?road=1&seed=coal-3&chapter=5&kingdom=militant&edge=Woodland&bands=333333&round=6&event=police&progress=50) uses controlled evidence. Append &baseline=1 for previous artwork. The extreme case is independent of the live campaign captures.


## Verification and reproduction

Use python docs/audits/memory-performance/monitor.py LABEL before each workload below, one at a time. Use the existing watch-free Vite configuration on loopback 5174 with watch null and HMR false. For an external server import the repository Playwright config in artifacts/phase-7d3c/external.ts and export its spread with globalSetup undefined and testDir '../../tests'. Set CAMP_MEDIA=1 only for captures. Run review.py after those captures with PyMuPDF and FFmpeg available.

```text
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
node scripts/build-server.mjs
node node_modules/vitest/vitest.mjs run --maxWorkers=1 roadside.test cartel.test merchant.test quests.test chapterRewind.test fireTrail.test cloudSync.test dailyRunVerifier.test roadMerchant.test battlePersistence.test
node node_modules/@playwright/test/cli.js test phase7d3c.spec --workers=1 --config artifacts/phase-7d3c/external.ts
node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g "older devices silently resume|Daily sync preserves local"
python docs/world-map/phase-7d3c/review.py
python scripts/repo-size.py
```

- TypeScript and both builds passed. Focused Vitest passed 184 with three optional studies skipped initially. ROAD_STUDY=1 ran those three successfully in a ten-test subset. Three further displacement and replay tests passed in the final 16-test roadside run. Total 190 distinct passes. Two isolated local Worker tests passed on supported cloud and Daily defaults. Revision 27 was reconstructed locally, never issued as a Daily.
- Twelve distinct Playwright checks passed across batches. Nine recorded campaign paths cover Quest acceptance, reload and refusal, shopping and leaving, flight, surrender, failed flight and a priority collision. Battle recordings end at playable combat. Engine tests resolve both mandatory fights and open the same pending Guardian. Time Machine, portable transfer and historical replay were engine tests. The no-visit path used keyboard focus and Enter. The map check asserted square geography and visible current marker, castle and sign at the twelve established phone, landscape, tablet and desktop sizes. Physical device suspension and screen reader output remain unverified.
- An early Police test exposed flight keyed to the previous Camp Round. Corrected to the intercepted Round. The castle-44 pilot legitimately selected the Hexer, so the Caravan path uses castle-87. Four exploratory policy runs encountered an undefined id during seed search. No matching player-facing failure was established. Two recording selectors originally expected a bare PLAY label and now accept its accessible instruction. The first replay comparison differed solely by fresh ledger UUID. No gameplay fields were excluded.
- Two 155-interval samples per condition gave median 16.7 ms and p95 16.8 ms. Maximum paused 100.1 then 16.8 ms, animated 16.8 both, encounter 16.8 then 49.9 ms. No observed long tasks. The isolated pause did not repeat under animation. Its cause remains unknown. At rest after 3/6/9 replays one document retained 3,383 DOM nodes, 348 listeners, 567 SVG descendants and 113 cinder/wisp elements. First post-GC heap series 19.7/20.9/20.6 MB. These short runs cannot establish long-session or device stability.
- Monitored verification peaked at 2,034 MiB private, minimum available RAM 8,954 MiB, minimum commit headroom 42,676 MiB, maximum commit 47.9%, peak 245 dynamic TCP ports. No safety stop. Separate watch-free PID 47984 started 2026-12-28 10:52:43 local, initial 3.58 MiB at spawn, peak 299.36 MiB, 220.57 MiB at report sampling. Zero watched directories. Restart after source changes. Comprehensive application and Worker suites remain deferred to 7H.
- Local artifacts/phase-7d3c contains Roll-Call-7D3C.pdf, its ZIP, 50 PNGs and nine WebMs. The generator checks source timestamps, PDF rendering and outline, full recording decode, membership and CRC. No generated media is tracked.

Keep Item inventory discovery, Camp visitors, earlier Quest settlement, victory choreography, Guardian scaling and economy changes separate. Review delayed Quest eligibility, the last Merchant chance and the additional-fight interpretation before production registration.
