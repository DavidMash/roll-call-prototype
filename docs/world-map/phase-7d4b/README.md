# Kingdom conquest · Phase 7D.4B

The development Free Play campaign now celebrates a defeated King on the completed Kingdom map. It uses one Continue in place of the successful Guardian result and Round summary acknowledgments. The first seeded conquest ends with a Full House for 120 and 71G earned. Continue leads to the first Inferno discovery. There is no second visit to Camp.

## Presentation and continuity

The starting point was dev at d780fc4. The change uses revision 30, the existing winning finalTrial receipt, and the recorded BATTLE acknowledgment and CONTINUE_ROUND_SUMMARY actions. There is no new award, gameplay action, RNG draw, migration or save field. Production and Daily defaults stay at 23. Older campaigns, Scenarios, Daily, non-King encounters, additional battles, defeat and escape retain their previous result paths.

KingTrial checks the completed Round, Chapter plan, identity, outcome and summary. AlliedStage and BattlePreview yield after scoring has drained. A layout effect swaps the result for the shared Celebration before painting. The King reacts for 1.15 seconds, followed by 4.20 seconds of map and accomplishment presentation. The map uses the outgoing Chapter seed, Kingdom, Treasury, departure geometry and six human damage observations. Model B computes the arrival and final state separately. One final propagation step is a pure calculation. No timer writes environmental damage. At rest only ambient art continues.

Variant C keeps the route visible between the heading and accomplishments on tall phones. Wide screens use the left half for the map. The ivory B pennant catches a brief Kingdom-colored glow. Local darkness reaches 60%. The inspector defaults to this composition and retains the alternatives. Accelerated uses 42% duration. Instant and restoration open the finished screen. Reduced motion removes moving ambient art and the hoist. Skip settles the presentation. A short input guard separates Skip and Continue. Keyboard repeat is ignored. The exact numbers and badges open native dialogs without advancing play.

The accepted final move owns settlement. Closing during the King, flag or recap leaves the existing awaiting receipt. Restoring it shows the settled map. Continue submits its ID once. If interrupted after that acknowledgment, the matching latest journal action resumes the summary continuation without presenting the victory again. The existing continuation owns Inferno evaluation, offers, and subsequent Chapter choices.

## Accomplishment evidence

Greatest Hand reads exact positive individual hand_scored awards in sequence order. It uses human identity, timeline, Round, attempt, encounter, participant attempt and package ID. Distinct automatic Hands compete separately. Duplicates, removed packages, burned packages, abandoned progression branches and NPC Hands are excluded. A tied later Hand cannot displace the first. Bust and retreat do not erase a played Hand. The nonQualifyingBattle marker still controls environmental and other evidence independently. This allows a Police, Enforcer or hostile Hexer Hand to win the recap. Missing evidence omits the corresponding line.

### Gold source decisions

Use the delta from the immutable Chapter opening counters through the winning payout. Never add a second copy of the same credit from a receipt, display event or score animation.

| Source or operation | Treatment |
|---|---|
| roundBase, unusedRerolls, bossReward | Include the credited payout once, including Guardian income |
| treasury | Include settled Gold, including the actual pot payment |
| golden, jackpot, interest | Include retained credits |
| quest | Include delivery payments, including Hunter Pelts |
| specialOffer, infernoReward, lifeInsurance | Include actual income, including Item payouts |
| itemSale, diceSale | Exclude liquidation, even if the possession was free |
| Starting wallet, carry, NPC and ally money | Outside the human counter delta |
| Spending, returned purchases, theft and restitution | No qualifying income source |
| Reversed provisional income | Remove abandoned attempt credits without subtracting retained effects |
| Chapter rewind | Opening stats are restored by the engine. Ignore earlier rollback ranges already accounted for |
| Future Chapter gifts | The recap is measured before continuation |

### Attribution and notification decisions

The gameplay achievement evaluator remains responsible for eligibility. On a new normal-run gameplay insert, the account service can store a compact event origin in the existing private source_id column. It includes mode, run identity, Round, timeline, sequence, action and event kind. The owner projection alone returns this optional evidence. D1 and SQLite use the same ownership conflict rule. Matching uses the earned key and an exact surviving Chapter event. Progress comparisons and wall clock times never establish provenance.

