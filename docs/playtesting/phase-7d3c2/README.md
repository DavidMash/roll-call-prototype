# Phase 7D.3C.2 | Roadside assignments

Revision **28** applies to new development Free Play. Production and the default Daily stay at **23**. The former development default was 27. Existing runs retain their rules and authored Scenarios keep their own revisions. The verifier recognizes the explicit contracts-v28 ruleset for reconstruction. No live data or deployment was involved.

A Chapter can now surprise the player on three different approaches. A successful assignment pays once after Round 5, including a single Item selection before the final Camp opens. The Guardian cannot gate or repeat the award. The largest economic change is the Cartel's early shipment. Review storage and final Camp spending in playtests before considering any adjustment.

## Timing, eligibility and interruption

Starting at Chapter 3, chapter preparation saves an ordered sample without replacement in the plan before departure. The first draw uses the character address, then separate reserve addresses. Each eligible presenter gets its existing rarity weight (common 50, uncommon 32, rare 15). The preceding Chapter's presenter moves to the end if present. A sole valid candidate can still recur. The Cartel starts at Chapter 5. Eligibility includes natural teaching witnesses, Collector availability, curse protections and journal exclusions. Recheck the saved order on arrival, including whether a compulsory shipment can fit after legal disposal while keeping an equipped Die. No resampling on inspection, shopping, reload or Time Machine.

The independent study.arrival seed address uses Chapter and destination. Conditional chances of 60%, 75%, 100% yield 60%, 30%, 10% without displacement. Failed checks leave the road open. A due hostile stop precedes Police, then a triggered Quest, then other travelers and finally the Merchant. Police cannot intercept the Treasury approach. A shipment cannot cause another stop on the same leg. Issuance consumes the opportunity even if declined. No carry past Round 3. The Merchant retains the 40 Gold floor, stock stream and original rates. A missed Round 2 check can therefore put shopping first.

## Controlled scheduling study

For each row, 2,000 Chapter 5 schedules per revision use window-0 through window-1999, cycling synthetic previous presenters (including a stress case with previous Cartel). The harness calls roadside and selectChapterCharacter, advancing six addresses with fixed circumstances. It counts at most one Merchant. This isolates timing without simulating combat, purchases or continuing Police outcomes. Values are 27 → 28. Adjacent counts Chapters with at least one neighboring pair of interruptions.

|Condition|R1 / R2 / R3|No Quest|Merchant|Merchant before Quest|Adjacent|
|---|---|---:|---:|---:|---:|
|60 Gold|2000 / 0 / 0 → 1205 / 601 / 194|0 → 0|1879 → 1871|0 → 36|388 → 523|
|Saving 20 per leg|2000 / 0 / 0 → 1205 / 601 / 194|0 → 0|1935 → 1935|0 → 13|198 → 406|
|Spending 20 from 100 per leg|2000 / 0 / 0 → 1205 / 601 / 194|0 → 0|698 → 571|0 → 36|388 → 384|
|Bootleg III|1182 / 232 / 0 → 706 / 576 / 718|586 → 0|1536 → 1460|0 → 34|1661 → 1759|
|Same plus R1 debt|0 / 538 / 0 → 0 / 877 / 1123|1462 → 0|1499 → 1408|0 → 53|1728 → 1944|
|Guaranteed Police plus R3 debt|0 / 0 / 0 both|2000 → 2000|0 → 0|0 → 0|2000 → 2000|
|Wanderer excluded after reservation|2000 / 0 / 0 → 1205 / 601 / 194|0 → 0|1879 → 1871|0 → 36|388 → 523|

Police totals stayed at 4,111, 3,293 and 10,000 in the three hostile rows, respectively. Each debt row preserved 2,000 mandatory stops. No consecutive presenter repeats. Steady arrivals were 60.25%, 30.05%, 9.70%. Under debt, 56.15% arrived on the last leg. New adjacent stops and fewer Merchant visits for rapid spenders are genuine tradeoffs. Keep the approved rates and track these two conditions.

|Steady presenter|27|28|28 after eligibility loss|
|---|---:|---:|---:|
|Caravan|483|471|602|
|Cartel|148|148|204|
|Hunter|484|491|648|
|Collector|287|287|377|
|Wanderer|494|472|0|
|Hexer|104|131|169|

