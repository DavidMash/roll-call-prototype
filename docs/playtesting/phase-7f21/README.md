# 7F.2.1 — Higher Interest and Inferno wording

Fresh development Free Play now uses revision 33. Production and Daily remain on 23. The preceding development rules are available with ?legacyCampaign=32. No save fields, commands, offer frequency, rarity, eligibility or gameplay unrelated to Interest changed.

## Savings required in Gold

| Base Interest | Default | Higher Interest I | Higher Interest II |
|---:|---:|---:|---:|
|1|5|3|2|
|2|10|6|4|
|3|20|12|8|
|4|40|24|16|
|5|80|48|32|
|6|160|96|64|
|7|320|192|128|
|8|640|384|256|
|9|1,280|768|512|
|10|2,560|1,536|1,024|

The surviving Inferno claim list determines the first threshold. Each successive threshold doubles. Settlement compares the existing pre-payment Gold snapshot with exact integer thresholds. Tax Evasion doubles the result once, including its 10G ceiling, without changing required savings. At 40G, the three payments are 4/4/5G or 8/8/10G with Tax Evasion. Their next thresholds are 80/48/64G, requiring another 40/8/24G. At maximum, the next step disappears and the existing maximum highlight remains.

Revision 32 retains the 5G starting point and its 10/15/25G caps. Earlier revisions retain linear Interest. Revision 33 inherits revision 32 clear income, Overkill, Forging, Best Five, Die assistance and display overflow protection. The first upgrade remains uncommon and the second rare and dependent on the first.

## What players see

- Higher Interest I — “Start earning Interest at 3G instead of 5G. Each following threshold doubles.”
- Higher Interest II — “Start earning Interest at 2G instead of 3G. Each following threshold doubles.”
- The glossary, Help, payout tip and receipt use the active start. The receipt reports the held amount, next target, shortfall and effective maximum. Reward history retains the applicable revision’s name and effect.
- “The Inferno has taken an interest in one of your Dice.” appears during the assisted meter stage. The animation and quote remain intact. The Deal now says “CHOOSE 1 INFERNO REWARD”, “CHOOSE 2 INFERNO REWARDS” or “CLAIM ALL 3 INFERNO REWARDS”. The explanatory sentence and selection heading agree.

## Review

Open the [local gallery](../../../artifacts/phase-7f21/Review.html) or extract [Higher-Interest.zip](../../../artifacts/phase-7f21/Higher-Interest.zip). The gallery embeds all ten original Chromium captures. Use an isolated review profile and select Continue Free Play. For receipts play Chance, then inspect Interest.

- [Default](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-base&speed=standard) · [Level I](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-one&speed=standard) · [Level II](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-two&speed=standard)
- [First offer](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-offer1&speed=standard) · [Second offer](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-offer2&speed=standard)
- [Assisted meter and one reward](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-bridge&speed=standard) · [Two rewards](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-double&speed=standard) · [Three rewards](http://127.0.0.1:5174/camp-review?reset&impact=econ-savings-overflow&speed=standard)

These checkpoints control wallet, offers or evidence in the real campaign UI. They do not establish natural offer frequency. The additional clock-22 capture uses an unmodified seeded first-clear state restored through the campaign after reload.

## Verification

TypeScript, client and server production builds, 255 tests across 20 files, nine focused Chromium journeys and three isolated Worker cases passed. The tests include 198 payout and receipt cases, reward claim replay and portable restoration, revision 33 first-clear event reconstruction, Time Machine removal of an abandoned claim, maximum-safe wallets, historical rules and local Daily and cloud reconciliation. A pilot attempted Time Machine before Camp arrival finished. The fixture now starts at settled Camp. No gameplay guard changed. Existing Vite loader and size warnings remain. Comprehensive Playwright and Worker coverage is deferred to 7H.

Run the following sequentially from the checkout under python docs/audits/memory-performance/monitor.py with a unique label for each. Use a watch-free HMR-disabled server on 127.0.0.1:5174 for browser checks.

~~~text
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
node scripts/build-server.mjs
node node_modules/vitest/vitest.mjs run --maxWorkers=1 higherInterest.test progression32.test engulfment.test infernoMeter.test infernoRewards.test temperForge.test resolutionLedger.test dungeonReview.test chapterRewind.test overkill.test diceEconomy.test persistence.test dailyRunVerifier.test cloudSync.test flameEngulfmentUpdate.test battlePersistence.test catalog.test
node node_modules/@playwright/test/cli.js test phase7f21.spec --workers=1 --trace off --config docs/playtesting/phase-7d3e3c/external.ts --max-failures=1
node node_modules/@playwright/test/cli.js test --config playwright.worker.config.ts --workers=1 --trace off --grep "Daily sync preserves local progress|older devices silently resume newer Free Play and Daily moves|D1 pointers and R2 snapshots"
python scripts/repo-size.py
python docs/playtesting/phase-7f21/review.py
~~~

The monitored process tree peaked at 1,981.1 MiB. Minimum available physical RAM was 8,999 MiB. System commit peaked at 47.10% with at least 43,333 MiB remaining. Peak distinct high ports were 239. No safeguard interrupted execution. Final Vite PID 11588 started 2026-12-29 03:57:44 EST under the independent watch.py supervisor, with watching and HMR disabled. It peaked at 349.45 MiB during capture and returned to about 207 MiB. The served source contains the final singular wording. No generated media is tracked.
