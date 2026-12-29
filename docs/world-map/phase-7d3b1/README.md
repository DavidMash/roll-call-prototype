# Phase 7D.3B.1 · Traveling campfires

**Recommendation — Model B, Progressive.** Keep one square-corner focus around the occupied hearth. Let the crossing logs stay after departure. A single severe opening Round can reach the middle of the map in B. In C, that same Round leaves four fifths of eligible scenery damaged by the final approach. In A, even five consecutive severe clears often leave the capital untouched. B preserves the strongest difference between a late outburst and a sustained fire.

## Implementation and evidence

Fresh development Free Play retains revision 26. These changes derive pictures from geography and the active journal. There are no saved fire objects, new gameplay commands or changes to RNG, progression, scoring, encounter timing, account data or the production and Daily default of 23. Revision 26 saves receive the same new visual projection. Older presentations use the previous damage calculation and map. The final view is available only in development inspection.

The authoritative input is chapterDamage in src/game/engulfment.ts. RunBattle excludes failed and additional battle Hands. The selector observes the Inferno cutoff, canonical timeline, matching Chapter, Round, attempt and timeline, human participant or ordinary solo play, successful clears and positive awards. It excludes removed packages and Hands through the last Burn It Down. Rewind replaces the active evidence through the existing Chapter checkpoint. Abandoned history remains available to Run History.

- A Flame in a slot, its purchase, investment, activation, suppressed trigger or unused Charge gives no fire by itself. Surviving Ember and Bonfire XMULT contributions use their scoring-time instance IDs. Selling later cannot erase them. Consumed Charge is reconstructed without its attributed Flame sources, including the replay cap and event order. Legacy histories use their attributed Charge fallback.
- Natural and special Die PIPS, Team Player and Hand MULT stay in the counterfactual. The journal does not attribute them independently to a Flame. Extra AP, eligibility, rerolls or Free Plays do not have an independent causal value in this selector. A Free Play counts when its own realized scoring evidence qualifies. No credit is inferred merely from having another opportunity to play.
- For each surviving Hand the existing evaluator removes the relevant factors and recomputes the rounded Score with Quicken, boss factor and permanent Inferno multiplier. The observation uses the actual-to-counterfactual Score ratio, floored at one, weighted by the counterfactual Score. The permanent multiplier also scales the display observation, capped at 15 before conversion. The existing weighted aggregate rounds to 12 places.
- Chapter 1 and every starting location stay neutral. At other cleared sites, power at least 15 gives severe, at least 2 moderate, above 1 low. A new presentation-only floor preserves low when an actual award beat its counterfactual or a positive award carried permanent multiplication, even if aggregate rounding or zero weight obscures the gain. The prior selector retains its default. This does not alter Inferno evaluation or badge evidence.

## Hearth and map artwork

| Level | Height × width | Fire squares | Spark multiplier | Speed | Smoke | Radius | Glow | Flicker |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Ordinary | 87 × 62 | 118 | 1 | 1 | 1 | 255 | 1 | .090 |
| Low | 98 × 65 | 139 | 1.45 | 1.04 | 1.09 | 279 | 1.13 | .102 |
| Moderate | 116 × 71 | 173 | 2 | 1.10 | 1.18 | 303 | 1.26 | .114 |
| Severe | 136 × 78 | 216 | 3 | 1.19 | 1.27 | 327 | 1.39 | .126 |

Only the central canvas, its sparks and reflected illumination change. The pool emits at most 243 squares including smoke and sparks. Spark height tracks flame height. The severe base deepens to crimson. Opening visits, the Inferno's authored discovery and unsuccessful attempts use ordinary fire. Camp scenery always remains intact. The Smith recording is a controlled high-heat readability check.

On departure, neutral flames contract over the first 28% of the existing motion with a short smoke puff. Persistent sites retain their power. Completed markers including the Treasury become logs. The next destination and castle keep their icons. Fire effects sit behind the travel and sign layers. A single shared travel clock drives the occupied hearth. CSS animates bounded SVG shapes. Reduced motion retains static fire and damage. Water, ponds, rocks and peaks reflect neighboring heat without becoming fuel.

## Progression

Each opening of a route to Round N derives exactly N−1 completed sites. A completed-map preview includes the sixth clear. No extra tick comes from replay, elapsed time or resuming after a stop. The six input digits are in Round order, with the last reserved for the Trial. Each front starts at a moderate or severe hearth. At each departure its direct radius grows by the table amount in grid units. Low stays local. Moderate uses 68% of the initial radius and 45% of the growth.

| Model | Severe radius | Growth | Relay radius | Secondary spread |
|---|---:|---:|---:|---|
| A | 1.48 | .21 | 1.32 | Severe ignitions on even ticks |
| B | 1.96 | .43 | 2.08 | Severe ignitions |
| C | 2.54 | .64 | 2.85 | Severe and moderate, latter at 72% relay radius |

