# Roll Call: Inferno • Progression review | 7F.1

**Keep the current Goal curve and Deal awards for the next human test.** A permanent ×50 buys just 2.82 Chapters against unchanged opposition requirements. R5’s late surplus is real. That player also rebuilt exceptionally strong combinations, bought 634 Training levels and defeated opponents whose scores fell far behind. Raising every Goal would make recovery harder for much weaker builds while doing little to make those opponents dangerous.

This investigation starts at fd63627. Development stays on 31, production and Daily on 23. The only source change outside this folder is an optional observer and Ember spending choice for the existing development journey. No runtime registration, telemetry or rule change.

## What the player has to beat

For ordinary Free Play, multiply 100 by **4.001504141376** for each completed Chapter, then multiply by 1, 1.5, 2, 2.5, 3 or 4 for the local Round. The Chapter factor is 1.26 raised to six. Within a Chapter the successive raw increases are 50%, 33⅓%, 25%, 20% and 33⅓%. Crossing the Chapter boundary adds only 0.0376% before rounding. The average burden is 26% per step, with substantial local variation. There is no Chapter 5 or Chapter 15 switch.

The engine in src/game/goals.ts recomputes from the starting target. It uses magnitude-scaled decimal precision with guard digits and returns integer Goals. A half-up one-significant-digit candidate must be within 7.5% and pass the adjacent-Goal collision check. Fallback uses 25 below 1,000 or a step of 10 raised to one less than the leading decimal exponent. Short plateaus and irregular ratios follow. The appendix gives rounded engine values, with exact decimal strings in math.json. Scenario starts and authored rules can differ. There is no separate player strength or Kingdom coefficient.

Round 3 has Treasury conditions and rewards. Round 5 is the final ordinary test. Round 6 supplies a competitive reference. The actual fight turns on the opposing team, exhaustion and Last Stand. The symmetric Guardian lead threshold in modern rules is ceil(33 × reference / 100), minimum one. Other battles use the full applicable reference. Never require the player to personally score the Guardian reference. Trials can restrict the build. A silenced modifier uses neutral rules where permitted. Before revision 13 Quickdraw divided by three with a minimum and Tightrope halved the target. Both use 0.75 from 13 through 23 and neutral thereafter. Marathon moved from 3 to 1.5 at 12, 1.25 at 16 and neutral at 19. Compare by scheduled encounter and revision.

## Where power comes from

Four sixes played as Four of a Kind give a controlled, legal comparison. The fixed faces isolate conversion efficiency, with no assumption about roll frequency. Each row below was dispatched on revision 31.

|Build|PIPS|Hand MULT|XMULT|Award|
|---|---:|---:|---:|---:|
|Basic I, Training 1|24|6|1|144|
|Training 10|24|123.5|1|2,964|
|Basic II as well|48|123.5|1|5,928|
|Add One Short|48|123.5|6|35,568|
|Add Heavy Hitters|48|123.5|18|106,704|
|Add Speed Demon at 750 ms and High Roller|48|123.5|216|1,280,448|

Natural faces and Bonus PIPS add. Basic adds rank × (level − 1). Permanent improvements change later Hands, while rank changes, temporary boosts and retriggers depend on the actual scorers. Forge can combine effects on one physical Die. Fusion raises levels, with cost based on summed levels. Forge multiplies component ratings with specific discounts and restrictions. Basic, Golden, Bonus and Clockwork base prices sampled at 2, 15, 10 and 15 Gold. A stronger Die still needs to score. Charge can concentrate a sequence into one fired Hand. A conditional payoff or a Free Play is unsafe to budget as a standing multiplier.

Training starts from the Hand’s own base (Chance 1, Large Straight 7). Scale by ((level + 5) / 6)^3.3, round to a quarter and enforce the previous increment as a minimum, starting at a quarter. Absolute increments grow while proportional increments eventually decline. Normal price is 2 × 2^max(0, level − family benchmark). The rounded available Left or Right family mean is frozen on entry. A lone level 5 against benchmark 1 costs 32, versus 2 when balanced. A waiver can change the actual payment. Concentration buys a particular spike but distributed Training can keep subsequent prices low.

