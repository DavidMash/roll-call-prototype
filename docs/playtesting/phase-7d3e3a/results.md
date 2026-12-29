# Matched results

H and N are human-policy and NPC wins. KO, Ex and Compare are terminal reasons across both sides. Open means 80-command cutoff. Turns include the terminal turn.

|Model|n|H|H %|N|KO|Ex|Compare|Stale|Open|Mean|Median|Range|
|---|---|---|---|---|---|---|---|---|---|---|---|---|
|A|48|29|60.4|19|0|37|11|0|0|21.2|21.0|12–32|
|B|48|23|47.9|25|0|23|25|0|0|16.7|18.0|4–27|
|C|48|21|43.8|27|0|23|25|0|0|18.2|19.0|6–28|
|D|48|24|50.0|24|0|25|23|0|0|19.6|19.5|8–27|
|E|48|25|52.1|23|0|28|20|0|0|16.5|17.5|4–30|
|Enforcer|48|19|39.6|29|0|20|28|0|0|17.1|18.0|4–27|
|Guardian|48|4|8.3|44|6|33|9|0|0|23.4|25.0|2–30|
|G0|24|6|25.0|18|0|6|18|0|0|19.8|20.5|16–22|
|G1|24|12|50.0|12|0|12|12|0|0|18.8|18.5|16–22|
|G2|24|13|54.2|11|0|13|11|0|0|18.4|16.0|16–22|
|G3|24|13|54.2|11|0|13|11|0|0|18.4|16.0|16–22|
|G4|24|16|66.7|8|0|16|8|0|0|17.9|16.0|16–22|

Completed Last Stand turns and successful recoveries by side, reverse-boundary finishes and strict sign changes. Peak is the largest NPC finalized Hand.

|Model|H LS|N LS|H saves|N saves|Reverse|Changes|Hand|Peak|Seed|
|---|---|---|---|---|---|---|---|---|---|
|A|0|0|0|0|0|37|fullHouse|21779|ash20-1|
|B|0|0|0|0|0|47|fullHouse|15959|ash20-2|
|C|0|0|0|0|0|55|fourKind|18921|ash20-3|
|D|0|0|0|0|0|60|fullHouse|11641|ash20-7|
|E|0|0|0|0|0|45|fullHouse|16522|ash20-1|
|Enforcer|0|0|0|0|0|41|fiveKind|35875|ash20-5|
|Guardian|6|1|1|0|0|44|fourKind|206040|ash20-3|
|G0|0|0|0|0|0|78|threeKind|242|coal|
|G1|0|0|0|0|0|48|threeKind|242|coal|
|G2|0|0|0|0|0|67|threeKind|242|coal|
|G3|0|0|0|0|0|67|threeKind|242|coal|
|G4|0|0|0|0|0|52|threeKind|242|coal|

## NPC wins per eight builds

|Model|3|5|8|10|15|20|
|---|---|---|---|---|---|---|
|A|0|0|1|3|7|8|
|B|1|4|2|4|6|8|
|C|2|3|2|5|7|8|
|D|2|3|1|4|7|7|
|E|2|3|1|4|6|7|
|Enforcer|0|5|5|4|7|8|
|Guardian|7|7|7|7|8|8|

## Wallet totals

Each G row starts with 512 Gold across 24 runs. Other rows start with 948 across 48. Feed is voluntary Gold, excluding automatic shared Furnace credit. Dry counts scoring commands with a participating Greedy Die but no debit for that Die. Zero counts empty human wallets at finish.

|Model|Spent by Greedy|Feed|Taken|Returned|Dry|Final Gold|Zero|
|---|---|---|---|---|---|---|---|
|A|0|0|0|0|0|977|6|
|B|0|0|0|0|0|973|6|
|C|222|60|0|0|0|977|6|
|D|56|30|0|0|0|976|6|
|E|0|0|0|0|0|971|6|
|Enforcer|0|0|0|0|0|976|6|
|Guardian|0|0|0|0|0|974|6|
|G0|288|0|0|0|0|542|3|
|G1|120|0|0|0|72|536|3|
|G2|144|0|144|0|73|395|15|
|G3|144|0|144|50|73|445|7|
|G4|83|0|83|0|100|453|14|

## Synergy evidence

Total accepted post-opening PIPS at D1 to D7. Then PIPS from hosts carrying each curse in J, B, G, H, P, D order. A host can count in two columns. These are exposures, not additive causal estimates. Break is Brittle amplification above original bonus. Extra counts occurrences after the first on Jealous hosts.