The last column forces the Wanderer exclusion flag to model loss of eligibility. It does not estimate how often players lose the required equipment. The old Hexer visit is counted as a presenter for comparability.

## Quoted terms and purchasing power

The contract stores arrival, requirements, fixed offers and applicable original unit cost. R1, R2 and R3 provide five, four and three qualifying Rounds including Treasury. Road battles and the Trial add none. The existing settlement screen follows Round Results. Review physical losses, confirm once, resolve the Item choice including normal full-inventory replacement, sale, cancellation or explicit skip, then enter Camp. A stale confirmation or repeated claim is invalid. Partial, refused and failed outcomes never earn a completion Item. No new economic cap was added.

|Presenter|Before R1|Before R2|Before R3|
|---|---|---|---|
|Caravan, 3–6 levels|75–150 Gold|60–120|45–90|
|Cartel, 2–4 levels|70–140|56–112|42–84|
|Hunter, minimum to five Pelts|60–100|40–100|40–100|
|Collector common / uncommon / other|3–5 / 2–3 / 1|3–4 / 2 / 1|2–3 / 1–2 / 1|
|Wanderer by existing tier|4 / 3 / 2 / 1|3 / 3 / 2 / 1|3 / 2 / 2 / 1|
|Hexer, original removal cost C|2C|2C|2C|

**Shipments.** Multiply requested levels by available Rounds and 5 for Cargo or 7 for Contraband. For partial delivery sum the lesser of requested and qualifying delivered permanent levels separately per type. Multiply by rate and window, halve once and round half up to whole Gold. Two of four R1 Cargo levels pay 25 of 100. One R1 Contraband level pays 18. Three R2 Contraband levels pay 84 in full. No matching levels pay zero. Extra levels, clones, upgrades and unrequested Forged components cannot raise the quote. Storage can protect a shipment for the full payment. A failed high-risk delivery cannot reclaim the full premium. Physical handover can cost other effects on the same Die.

Caravan previously paid 20 per level, making early maximum payment 30 Gold higher and late maximum 30 lower. Cartel previously paid 10 per level. Four early levels now add 100 Gold over the old 40, enough for two regular Legendary Items at list price if available. The player must receive the shipment but can keep it at settlement for no payment and −3 Favor. Incomplete handover ordinarily costs one Favor. Sale and confiscation change holdings. Police surrender applies the existing immediate penalty, protects stored holdings and closes without payment or another penalty at settlement. Existing debt consequences remain separate. Review protected storage versus actual risk before considering a lower early rate.

**Hunter.** Count held Pelts at settlement, pay 20 each even below minimum, then consume them. A regular sale pays 10 instead and removes that Pelt. The existing capture flag prevents repeated captures of the same prey. Four or more delivered Pelts still grant one Growth receipt. Growth and Favor do not multiply the new rate. Extra sources compete for the same five slots. One to five previously paid 25/50/100/150/200 with 0/1/1/2/3 ordinary selections and possible favored bonuses. Now five pay 100 and one choice. The new minimum makes early shortfalls more costly.

**Collector.** Use the standard purchasePrice for each requested permanent level, including levels already owned. Generation requires more than currently held. Full payment rounds 1.5 × standard price × requested levels once, partial pays standard price × qualifying levels up to the contract. No salvage basis, discount adjustment or payment for unrelated components. The warning applies to the entire surrendered physical Die.

|Gold per level|Shop component keys|
|---:|---|
|10|bonus, workout, weighted, flywheel|
|15|vintage, golden, clockwork, jackpot|
|20|hitchhiker, magnetic, mirror, missingLink|
|30|chameleon, teamPlayer, loneWolf, freePlay, tank, jumpingBean, furnace, sustainable|
|40|doubleTime, magic, conjoined|

All 23 have prices. Exclude future unpriced types pending an explicit reference price. Complete common ranges by arrival are 45–113, 45–90 and 30–68, uncommon 30–90, 30–60 and 15–60, rare 30–45 and Legendary 60 throughout. These are arithmetic envelopes before eligibility filters. Three Bonus levels pay 45 against 30 list, or a hypothetical 24 discounted cost. Two delivered pay 20. One Magic pays 60 versus 30 previously. The once-per-Chapter contract prevents a repeatable trade loop within the same Chapter.