The score pipeline uses exact PIPS where needed, additive MULT contributions, multiplicative factors and the permanent Inferno integer, with canonical decimal factor precision, half-up award rounding and applicable Quicken adjustment. The top row of power in this example requires four fully developed compatible Flames, a qualifying Hand and a fast decision. It is an exceptional burst.

## Flames, evidence and Deals

The first gift follows Chapter 1. From revision 26 the opening Camp of Chapter 2 includes discovery and first selection. Subsequent Chapter transitions continue the loop. Historical R5 used the older introduction. Three seeded, distinct eligible offers exclude owned Flames. The catalog has 47 types, with equipment or Hand prerequisites such as Vineyard and Vintage, Assembly Line and Clockwork, Double Down and Two Pair. The offer stream is fixed by Chapter and Round. It seeks a distinct low (≤5) and high (≥5) pair using frozen legacy full-investment factors, then fills and shuffles. Rarity-first weights are 50/35/15 for Common/Uncommon/Rare across available buckets, avoiding a second Rare where feasible. Without a pair the fallback is ordinary rarity-first selection. Five is in both buckets. A high bucket is no promise of an effective synergy. Fat Cat requires Golden or Jackpot, Flux Capacitor needs Magnetic, Free Real Estate requires a Free Play source and Gym Bros needs Workout. A player may skip or replace at five slots. An investment can use at most the smaller of spendable whole Gold and remaining capacity. Investment takes an Ember to 100 credited Gold, creating a Bonfire worth 10 Temper. Firewood can provide credit. Development depends on investment and actual play, with no passive per-Chapter level ramp.

At 0 / 50 / 100 credit, One Short gives 1 / 3.5 / 6, Heavy Hitters 1 / 2 / 3 and Speed Demon 1 / 2.5 / 4 under full conditions. Momentum’s base reaches 5, with Charge timing affecting realization. Epinephrine and Punch Card have sustained ceilings of 2 and 1.5. Hand-family setup, payoff and spent states constrain repeat use. The full base table in math.json is descriptive. A level alone says little about qualifying frequency.

1. The evaluator in src/game/engulfment.ts uses canonical qualifying clears, normally the completed Chapter, using the first clear per position through the recorded cutoff, or recent clears when the Chapter cutoff is absent (up to six, minimum three). It respects the last burn, abandoned and reversed history, and excludes nonqualifying extra battles. Restoration follows surviving instance identities. An old copy of the same Flame type cannot fund a new one.
2. For each eligible Hand remove the selected instances’ joint realized effect. Account for Charge sources and caps. Recompute the award q with other inputs including permanent power, boss and Quicken retained. Weight max(1, award / q) by q in an arithmetic mean. Zero q has zero weight. Across Rounds take exp(mean(log(Round power))). Empty evidence defaults to one. Training diagnostics do not divide the result by a level. Persistent power can affect environmental imagery independently.
3. Recognition above baseline and eligibility are separate. The meter can reveal two checkpoints when potential reaches 15, then two more as the previous end is reached, up to six. The first span has weight 55 and later spans 15. Rescaling or adding headroom can move a marker backward. A frozen cooldown display can lag. Only realized qualifying power of at least 15 opens consideration. There is no additional random roll.
4. Interest is 30 ln(power / 15). Each 15 interest advances a tier up to six. Choose the fewest owned Flames preserving the full Flame tier, then favor stronger interest and stable ordering. The top eligible Die is requested only if it raises that tier. Cursed Dice and plain Basic I are excluded. Sum rarity weights 1–4 times effect levels, then multiply by 0.75 + 0.75 × recent relevance (70% material use, 30% key Hand rate). A Die cannot rescue sub-15 Flames. Its removal can be costly even at a higher award.
5. Acceptance consumes the requested assets, replaces a surrendered Roster Die with Basic I or clears its storage slot, multiplies permanent power and grants separate reward choices. Other Flames survive. Rewards can supply resources or structural options. Evidence must be rebuilt. Refusal preserves assets and forgoes the award. In the Chapter visit path deferral leaves zero cooldown and the next normal evaluation awaits subsequent progress. The legacy standalone path has a three-Round cooldown. Reinspection of the same clear cannot farm offers.