|Model|Physical PIPS|Curse hosts|Break|Extra|
|---|---|---|---|---|
|A|2064 / 1484 / 692 / 1564 / 1340|0 / 0 / 0 / 0 / 0 / 0|0|0|
|B|4986 / 1593 / 264 / 238 / 282|4986 / 1593 / 0 / 0 / 0 / 0|960|218|
|C|1836 / 820 / 1706 / 2841 / 736|1836 / 1706 / 2841 / 736 / 820 / 820|1032|258|
|D|2446 / 1893 / 1302 / 447 / 464|674 / 2130 / 854 / 344 / 1604 / 1639|1272|29|
|E|5158 / 1518 / 630 / 239 / 227|5158 / 1518 / 0 / 0 / 630 / 630|912|223|
|Enforcer|3224 / 3047 / 3615 / 3264 / 2175|0 / 0 / 0 / 0 / 0 / 0|0|0|
|Guardian|4577 / 3147 / 774 / 5468 / 5057 / 3938 / 1420|0 / 0 / 0 / 0 / 0 / 0|0|0|
|G0|816 / 2520 / 336 / 408 / 24|0 / 0 / 3336 / 0 / 0 / 0|0|0|
|G1|528 / 1776 / 336 / 408 / 24|0 / 0 / 2304 / 0 / 0 / 0|0|0|
|G2|670 / 1472 / 336 / 372 / 28|0 / 0 / 2142 / 0 / 0 / 0|0|0|
|G3|670 / 1472 / 336 / 372 / 28|0 / 0 / 2142 / 0 / 0 / 0|0|0|
|G4|574 / 1181 / 336 / 372 / 28|0 / 0 / 1755 / 0 / 0 / 0|0|0|

Card screening adds Chance to test high ranks. D variants below use the regular card. One coal seed per row. Opening Score is shown separately.

|Focus|Opening|D1 hits|D1 PIPS|Peak Hand Score|Human result|
|---|---|---|---|---|---|
|crown|0|1|9|173|victory|
|ridge|0|5|58|465|defeat|
|echo|0|6|134|322|defeat|
|wild|0|6|38|264|defeat|
|solo|0|6|62|138|victory|
|glass|0|1|39|518|defeat|
|siege|0|1|3|173|victory|
|kiln|0|6|160|242|defeat|
|recycle|0|6|38|138|victory|
|shell|0|3|24|161|victory|
|twins|0|3|4|207|victory|
|spring|27|1|9|173|victory|
|magnet|0|2|14|173|victory|
|D jealous|0|4|86|736|defeat|
|D brittle|0|1|37|100|victory|
|D pandora|0|2|22|103|victory|
|D diminished|0|3|4|103|victory|
|D hollow|0|2|16|100|victory|
|D greedy|0|2|63|100|victory|

## Forge matrix

Editorial grades at I. Plus means supportive, minus indicates friction, dot means no direct interaction identified, ? depends on context, F means Fusion. Column order follows the six curse IDs. The JSON includes both equal-level trials, signed sale value, cost, ranks, source constraints and NPC flags.

|Partner|jealous|brittle|greedy|hollow|pandora|diminished|
|---|---|---|---|---|---|---|
|basic|+|+|.|?|+|−|
|bonus|+|+|.|+|.|.|
|workout|+|−|.|?|.|.|
|vintage|.|−|+|.|.|.|
|golden|+|−|+|?|.|.|
|weighted|.|.|.|−|+|−|
|clockwork|.|.|.|.|?|−|
|hitchhiker|.|?|−|.|.|.|
|magnetic|?|.|.|?|+|+|
|jackpot|?|?|?|?|.|.|
|chameleon|?|.|.|.|?|?|
|flywheel|.|.|.|.|.|.|
|teamPlayer|+|.|.|+|.|.|
|loneWolf|+|?|.|.|?|?|
|freePlay|?|?|−|.|.|?|
|tank|?|+|.|+|+|?|
|mirror|+|.|.|?|.|?|
|missingLink|?|.|.|.|?|?|
|jumpingBean|?|?|−|.|.|?|
|furnace|+|+|+|+|.|.|
|sustainable|?|−|?|.|.|.|
|doubleTime|+|+|.|.|.|.|
|magic|?|.|.|?|?|−|
|conjoined|+|?|.|?|?|+|
|blackMarket|.|.|.|.|.|.|
|bootleg|.|.|.|.|.|.|
|kingpin|?|+|.|+|.|.|
|liveCargo|.|.|.|.|.|.|
|heavyCargo|.|.|.|.|.|.|
|fragileCargo|−|.|.|.|.|.|
|jealous|F|−|−|.|?|?|
|brittle|−|F|?|?|.|−|
|greedy|?|?|F|.|.|.|
|hollow|.|.|.|F|−|.|
|pandora|?|.|.|−|F|+|
|diminished|−|.|.|.|+|F|

## Favor scenarios

Cumulative first encounters per 2,000 surviving paths, by independent removal probability.

|Removal|Ch5|Ch8|Ch10|Ch15|Ch20|
|---|---|---|---|---|---|
|0|0|0|0|0|0|
|0.25|0|2|4|11|23|
|0.5|0|9|15|40|78|
|1|1|37|56|205|377|
