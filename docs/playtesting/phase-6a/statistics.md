# Every attempt

Chapter.local / global.attempt. C1 Clockwork, C2 Militant, C3 Corrupted. Each displayed Goal equals the final engine target. For Kings this is the symmetric End Zone and Reference Goal. Their percentage and difference below compare personal output to that reference only. They won by comparison with the opponent. All 155 recorded human Hands were manual. No Free Plays or scorecard resets. Rerolls count declared actions, including Flywheel. Left is unused ordinary charges at settlement or zero at Bust before rollback. See battles.md for opposing rerolls. G/T are net wallet changes through resolution before Camp. Bust income was reversed. Time per attempt was not logged.

| Round | Type | Actions | Goal | Score | Ratio | vs goal | Hands | Rolls | Left | Peak | G | T | Hearts | Item | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1.1 / 1.1 | Ordinary | 0–4 | 100 | 106 | 106.00% | 6 | 4 | 0 | 3 | Small Straight 72 | 8 | 0 | 3→3 | — | cleared |
| 1.2 / 2.1 | Ordinary | 8–19 | 150 | 226 | 150.67% | 76 | 10 | 1 | 2 | Full House 120 | 8 | 2 | 3→3 | — | cleared |
| 1.3 / 3.1 | Archive | 27–38 | 200 | 212 | 106.00% | 12 | 8 | 3 | 0 | Full House 132 | 27 | 2 | 3→3 | — | cleared |
| 1.4 / 4.1 | Ordinary | 50–59 | 250 | 265 | 106.00% | 15 | 9 | 0 | 3 | Full House 157 | 13 | 0 | 3→3 | — | cleared |
| 1.5 / 5.1 | Ordinary | 68–76 | 300 | 550 | 183.33% | 250 | 6 | 2 | 1 | Full House 338 | 6 | 4 | 3→3 | — | cleared |
| 1.6 / 6.1 | Horatio | 85–107 | 400 | 386 | 96.50% | -14 | 8 | 3 | 0 | Full House 234 | 25 | 3 | 3→3 | — | cleared |
| 2.1 / 7.1 | Ordinary | 124–134 | 400 | 464 | 116.00% | 64 | 7 | 3 | 0 | Full House 247 | 7 | 0 | 3→3 | — | cleared |
| 2.2 / 8.1 | Ordinary | 142–155 | 600 | 775 | 129.17% | 175 | 10 | 3 | 0 | Full House 399 | 9 | 1 | 3→3 | — | cleared |
| 2.3 / 9.1 | Mint | 163–173 | 800 | 954 | 119.25% | 154 | 7 | 3 | 0 | Full House 456 | 42 | 2 | 3→3 | — | cleared |
| 2.4 / 10.1 | Ordinary | 190–195 | 1000 | 1017 | 101.70% | 17 | 5 | 0 | 3 | Full House 760 | 16 | 0 | 3→3 | — | cleared |
| 2.5 / 11.1 | Ordinary | 206–216 | 1200 | 1218 | 101.50% | 18 | 7 | 3 | 0 | Four of a Kind 683 | 14 | 0 | 3→3 | — | cleared |
| 2.6 / 12.1 | Magnus | 239–261 | 1600 | 751 | 46.94% | -849 | 8 | 3 | 1 | Full House 494 | 34 | 3 | 3→3 | — | cleared |
| 3.1 / 13.1 | Ordinary | 297–303 | 1600 | 1615 | 100.94% | 15 | 4 | 1 | 3 | Full House 1004 | 21 | 0 | 3→3 | — | cleared |
| 3.2 / 14.1 | Ordinary | 318–332 | 2400 | 1119 | 46.62% | -1281 | 9 | 5 | 0 | Four of a Kind 975 | 0 | 0 | 3→2 | — | bust |
| 3.2 / 14.2 | Ordinary | 343–358 | 2400 | 2547 | 106.12% | 147 | 9 | 4 | 1 | Full House 1519 | 12 | 0 | 2→2 | — | cleared |
| 3.3 / 15.1 | Tax Office | 378–392 | 3000 | 3138 | 104.60% | 138 | 9 | 3 | 2 | Full House 1404 | 36 | 2 | 2→2 | — | cleared |
| 3.4 / 16.1 | Ordinary | 401–419 | 4000 | 4449 | 111.22% | 449 | 12 | 4 | 1 | Four of a Kind 1488 | 13 | 0 | 2→2 | — | cleared |
| 3.5 / 17.1 | Ordinary | 429–452 | 5000 | 4966 | 99.32% | -34 | 11 | 4 | 0 | Full House 1554 | 0 | 0 | 2→1 | cherryBomb | bust |
| 3.5 / 17.2 | Ordinary | 456–475 | 5000 | 4589 | 91.78% | -411 | 12 | 4 | 0 | Full House 1776 | 0 | 0 | 1→0 | — | bust |

## Ordinary only

Close means up to 10% over, big means at least 50% over. Counts after wins refer only to successful attempts. These are descriptive cutoffs.

| Chapter | Attempts | Wins | Hands won | Mean | First Play | No reroll | Close | Big | Double |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 4 | 4 | 29 | 7.25 | 0 | 2 | 2 | 2 | 0 |
| 2 | 4 | 4 | 29 | 7.25 | 0 | 1 | 2 | 0 | 0 |
| 3 | 6 | 3 | 25 | 8.33 | 0 | 0 | 2 | 0 | 0 |
| All | 14 | 11 | 83 | 7.55 | 0 | 3 | 6 | 2 | 0 |

## How fast did the target move?

src/game/config.ts and goals.ts use 100 × 1.26^(6 × (Chapter − 1)), then local factors 1, 1.5, 2, 2.5, 3 and 4, applicable encounter modifiers and display-friendly rounding with adjacent Goal checks. Each Chapter base is multiplied by exactly 4.001504141376. The first targets went 100 → 400 → 1,600. At local Round 5 the targets went 300 → 1,200 → 5,000. The best observed attempt at each scored 550 → 1,218 → 4,966, shrinking from 183.33% to 101.50% to 99.32%. The first Chapter surplus did not persist.

The sharpest sustained squeeze was the 17, 18 and 15-point margins in consecutive nonbattle attempts R10, R11 and R13. Then the same nine-Hand count produced 1,119 and 2,547 on successive R14 attempts. The latter included a 1,519 Full House and full Third Rail. Neither randomness nor the investment can be isolated from those two attempts alone. R16 needed twelve Hands. No clear doubled the target. This run was approaching the limits of a five-Die board, but the alternate R17 clears disprove a hard progression wall here.

Overall 16 clears, three Busts across 19 attempts. All three Treasuries cleared in 24 Plays (8.0 mean). All three Busts were ordinary, 3/14 ordinary attempts, concentrated in C3. Human Hands totaled 45, 44 and 66 by Chapter. No continuous series of identical one-action wins. A repeated Full House plan emerged even as the surrounding play stayed consequential.