|Tier|Flame-only threshold ≈|Permanent factor|Reward claims|Chapters covered at constant rebuilt strength|
|---|---:|---:|---:|---:|
|1|15|15|1|1.95|
|2|24.731|20|1|2.16|
|3|40.774|25|1|2.32|
|4|67.225|32|2|2.50|
|5|110.836|40|2|2.66|
|6|182.737|50|3|2.82|

**Does another Flame hurt?** Holding evidence fixed, the unused Momentum Ember left ×18 unchanged in both three- and six-clear controls. The Deal requested One Short and Heavy Hitters and preserved Momentum. Declining kept all three. Accepting converted ×18 into ×15. An exceptional single One Short at ×6 still falls short. Two evenly realized ×3 effects give ×9, three give ×27 and tier two without a Die. These products assume simultaneous activation on every material Hand. Alternating ×6 and ×3 across equal Rounds yields only √18. Replace one of six ×18 Rounds with ×1 and power falls to 11.12. Even in one Round, equal counterfactual weights at ×18 and ×1 average 9.5. Changing what scores, displacing a developed Flame or shifting Charge timing can delay a Deal. Idle ownership has no divisor.

## Sustained growth

Compare like positions after k Chapters. If non-Flame power grows by B, permanent Deals by D and effective temporary power changes from T to U, keeping pace requires B × D × U/T ≥ 4.001504141376^k before rounding. Spare Hearts, Items, Gold, Temper, Treasury and Quest proceeds can bridge temporary deficits by enabling more attempts, stronger assets or purchases. None ensures a particular combination.

- Conventional illustration. Add five Training levels per Chapter and scale PIPS linearly. Long-run growth is roughly Chapter^4.3 against an exponential. With fixed PIPS the shifted Training level alone would have to grow about 52% per Chapter. No sustainable purchasing path is assumed.
- Hold a ×18 pair or even the demonstrated ×216 synergy without Deals. These buy about 2.08 or 3.88 Chapters over the same starting equipment. A fixed advantage eventually runs out.
- Periodic Deals. Every two Chapters require ×16.012. A rebuilt ×20 cycle gains about 25%, ×15 loses 6%. Every three require ×64.07 so even ×50 loses 22% unless other sources improve by ×1.28. Moving from ×18 to ×15 needs ×1.2 immediately or ×4.80 by next Chapter to match prior relative strength. Losing a key Die raises this requirement. Eight synthetic re-grants followed by resolver acceptances yielded 15^8 = 2,562,890,625. This exercises compounding only.
- From Chapter 1 to 100 the raw requirement grows roughly 4.17 × 10^59. At identical rebuilt strength that takes 36 top-tier or 51 minimum-tier Deals (round up). Starting after discovery, even 36 would require unusually frequent rebuilding. Compounding permits a mathematical route. Once the tier tops out, another doubling of temporary power can double the opportunity cost without increasing the permanent factor. Repeated cycles with a positive average log surplus can run away, and those with a negative one eventually consume a fixed cushion. No increasing power gate was found. Training remains useful for rebuilds even as fixed level increments shrink in relative value. No sampled run establishes a repeatable supply of such offers, much less guaranteed indefinite survival.

## R5 • the player who ran out of challenge

P7-N049 explicitly identifies a voluntary stop. The revision 23 archive ends in the shop at Round 96, with four Hearts and no further evaluation recorded. Server timestamps span 2,411.60 minutes including interruptions. Active time and Chapter durations are unknown. The workbook associates 37 feedback markers by action without copying private comments. The player’s experience is direct evidence even when individual scores look close.

