# Midpoint balance study

The four seeds, eight starting builds and two policies give 64 attempts per encounter. Each comparison uses the same seed, Chapter and starting inventory. Both policies choose legal Hands, spend rerolls and play to an authoritative clear or Bust. The adaptive policy also considers the Treasury's incentive and Charge. These are matched stress tests, not expected win rates for players. The weak three-Die build, undertrained Cargo build and late ×2048 Inferno build deliberately span extremes.

Run `node docs/kingdoms/phase-4b3/run.mjs` from the repository root. Candidate Goal changes are applied only to temporary simulation bundles. The per-attempt data records builds, seeds, policies, Goals, actions, free and manual Hands, rerolls, outcomes and actual wallet changes. [Harness](simulate.ts) · [Bank at shipped Goal](bank-0.75.csv) · [Other Treasuries, legacy midpoints and Bank at normal Goal](trial-0.75.csv) · [Vault at ×0.5](trial-0.5.csv) · [Vault at ×1](trial-1.csv) · [Scenario comparisons](scenario-mine.csv)

## Outcomes

Clear and Bust rates and the two medians use all 64 attempts per row. The mean performance bonus and the last three columns use successful clears. “One play” means one manual Hand, including any Free Plays it triggered. Clear counts in parentheses give the denominator for reward frequencies.

| Treasury | Clear | Bust | Median manual Hands | Median rerolls | Mean bonus | Maximum | Zero | One play |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bank | 46.9% (30) | 53.1% | 7 | 1 | 13.17G | 12/30 | 9/30 | 12/30 |
| Tax Office | 45.3% (29) | 54.7% | 7 | 1 | 14.66G | 0/29 | 1/29 | 8/29 |
| Gold Mine | 46.9% (30) | 53.1% | 5.5 | 1 | 18.67G | 16/30 | 0/30 | 8/30 |
| Vault | 71.9% (46) | 28.1% | 6 | 0 | 21.74G | 38/46 | 0/46 | 12/46 |
| Mint | 53.1% (34) | 46.9% | 7 | 1 | 4.71G | 0/34 | 18/34 | 8/34 |
| Archive | 50.0% (32) | 50.0% | 7 | 1 | 13.44G | 9/32 | 6/32 | 8/32 |
| Foundry | 48.4% (31) | 51.6% | 7.5 | 1 | 4.81T | 0/31 reached all unlocked entries | 0/31 | 8/31 |

All Foundry clears in this sample came from rosters of at least five Dice. The unlocked-entry count used for its maximum column is build-dependent. The engine imposes no fixed cap.

| Revision 12 mechanic | Clears / 64 | Busts / 64 | Median manual Hands | Median rerolls | One-play clears |
|---|---:|---:|---:|---:|---:|
| Quickdraw | 48 | 16 | 2 | 0 | 26 |
| Capital Return | 31 | 33 | 7.5 | 1 | 8 |
| Crawler | 31 | 33 | 5.5 | 1 | 8 |
| Tightrope | 42 | 22 | 3.5 | 0 | 14 |
| Neglected | 28 | 36 | 6.5 | 1 | 8 |

**Bank.** Historical Quickdraw at ×⅓ ended in one manual Hand on 26 of 48 clears. An ordinary Goal at the Bank produced only 18 clears in 64 attempts. The shipped **×0.75** produced 30 clears, with seven median Hands across all attempts. This gives players more time to set up a first Right Hand while keeping the normal Goal from dominating weaker builds.

**Vault.** With emergency rerolls available, **×0.5 cleared 54/64, ×0.75 cleared 46/64 and ×1 cleared 36/64**. Ship ×0.75. At that setting 38/46 successful attempts kept the entire reserve. Monitor how often real players buy a reroll before they run out of legal plays. These policies buy one only when needed.

**Mine and early eligibility.** The Mine cleared 30/64, close to the old Crawler's 31/64, with identical median Hand counts. Phase 4A flagged especially restrictive roster and Scenario combinations. The counterfactual Mine and Crawler each cleared 0/8 Extra Die!, 0/8 House Rules and 1/8 Scared Straight starts. These deliberately fixed Scenario snapshots are a separate stress test. Published Scenario scheduling stays pinned. Retain all seven locations in the Chapter 1 bag and monitor small-roster Mine clears separately. [Phase 4A audit](../phase-4a-boss-audit.md)