**Wanderer.** Demonstrations still require legitimate plays and learning on a clear. The Hand row tracks progress. Successful teaching now pays the Item before the Guardian and grants the teaching slot ahead of voluntary Wanderer or Hunter assistance. No stacking, no Gold. The old defeat path discarded the ally because the old objective required victory. Revision 28 retains the earned team on mandatory retry with the two-Heart risk and the same settlement receipt.

**Hexer.** This compulsory gift now occupies the opportunity. Freeze the positive removal liability from the original net disposal valuation, even if later equipment changes the sale quote. A nonnegative valuation has no removal cost and yields only the completion Item. The contract follows the physical recipient, curse type and minimum permanent level. Forging redirects the original identity. Another identical Die cannot repair a failed assignment. Early removal forfeits payment even if a copy remains. At 20/40/60 cost the offer is 40/80/120 for any leg. Paying the original cost after settlement nets 20/40/60. The review wallet went from 88 to 48 after a separate 40 Gold removal. Keeping the curse preserves the existing equipment path for achievements. Hidden Favor uses the ordinary +1/−1 success/failure changes provisionally. No new threshold or hostility.

**Item exposure.** In the steady sample, all 2,000 revised opportunities could offer one choice if completed. Previously 104 Hexer visits had no assignment, leaving 1,896 possible reward-bearing visits, some with multiple choices. The earlier payment timing, loss of multi-picks and changed thresholds pull in different directions. These are conditional opportunities. The study does not measure actual completion rates, inventory retention or long-run inflation. Monitor protected shipment exposure, Collector net purchase costs, missed Merchant visits and Items retained after replacement. No independent balance adjustment.

## Review in the campaign UI

Choose **Continue Free Play**. Each link resets its own development IndexedDB slot. Refresh without adding reset to resume it. Use assignment, leg (1–3) and scene (offer, active, full, partial, fail or depart for legs 2–3). Binary assignments have no partial payout. The Chapter 5 fixtures pin a reservation, construct or reduce holdings and can fast-forward to a qualifying Round 5 clear. The normal resolver and campaign UI own decisions. These are controlled demonstrations, separate from the fresh seeded castle-87 command journey.