All 2,719 accepted actions, 6,768 events and the final compact state matched, with a normalization at action 1,003. The surviving 96 clears include 331 manual and five additional human scoring Hands, 45 manual rerolls and no recorded Scorecard refresh. The isolated Round 9 bust scored 677/800. It cost a Heart and reversed 18 Gold. Hearts returned at R26 and R30. Its 44 excluded events stay outside clear totals. No Chapter rewind in R5. The Phase 7A table agrees on every clear’s manual, Free Play and peak figures. At R74 the older table omitted three Police rerolls visible at actions 2,034, 2,037 and 2,040. The workbook counts those and separates interceptions from ordinary Rounds.

|Through Chapter|Joint power|Die interest|Tier before → after|Permanent result|Bonfires given up|
|---|---:|---:|---|---|---|
|5|61.824|29.250|3 → 5|×40|High Roller, Momentum, One Short, Potential Energy|
|10|33.187|26.325|2 → 4|×1,280|Three’s Company, Missing Pair, High Roller, Potential Energy|
|13|160.791|31.350|5 → 6|×64,000|Heavy Hitters, Hail Mary, Missing Pair, Frankenstein|

All three were taken, with seven additional claims and no refusals. The first six-Round window that crossed the gate had powers 21.47, 23.53, 66.03, 135.84, 64.65 and 190.66. The geometric mean was 61.82. At the next evaluation it fell to 1.00 with permanent ×40 still intact. The three receipts together are worth about eight Chapters against a fixed rebuilt build. Between the first and second, ×32 alone faced about ×1,026 requirement growth over five Chapters. That player was doing substantial work outside the permanent factor.

- Ordinary median score/Goal stayed below 2 through Chapter 4. It rose to 5.38 in Chapter 5 **before** cashing in, then 7.88 in Chapter 6. Chapters 8 and 9 returned to 1.51 and 1.64.
- Chapter 10 began a sustained run of medians above four. Chapter 11 reached 42.18, Chapter 13 reached 57.41 before the third acceptance and Chapter 16 reached 134.91. Exclude Treasury and fights, leaving three observations in interception Chapters. R61 and R85 still ended within 30% of target. The end condition censors unused capacity.
- Chapter 13 left one ordinary reroll across three clears. Chapter 16 left eight of nine. R95 used six manual Plays, ended with two rerolls unused and scored 45,137,865,840,000 against 300 billion. One ×22 Flame-assisted Hand contributed 44,979,380,864,000. Preparation and a late payoff can coexist with an enormous margin.
- Every King lost by Knockout. Chapter 4 already ended in two participant turns. Chapter 13 took 18 despite a 228.8 billion lead. At Chapter 16 the player scored 13,342,003,363,563 against 108,939 over 14 turns. Four Police interceptions and two extra fights also ended in player victories. No observed recovery between commands. A long battle can reflect setup rather than opposing pressure.

Training took 1,362 Gold. Pair advanced from level 5 after Chapter 1 to 17, 40 and 54 after Chapters 5, 10 and 16. Most developed Right Hands finished at 53 and numbered Left Hands at 40. The final five Dice included Bonus XIV with Missing Link II and a four-effect Double Time / Workout / Bootleg / Team Player Die. The 69 purchases cost 996 Gold with another 48 in refreshes. The 67 combines used 430 Fusion and 184 Forge Temper. Fifteen Flames reached Bonfire on 1,470 Gold plus 30 Firewood credit.

Gross Gold 4,297 less 4,191 spent and 18 reversed leaves 88. Jackpot 951, Interest 910, Quests 575 and Treasury 495 were substantial. Temper 703 less 614 leaves 89, including 364 from overkill, 150 from Bonfires and 100 from reward claims. Count final counters once. Wallet differences include restorations. Do not book transfers as additional earnings.

**Same-seed requirement comparison only.** Revision 31 changes scheduled targets at R15 (2,400 → 3,000), R33 (150k → 200k), R57 (40m → 50m) and R81 (10b → 13b), all Treasury positions. The rest agree. The new Treasury, Camp service order, Quest timing and rewards, roadside handling, Trial changes and possible hostile Hexer affect decisions and resources. Updated overkill feedback changes visibility. No cross-revision outcome is inferred.