## Build and strategy effects

Each row covers all seven Treasuries under both policies. Mean Gold excludes Foundry. Mean Temper covers Foundry performance only. A dash means that build produced no qualifying clear.

| Starting build | Chapter | Clears / 56 | Genuine Free Plays, all attempts | Mean bonus Gold on clear | Mean Foundry Temper on clear |
|---|---:|---:|---:|---:|---:|
| Basic | 1 | 28 | 0 | 16.00 | 7.75 |
| Three Dice, Left Hands and Jealous | 2 | 0 | 0 | — | — |
| Trained Right Hands, Weighted and Clockwork | 2 | 54 | 0 | 14.13 | 3.00 |
| Charge | 2 | 43 | 0 | 16.76 | 8.40 |
| Archive equipment | 2 | 6 | 0 | 6.67 | — |
| Cargo and Jumping Bean | 2 | 0 | 145 | — | — |
| Expanded forged roster | 3 | 45 | 0 | 16.38 | 7.33 |
| Late Inferno | 6 | 56 | 14 | 12.92 | 1.00 |

The greedy policy cleared 115/224 and earned 14.71 bonus Gold on successful Gold Trials. The adaptive policy cleared 117/224 and earned 14.84. Mine commonly rewards normal scoring diversity. Mint requires both an eligible extra Die and a paying face, and 18/34 Mint clears paid zero bonus. Tax and Archive offered room above the observed averages. For Bank, a powerful first Right Hand can pay the maximum immediately. All late-build clears ended after one manual Hand, so Foundry paid exactly one bonus Temper. A deliberate low-scoring play can trade speed for another Temper, bounded by distinct Hands. Free Plays gave the Cargo build more genuine attempts but could not compensate for its low scoring power. Foundry and Mint do not award additional opportunities just for retriggering the score.

## Purchasing power and Phase 4C

| Midpoint outcome | Resources from the midpoint, excluding ordinary earnings |
|---|---|
| Former Mini-Boss, Item retained | 15G + 2T + one of three eligible Items. The player keeps its utility and timing option. |
| Former Mini-Boss, Item sold | Across 180 legacy clears, the first offered Item averaged 6.97G resale. Picking the highest resale averaged 10.53G. Total average 21.97G or 25.53G, plus 2T. |
| Gold Treasury, no Merchant | Across 201 successful clears, mean 29.78G + 2T, including the guarantee. Range 15–40G. No ordinary midpoint consumable. |
| Foundry, no Merchant | Across 31 clears, mean 15G + 6.81T, including the guarantee. |
| Gold Treasury, projected Merchant | Using only the Treasury purse, 201/201 could afford Common at 15G and 118/201 could afford Uncommon at 30G. None could afford Rare at 45G or Legendary at 60G. Buying a Common leaves 14.78G on average. |
| Foundry, projected Merchant | Its guaranteed 15G buys one Common and leaves 0G from the purse. Other purchases require saved Gold. |

The best-resale legacy choice was Common on 48 clears, Uncommon on 72, Rare on 53 and Legendary on seven. Resale understates the utility of a freely chosen Silencer, Fairy or Time Machine. A Merchant changes both the timing of access and what saving Gold is worth. The **performance bonus alone** covered a Common on 118/201 successful Gold Trials and could never fund an Uncommon.

Keep 15/30/45/60G as the initial **playtest** Merchant prices. Common remains reachable after any paid Treasury clear, Uncommon has a meaningful threshold, and players need savings for rarer Items. The existing 5/10/15/20G resale schedule leaves no direct buy-and-resell profit at those prices. Compare actual purchase, hold and activation rates with historical Special Offer acceptance before changing availability. Track the Mint zero-bonus rate, Vault full-reserve rate, Mine outcomes by roster size, and Foundry Temper by scoring multiplier. Separate first-clear income from ordinary earnings on a Time Machine replay. The data supports revisiting those outliers after human playtests; it does not establish new prices or reward amounts.
