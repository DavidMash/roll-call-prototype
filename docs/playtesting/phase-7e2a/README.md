# Score anticipation, victory and transfers

Phase 7E.2A · local dev · baseline 125f61f · Free Play development revision 30 · production and Daily 23

The yellow projection shows how far the current validated selection moves the bar. Gold around the entire bar signals that the selection can reach the threshold. The emerald beat belongs to a committed clear. The existing Round Results screen, rewards, encounter rules, RNG, save data and service discovery remain in place.

## Observation decisions

| Designer feedback | Existing behavior and change |
|---|---|
| P7-N017a | The stripes, exact endpoint, compact notation, Charge selection and held PLAY projection already worked. A green projected endpoint looked like a result. It is now gold, with a stationary perimeter on the whole meter, slow breathing and up to six square motes. The 995 / 1,000 example leaves only 0.5% stripe width. |
| P7-N017b | The shared BattlePreview used by AlliedStage already projects signed movement and identifies recovery, threats and counterattacks. Gold now follows qualifying human-side pressure at the configured End Zone. Opposing attacks retain their own color. AP remains visible. The accessible description distinguishes potential further actions including Flurry from the end-of-turn check. The turn resolver still owns actual Last Stand, recovery, exhaustion and Knockout. |
| P7-N018a/b | The existing merger, flight and cue coordinator suffice. On a clear, projectHandEvents places the single cue after the final matching award with that board snapshot. No earlier package gets a flash. The transfer must land before the pulse clock starts. Golden and Brittle break stay with physical participation. Win-only Jackpot, terminal repair, pot settlement and summary follow. Competitive lead-change Jackpot remains a separate event. |
| P7-N031 | First storage discovery existed. Hunter receipts now use actual installed IDs for subsequent captures and replacements. The paw leaves the captured row or activation fallback once the scoring queue and transfer settle. The slot is reserved during motion. Only a first acquisition fades in storage. Full pockets await a decision. Sale, leaving, rejected actions and restoring an existing holding have no new receipt. One capture per hunt Round. No reward is issued by an animation. |
| P7-N032 | The basic flight eased out and the special Jackpot midpoint restarted that easing. A single accelerating translation now carries Gold and Temper. The separate sideways Jackpot spread does not restart forward travel. A stationary counter emphasis marks the last arrival. |
| P7-N004 | Retained the final accumulator guard and trace. A new scoring package may show tiles again. Bookkeeping, terminal payment and the pulse have no new scoring accumulator. |

## Evidence and bounds

For positive Goal G and Score S, the uncapped Overkill evidence is U = 5 × max(0, S − G) / G. A nonpositive Goal returns zero. Temper is min(current cap, floor(U)). The normal cap starts at 5 and upgrades can take it to 20. Integer division precedes the bounded conversion. The old resolver converted the uncapped integer to Number before clamping. The shared function compares the whole bigint to the cap first.

Light intensity is floor(10,000 × U / (U + 5)) / 10,000, using the unrounded fraction and integer arithmetic. Exact clears receive the baseline halo even at zero extra intensity. Brightness, highlight and spark count vary. Pulse frequency stays constant. The existing roundPlayCount supplies the minimum 0.42 at zero previous Plays for anticipation and one total Play at clear. Free Plays increment that same counter, including opening Plays. An opening effect without a scored Hand does not count. A multi-Hand chain uses its final actual count. This minimum changes no payout. The competitive analogue uses signed projected lead and the actual zone without the first-Hand floor or any Temper.

Only the existing legal numerical preview contributes. No speculative rolls or action submissions. No assumed extra Free Plays. A changing Speed Demon window, unresolved claim, armed All In or active tribute suppresses the ordinary halo conservatively. Stripes remain available. Competitive uncertain wagers and timed decisions retain their numerical feedback. A threshold crossing alone cannot guarantee the next participant's response.

| Controlled Chance selection | Final / Goal | Whole U | Award | Extra light |
|---|---:|---:|---:|---:|
| short | 210 / 211 | 0 | 0 | off |
| exact | 210 / 210 | 0 | 0 | 0 |
| narrow | 210 / 209 | 0 | 0 | .0047 |
| moderate | 210 / 140 | 2 | 2 | .3333 |
| strong | 210 / 52 | 15 | 5 | .7523 |
| first | 200 / 199 | 0 | 0 | .42 |
| sliver | 20,995 / 1,000 | 99 | 5 | .9523 |
| extreme | (20 × 10^405 + 10) / 1,000 | 10^404 − 5 | 5 | .9999 |

