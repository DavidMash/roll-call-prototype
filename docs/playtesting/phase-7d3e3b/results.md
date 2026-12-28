# Matched schedules

Each cell gives cumulative paths out of 2,000 and percent. A uses 25/50, B uses 50/100. Only removal can trigger either model.

| Removal | Model | Ch5 | Ch10 | Ch15 | Ch20 | Ch30 |
|---|---|---|---|---|---|---|
| 0% | A | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| 0% | B | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| 25% | A | 0 (0.00%) | 4 (0.20%) | 11 (0.55%) | 23 (1.15%) | 37 (1.85%) |
| 25% | B | 0 (0.00%) | 12 (0.60%) | 26 (1.30%) | 44 (2.20%) | 69 (3.45%) |
| 50% | A | 0 (0.00%) | 15 (0.75%) | 40 (2.00%) | 78 (3.90%) | 140 (7.00%) |
| 50% | B | 0 (0.00%) | 37 (1.85%) | 91 (4.55%) | 147 (7.35%) | 246 (12.30%) |
| 75% | A | 0 (0.00%) | 31 (1.55%) | 106 (5.30%) | 197 (9.85%) | 360 (18.00%) |
| 75% | B | 0 (0.00%) | 75 (3.75%) | 207 (10.35%) | 351 (17.55%) | 608 (30.40%) |
| 100% | A | 1 (0.05%) | 56 (2.80%) | 205 (10.25%) | 377 (18.85%) | 717 (35.85%) |
| 100% | B | 2 (0.10%) | 120 (6.00%) | 364 (18.20%) | 631 (31.55%) | 1096 (54.80%) |

## First encounter and recurrence

First statistics exclude paths with no trigger. Paired columns show no victories / every victory. Repeat counts paths with at least two incidents. Every victory restores one point after the trigger.

| Removal | Model | Earliest | Mean | Median | Repeat | Events |
|---|---|---|---|---|---|---|
| 0% | A | - | - | - | 0 / 0 | 0 / 0 |
| 0% | B | - | - | - | 0 / 0 | 0 / 0 |
| 25% | A | 7 | 19.65 | 19 | 9 / 8 | 46 / 45 |
| 25% | B | 6 | 18.54 | 18 | 14 / 13 | 84 / 82 |
| 50% | A | 7 | 19.68 | 20 | 27 / 23 | 172 / 165 |
| 50% | B | 6 | 18.65 | 18 | 78 / 48 | 350 / 304 |
| 75% | A | 6 | 19.7 | 20 | 92 / 78 | 464 / 447 |
| 75% | B | 6 | 18.96 | 19 | 257 / 185 | 990 / 849 |
| 100% | A | 5 | 19.89 | 20 | 216 / 191 | 982 / 940 |
| 100% | B | 5 | 19.01 | 19 | 565 / 454 | 2008 / 1748 |

## Assignment exposure and sensitivity

Histogram entries count paths with 0, 1, 2, ... Hexer assignments through Chapter 30.

- normal · 4583 assignments · [164, 433, 593, 442, 237, 100, 27, 4] · arrivals [33502, 16897, 5601]
- noGuard · 4002 assignments · [285, 509, 565, 348, 182, 80, 26, 5] · arrivals [33502, 16897, 5601]
- blocked · 3563 assignments · [301, 603, 567, 341, 147, 32, 8, 1] · arrivals [26722, 13520, 4460]
- catalog · 4561 assignments · [158, 437, 600, 443, 247, 85, 28, 2] · arrivals [33502, 16897, 5601]
- patrol · 4583 assignments · [164, 433, 593, 442, 237, 100, 27, 4] · arrivals [26936, 17441, 11623]

Model B by Chapter 30. No guard permits consecutive presenters. Blocked independently removes 20% of whole Chapter opportunities and clears the immediate predecessor. Debt assumes the same ordinary shortfall rate, no refusal or surrender.

| Removal | Base | No guard | Blocked | Enforcer paths | Enforcer events |
|---|---|---|---|---|---|
| 0% | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) | 0 |
| 25% | 69 (3.45%) | 53 (2.65%) | 50 (2.50%) | 92 (4.60%) | 112 |
| 50% | 246 (12.30%) | 205 (10.25%) | 180 (9.00%) | 393 (19.65%) | 546 |
| 75% | 608 (30.40%) | 508 (25.40%) | 432 (21.60%) | 855 (42.75%) | 1394 |
| 100% | 1096 (54.80%) | 914 (45.70%) | 803 (40.15%) | 1375 (68.75%) | 2564 |

Using reservation catalog order instead of the earlier study registry order gives the following B counts by Chapter 30 at 0/25/50/75/100% removal.
0, 68, 237, 607, 1094
The patrol case independently blocks 20% of legs 1 and 2. Leg 3 remains available. Event counts match the base exactly.

## Terminal Hexer Favor at Chapter 30

Counts include survivors without an assignment.

| Removal | Model | Wins | -3 | -2 | -1 | 0 | +1 | +2 | +3 |
|---|---|---|---|---|---|---|---|---|---|
| 0% | A | None | 0 | 0 | 0 | 164 | 433 | 593 | 810 |
| 0% | A | All | 0 | 0 | 0 | 164 | 433 | 593 | 810 |
| 0% | B | None | 0 | 0 | 0 | 164 | 433 | 593 | 810 |
| 0% | B | All | 0 | 0 | 0 | 164 | 433 | 593 | 810 |
| 25% | A | None | 14 | 56 | 171 | 436 | 565 | 437 | 321 |
| 25% | A | All | 2 | 49 | 179 | 446 | 565 | 438 | 321 |
| 25% | B | None | 14 | 56 | 171 | 436 | 565 | 437 | 321 |
| 25% | B | All | 0 | 31 | 191 | 450 | 569 | 437 | 322 |
| 50% | A | None | 89 | 207 | 429 | 558 | 414 | 220 | 83 |
| 50% | A | All | 30 | 209 | 460 | 581 | 416 | 221 | 83 |
| 50% | B | None | 89 | 207 | 429 | 558 | 414 | 220 | 83 |
| 50% | B | All | 0 | 166 | 516 | 594 | 419 | 222 | 83 |
| 75% | A | None | 332 | 436 | 557 | 445 | 164 | 53 | 13 |
| 75% | A | All | 143 | 497 | 665 | 465 | 163 | 54 | 13 |
| 75% | B | None | 332 | 436 | 557 | 445 | 164 | 53 | 13 |
| 75% | B | All | 0 | 481 | 793 | 495 | 164 | 54 | 13 |
| 100% | A | None | 810 | 593 | 433 | 164 | 0 | 0 | 0 |
| 100% | A | All | 350 | 886 | 600 | 164 | 0 | 0 | 0 |
| 100% | B | None | 810 | 593 | 433 | 164 | 0 | 0 | 0 |
| 100% | B | All | 0 | 999 | 837 | 164 | 0 | 0 | 0 |
