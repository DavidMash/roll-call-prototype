# Integrated wallet measurements

Fresh start, 12 identical seeds per policy. End balances include failed runs. Shelf affordability counts individual affordable positions, so three individually affordable Items need not be affordable together.

| Policy | Lost | Blocked | Mean Round reached | Mean final Gold | Temper | Mean plays | Longest non-Round action chain | Median state bytes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| reserve | 9 | 3 | 6.7 | 17.1 | 7.4 | 59.3 | 11 | 76685.0 |
| score | 11 | 1 | 7.1 | 4.5 | 8.2 | 59.1 | 10 | 77356.5 |
| economy | 11 | 1 | 5.3 | 38.6 | 5.8 | 55.4 | 12 | 73100.0 |
| quest | 9 | 3 | 5.9 | 10.9 | 6.4 | 57.2 | 11 | 77534.0 |
| flame | 11 | 1 | 5.2 | 32.4 | 5.8 | 52.8 | 12 | 70943.5 |

## Controlled Chapter cross-sections

Each starts with 25G, 0T, a fresh Roster and a Goal-scaled Inferno multiplier. These samples measure transactions under a high-scoring build. They cannot measure the probability of reaching a Chapter, realistic inflation, or a typical player’s late-game income. Three seeds × five policies per row. Balances after exiting Inferno.

| Chapter | Mean ending G | Mean ending T | Mean Interest | Mean Treasury G | Mean training cost | Mean Merchant spending | Mean stoking cost | Final Camps ≥100G |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 13.8 | 18.7 | 36.6 | 28.3 | 136 | 3 | 4.1 | 0 |
| 2 | 13.5 | 14.9 | 37.9 | 30.3 | 141.3 | 3 | 4 | 0 |
| 3 | 10.1 | 15.1 | 32.5 | 15.7 | 124.3 | 3 | 4.4 | 0 |
| 5 | 18.2 | 14.1 | 38.3 | 35 | 139.2 | 3 | 3.3 | 0 |
| 10 | 11.7 | 14.4 | 34.9 | 21.7 | 130.1 | 4 | 3.6 | 0 |
| 15 | 15.2 | 12 | 39.5 | 36 | 146.7 | 3 | 3.3 | 0 |
| 20 | 10.9 | 15.1 | 32.9 | 15.7 | 122.1 | 4 | 4 | 0 |

## Fresh wallet at the Merchant

| round | Visits | Mean Gold | 0 affordable | 1 | 2 | 3 |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 34 | 49.0 | 0 | 1 | 2 | 31 |
| 5 | 8 | 34.5 | 4 | 0 | 1 | 3 |
| 4 | 10 | 35.1 | 1 | 2 | 1 | 6 |

| treasury | Visits | Mean Gold | 0 affordable | 1 | 2 | 3 |
| --- | --- | --- | --- | --- | --- | --- |
| mine | 13 | 59.2 | 0 | 0 | 0 | 13 |
| tax | 10 | 39.6 | 3 | 0 | 1 | 6 |
| mint | 8 | 28.9 | 2 | 2 | 1 | 3 |
| foundry | 5 | 36.2 | 0 | 0 | 1 | 4 |
| archive | 5 | 36 | 0 | 0 | 1 | 4 |
| bank | 11 | 48.7 | 0 | 1 | 0 | 10 |



## Controlled wallet at the Merchant

| round | Visits | Mean Gold | 0 affordable | 1 | 2 | 3 |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 25 | 66.4 | 0 | 0 | 0 | 25 |
| 5 | 35 | 56.8 | 0 | 0 | 4 | 31 |
| 4 | 45 | 74.8 | 0 | 0 | 4 | 41 |

| treasury | Visits | Mean Gold | 0 affordable | 1 | 2 | 3 |
| --- | --- | --- | --- | --- | --- | --- |
| mine | 15 | 76 | 0 | 0 | 0 | 15 |
| foundry | 5 | 45 | 0 | 0 | 0 | 5 |
| vault | 15 | 76.2 | 0 | 0 | 0 | 15 |
| tax | 20 | 81.5 | 0 | 0 | 0 | 20 |
| archive | 15 | 52.5 | 0 | 0 | 0 | 15 |
| mint | 30 | 57.6 | 0 | 0 | 8 | 22 |
| bank | 5 | 72.6 | 0 | 0 | 0 | 5 |

## Observed ledger source and sink means

Per independent sample including losses. An absent or zero entry means the tested policy did not exercise that channel.

| income | Fresh runs | Controlled Chapters |
| --- | --- | --- |
| bossReward | 7.67 | 20 |
| diceSale | 0 | 0 |
| golden | 0 | 0 |
| infernoReward | 0 | 0 |
| interest | 10.25 | 36.09 |
| jackpot | 0 | 0 |
| lifeInsurance | 0 | 0 |
| roundBase | 25.25 | 30 |
| specialOffer | 0 | 0 |
| treasury | 25.53 | 26.1 |
| unusedRerolls | 11.8 | 17.51 |

| spending | Fresh runs | Controlled Chapters |
| --- | --- | --- |
| bribery | 0 | 0 |
| diceOfferReroll | 0 | 0 |
| dicePurchase | 0 | 0 |
| diceRemoval | 0 | 0 |
| flameInvestment | 1.55 | 3.82 |
| furnace | 0 | 0 |
| greaseTheEngine | 0 | 0 |
| greedy | 0 | 0 |
| handTraining | 56 | 134.25 |
| lifeRestore | 0 | 0 |
| merchantPurchase | 2.25 | 3.29 |
| merchantRefresh | 0 | 0 |

| temperIn | Fresh runs | Controlled Chapters |
| --- | --- | --- |
| boardRefresh | 0 | 0 |
| bonfire | 0 | 0 |
| boss | 1.15 | 3 |
| engulfment | 0 | 0 |
| hotIron | 0 | 0 |
| infernoReward | 0 | 0 |
| miniBoss | 0 | 0 |
| overkill | 2.97 | 9.8 |
| treasury | 2.6 | 2.1 |

| temperOut | Fresh runs | Controlled Chapters |
| --- | --- | --- |
| forge | 0 | 0 |
| fusion | 0 | 0 |