## Current campaigns • bounded experiment

Four policies shared three seeds on 31, using src/dev/camp/journey.ts with a Round 31 stop and its existing command limits. Each cell is clears before actual defeat. None reached the bound, stopped on unsupported input or hit an engine error.

|Policy|clock-22|castle-87|dispatch-147|
|---|---:|---:|---:|
|Train a short list|7|3|7|
|Prefer equipment|6|6|6|
|Spread Right Training|15|26|14|
|Same with early Ember spending|13|14|13|

The short list favors Chance, Sixes, Pair and Fives. Equipment favors cheap Dice. Right spreads Training across seven choices and favors the first compatible preferred gift. The investment variant pours available Gold into the oldest Ember before other purchases. The policy passes the Merchant, uses bounded legal previews and does not plan synergies. Eleven reached first selection, six acquired another Flame and three made a Bonfire. Only the investment arm lifted observed power above one (1.651, 2.538 and 1.751). Its second gifts remained at 15, 16 and 7 credit. The longest survivor took four gifts with zero investment. Zero offers meant no natural acceptance, refusal or post-Deal result. The sample explains why a simple policy misses the loop. It gives no estimate of human access or enjoyment.

## Durability and decisions

**Confirmed numerical issue.** A controlled Basic level 30,000 in a qualifying ×18 test yielded finite final interest 45,005.47 and tier six. The meter’s inverse 15 exp(interest / 30) overflowed and the mapped position became nonfinite. Basic levels 100, 1,000 and 10,000 stayed finite. Overflow begins around 21,212 interest. Use a bounded display domain or log coordinates and verify persistence separately before adopting any fix. This synthetic equipment has no established reachable purchase path. No observed ordinary save failure.

The 30 sampled Chapters include 500 and 1,000. Six scheduled targets rose within every sample. Chapter 100 opens at 4.2 × 10^61, Chapter 1,000 at a 604-digit integer. Kingdom selection repeated, three offers opened in each controlled empty collection, and the six Inferno colors wrapped by exact modulo. This checks indexing and selection independently of survival. Formatting and portable JSON round trips passed for 30 PIPS × Chance MULT at the sampled level × 50^Chapter. The million-digit safety guard, ordinary numeric indexes, finite factor precision and memory preclude proof of literally unlimited execution. Neither a full millennium-long save nor exhaustive equipment combinations were tested.

Against a frozen benchmark of one, level 52 costs 2^52 and level 53 returns no safe price. Balanced level 10,000 still quotes 2 with Chance MULT 42,935,574,716 and Basic fusion cost 10,000. This protects unsafe payments and limits extreme concentration. It is not a universal level cap. No fixed Chapter cutoff emerged.

**Structural concern.** Ordinary surplus and competitive resistance diverge. Strong rebuilding and a permanent multiplier can coexist with feeble opposition. Record the first meaningful threat, rebuild duration, remaining playable Hands, offers refused and reasons to keep playing. Keep NPC comparisons separate for 7F.3.

**Options for designer review only.**

1. Retain the present curve. Early learning and late headroom stay intact. Test whether experienced players can repeat R5’s rebuilding and whether ordinary players can recognize productive investment.
2. If established ordinary play repeatedly loses tension, compare a fixed ×4.2 per Chapter after Chapter 5. This spares onboarding but raises like-position requirements by about 62% at Chapter 15 and roughly 99-fold by 100. Even exceptional builds need faster rebuilding. The accumulating cost makes this a poor first move.
3. If excess appears specifically after large Deals, compare reducing the top two factors to ×32 and ×40. R5’s same choices would yield ×40,960, or 64% of observed permanent power. Early low-tier offers are unchanged. This still leaves enormous late margins and makes sacrifices less attractive. It compounds against future high performers.

Prefer option 1. Any future change should preserve historical rules. Human tests should distinguish welcome dominance, avoidable mistakes, reluctance to sacrifice and long stretches with no credible opposition. Keep unrelated economic work for 7F.2.

