# Economy and Camp tradeoffs

[Every shelf and expenditure](transactions.md) · [Chapter balances](tables.md). All amounts are wallet changes, without adding summary totals twice.

| Gold | C1 | C2 | C3 | Total |
| --- | --- | --- | --- | --- |
| Base / unused rerolls / interest | 30/9/8 | 30/4/23 | 20/7/17 | 148 |
| King clear component | 20 | 20 | 0 | 40 |
| Treasury base + variable | 15+5 | 15+17 | 15+5 | 72 |
| Golden gross | 0 | 13 | 32 | 45 |
| Caravan / sale | 0 | 60/0 | 0/5 | 65 |
| Gross receipts | 87 | 182 | 101 | 370 |
| Reversed at Bust | 0 | 0 | 14 | 14 |
| Training / Dice | 42/0 | 14/75 | 2/30 | 163 |
| Items / Flame investment | 30/5 | 0/53 | 45/60 | 193 |
| Ending wallet | 10 | 50 | 0 | 0 final |

Base 80 + unused 20 + interest 48 = 148. Total earned before reversals is 370. Net 356 equals 58 Training + 105 Dice + 75 Items + 118 stoking. No direct monetary Flame income, paid refresh, life purchase or other observed sink. Golden #8 paid 33, #20 paid 12 gross. Both capped out on each R17 attempt. Each Bust erased the extra six, so this engine could not fund its own rescue.

| Temper | Start | Overkill | Treasury | King | Bonfire | Fusion | Forge | End |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | 0 | 6 | 2 | 3 | 0 | 0 | 0 | 11 |
| C2 | 11 | 1 | 2 | 3 | 0 | −7 | −9 | 1 |
| C3 | 1 | 0 | 2 | 0 | 10 | −9 | 0 | 4 |

The wallet peaked briefly at 119 after Caravan. That payment exceeded a whole Chapter of base Round income and funded more than the first Third Rail investment. The three Treasuries supplied 72 of 356 retained Gold and six Temper. A 9-Temper Forge consumed most remaining C2 flexibility. Bonfire then enabled two fusions that made a measurable difference. This is an earned conversion from Gold to Temper to scoring capacity, with a real bottleneck.

## Was everything affordable?

Only 30/48 Dice offers were individually affordable immediately. All three were individually within reach on nine shelves and none on five. Seven purchases. An affordable card is not proof of inspection or conscious rejection. There were 29 paid upgrades, all at 2 Gold. Observe whether distributing Training to hold costs down is simply good planning or feels compulsory. The player invested in Five of a Kind without ever playing it.

| Merchant arrival | Shelf and prices | Result |
| --- | --- | --- |
| R4 · 38 | Hot Iron 45, Whistle 30, Rewinder 15 | Whistle, leaving 8 |
| R11 · 49 | Life Insurance 30, Tax Evasion 30, Discount Card 15 | None despite ability to buy any one |
| R15 · 46 | Rewinder 15, Emergency Pack 15, Cherry Bomb 45 | Bomb, leaving 1 |

The 15/30/45/60 regular ladder in src/game/merchant.ts makes the Bomb cost as much as three Golden Dice. It supplied 40% of R17's Goal and still missed. A hypothetical 5 Gold cut to each bought tier leaves 13 and 6 locally, holding everything else fixed. Neither reaches the cheapest next shelf (15 and 10). Test what players actually forgo before a general price cut. This excludes downstream interest.

## A missed discount or deliberate liquidation?

At A421 the player had 13 Gold and a Discount Card. The observed sale raised 5 and Jackpot cost 15, leaving 3. The engine accepted activating the card instead and buying the same offer for 8, leaving 5, keeping Flywheel and storing Jackpot. Equipping it would still require a swap. The sale preserved the card’s future option value, which expired unused on defeat. This is evidence for checking discoverability, not proof of a bad decision. See src/game/items.ts 320–325 and effects.ts 1030,1124. No clear recurring profit loop.