A new relay starts the next tick and contributes for two ticks. A group ages through ignition, burning, severe burning and charred remains. The original outlines, interrupted strokes and existing broken silhouettes retain local identity. Sources overlap freely. A shared landmark reached by distinct origins counts as a merge. Castle contact allows another .18 grid units. Contact severity is one plus source age and one more for three or more severe sites, capped at three. The maximum persists and the Final Trial can increase it directly. A quiet victory never repairs damage. The ivory flag is identical in all previews. [Approved future sequence](forward-design.md).

## Controlled comparison

Chapter 5, coal-0 through coal-5, every Kingdom crossed with every outskirts treatment. There are 294 matched maps, 13 input patterns and three models, yielding 11,466 sequences of seven states. Forced combinations measure visual sensitivity. They cannot estimate player incidence. Coverage averages each map's affected fraction separately. Infernal here means at least 85% of eligible groups damaged, severe castle and at least three severe sites. No such label appears in play.

| Model | Severe first only | Severe fifth only | Rising 122330 | Five severe | Groups damaged / still burning | Merged | Castle | Infernal |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 8.8% | 2.5% | 10.8% | 32.3% | 5.14 / 4.05 | 183 | 7 | 0 |
| B | 39.3% | 8.6% | 36.9% | 79.7% | 12.73 / 9.47 | 288 | 108 | 70 |
| C | 81.8% | 17.2% | 69.0% | 97.5% | 15.41 / 10.08 | 294 | 271 | 257 |

All columns describe the approach to the King. Last four columns use five severe clears, counts out of 294. There are 15.73 eligible groups on average. Each model leaves 294/294 neutral journeys peaceful. A lone low leaves one live hearth without scenery spread. With severe clears the number of persistent sites rises from zero to five, one per departure. B coverage goes 0 → 5.2 → 19.8 → 39.6 → 60.6 → 79.7%. Declining 332100 reaches 58.4%, alternating 303030 reaches 65.4%. A quiet Trial allows the existing fronts one final step to 89.7% and 220 burning castles. Severe Trial yields 90.8% and 294. Guardian-only severe ignites every castle in all models with just 1.2%, 5.4% or 9.8% of groups affected respectively.

| B, five severe | Mean fuel | Coverage | Castle / 42 | Infernal / 42 |
|---|---:|---:|---:|---:|
| Clockwork | 16.19 | 76.6% | 21 | 12 |
| Corrupted | 14.26 | 71.2% | 7 | 7 |
| Draconian | 15.76 | 84.2% | 7 | 7 |
| Feudal | 15.93 | 81.0% | 17 | 12 |
| Hypnotized | 16.21 | 80.6% | 21 | 8 |
| Militant | 15.40 | 80.8% | 21 | 15 |
| Vassalized | 16.36 | 83.7% | 14 | 9 |

Draconian shows why location matters even with ample fuel. Castle proximity varies with route. Rocky wilderness (10.24 eligible, 71.1%) and Foothills (12.60, 73.5%) leave more negative space than Village (18.81, 85.7%) or Farmland (18.76, 85.3%). Riverside reaches 78%, Grassland 81.8% and Woodland 82.7%. The Militant woodland stress case retains a clear castle and Police sign even at 667 × 375. Low ash and smoke are easiest to miss in short landscape. Review whether the late charred silhouettes and pale flag have enough contrast before adopting the victory preview.

## Historical R5

[Phase 7A map evidence](../../playtesting/phase-7a/maps.md), seed roll-1ch0wml-yoi6c9. Recorded revision 23 classifications are projected onto today's seven-point geography. Historical styling compares the previous local treatment at those coordinates. These are reconstructions, without changing or replaying a private archive. Chapters 5–16 supplied 72 consecutive severe sites.

| Chapter | Bands | Eligible | Approach A / B / C damaged | B damaged by departure | B castle before → after |
|---|---|---:|---|---|---|
| 2 | 111111 | 18 | 0 / 0 / 0 | 0 0 0 0 0 0 | 0 → 1 |
| 3 | 212122 | 18 | 0 / 3 / 8 | 0 0 1 2 2 3 | 0 → 2 |
| 4 | 232223 | 19 | 1 / 12 / 19 | 0 0 2 3 8 12 | 0 → 3 |
| 5 | 333333 | 17 | 7 / 17 / 17 | 0 1 5 9 13 17 | 2 → 3 |
| 16 | 333333 | 16 | 6 / 14 / 16 | 0 1 3 7 11 14 | 0 → 3 |

Even with identical power, B develops through the last approach in both late examples. C reaches saturation a departure earlier in both. Castle damage develops independently. Trial evidence still has a visible consequence in Chapter 16.


## Review and reproduction