Standard victory lasts 350 ms, accelerated 147 ms, reduced motion 140 ms with stationary feedback. Instant bypasses decorative scoring. Skip and restoration reuse the existing committed state. Ordinary shopping has its own established purchase fill and landing feedback. The first attempt to snap all Instant transactions removed this feedback and failed existing keyboard Stoke, Forge and cancellation tests. The correction limits the new snap to Round and Pelt resolution while keeping the earlier Inferno rule.

## Earnings inventory for the next phase

Use receipt deltas once, within the surviving attempt and participant. Never sum a projected amount, a receipt and its corresponding historical credit. A Chapter conquest income aggregate is a different measure. Preserve the source decisions in [the conquest report](../../../world-map/phase-7d4b/README.md).

| Resource and trigger | Authoritative ownership and current visual origin | Future origin and collection eligibility |
|---|---|---|
| Base Gold | Clear calls roundReward, currently 5G. Static summary | Score bar to pending Gold once |
| Unused reroll Gold | Remaining manual charges at clear, one per charge. Summary | REROLL to pending Gold, visual count only |
| Interest Gold | Computed from held snapshot before payout, including applicable tax policy. Summary | Existing Gold counter to pending Gold once |
| Overkill Temper | Clear and round Temper commitment. Summary | Score bar to pending Temper once, actual capped amount |
| Board refresh Temper | Accrued at eligible refresh, deferred until clear. Scorecard refresh and summary | Scorecard to pending Temper for retained unpresented credit |
| Mini-boss and boss Gold / Temper | Eligible non-Treasury clear, summary or Guardian receipt | Encounter presentation to pending counters. Check actual payout and avoid another conquest acknowledgment |
| Golden Gold | Scoring Die during tally. Already flown | Exclude visible Die credit, discard reversed attempt income |
| Jackpot Gold | Winning participating Die or eligible competitive lead change. Already flown | Exclude presented payment. Retain original physical source for any unshown amount |
| Brittle | Participation break and end repair. No independent currency | No transfer |
| Treasury Gold and legacy Temper | Current pot separate until successful settlement. Pot pays wallet. Historical immediate credits, guaranteed amounts and Foundry depend on revision | Route retained pot to pending collection only when replacing its current wallet flight. Deduct credited amount and honor prior settlement |
| Flames | Bonfire and Engulfment Temper or Inferno rewards at their own transactions. Existing investment, fire and offer origins | Exclude already delivered rewards. No generic Flame clear bonus |
| Items | Hot Iron conditional Temper, Tax Evasion interest adjustment, Life Insurance on eligible loss. Item feedback, adjusted receipt or separate wallet | Only unshown retained Hot Iron credit from Item. Interest once. Exclude sales, insurance on defeat and Pelt inventory acquisitions |
| Competitive | Participant-scoped Die payments, boss clear only where awarded. Separate roadside outcomes preserve destination | Human retained unshown receipts only. No zone-based Temper or NPC wallet income |
| Hexer | Theft and restitution use Die and wallet during encounter | Neither is income. Never collect again |
| Quest payments and Camp purchases | Separate accepted transactions, visitor, offer or control | Exclude delivery, liquidation, investment and purchases |

Mint uses the highlighted Die, Mine the contributing physical Dice, Archive the qualifying row, Bank the initiating Hand of the captured package. Vault loss answers the reroll control and Tax loss the manual Right Hand. Only the Treasury pot changes until payment. The shared flightEndpoints helper measures selector or captured point anchors. Absent endpoints reconcile without fabricating balances. Ninety-six particles per plan is the upper bound for wallet transfers, with exact integer remainders grouped into landing ticks. Pot effects use at most fourteen coins. Movement never submits a command.

The next phase needs a presentation ledger of already-shown payments, a temporary pair of counters, explicit Continue ownership and a destination available before first Temper lands. First-acquisition visibility needs timeline evidence independent of Smith authorization. No early Temper reveal, crossed lettering, Heart fracture, new results interface or conquest redesign is active here.


## Playable review

All links are local. The impact checkpoints use the real campaign HUD and commands with a disposable database per key. Reset replaces only that example and is removed from the address on entry. Choose Continue Free Play, select Chance, then PLAY. Seeds are fifths-1 and fifths-4 for the Jumping Bean example. Scores, previous Play counts, levels and multipliers are deliberately controlled, including the 407-digit stress test. They do not represent naturally developed campaigns.

