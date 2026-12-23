# Phase 6G.4 · Guardian signature Hands

Revision 23 development encounters now give each eligible King one visibly trained Hand from Chapter 2. Chapter 1 uses the unmodified graduated profile. The Guardian End Zone remains **33% rounded up** on both sides. Other encounters, production registration, initiative, planning, AP, Dice, ordinary Training and all player rules are unchanged.

## Equipment and playable reviews

Select a King below, begin the battle and choose his name in the differential header. Select the crowned row to inspect its Training and MULT. In The Dungeon choose a starting Die first. [Chapter 1 Horatio](http://127.0.0.1:5174/guardian?kingdom=clockwork&chapter=1&build=training) has no crown.

King | Hand | Model | Ch 2 | Ch 3 | Ch 4 | Ch 5+
---|---|---|---:|---:|---:|---:
[Severus](http://127.0.0.1:5174/guardian?kingdom=draconian&chapter=2&build=punch&index=0) | Four of a Kind | D | 6 | 8 | 10 | 11
[Horatio](http://127.0.0.1:5174/guardian?kingdom=clockwork&chapter=2&build=training&instant) | Small Straight | D | 7 | 9 | 11 | 13
[Felix](http://127.0.0.1:5174/guardian?kingdom=hypnotized&chapter=2&build=right) | Two Pair | C | 6 | 8 | 10 | 12
[Molder](http://127.0.0.1:5174/guardian?kingdom=corrupted&chapter=2&build=starter) | Three of a Kind | C | 6 | 8 | 10 | 12
[Benedict](http://127.0.0.1:5174/guardian?kingdom=vassalized&chapter=2&build=training) | Full House | D | 6 | 8 | 9 | 11
[Reginald](http://127.0.0.1:5174/guardian?kingdom=feudal&chapter=3&build=training) | Large Straight | D | — | 6 | 8 | 10
[Magnus](http://127.0.0.1:5174/guardian?kingdom=militant&chapter=2&build=right&index=0) | Ones | C | 22 | 27 | 32 | 36

These are minimum levels. The higher authored level wins, including after Chapter 5. The fixed table captures the reviewed [C/D outputs](../phase-6g3/signature-hands.md) without importing simulation logic into gameplay. The ordinary handMultiplier function scores the Hand. For example, four fives at Severus level 6 score 20 × 44.25 = 885. Five Dice are available from Chapter 2, with ranks 1–6. Reginald enters in Chapter 3. Trials restrict the player as before. There is no forced Play or special refresh.

The optional Hand and Kingdom identifiers travel with the opponent loadout. The display reads that captured identity. It never infers a crown from high Training alone. A static, one-em Tabler crown uses the King's primary color beside the Hand name. The button's accessible name and Hand Details identify the owner in words. Human and ally boards have no marker.

## Matched verification

Reused the [original baseline](../phase-6g3/results.md) and reran all 208 starts through guardianLaunch with no equipment or End Zone override. Matched Chapter, Kingdom, build, index, seed and actual distance. Every recorded gameplay field including the command trace matched the corresponding prior A (Chapter 1), C or D run. All 49 Chapter 1 starts were identical, including five human defeats. The controls use the same automated human policy, with representative synthetic and stress starts. These proportions describe this set only.

Guardian victories increased from 32/208 (15.4%) to 49/208 (23.6%). The number of battles with a lead change rose from 73 to 104 while mean turns fell slightly. Kings used the designated Hand in 115/159 eligible fights (72.3%). All eight home Last Stands occurred in Chapters 2–3. Seven failed. Watch how often real players feel they have useful recovery options, particularly against Severus and Benedict. No counterattacks appeared. The small later samples do not support further tuning.

The archived Phase 6A equipment against Horatio still won 174–41 by Knockout in six participant turns. Against Magnus the baseline 763–219 Knockout in six turns became a 989–751 comparison win in 26. These are reconstructed starts under current rules and automated choices. [Historical outcomes](../phase-6a/battles.md) were separate.

### Breakdown

A = graduated baseline, M = adopted. H includes allies, K is King. KO columns count wins by Knockout. LS and saves count Last Stands and successful responses. Back counts winners who recovered, swing counts fights changing leader ignoring ties. Turns are participant means. Use counts fights using the designated Hand from Chapter 2, including ordinary uses in A. Each such fight had one use. All groups had zero counters, unresolved fights and confirmed stalemates.

Group | N | H | K | H KO | K KO | H LS | H saves | K LS | K saves | Back | Swing | Turns | ≤2 | Use
---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|All A|208|176|32|61|0|0|0|89|28|0|73|19.73|8|92|
|All M|208|159|49|47|7|8|1|83|36|2|104|19.39|7|115|
|1 A|49|44|5|19|0|0|0|34|15|0|16|16.78|2|0|
|1 M|49|44|5|19|0|0|0|34|15|0|16|16.78|2|0|
|2 A|40|33|7|21|0|0|0|30|9|0|15|15.53|3|18|
|2 M|40|27|13|14|3|4|1|25|11|1|23|16.25|2|29|
|3 A|44|37|7|17|0|0|0|21|4|0|17|19.68|3|25|
|3 M|44|32|12|11|4|4|0|20|9|1|27|18.25|3|29|
|4 A|28|21|7|2|0|0|0|2|0|0|13|21.46|0|15|
|4 M|28|18|10|2|0|0|0|2|0|0|18|20.29|0|17|
|5 A|30|26|4|2|0|0|0|2|0|0|10|24.87|0|21|
|5 M|30|23|7|1|0|0|0|2|1|0|18|24.17|0|24|
|6 A|5|5|0|0|0|0|0|0|0|0|0|22.2|0|4|
|6 M|5|5|0|0|0|0|0|0|0|0|0|23.6|0|5|
|10 A|5|5|0|0|0|0|0|0|0|0|0|25|0|4|
|10 M|5|5|0|0|0|0|0|0|0|0|0|26.2|0|5|
|16 A|5|5|0|0|0|0|0|0|0|0|0|22.4|0|3|
|16 M|5|5|0|0|0|0|0|0|0|0|0|23.6|0|4|
|85 A|2|0|2|0|0|0|0|0|0|0|2|49.5|0|2|
|85 M|2|0|2|0|0|0|0|0|0|0|2|49.5|0|2|
|clockwork A|38|36|2|17|0|0|0|26|9|0|9|16.55|1|14|
|clockwork M|38|31|7|15|0|0|0|24|9|0|18|16.42|1|14|
|corrupted A|23|17|6|2|0|0|0|3|1|0|6|21.3|1|21|
|corrupted M|23|15|8|0|0|0|0|4|4|0|12|20.91|0|23|
|draconian A|23|19|4|7|0|0|0|11|4|0|10|18.83|0|8|
|draconian M|23|17|6|4|3|4|1|9|5|2|11|16.22|0|9|
|feudal A|16|15|1|2|0|0|0|3|1|0|4|23.31|0|1|
|feudal M|16|14|2|2|0|0|0|3|1|0|6|23.19|0|4|
|hypnotized A|38|34|4|10|0|0|0|13|3|0|16|21.05|1|21|
|hypnotized M|38|32|6|8|0|0|0|12|4|0|21|21.29|1|20|
|militant A|48|38|10|16|0|0|0|25|9|0|20|21.48|3|16|
|militant M|48|37|11|12|1|1|0|24|12|0|25|22.31|3|32|
|vassalized A|22|17|5|7|0|0|0|8|1|0|8|15.77|2|11|
|vassalized M|22|13|9|6|3|3|0|7|1|0|11|13.86|2|13|

## Playable sequences and evidence

Review links open seeded encounters in the isolated development inspector. Play manually. The following Die indices start at **zero**. Choosing different Hands can change the result.

* [Severus forces a Last Stand and wins](http://127.0.0.1:5174/guardian?kingdom=draconian&chapter=2&build=punch&index=0). Release 0, Ones 0, Chance 0/1. His 885-point Four of a Kind leaves a deficit of 823 against an End Zone of 528. Pair 0/1 then Sixes 1 cannot recover. [Standard recording](../../../artifacts/phase-6g4/videos/review-draconian-2-punch-0-mixed/video.webm) · [Scoring](../../../artifacts/phase-6g4/screenshots/draconian-2-punch-0-mixed.png).
* [Human recovery](http://127.0.0.1:5174/guardian?kingdom=draconian&chapter=2&build=grace&index=4). Release 0, Ones 0, then Chance 0/1 and Pair 0/1 in the response. The deficit drops from 866 to 228. The policy later finished with Full House to win 2,438–1,164.
* [Right Hand build against Magnus](http://127.0.0.1:5174/guardian?kingdom=militant&chapter=2&build=right&index=0). Pair 2/4 then Full House with all five wins 810–189 despite his Ones. [Standard recording](../../../artifacts/phase-6g4/videos/review-militant-2-right-0-mixed/video.webm) · [Scoring](../../../artifacts/phase-6g4/screenshots/militant-2-right-0-mixed.png).
* [Shared recovery with the Wanderer](http://127.0.0.1:5174/guardian?kingdom=vassalized&chapter=2&build=grace&index=10&ally=Wanderer). Chance all, Pair 1/2, then Ones 0/4 and Fives 3/4. The deficit falls from 645 to 419 and the ally takes it to 415. A later response fails. This is a separate controlled fixture search with adopted equipment. Two of 40 Full of Grace starts against Severus and Benedict recovered. Another ten assisted Training starts against Magnus yielded no human Last Stand. None enter the table.
* [320px](../../../artifacts/phase-6g4/screenshots/320.png) · [320px details](../../../artifacts/phase-6g4/screenshots/320-details.png) · [390px](../../../artifacts/phase-6g4/screenshots/390.png) · [390px details](../../../artifacts/phase-6g4/screenshots/390-details.png) · [desktop](../../../artifacts/phase-6g4/screenshots/1440.png) · [desktop details](../../../artifacts/phase-6g4/screenshots/1440-details.png). Media are ignored local files.

## Reproduction

Use the watch-free [review workflow](../../audits/development-server-memory/README.md) at 127.0.0.1 port 5174. Restart after source edits. Run from the checkout root. Keep the original g3final logs or regenerate with the [previous study](../phase-6g3/verification.md). Exact reproduction requires the private Phase 6A archive for the two reconstructed starts.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-6g4'
$a='artifacts/phase-6g4'
$env:G3_STUDY='mixed'
foreach($part in 'opening','early','middle','allies','late','rescue','teamReply'){
  $env:G2_STUDY=$part
  python $m "g4$part" node node_modules/vitest/vitest.mjs run --maxWorkers=1 --disableConsoleIntercept src/dev/pressureStudy.test.ts
  if($LASTEXITCODE){throw $part}
}
Remove-Item Env:G3_STUDY,Env:G2_STUDY
python $m g4report python $d/compare.py
python $m g4screens node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/screens
$env:G4_CLIPS='early'
$env:G4_NAMES='militant-2-right-0-mixed,draconian-2-punch-0-mixed'
python $m g4videos node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/videos -g mixed
Remove-Item Env:G4_NAMES,Env:G4_CLIPS
```

## Verification and scope

* TypeScript and both production builds passed. The client still reports a chunk-size warning. The initial study typing error involved indexing with a nullable candidate and was corrected before final verification.
* Focused Vitest batch passed 508 tests across 18 files with five skips, including opt-in studies. Guardian rerun passed 41 with two skips after adding two captured-loadout regressions. Counts overlap. All seven profiles matched the independent specialization helper across applicable sample Chapters 1–5, 6, 10, 16, 100 and 250, including non-signature levels, equipment, AP, controller, Hand access, face ranks and MULT. Additional controlled assisted batch passed 11 with two skips.
* Covered combat profiles, NPC policy, solo and shared recovery, Flames, retries, Escape Rope with teaching assistance, rewind, persistence, local cloud sync and Daily verifier regressions. New tests restore both prior unmarked and current marked revision 23 flights from the captured opponent. The campaign constructs offers independently of diagnostic URL parameters. Revision 23 remains a development ruleset. Production stays at 21. No migration or activation. Pre-change development command streams reconstructed from scratch without a captured opponent can differ once they reach a newly generated Chapter 2+ King.
* Five inspection cases and two Standard recordings passed in Chrome. The driver submits recorded legal human commands while the live controller plays the King. It checks command count, reason and winner. The first 320px script tried to switch boards before the required Die choice, then assumed all rows fit above the fold. Following the choice and scrolling the existing Scorecard brought Four of a Kind into view. The name and crown fit without overflow. The 375px assisted check showed one crown across three participants. No layout fallback was needed. The report generator initially omitted exhaustion from its recognized finish reasons. The final comparison validates all 208 traces and permits exhaustion, comparison and Knockout.
* Sequential monitoring peaked at 1,350 MiB workload private memory during video capture. Available RAM stayed at or above 10,652 MiB, peak commit 35,452 of 81,904 MiB, peak high local TCP count 243. No safeguard tripped. Replaced the verified idle previous process. PID 15312 started at 18:20:56 local on 2026-12-23 with HMR off and zero watched entries. Checked served signature and crown tokens and source timestamps. Independent private memory samples were 243 MiB initially, 359 peak, 278 at capture end and 215 idle. Size inventory found no duplicate binaries. Media and simulation outputs are ignored.
* No known blocker to integrated verification. Full application and Worker suites, live service testing, release registration and physical device checks are outside this phase.

### Changed files

* src/dev/king.ts and src/game/participants.ts establish and capture the signature.
* src/dev/BattlePreview.tsx, src/components/HandList.tsx and src/dev/battlePreview.css present it.
* src/dev/GuardianReview.tsx and src/dev/pressureReview.ts isolate the old comparisons. src/dev/pressureStudy.test.ts and src/game/guardians.test.ts exercise adopted and restored profiles.
* This report, compare.py, review.config.ts and review.spec.ts contain the comparison and browser reproduction tools.