## Reproduce locally

Use PowerShell at the checkout root with existing dependencies, Node, Python and PyMuPDF. Run sequentially. The monitor stores logs under ignored artifacts/memory-performance. Stop on a nonzero exit. The R5 alias expects its authorized Phase 7A archive and local runs.json hash. For another complete local Free Play archive substitute its path and a new short alphanumeric label in the archive and report steps. Omit the final notes path if absent. No account access required.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
$d = 'docs/playtesting/phase-7f1'
$a = 'artifacts/phase-7f1'
python $m f1build node_modules/@esbuild/win32-x64/esbuild.exe docs/playtesting/phase-7f1/study.ts --bundle --platform=node --format=esm --outfile=artifacts/phase-7f1/study.mjs
python $m f1math node $a/study.mjs math
python $m f1natural node $a/study.mjs natural
python $m f1replay node artifacts/phase-7f1/study.mjs archive artifacts/phase-7a/r34.json R5 artifacts/phase-7a/notes.json
python $m f1report python -X utf8 $d/report.py R5
python $m f1web node $d/check.cjs
python $m f1package python -X utf8 $d/package.py
```

Open artifacts/phase-7f1/R5.html directly. The offline workbook needs no route, network or private journal at viewing time. Toggle the scale, hover a point or open a Chapter. R5.json contains chronological action projections, observed stand transitions, evidence windows, canonical scoring Hands and excluded event references. R5-detail.json holds surviving clears and Chapter snapshots. Cumulative account counters and observed equipment snapshots can include activity after a clear. Do not sum snapshots. Extra battle Hands are separate. Stand changes entirely inside a command may be unobserved. The last scored Hand can differ from the event deciding a battle.

The CLI accepts complete chunked Free Play journals ending in either active or finished states. It rejects gaps, conflicting duplicate chunks, replay errors and projection drift. Identical repeated chunks are ignored. It uses the game’s timeline classifier including retained events and isolates discarded attempts. Chronological rows are for inspection. The final restored counters own economic totals. No inference of missing commands, active minutes, branch feedback or player intent. Archive input is read locally in memory, commands are processed in order and the runtime ledger is compacted. Use separate local labels and keep all generated files private. The source does not bundle journals, authentication, game seeds from private runs or feedback text.

The indexed growth file pairs exact opening numerators with the preceding opening and Chapter 1 denominators. Its cadence examples assume unchanged temporary power after rebuilding. No source archive is part of the ZIP. For the focused tests use the same monitor with a separate label and the following command.

```powershell
node node_modules/vitest/vitest.mjs run --maxWorkers=1 goals.test engulfment.test infernoMeter.test chapterRewind.test infernoRewards.test scoreMath.test training.test dungeonReview.test
```

## Verification

TypeScript for application and separate strict runner, production client and server, 121 tests in eight focused files, exact R5 replay, a second revision 23 reconstruction (210 actions, 579 events, terminal loss), controlled assertions, offline Chromium scale and Chapter checks passed. Existing build size and configuration warnings remain. No development route was registered. Built assets were checked for study signatures. Comprehensive browser and Worker suites deferred to 7H. The investigation required no new binaries in Git.
Monitored runs peaked at 1,318 MiB rounded up, with at least 9,822 MiB available physical memory, 40,521 MiB commit headroom, 50.53% peak commit and 257 distinct high ports across sampled workloads. No safety interruption. R5 took 25.4 seconds and the policy batch 11.2 seconds. Reproduction refinements included archive normalization at action 1,003 and separating Police rerolls from ordinary activity. Existing review server on port 5174 was unnecessary for the offline inspector.

Files changed comprise src/dev/camp/journey.ts and this directory’s study.ts (archive, math and natural modes), report.py (workbook), check.cjs (browser regression), package.py (publication and integrity checks) and README.md. The PDF is the short decision brief. Review.md contains the full report and numerical appendix. Progression.zip includes both, the workbook, anonymized extracts, numerical files and generators. Authorized source archives stay outside it.