| Selection | Direct checkpoints |
|---|---|
| Threshold | [Short](http://127.0.0.1:5174/camp-review?impact=short&reset) · [Exact](http://127.0.0.1:5174/camp-review?impact=exact&reset) · [Narrow](http://127.0.0.1:5174/camp-review?impact=narrow&reset) · [Moderate](http://127.0.0.1:5174/camp-review?impact=moderate&reset) · [Strong](http://127.0.0.1:5174/camp-review?impact=strong&reset) · [Extreme](http://127.0.0.1:5174/camp-review?impact=extreme&reset) |
| Special cases | [First Hand](http://127.0.0.1:5174/camp-review?impact=first&reset) · [Almost full](http://127.0.0.1:5174/camp-review?impact=sliver&reset) · [Arm and disarm](http://127.0.0.1:5174/camp-review?impact=charge&reset) · [Speed Demon](http://127.0.0.1:5174/camp-review?impact=timed&reset) |
| Physical Dice | [Exact](http://127.0.0.1:5174/camp-review?impact=exact&reset) then deselect one Die. [Free Play](http://127.0.0.1:5174/camp-review?impact=free&reset) starts just short. [Brittle, Jackpot, Golden](http://127.0.0.1:5174/camp-review?impact=terminal&reset&speed=sequenced) |
| Guardians | [Solo Dungeon](http://127.0.0.1:5174/camp-review?reset&victory=impact-solo&speed=instant) choose starting Die 1 before Chance. [Ally](http://127.0.0.1:5174/camp-review?reset&victory=impact-ally&speed=instant) |
| Additional battles | [Police](http://127.0.0.1:5174/camp-review?reset&victory=impact-police&speed=instant) · [Enforcer](http://127.0.0.1:5174/camp-review?reset&victory=impact-enforcer&speed=instant) · [Hexer](http://127.0.0.1:5174/camp-review?reset&victory=impact-hexer&speed=instant). Choose Chance on the human turn. |
| Shared battle renderer, controlled AP and zones | [Hunter final AP](http://127.0.0.1:5174/battle-preview?character=Hunter&zone=25&humanAP=1&select=chance) press PLAY for Last Stand. [Further AP](http://127.0.0.1:5174/battle-preview?character=Hunter&zone=25&humanAP=3&select=chance) · [Human recovery](http://127.0.0.1:5174/battle-preview?build=stand&steps=chance&zone=103&select=chance) · [Counterattack](http://127.0.0.1:5174/battle-preview?build=counter&steps=chance,ones,twos&flurry=1&select=chance) |
| Currency | [Gold Mine win](http://127.0.0.1:5174/treasury-review?id=mine&mode=win&reset&speed=sequenced) · [Mint](http://127.0.0.1:5174/treasury-review?id=mint&reset) · [Vault](http://127.0.0.1:5174/treasury-review?id=vault&reset) · [Bank](http://127.0.0.1:5174/treasury-review?id=bank&reset) · [Archive](http://127.0.0.1:5174/treasury-review?id=archive&reset) · [Tax](http://127.0.0.1:5174/treasury-review?id=tax&reset) · [Temper spend](http://127.0.0.1:5174/camp-review?pockets&stop=forge&reset&speed=sequenced) confirm the prepared Forge |
| Hunter | [First](http://127.0.0.1:5174/camp-review?impact=pelt&reset) · [Storage visible](http://127.0.0.1:5174/camp-review?impact=pelt-held&reset) · [Second](http://127.0.0.1:5174/camp-review?impact=pelt-next&reset) · [Full](http://127.0.0.1:5174/camp-review?impact=pelt-full&reset) |
| Playback | [Accelerated](http://127.0.0.1:5174/camp-review?impact=strong&reset&speed=accelerated) · [Instant](http://127.0.0.1:5174/camp-review?impact=strong&reset&speed=instant) · [Reduced battle](http://127.0.0.1:5174/battle-preview?reduced&character=Hunter&zone=25&select=chance). For ordinary reduced motion set the system preference or emulate prefers-reduced-motion in Chromium, then open Strong. |

## Reproduction

Use the existing Windows monitor for each command below with a distinct label. Reuse a single watch-free Vite at 127.0.0.1 port 5174 with watch null, HMR false and VITE_LOCAL_GUEST_PLAY true. Restart it after source changes. Keep one worker and no other concurrent batch. The optimized browser check uses dist assets in a clean Chromium context and stubbed offline account endpoints.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
$cfg = 'docs/playtesting/phase-7d3e3c/external.ts'
$pw = 'node_modules/@playwright/test/cli.js'
python $m impact-types node node_modules/typescript/bin/tsc --noEmit
python $m impact-client node node_modules/vite/bin/vite.js build
python $m impact-server node scripts/build-server.mjs
python $m impact-unit node node_modules/vitest/vitest.mjs run --maxWorkers=1 overkill.test CurrencyTransfers.test scoreProjection temperForge treasuryPot chargeFamily battlePressure scoringClarity scorePresentation hunter.test chapterRewind
python $m impact-film node $pw test phase7e2a.spec --workers=1 --trace off --config $cfg
python $m impact-history node $pw test scoreTrace.spec phase7b2.spec currencyTransfers.spec scoreProjection.spec --workers=1 --trace off --config $cfg --grep "Jackpot sends|Golden rewards|Forge Temper|keyboard Stoke|shop-tab cancellation|formula lifecycle|Foundry tiles|ordinary Charge|Instant reroll pixels|exact survival|production Round|NPC reveals"
python $m impact-package python -X utf8 docs/playtesting/phase-7e2a/package.py
python $m impact-size python scripts/repo-size.py
~~~

The capture test uses ordinary browser recordings and screenshots. The local catalog includes a single intensity sheet and full frames. The package builder reopens the PDF, renders every page, verifies the outline, checks encoding and timestamps, decodes all movies, hashes the deliverables and runs a ZIP CRC check. No browser profile, trace, private archive, remote data or generated media belongs in Git.


## Local verification

TypeScript and production client and server builds passed. Focused Vitest batches passed 262, 339, 37, 34 and 1 checks respectively. These counts include repeated coverage. The last two batches cover Chapter rewind, Daily replay and the 1,001 Gold cancellation and remainder regression. The component test needed the repository's .tsx suffix for collection. Coverage includes exact scores, historical persistence, selection, Charge, scoring packages, competitive pressure and recovery, Treasury, Item ownership and Hunter transactions. No command, journal, AP, RNG, settlement or revision registration changes were needed. Reward equivalence is covered by arithmetic and resolver regressions, without an exhaustive replay of every historical campaign.

All 49 selected browser cases passed after corrections. The first existing-suite pass had 20 passes and four failures. Three purchase failures led to the Instant scope correction above. The fourth expected transient accumulation after selecting Instant. It now explicitly runs sequenced playback and waits for the same equation and endpoint assertions. All four passed again. Capture development also exposed test assumptions about Dungeon starting selection, Chance disambiguation, Free Play seed and sampling a short pulse. The final single-worker run passed 25/25 in 197 seconds, including five real campaign encounter boards, optimized guest play, Pelt sale, replacement and reload. The responsive matrix covers the twelve requested sizes across five representative scenes. The Hunter pressure and recovery examples are controlled renderer fixtures. No live accounts, physical devices or comprehensive application and Worker suites were used. Full suites remain scheduled for Phase 7H.

In the Standard terminal recording the award appeared at 6,879 ms, the emerald pulse ran from 8,147 to 8,497 ms and the win-only flight appeared at 8,514 ms. Results appeared at 10,699 ms. The Mine pulse ended at 6,614 ms as the pot flight began. The first and subsequent Pelt motions began at 6,214 and 6,275 ms respectively, after score delivery. Accelerated and reduced-motion pulse samples spanned 150 and 167 ms at browser frame resolution. Instant reached results in 34 ms without a decorative pulse.

Recorded frame intervals for terminal, extreme, Mine and both Pelt runs were 16.7 ms median and 16.8 ms p95. Five-frame samples of the terminal coin's vertical position were 698.8, 658.9, 592.1, 498.5 and 378.1 CSS px. The growing displacement shows continuous acceleration through the midpoint. Three batches totaling 18 Charge toggles and 36 selection changes each settled at one document, 692 CDP nodes, 611 listeners, 446 elements and three animations. These are local Chromium observations.

Monitored workloads peaked at 1,644 MiB private. Lowest available RAM was 9,735 MiB, peak system commit 48.88%, minimum remaining commit 41,874 MiB and peak distinct high ports 353. The final independent watch-free server peaked at 334.16 MiB private. No safeguard interrupted a workload. The repository size inventory ran successfully. Generated captures and diagnostic logs remain local.
