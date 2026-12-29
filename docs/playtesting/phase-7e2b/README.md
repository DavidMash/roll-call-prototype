# Roll Call · 7E.2B · Round resolution

The last scoring board stays visible under the result. A green strike closes a victory, counters collect the outstanding receipt and one deliberate Continue sends both currencies to the wallet. A red loss shows exactly which Hearts broke. I recommend retaining this cadence. The short pause before collection gives the title room to read. The longest example is driven by real terminal effects, so adding another hold would slow down precisely the most eventful wins.

## Ownership

Development stays on 30. Production and Daily defaults stay on 23. No command, save field, replay, random draw, reward formula or progression change. The new receipt requires revision 30 or later, a current Round summary and matching payout and wallet evidence. Historical or inconsistent evidence keeps the previous summary. The UI cannot award funds. It temporarily displays the committed balance less the outstanding amount behind a modal, then releases those display holds. A remount can reconstruct a visual receipt. It cannot replay a purchase, settlement or award. A restored, already won Guardian can proceed directly to conquest and a restored hostile encounter can use the compact receipt. There is no persisted animation cursor.

* The ledger reads base, manual charges, Interest, Overkill, retained refresh, additional boss awards, unpaid Hot Iron and the remaining Treasury pot. Already paid Golden, Jackpot, other direct credits, immediate Treasury and battle Hot Iron stay out of the counters. Attempt-only credits that were reversed on Bust never enter a victory collection.
* A reroll denominator requires a matching granted, spent and redeemed count. Care Package charges do not pay. Interest uses the configured interval, current cap and Tax Evasion evidence including the expiring application. Overkill shows the current upgrade cap. Tap a row for its exact calculation and achieved amount. Run History remains the complete journal.
* Sources include the Round bar, reroll charges, Gold balance, Scorecard, Round badge, inventory and pot. Battle rerolls use the duel field. An unavailable source falls back to the title. Each row uses at most twelve flights with integer remainders. The Treasury pot has one presentation owner. The old direct cue is suppressed on the new path.
* The Gold Mine can legitimately emit a final winning_settle roll. The presentation filters the closing batch and retains physical faces by ID. Later scores or flips prevent filtering. The engine and journal still contain the original rolls. Keeping the Dice tray expanded avoids a brief stacked canvas during resolution.
* Earned Temper can reveal the HUD balance before the Smith. Provisional refresh alone is insufficient. Service access stays unchanged. Skip ends collection, repeated keys and immediate second taps are guarded, and payment auto-finishes. Reduced motion keeps stationary changes. Instant settles immediately. The footer reserves safe-area space, breakdown scrolls separately and contextual Tips wait for inspection.
* Guardian payment follows confirmed settlement. Conquest still owns the pennant, accomplishments and Chapter continuation. Roadside conclusions keep Battle Details, reactions, original destinations and required choices. Opponent resources, allied resources and Hexer restitution are excluded. Life Insurance keeps its own explanation. Protected losses show no split. The only Engulfment adjustment is greater visual weight for the prior multiplier.

## Reproduce

Use the isolated review server. Follow **Continue Free Play**, then select **Chance** and **PLAY** for ordinary boards. The reset parameter resets only the indicated review slot. Pilot links play the ending action.