| Evidence | Recap | Notification |
|---|---|---|
| Verified earlier in this Chapter, already read | Include | No second read or award |
| Verified during Guardian settlement | Include when available | Suppress overlay during conquest. Continue marks displayed pending keys seen |
| More than five | Five icons and an overflow control | Extra keys stay pending unless the complete list was opened |
| Unrelated, previously owned, Daily, Scenario or abandoned origin | Omit | Leave existing delivery alone |
| Guest, offline, legacy, incomplete or delayed evidence | Omit uncertain keys | Continue immediately. Later synchronization uses ordinary delivery |
| Acknowledgment network failure | No change to ownership | Release the temporary notification suppression so delivery can retry |

No public origin is added. An unknown trigger or an award found only in aggregate progress can be absent from this recap. The original notification remains the fallback. Illustrative badges never write to an account.

## Local review

Open a link, then choose **Continue Free Play**. These development routes use separate IndexedDB repositories. Reset affects only that named fixture and is removed from the URL on entry. Refresh the running page to test restoration. Remove pilot to control the human turns. The default links use Standard. Replace sequenced with accelerated or instant for comparisons. Use the browser motion preference to check reduced motion.

| Campaign | Setup |
|---|---|
| [first](http://127.0.0.1:5174/camp-review?victory=first&reset&pilot&speed=sequenced) | Seeded clock-22, final move, no badges as guest |
| [inferno](http://127.0.0.1:5174/camp-review?victory=inferno&reset&pilot&speed=sequenced) | Same genuine first conquest. Continue into the Inferno |
| [peace](http://127.0.0.1:5174/camp-review?victory=peace&reset&pilot&speed=sequenced) | Controlled Chapter 5, no damage |
| [middle](http://127.0.0.1:5174/camp-review?victory=middle&reset&pilot&speed=sequenced) | Five moderate clears |
| [severe](http://127.0.0.1:5174/camp-review?victory=severe&reset&pilot&speed=sequenced) | Five severe clears |
| [infernal](http://127.0.0.1:5174/camp-review?victory=infernal&reset&pilot&speed=sequenced) | Severe earlier sites and Guardian |
| [ignition](http://127.0.0.1:5174/camp-review?victory=ignition&reset&pilot&speed=sequenced) | Guardian only, earlier sites intact |
| [ally](http://127.0.0.1:5174/camp-review?victory=ally&reset&pilot&speed=sequenced) | Teaching ally |
| [retry](http://127.0.0.1:5174/camp-review?victory=retry&reset&pilot&speed=sequenced) | Lost teaching battle, then compulsory retry |
| [police](http://127.0.0.1:5174/camp-review?victory=police&reset&pilot&speed=sequenced) | After a controlled Police stop |
| [enforcer](http://127.0.0.1:5174/camp-review?victory=enforcer&reset&pilot&speed=sequenced) | After debt collection |
| [hexer](http://127.0.0.1:5174/camp-review?victory=hexer&reset&pilot&speed=sequenced) | After Hexer retaliation |
| [failed](http://127.0.0.1:5174/camp-review?victory=failed&reset&pilot&speed=sequenced) | Failed attempt with a large finalized Hand |
| [free](http://127.0.0.1:5174/camp-review?victory=free&reset&pilot&speed=sequenced) | Automatic Free Play award |
| [extreme](http://127.0.0.1:5174/camp-review?victory=extreme&reset&pilot&speed=sequenced) | 40-digit score, long name, infernal map, 16 illustrative badges |
| [badges0](http://127.0.0.1:5174/camp-review?victory=badges0&reset&pilot&speed=sequenced) | Guest, no awards |
| [badges1](http://127.0.0.1:5174/camp-review?victory=badges1&reset&pilot&speed=sequenced) | One illustrative badge |
| [badges3](http://127.0.0.1:5174/camp-review?victory=badges3&reset&pilot&speed=sequenced) | Three illustrative badges |
| [badges5](http://127.0.0.1:5174/camp-review?victory=badges5&reset&pilot&speed=sequenced) | Five illustrative badges |
| [badges16](http://127.0.0.1:5174/camp-review?victory=badges16&reset&pilot&speed=sequenced) | Overflow inspection |
| [acknowledged](http://127.0.0.1:5174/camp-review?victory=acknowledged&reset&pilot&speed=sequenced) | Previously read Chapter badge appearance |
| [guardian](http://127.0.0.1:5174/camp-review?victory=guardian&reset&pilot&speed=sequenced) | Chapter victory badge appearance |
| [restored](http://127.0.0.1:5174/camp-review?victory=restored&reset&pilot&speed=sequenced) | Seeded saved victory before acknowledgment |
| [old](http://127.0.0.1:5174/camp-review?victory=old&reset&pilot&speed=sequenced) | Historical revision 29 result |
| [engulf](http://127.0.0.1:5174/camp-review?victory=engulf&reset&pilot&speed=sequenced) | Five controlled Flame observations. Continue to the Deal evaluation |

The seeded journey executes real campaign commands up to the last move or committed receipt. Later Chapters start from controlled preparations with elevated Training. Roadside cases resolve a real additional encounter before opening the King. Damage and very large awards use constructed earlier ledger evidence. The allied retry begins after an actual controlled loss. Badge sets illustrate layout with public definitions. The acknowledged and Guardian examples share the final appearance. Notification ownership is tested separately with disposable storage.

## Reproduction

Use the Phase 7D.4A watch-free launcher instructions with phase-7d4b as the output directory. Run a single monitored Vite on loopback port 5174. Start each workload separately with a fresh label. Use an empty evidence directory for a new capture and preserve prior results.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
$a = 'artifacts/phase-7d4b'
New-Item -ItemType Directory -Force "$a/screenshots","$a/recordings","$a/raw"
python $m verifyConquest node node_modules/vitest/vitest.mjs run --maxWorkers=1 conquest.test conquestCampaign.test accountApi.test
$env:CONQUEST_MEDIA='1'
python $m captureConquest node node_modules/@playwright/test/cli.js test phase7d4b.spec --workers=1 --config docs/playtesting/phase-7d3e3c/external.ts
Remove-Item Env:CONQUEST_MEDIA
python $m packageConquest python docs/world-map/phase-7d4b/review.py
~~~


## Verification notes

**Compatibility.** The seed is replayed through real commands in revisions 29 and 30. The matching old recording shows the 162 to 116 result and former receipt. The new route keeps the same underlying settlement and makes the Chapter, rather than the final margin, the focus. I kept the existing battle_settled entry in Run History as the optional detail view. It contains opponent, attempt, result, reason, scores, Lives, resource changes and destination. An additional button would compete with Continue and duplicate those details.

**Controls.** The review checks the 12 requested dimensions in order, including rotation between portrait, landscape, tablet and desktop, with the document font set to 125%. A Vassalized Kingdom stress fixture combines a 40-digit score, an allied roster, severe damage and a list of 16 badges. Browser checks cover the viewport bounds and horizontal overflow of headings and buttons, separation from the action, overflow expansion and exact-value inspection. Keyboard Escape closes the dialog. Standard playback tests reload during the reaction, hoist and award reveal, simulate a hidden document, then double-click Skip and explicitly continue by keyboard. These are Chromium checks, not native OS suspension or physical touch-device verification.

**First-pass findings.** The existing review pilot could not play the Dungeon Trial. It now chooses a valid starting Die before trying a Hand. The first ignition setup set the Inferno level without its associated exact multiplier. The fixture now uses exactInferno and checks the rendered castle heat against a peaceful control. The combined large-score fixture reused a package ID from its earlier damage evidence. The deduplication correctly ignored it. That fixture now places the large score on the intended original Hand. A Burn It Down test initially burned the comparison Hand too, so the test now isolates the attempt. New TypeScript narrowing and fixture literal issues were corrected. No authoritative engine change was needed.

**Review boundaries.** No live accounts, public servers or deployed databases were involved. The local Worker exercised stale-device continuation, Daily ownership, completion, ranking, cutoff, conflict preservation and idempotent retry. The private award test uses isolated SQLite. These checks do not simulate a real account receiving every badge during the last few frames. Uncertain or late evidence falls back to ordinary notification. The optimized build contains none of the campaign fixture route names, database prefix or pilot error markers. The existing Vite large-chunk advisory remains.

**Deferred.** Full application and Worker suites remain for 7H. The optional paired geography, spread comparison, archived R5, and two Guardian outcome studies are outside this verification. Physical phone readability, background eviction and touch target comfort still merit human review. The opening title and Chapter introduction work remain separate.


## Performance method

A single headless Chromium worker sampled requestAnimationFrame intervals on the actual campaign surface, without video encoding in the measurement journey. A fresh page and repeat of the same infernal setup are compared with a five-badge setup and six dialog inspections. These are new page loads in one browser context. Cold describes the first transition in that context, not a machine reboot. The statistical file lists sample count, median, p95 and maximum in milliseconds.

| Measurement | First infernal | Repeat infernal | Five badges |
|---|---:|---:|---:|
| DOM elements / SVG descendants | 622 / 543 | 622 / 543 | 245 / 148 |
| Listeners / active animations | 484 / 131 | 484 / 131 | 489 / 1 |
| Post-GC heap on entry → after idle, MiB | 29.28 → 29.32 | 29.22 → 29.23 | 47.98 → 48.06 |
| Post-GC heap after continuation, MiB | 26.13 | 26.04 | 45.06 |
| Click through removal, ms | 53 | 78 | 56 |

All three exits left zero conquest surfaces, 56 document elements, zero SVG descendants, 472 listeners and two subsequent-screen animations. The first idle window was ten seconds. The two shorter windows were 1.5 seconds after setup or inspection. The badge run uses the full seeded journal, so compare heap within each fixture. No accumulation appeared across the identical infernal samples. This is bounded development-browser evidence.

The first observed frame was 50 ms cold and 33.5 ms warm. Both occur on mounting the complete map. The longest settled samples were 66.7 and 83.4 ms at idle frame 28, and 100.1 ms at frame 8 on the badge run. The harness explicitly forces GC after detecting readiness. Those samples include instrumentation overhead and do not isolate its cost. They did not occur during the flag or title. Retain the approved artwork and recheck cold mounting on slower physical phones before considering optimization.


Across all three measurements, environmental resolution, flag raising, hold and accomplishment reveal each measured 16.7 ms median and 16.8 ms p95. The independently monitored watch-free Vite process peaked at 331.12 MiB during final review. Across monitored verification, peak aggregate private memory was 2,031.44 MiB, minimum free physical memory 9,246 MiB, minimum commit headroom 41,507 MiB, maximum commit utilization 49.33%, and peak distinct high TCP ports 267. No resource safeguard interrupted these runs.

## Final verification

| Bounded workload | Result |
|---|---|
| TypeScript, optimized client, server | Passed |
| Conquest, account, map, achievement | 87 passed including the final portable interruption test, 3 opt-in studies skipped |
| Guardian, combat, recovery, persistence, Inferno | 324 passed, 2 opt-in studies skipped |
| Quests, rewards and assistance | 260 passed |
| History, rewind, saves, Daily verifier, roadside | 101 passed |
| Local Worker | 3 passed |
| Chromium campaign | 23 passed after the single capture retry, including 17 recordings |
| Repository | Whitespace, size inventory, ignored media and production fixture isolation checked |

The last added persistence case exported the pending victory, failed a write, recovered, committed the acknowledgment, rejected a stale replacement and imported on a separate repository. The balance remained unchanged and continuation reached the Inferno. Counts deduplicate reruns. The peaceful controlled battle outlasted a 30-second capture wait. Extending the test window allowed the uninterrupted 39.4-second journey to finish. No playback speed or outcome was changed. The final evidence was regenerated after restarting the server with the income correction. The packager checks source and capture timestamps, decodes each recording, reopens and rasterizes every PDF page, verifies bookmarks and checks ZIP membership and CRC.

## Change inventory

- game/conquest, achievements/conquestOrigin and achievements/recap provide read projections. The account API, evidence reader, profile types and stores supply optional owner metadata. The profile hook handles read requests in flight.
- App, KingTrial, BattlePreview, KingdomConquest and Celebration implement the handoff. ConquestLab, conquest.ts and conquest.css share the approved rendering.
- The isolated review uses camp/review, camp/journey, victoryReview, visitorRetry, pocketReview, the development pilot in AlliedStage and the shared evidenceRound helper.
- Regression coverage lives in conquestCampaign.test, accountApi.test, engulfment.test and tests/phase7d4b.spec.ts. The local generators are measure.py and review.py. No generated media belongs in Git.
