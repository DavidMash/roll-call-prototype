# Phase 7D.3B · Setting out

Fresh development Free Play uses revision 26. The title appears once, followed by the starting fire and a journey to the first Round. Leave **B · Embers** selected for review. Its brief orange squares connect the title to the map fire without revealing an entity. A is the quietest treatment and works with reduced motion. C draws attention to individual letters long enough to compete with reading the word.

## Campaign order

- Chapter 1 goes directly from the two-line title to travel. The established Round opening owns the five physical Dice. There is no pre-Round Camp menu, Chapter splash or NPC. The Trainer follows Round 1, a Training visit follows Round 2 and the Dealer follows the Treasury. The next two Camps lead up to the castle.
- Each map holds one sheltered origin and six destinations on the original 9×9 grid. Only completed segments and the current partial dash sequence appear. The next departure starts at the last Round. Both atmospherics, the independent outskirts and the six damage values remain in place. An extra zero protects the origin. Camp samples the matching seven-point geography.
- At the castle, the existing unidentified passage precedes the King's eyes, uppercase name and normally capitalized Trial subtitle. All seven passages come from the Kingdom catalog. Horatio's recording shows “and the Pendulum”. Intervention, preparation, Trial rules and stakes remain in their existing order.
- After victory and required settlement, the incoming Chapter number precedes its colored Kingdom name. Chapter 2 enters the Inferno discovery directly. Acknowledgment, first Flame and investment precede management. The Smith still follows Round 9. Later Chapters have one ordinary arrival followed by the existing Inferno interaction, including any applicable evaluation, reward or Deal, then management with all four services. No second arrival plays after the interaction.
- Existing Chapter-opening encounters still resolve on leaving management, before map travel. Selecting the incoming Kingdom earlier must not count as spending this opportunity. The Chapter 2 clip includes an offer and Chapter 3 includes the Hexer. The existing Merchant marker can still appear. [Future encounter decisions](forward-design.md) supersede the earlier proposal and remain inactive.

## Checkpoints and restoration

The change in rewind semantics warrants a separate ruleset suffix `departure-v26`. The title and route drawing do not consume gameplay randomness. Chapter 1 uses the original pre-roll checkpoint. For later Chapters the engine prepares the new Kingdom and NPC progression, establishes the Inferno greeting and captures a single opening before the player responds, selects a reward or spends resources. The completed Guardian's absolute Round still owns the evaluation and settlement until departure. This is why the checkpoint for Chapter 2 can contain Round 6. The incoming Chapter owns the checkpoint and the displayed opening position. Departure advances the Round and cannot replace that checkpoint.

Time Machine consumes the item, restores the captured resources, discovery eligibility, pending visit, RNG, NPC and Quest state, and retains the abandoned timeline in history. Repeating the gift replaces the abandoned choice. The first Flame is not an extra grant. Later visits preserve the rewind acknowledgment. The display-only arrival event is omitted from the playback queue when the Chapter introduction already covers it.

The opening and Chapter headings are transient event presentations. Continue loads committed state and can bypass decoration. Skip finishes once and consumes trailing double taps. Timers and travel frames are released on unmount. Instant bypasses decorative playback while required choices remain interactive. Production and issued Daily registration stay at 23. Daily has no added timed sequence. Scenarios retain their own entry path. Revisions 23, 24 and 25 retain their rulesets and six-stop presentation. No migration or live account operations.

## Local review