- [Caravan arrival](http://127.0.0.1:5174/camp-review?reset&assignment=caravan&leg=2&scene=depart) — advance from Camp.
- [Compulsory Cartel](http://127.0.0.1:5174/camp-review?reset&assignment=cartel&leg=1&scene=offer) and [handover](http://127.0.0.1:5174/camp-review?reset&assignment=cartel&leg=3&scene=full).
- [Hunter below minimum](http://127.0.0.1:5174/camp-review?reset&assignment=hunter&leg=1&scene=partial).
- [Collector Forged Die](http://127.0.0.1:5174/camp-review?reset&assignment=collector&leg=2&scene=full) — select it, review, confirm and reload during TAKE.
- [Wanderer before Treasury](http://127.0.0.1:5174/camp-review?reset&assignment=pilgrim&leg=3&scene=depart) and [earned assistance](http://127.0.0.1:5174/camp-review?reset&assignment=pilgrim&leg=3&scene=full).
- [Hexer's gift](http://127.0.0.1:5174/camp-review?reset&assignment=hexer&leg=2&scene=offer) and [optional removal](http://127.0.0.1:5174/camp-review?reset&assignment=hexer&leg=2&scene=full).

## Verification and reproduction

Run from the checkout with the repository monitor, one workload at a time. Local labels live under artifacts/memory-performance. For the browser run, use the separately monitored loopback Vite server (watch null, HMR false, strict port 5174) and the local external.ts config extending playwright.config with globalSetup disabled and testDir ../../tests. Use the existing server URL as baseURL. Create the screenshots, recordings and raw directories under artifacts/phase-7d3c2 before capturing. The packaging script uses local PyMuPDF and FFmpeg and checks the independent monitor's server.json start timestamp.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
$v = 'node_modules/vitest/vitest.mjs'
$env:CONTRACT_STUDY='1'
python $m qdmatrix node $v run --maxWorkers=1 assignmentReview.test contractStudy.test
Remove-Item Env:CONTRACT_STUDY
python $m qdregfinal node $v run --maxWorkers=1 caravan.test cartel.test collector.test hunter.test teaching.test hexer.test quests.test teamSchedule.test intervention.test itemRewards.test
python $m qdhistory node $v run --maxWorkers=1 chapterRewind.test runRepository.test src/game/persistence.test.ts dailyRunVerifier.test gameplayAchievementEvidence.test runHistoryV2Pass3.test roadside.test
python $m qdpw node node_modules/@playwright/test/cli.js test phase7d3c2.spec --workers=1 --config artifacts/phase-7d3c2/external.ts
python $m qdworker node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 -g "older devices silently resume|Daily sync preserves local|plays, resumes, finishes, ranks"
python $m qdpackage python docs/playtesting/phase-7d3c2/review.py
~~~

|Coverage|Result|
|---|---|
|TypeScript noEmit, Vite production client, build-server.mjs|Passed|
|Assignments and study|99 assignment tests plus one matched study. Six presenters × three legs × five stages, portable normalization through review and payment, repeated commands rejected. Additional checks include compulsory refusal, Pelt capacity, curse continuity, debt, surrender, retry and rewind.|
|Focused character and reward integration|254 passed|
|Persistence, replay, achievements, history, roads|100 passed. Fresh castle-87 through two conquests and Round 13 reconstructed with revisions 26, 27 and 28 including ledger comparison after UUID normalization. Current revision assertion remains 23.|
|Campaign browser|16 passed including reload during handover, pending Item and final Camp. Hunter 320×568, Collector 844×390, other captures 390×844. First final capture batch passed 13/15. The late Treasury used shared encounter details and the ally arrival needed a longer cinematic wait. Corrected both test assumptions and reran both, then added the reload journey.|
|Local Worker|3 passed covering newer-device Free Play and Daily continuation, ranking, ownership and cutoff, conflicts and lost acknowledgment. No production accounts.|
|Repository|Whitespace, ignored media and read-only repo-size inventory checked. No new binary dependency.|

The Time Machine check uses real progression followed by a granted Item and controlled clear. The new portable matrix exercises contract states independently of network transport. The Worker checks use supported default configurations. They do not certify a deployed revision 28 Daily, every interruption on a physical device or a full six-presenter cloud replay. Comprehensive browser and Worker suites remain deferred to 7H.

The largest monitored batch used 2,074 MiB private memory. Across measured batches available RAM stayed at or above 9,477 MiB and commit headroom at or above 43,785 MiB. Maximum system commit was 46.55%, peak sampled distinct high TCP ports 291. Watch-free PID 17852 started 2026-12-28 13:00:37 local, initial 3.58 MiB, peak 295.23 MiB and about 200 MiB idle. The earlier review process peaked at 343.16 MiB and was stopped before the updated server began. Verified zero watched directories, HMR off and served retry and Hexer source. The local stop sentinel is artifacts/phase-7d3c2/stop.

## Deferred work

- **7D.3D** should introduce progressive Item discovery around the existing reward transaction. Preserve a meaningful choice at capacity.
- **7D.3E.1** should stage visitor approach, Camp entities noticing and withdrawing, and the name reveal.
- **7D.3E.2** should wrap the existing boundary with illustrated arrival after Results, approach and dialogue, resolution, Gold transfer, departure, Item choice and final menu. Resume from the receipt without a second payment.
- **7D.3E.3** should keep Favor hidden. Appreciate kept gifts and show growing offense at repeated early removals. A single neutral failure must be safe. Only consider a chance after failed settlement at sufficiently low Favor. Use the !! road from final Camp, preserve the Guardian and introduce the unidentified visitor with “You don't seem very fond of my dice. Well, let me show you just how powerful they can be!” Then reveal THE HEXER.
- For that future opponent, first test Jealous compulsory inclusion with Diminished rank constraints. Brittle adds a visible one-use decision. Pandora’s variable ranks need preview and controller verification. Hollow removes natural PIPS and needs a viable scoring partner. Greedy needs meaningful NPC wallet semantics before it could be fair. No change here to intelligence, scaling, combat equipment or thresholds.
- **7D.4** should celebrate conquest independently from completed contracts and avoid reissuing receipts.