- [First clear](http://127.0.0.1:5174/camp-review?impact=first&reset&speed=sequenced) · [early Temper](http://127.0.0.1:5174/camp-review?impact=strong&reset&speed=sequenced) · [upgraded caps](http://127.0.0.1:5174/camp-review?impact=rich&reset&speed=sequenced) · [partial and Tips](http://127.0.0.1:5174/camp-review?impact=partial&reset&speed=sequenced)
- [Golden, Jackpot and Brittle](http://127.0.0.1:5174/camp-review?impact=terminal&reset&speed=sequenced) · [Gold Mine](http://127.0.0.1:5174/treasury-review?id=mine&mode=win&resolution&reset&speed=sequenced) · [Tightrope](http://127.0.0.1:5174/camp-review?impact=boss&reset&speed=sequenced) · [seven Dice](http://127.0.0.1:5174/camp-review?impact=seven&reset&speed=instant)
- [Horatio to conquest](http://127.0.0.1:5174/camp-review?reset&pilot&victory=first&speed=sequenced) · [allied win](http://127.0.0.1:5174/camp-review?reset&pilot&victory=impact-ally&speed=instant) · [Police](http://127.0.0.1:5174/camp-review?reset&pilot&victory=impact-police&speed=sequenced) · [Hexer](http://127.0.0.1:5174/camp-review?reset&pilot&victory=impact-hexer&speed=instant) · [Enforcer](http://127.0.0.1:5174/camp-review?reset&pilot&victory=impact-enforcer&speed=instant)
- [Bust](http://127.0.0.1:5174/camp-review?impact=bust&reset&speed=sequenced) · [last Heart](http://127.0.0.1:5174/camp-review?impact=final&reset&speed=sequenced) · [two-Heart teaching loss](http://127.0.0.1:5174/camp-review?reset&pilot&impact=teaching&speed=sequenced) · [Engulfment](http://127.0.0.1:5174/camp-review?reset&pilot&identity=meter&level=3&speed=sequenced) (take the Deal)

These are local campaign checkpoints. Horatio uses clock-22 from the last move. Ordinary examples use controlled fifths-1 boards, including a deliberately placed Tightrope boss. Treasury and late battles use controlled positions. The teaching fixture stores the battle journal up to the decisive move. Results and playback run through campaign components. No simulated screenshots.

## Timing and reconciliation

Chromium frame samples in milliseconds. The middle interval starts when the title mounts. The final interval starts with payment and ends when the result leaves. None includes the deliberate reading hold.

| Capture | Emerald to title | Title to ready | Continue transfer | Last HUD |
|---|---:|---:|---:|---|
| First | 390 | 1740 | 697 | 8G |
| Early Temper | 381 | 1887 | 698 | 8G 5T |
| Upgraded | 385 | 2044 | 688 | 118G 15T |
| Gold Mine | 1032 | 2140 | 689 | 13G 5T |
| Golden and Jackpot | 1954 | 1885 | 695 | 16G |
| Tightrope | 392 | 1981 | 709 | 20G 2T |
| Horatio | battle | 2180 | 679 to map | 27G 7T |

The emerald cue is 350 ms. Title illumination runs 700 ms with a 385 ms strike from +235 ms. First upgraded flight appeared at +682 ms. The 100G and 0T starting HUD collects 5G base, 3G charges, 10G Interest and 15T Overkill. Horatio adds 27G and 3T to 0G and 4T. Golden and Jackpot already paid 7G, leaving 9G outstanding. Police has no collection. Bust and terminal loss reached ready after 1134 and 1138 ms from title. The fracture lasts 960 ms with 975 ms dust. Teaching reached details after 1039 ms with two losses. Horatio waited 1484 ms for the recording driver to continue. Players can inspect indefinitely. The map mounted on the same sampled frame as payment exit.

Partial charges give 17G and 15T. Standard landscape took 2046 ms to ready and 689 ms to pay, Accelerated 878 and 304, reduced motion 508 and 185. Instant mounted ready on the first sampled frame without a separate pay frame. The name strike timing is the CSS schedule. Other intervals measure first observed DOM frames in the actual recordings, including browser scheduling overhead.

## Verification and review files

From the checkout use the existing memory monitor with one worker. Use the project's watch-free Vite review setup on 127.0.0.1 port 5174, HMR disabled, local guest play enabled and no other Vite instance. Use a fresh browser context. The following commands assume that server and the installed development dependencies.

~~~powershell
$m = 'docs/audits/memory-performance/monitor.py'
$pw = 'node_modules/@playwright/test/cli.js'
$cfg = 'docs/playtesting/phase-7d3e3c/external.ts'
python $m resolution-check node node_modules/vitest/vitest.mjs run --maxWorkers=1 resolutionLedger HeartLoss overkill.test CurrencyTransfers.test treasuryPot chapterRewind
python $m resolution-film node $pw test phase7e2b.spec --workers=1 --trace off --config $cfg
python $m resolution-history node $pw test phase7b2.spec scoreTrace.spec phase7e2a.spec --workers=1 --trace off --config $cfg --grep "formula lifecycle|Foundry tiles|Instant reroll pixels|optimized guest projection|Pelt receipts"
python $m resolution-worker node $pw test --config playwright.worker.config.ts --workers=1 --trace off --grep "Daily sync preserves local progress|D1 Tip progress"
python $m resolution-package python -X utf8 docs/playtesting/phase-7e2b/package.py
~~~

Review.pdf pairs the captured layouts with two explicitly historical reference frames. Regeneration requires the retained 7E.2A terminal-end and 7E.1 instant PNGs. Review.zip includes Review.md, original PNGs, comparison sheet, WebM recordings and SHA-256 manifest. The generator checks the latest changed application timestamp relative to 5eca1b5, renders the PDF and verifies its outline, rejects malformed punctuation, decodes each recording and checks ZIP entries and CRCs. Media remains ignored under artifacts/phase-7e2b.

| Review | Uninterrupted WebM files |
|---|---|
| Early progression, charges, first Temper and upgraded caps | first, rich, strong |
| Treasury, previously paid sources, named boss | mine, terminal, boss |
| Guardian through conquest, no-payout roadside win | guardian, road |
| Ordinary, teaching and terminal loss | bust, teaching, final |
| Row inspection, playback, rapid Skip with reload and landscape | tips, fast, instant, still, skip, wide |
| Prior multiplier comparison | deal |

### Coverage and limits

TypeScript and both production builds passed. Existing Vite loader and large chunk warnings remain. Two focused Vitest batches passed 189 and 588 checks including overlapping coverage. Two opt-in Guardian simulations (bounded campaign sample and natural openings) remained off. Checks include six Treasury types, awarded and provisional resources, expiry and upgrade caps, protected and multiple Heart losses, Life Insurance, battle recovery, retries, Chapter rewind, repository persistence, Daily verification, achievements and cloud synchronization.

All 26 capture and outcome tests passed. Four boards across twelve viewports checked horizontal fit and a reachable 44 px minimum footer, including seven Dice with a nine-digit balance. Three further journeys passed for seeded conquest through Flame selection, enlarged-text payment interruption with repeated Continue, and Chromium freeze then reload during collection. These are browser simulations. Physical safe areas, OS suspension, assistive technology and arbitrary device changes during a flight still merit device review. The current flight uses its launch geometry. Receipt totals survive resizing. The Tips highlight touches the title on the narrow inspection view. Short-landscape Quest offers remain separate.

An early Treasury probe used the historical revision 24 fixture. An explicit resolution flag keeps that original fixture intact. The initial teaching checkpoint lacked the action journal required for restoration. Capturing it before the last move fixed the test without changing the battle. A terminal example initially expected zero Interest. The 7G already earned correctly earns 1G. The assertion now verifies that amount. A UI probe also exposed a transient Dice stack resolved by preserving the expanded tray. Full application and Worker suites remain deferred to 7H. No production accounts, deployment or new tracked binary assets.


The 17 compatibility journeys passed, including rendered Instant Dice pixels in four contexts, optimized guest scoring, Hunter Pelts, eight scoring formula sequences and all three Foundry playback speeds. Two local Worker cases passed for Tip account isolation and Daily conflict and lost-response reconciliation. The local Worker stopped. The repository size inventory and whitespace checks passed.

Sequential monitoring through verification recorded a peak private workload of 1,957 MiB rounded up, minimum available RAM 8,998 MiB, maximum commit 47.60%, minimum remaining commit 42,918 MiB and peak 348 distinct high ports. No safeguard interruptions. The capture batch took 236 seconds and peaked at 1,633 MiB. Independent watch-free Vite peaked at 343.39 MiB with zero watched paths and HMR off.