- [Three fronts on one route](http://127.0.0.1:5174/map-lab?road=1&seed=coal-3&kingdom=militant&chapter=5&edge=Woodland&bands=333333&all=1&models=1) · [R5](http://127.0.0.1:5174/map-lab?road=1&preset=Historical+R5&chapter=16&round=6&models=1) · [previous treatment](http://127.0.0.1:5174/map-lab?road=1&preset=Historical+R5&chapter=16&round=6&model=Historical)
- [Police](http://127.0.0.1:5174/map-lab?road=1&seed=coal-3&kingdom=militant&chapter=5&edge=Woodland&bands=333333&round=6&event=police) · [Trial only](http://127.0.0.1:5174/map-lab?road=1&round=6&final=1&flag=1&bands=000003) · [flags](http://127.0.0.1:5174/map-lab?road=1&round=6&final=1&flag=1&contrast=1)
- [Severe Camp](http://127.0.0.1:5174/camp-lab?heat=3&clean=1) · [fresh guest](http://127.0.0.1:5174/?guest=1&seed=clock-22) · [restored departure](http://127.0.0.1:5174/camp-review?road&reset&stop=chapter). Use Continue Free Play in the isolated review repository and leave Camp.

Use round=1…6 for age, progress=0…100 for a held frame, bands=300000 for early fire, 000030 for late, 122330 for growth. Historical R5 fixes geography and bands. Model, framing and sign controls operate only in inspection. The last site enters the completed preview at 100% travel. The flag demonstrates contrast only.

Run each command separately under docs/audits/memory-performance/monitor.py with a distinct label. Set ROAD_STUDY=1 for the single-worker Vitest run of fireTrail.test.tsx then run python docs/world-map/phase-7d3b1/study.py. For captures use a freshly started loopback Vite with watch null, HMR false and isolated guest storage on 5174. Set CAMP_MEDIA=1 for the single-worker Playwright phase7d3b1.spec.ts against that external server (use the project config with globalSetup disabled and testDir pointing at tests). Clear the opt-ins afterward. Run python docs/world-map/phase-7d3b1/review.py with PyMuPDF and FFmpeg available. This renders every PDF page, checks bookmarks, decodes each film, checks media timestamps against rendering sources and verifies ZIP membership and CRC.

Local artifacts/phase-7d3b1 contains Roll-Call-7D3B1.pdf (37 pages, 14 bookmarks), its matching ZIP, 91 screenshots and 19 WebMs. The guest, campaign and later films use campaign screens, respectively a fresh guest and two restored controlled journeys. Other films use controlled inspector inputs. The high heat and signs are demonstrations. No new scheduling is implied.

## Verification record

- TypeScript, production client and server builds passed. Client size warning retained. Focused batches passed 182 tests in 15 files and 71 in four including overlapping coverage. The latter includes the matched study, team battles, local cloud coordinator and authoritative Daily verifier. First extension test incorrectly represented a full run as a single chunk. The importer correctly rejected it. The final test transfers the real journal between two memory repositories, then adds controlled evidence. Earlier ordinary Hands dilute the strong Hand to moderate. Time Machine returns the new timeline to neutral. Separate isolated checks cover severe human settlement and exclusion of ally and enemy contributions. Live accounts and ranked submissions were never used.
- Four browser checks, 19 recording cases and three existing regressions passed. These include six legs, remount, Instant, Skip, rewind after reload, Chromium freeze and restore, 18 sign positions, the twelve requested sizes and repeated restarts. Hardware suspension, low-end GPU timing and real account transfers remain unmeasured. Full application and Worker suites wait for Phase 7H.
- Recorded Chromium median / p95 was 16.7 / 16.8 ms for peaceful, growing, infernal, landscape and severe Camp. Worst full infernal journey interval 16.9 ms, peaceful 17.0 ms. Isolated long intervals reached 200.2 ms in departure and 317.1 ms in the severe Camp recording. Cause remains unisolated. The infernal journey sampled 113 active SVG fire elements and up to 537 SVG descendants, Police and landscape 538. Camp uses a separate bounded canvas. After 4 / 8 / 12 restarts the browser reported one document, 3,191 nodes, 347 listeners and 536 map descendants each time. Post-GC heap 19.7 / 19.0 / 20.0 MiB. No monotonic growth over this window.
- Sequential monitor peak 1,342.46 MiB private. Minimum available RAM 10,712 MiB and remaining commit 42,307 MiB, peak commit 48.35%, TCP counter 242. No guard stops. Independent watch-free server PID 41396 started 03:09:13 Eastern on 28 December 2026, initial / peak / review sample 3.57 / 288.11 / 208.25 MiB. Verified current sources after restart. Repository size inventory and Git whitespace inspection completed. No new tracked binary assets.

Changes are confined to the optional engulfment observation, CampArrival and hearth settings, RunMapTransition, WorldMap, TrailArt, trail.css, fireTrail and its tests, RoadArt, RoadLab, road.css, CampLab, the focused browser spec and this directory. No production activation or forward scheduling changes.