Use a disposable guest browser for [fresh Free Play](http://127.0.0.1:5174/?guest=1&seed=clock-22). Choose Free Play. Compare the prior [revision 25](http://127.0.0.1:5174/?guest=1&legacyCampaign=25&seed=clock-22) in another profile. The map inspector can replay [Minimal](http://127.0.0.1:5174/map-lab?road=1&intro=A), [Embers](http://127.0.0.1:5174/map-lab?road=1&intro=B), [Ignition](http://127.0.0.1:5174/map-lab?road=1&intro=C) and [a long Chapter heading](http://127.0.0.1:5174/map-lab?road=1&intro=chapter&chapter=123456&kingdom=hypnotized).

The following links reset only the named inspector repository. Choose Continue Free Play. These are resumable campaign checkpoints created through accepted commands with automated play using clock-22, or castle-44 for the third Chapter. They do not require playing the intervening Rounds.

| Review | Entry |
|---|---|
| Start of service progression | [Round 1 results](http://127.0.0.1:5174/camp-review?road&reset&stop=receipt), [Trainer](http://127.0.0.1:5174/camp-review?road&reset&stop=trainer), [depart for Treasury](http://127.0.0.1:5174/camp-review?road&reset&stop=treasury), [Dealer](http://127.0.0.1:5174/camp-review?road&reset&stop=dealer) |
| Castle approach and Horatio | [Depart final Camp](http://127.0.0.1:5174/camp-review?road&reset&stop=chapter) |
| First conquest to Chapter 2 | [Continue from victory](http://127.0.0.1:5174/camp-review?road&reset&stop=conquest), [Inferno](http://127.0.0.1:5174/camp-review?road&reset&stop=inferno), [gift](http://127.0.0.1:5174/camp-review?road&reset&stop=gift), [investment](http://127.0.0.1:5174/camp-review?road&reset&stop=invest), [Round 7 departure](http://127.0.0.1:5174/camp-review?road&reset&stop=opening) |
| Later progression | [Smith](http://127.0.0.1:5174/camp-review?road&reset&stop=smith), [second conquest](http://127.0.0.1:5174/camp-review?road&reset&stop=third), [four services](http://127.0.0.1:5174/camp-review?road&reset&stop=later) |
| Controlled comparisons | [Use a supplied Time Machine from Items](http://127.0.0.1:5174/camp-review?road&reset&stop=machine), [revision 24](http://127.0.0.1:5174/camp-review?reset&stop=historical) |

Isolated interruptions show [Quest ??](http://127.0.0.1:5174/map-lab?road=1&event=quest), [Merchant $!](http://127.0.0.1:5174/map-lab?road=1&round=3&event=merchant) and [Police !!](http://127.0.0.1:5174/map-lab?road=1&round=4&event=police). These demonstrations pause at the same point for two pulses in 460 ms. They create no campaign encounters.

## Matched geography

The study used lantern-0 through lantern-199 for each of seven Kingdoms, cycling Chapters 3–14. Each arm had 1,400 valid maps with no fallback. A detour counts when the intervening destination is more than 1.35 grid units off the shortcut. A landmark center within 0.65 units of that shortcut counts as cover. This is a proxy for geographic plausibility.

| Layout | Covered detours | Groups per map | Generation mean |
|---|---:|---:|---:|
| Six locations | 2,892 / 3,147 (91.90%) | 19.98 | 0.257 ms |
| Seven, original | 3,638 / 4,320 (84.21%) | 19.92 | 0.348 ms |
| Seven, revised | 3,670 / 4,320 (84.95%) | 19.92 | 0.353 ms |

At most one nearby substantial group moves toward an uncovered shortcut. Existing coverage, marker, route, other landmark and stop clearances constrain it. No group was added. All 8,400 revised segments allowed at least 23 drawing units for a 22-unit stop. The remaining gap to six locations is acceptable given the extra leg. Compare the Draconian pine [before](http://127.0.0.1:5174/map-lab?road=1&original=1&kingdom=draconian&seed=lantern-10&chapter=13&round=6&progress=100) and [after](http://127.0.0.1:5174/map-lab?road=1&kingdom=draconian&seed=lantern-10&chapter=13&round=6&progress=100). The PDF also pairs Clockwork lantern-20, Chapter 11.

## Verification and media

- TypeScript, production Vite and server builds passed. Existing Vite import-resolution and bundle-size warnings remain. The final distinct unit cases total 141 passed across 16 files including the geography study, portable repository, local cloud API and sync, Daily verifier, checkpoint, Camp, opening throw and map coverage. One unrelated opt-in economy study stayed disabled. The focused browser set covers 21 new journeys and 6 existing Camp and road regressions. Comprehensive Playwright and Worker runs remain deferred to 7H.
- The initial rewind check exposed a real mismatch between the completed Round and incoming Chapter. The revision-specific boundary check now covers both management and later use. A subsequent test attempted to use an Item before Camp arrival and was corrected to acknowledge the visit. The Chapter 3 browser script originally expected an optional Quest and stopped at the mandatory Hexer. It now explicitly acknowledges that encounter. The initial static symbol capture could land in the fade. Fixed-progress captures check the exact pair on all six segment positions, 18 combinations.
- Observed in local Chrome with a single worker. First recorded guest landing took 1.26 s from navigation. A separate fresh profile reached the landing button at 702 ms, the post-roll welcome at 6,682 ms and enabled selection after dismissing it at 6,781 ms from navigation. Standard title 2,519 ms, Accelerated 1,268 ms, reduced 2,502 ms. Chapter 2 and Chapter 3 reveals 2,268 and 2,285 ms respectively. Standard map including hold and exit 1,818 ms with 1,200 ms of motion. Guardian introduction 3,753 ms. Median and p95 sampled frame intervals were 16.7 and 16.8 ms in the fresh recording. Capture adds overhead.
- Pixel counts matched all five opening faces in each of four recordings. Refresh during title, Chapter reveal, Inferno discovery and first selection, plus simulated browser freeze and reload on departure, retained required decisions and starting faces. Rapid Skip, Instant rewind and previous revision journeys passed. No physical-device suspension or live cloud test. Heading bounds and map markers checked at all twelve requested sizes, from 320×568 to 1920×1080, including three short landscapes. Full opening journeys used 390×844 and 844×390.
- At 6, 12 and 18 repeated heading dismissals, Chrome reported one document, 993 nodes and 336 listeners. Post-GC heap was 18.02, 18.13 and 18.19 MiB. The separate 12-interruption check held 83 SVG descendants and the same node and listener counts. These short samples cannot establish long-term behavior.

Monitored implementation and browser batches peaked at 1,316.33 MiB private memory. Minimum physical availability was 10,313 MiB, minimum commit headroom 42,836 MiB, maximum commit usage 47.70% and peak sampled TCP count 286. No safeguard interrupted verification. Independently sampled review PID 28092 had zero watched entries, HMR disabled and private memory of 3.56 MiB at process creation, 332.70 MiB peak and 213.83 MiB after review. The served HUD, presentation filter and travel component were checked after restart. Repository size inventory and whitespace inspection found no new tracked binaries or generated media.

### Repeat locally

Use the repository memory monitor for each command separately, with one worker. Keep the guest review server on 127.0.0.1 port 5174 with VITE_LOCAL_GUEST_PLAY=true, watch null and HMR false. Restart after source edits. Use the established external-server Playwright configuration or the repository setup with the port free.

1. Run TypeScript with --noEmit, vite build and node scripts/build-server.mjs.
2. Set ROAD_STUDY=1 for vitest run --maxWorkers=1 src/dev/departure.test.ts src/dev/roadTime.test.ts. Run the focused opening, journey, worldMap, mapLandscape, clearing, discovery, chapterMapLayout, chapterRewind, persistence, openingThrow, runRepository, cloudApi, cloudSync and dailyRunVerifier tests separately from browser review.
3. Set CAMP_MEDIA=1 only for playwright test phase7d3b.spec --workers=1. Run the three non-media phase7d3a checks and the Round results, Time Machine and conquest receipt tests in phase7d2c separately without the variable.
4. Run python docs/world-map/phase-7d3b/review.py with PyMuPDF and ffmpeg. It checks all pages and bookmarks, media freshness against application sources, full video decoding, ZIP membership and CRC. Outputs under artifacts/phase-7d3b include Roll-Call-7D3B.pdf, the matching ZIP, 52 PNGs and 16 WebMs. Start with recordings/fresh.webm, castle.webm, conquest.webm and third.webm. The latter two are uninterrupted from the respective victory receipts through departure.
