# Numerical evidence

Neutral R1, R4, R5 and R6, modified R3 and Harvest. Last column compares neutral R6 to previous row. Scientific Goal mantissas truncated.

| Chapter | First | Middle | Last ordinary | Reference | Bank/Vault | Harvest | Ratio |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100 | 250 | 300 | 400 | 150 | 500 | – |
| 2 | 400 | 1000 | 1200 | 1600 | 600 | 2000 | 4.00000 |
| 3 | 1600 | 4000 | 5000 | 6400 | 2400 | 8000 | 4.00000 |
| 5 | 26000 | 60000 | 80000 | 100000 | 40000 | 130000 | 15.6250 |
| 10 | 2.6000e7 | 7.0000e7 | 8.0000e7 | 1.1000e8 | 4.0000e7 | 1.3000e8 | 1100.00 |
| 15 | 2.7000e10 | 7.0000e10 | 8.0000e10 | 1.1000e11 | 4.0000e10 | 1.3000e11 | 1000.00 |
| 20 | 2.8000e13 | 7.0000e13 | 8.0000e13 | 1.1000e14 | 4.0000e13 | 1.4000e14 | 1000.00 |
| 25 | 2.8000e16 | 7.0000e16 | 9.0000e16 | 1.1000e17 | 4.0000e16 | 1.4000e17 | 1000.00 |
| 30 | 2.9000e19 | 7.0000e19 | 9.0000e19 | 1.2000e20 | 4.4000e19 | 1.5000e20 | 1090.91 |
| 40 | 3.1000e25 | 8.0000e25 | 9.0000e25 | 1.2000e26 | 4.6000e25 | 1.5000e26 | 1.00000e+6 |
| 50 | 3.2000e31 | 8.0000e31 | 1.0000e32 | 1.3000e32 | 5.0000e31 | 1.6000e32 | 1.08333e+6 |
| 75 | 3.7000e46 | 9.0000e46 | 1.1000e47 | 1.5000e47 | 5.5000e46 | 1.8000e47 | 1.15385e+15 |
| 100 | 4.2000e61 | 1.0000e62 | 1.3000e62 | 1.7000e62 | 6.0000e61 | 2.0000e62 | 1.13333e+15 |
| 250 | 9.0000e151 | 2.2000e152 | 2.7000e152 | 3.6000e152 | 1.3000e152 | 4.5000e152 | 2.11765e+90 |
| 500 | 3.2000e302 | 8.0000e302 | 1.0000e303 | 1.3000e303 | 5.0000e302 | 1.6000e303 | 3.61111e+150 |
| 1000 | 4.2000e603 | 1.0000e604 | 1.3000e604 | 1.7000e604 | 6.0000e603 | 2.0000e604 | 1.30769e+301 |

## Engine MULT by starting factor

| Training | 1 | 2 | 2.5 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 2 | 2.5 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
| 2 | 1.75 | 3.25 | 4.25 | 5 | 6.75 | 8.25 | 10 | 11.75 | 13.25 | 16.75 | 20 |
| 5 | 5.5 | 10.75 | 13.5 | 16.25 | 21.5 | 27 | 32.5 | 37.75 | 43.25 | 54 | 64.75 |
| 10 | 20.5 | 41.25 | 51.5 | 61.75 | 82.25 | 102.75 | 123.5 | 144 | 164.5 | 205.75 | 246.75 |
| 20 | 111 | 222 | 277.5 | 333 | 444 | 555 | 666 | 777 | 888 | 1110 | 1332 |
| 30 | 337 | 673.75 | 842.25 | 1010.75 | 1347.75 | 1684.5 | 2021.5 | 2358.5 | 2695.25 | 3369.25 | 4043 |
| 50 | 1497.25 | 2994.5 | 3743.25 | 4491.75 | 5989 | 7486.25 | 8983.5 | 10480.75 | 11978 | 14972.5 | 17967.25 |
| 100 | 12648 | 25296.25 | 31620.25 | 37944.25 | 50592.5 | 63240.5 | 75888.75 | 88536.75 | 101184.75 | 126481 | 151777.25 |
| 250 | 236419.5 | 472839.25 | 591049 | 709258.75 | 945678.5 | 1182098 | 1418517.5 | 1654937.25 | 1891356.75 | 2364196 | 2837035.25 |
| 500 | 2254044.25 | 4508088.25 | 5635110.5 | 6762132.5 | 9016176.75 | 11270220.75 | 13524265 | 15778309.25 | 18032353.25 | 22540441.75 | 27048530 |
| 1000 | 21839811 | 43679622.25 | 54599527.75 | 65519433.25 | 87359244.25 | 109199055.5 | 131038866.5 | 152878677.75 | 174718488.75 | 218398111 | 262077733 |
| 10000 | 42935574716 | 85871149432.25 | 107338936790.25 | 128806724148.25 | 171742298864.5 | 214677873580.5 | 257613448296.5 | 300549023012.75 | 343484597728.75 | 429355747161 | 515226896593.25 |
| 100000 | 85540646949763.5 | 171081293899527.25 | 213851617374409 | 256621940849290.75 | 342162587799054.5 | 427703234748818 | 513243881698581.75 | 598784528648345.2 | 684325175598109 | 855406469497636.2 | 1026487763397163.2 |
| 1000000 | 170650686445249630 | 341301372890499260 | 426626716113124100 | 511952059335748860 | 682602745780998500 | 853253432226248200 | 1023904118671497700 | 1194554805116747500 | 1365205491561997000 | 1706506864452496400 | 2047808237342995500 |

## Marginal MULT and isolated calls

| Training | Δ Ones | Δ Five Kind | µs/call Ones | Quarter precision possible |
| --- | --- | --- | --- | --- |
| 1 | 0.75 | 5.25 | 0.07 | yes |
| 2 | 0.75 | 7.5 | 0.11 | yes |
| 5 | 2 | 16 | 0.28 | yes |
| 10 | 5 | 39 | 0.62 | yes |
| 20 | 15.25 | 122.75 | 0.86 | yes |
| 30 | 32.75 | 262.75 | 1.10 | yes |
| 50 | 91.75 | 734 | 1.69 | yes |
| 100 | 402 | 3215.25 | 3.40 | yes |
| 250 | 3073.5 | 24587 | 8.86 | yes |
| 500 | 14763 | 118103.75 | 18.26 | yes |
| 1000 | 71795 | 574359.25 | 36.01 | yes |
| 10000 | 14163286.75 | 113306293.5 | 442.36 | yes |
| 100000 | 2822732674 | 22581861391.25 | 5612.52 | yes |
| 1000000 | 563145097120 | 4505160776960 | 38846.70 | no |

## First Training level reaching the indicated share

Sixes on one 6, and Five Kind on 330 PIPS (five deployed Tank III sixes). Binary search uses engine MULT and final rounding through 10,000. Tilde marks continuous estimates beyond that.

| C | 6 at 10% | 6 at 100% | 330 at 10% | 330 at 100% |
| --- | --- | --- | --- | --- |
| 1 | 6 | 17 | 1 | 1 |
| 2 | 12 | 28 | 1 | 1 |
| 3 | 20 | 45 | 1 | 3 |
| 5 | 52 | 110 | 4 | 14 |
| 10 | 470 | 949 | 70 | 146 |
| 15 | 3843 | 7726 | 604 | 1218 |
| 20 | ~3.12e+4 | ~6.27e+4 | 4930 | 9910 |
| 25 | ~2.53e+5 | ~5.09e+5 | ~4.00e+4 | ~8.04e+4 |
| 30 | ~2.11e+6 | ~4.24e+6 | ~3.33e+5 | ~6.70e+5 |
| 40 | ~1.39e+8 | ~2.79e+8 | ~2.19e+7 | ~4.41e+7 |
| 50 | ~9.35e+9 | ~1.88e+10 | ~1.48e+9 | ~2.97e+9 |
| 75 | ~3.43e+14 | ~6.89e+14 | ~5.42e+13 | ~1.09e+14 |
| 100 | ~1.25e+19 | ~2.51e+19 | ~1.98e+18 | ~3.97e+18 |
| 250 | ~2.94e+46 | ~5.91e+46 | ~4.65e+45 | ~9.34e+45 |
| 500 | ~1.24e+92 | ~2.48e+92 | ~1.95e+91 | ~3.93e+91 |
| 1000 | ~2.19e+183 | ~4.39e+183 | ~3.45e+182 | ~6.94e+182 |

## Analytical sensitivity, one component at a time

Basic at rank 6, Bonus and deployed Tank increases (Basic includes natural face), maximum Weighted ratio before exclusions, Clockwork advances, Magic/Chameleon uses and potential extra Double Time occurrences. The last columns are counts, never expanded by this calculation.

| L | Basic total | Bonus + | Tank + | Weight | Clock | Uses | Extra |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 6 | 4 | 20 | 2.333 | 3 | 1 | 1 |
| 2 | 12 | 8 | 40 | 3.000 | 6 | 2 | 2 |
| 3 | 18 | 12 | 60 | 3.400 | 9 | 3 | 3 |
| 5 | 30 | 20 | 100 | 3.857 | 15 | 5 | 5 |
| 10 | 60 | 40 | 200 | 4.333 | 30 | 10 | 10 |
| 20 | 120 | 80 | 400 | 4.636 | 60 | 20 | 20 |
| 50 | 300 | 200 | 1000 | 4.846 | 150 | 50 | 50 |
| 100 | 600 | 400 | 2000 | 4.922 | 300 | 100 | 100 |
| 250 | 1500 | 1000 | 5000 | 4.968 | 750 | 250 | 250 |
| 1000 | 6000 | 4000 | 20000 | 4.992 | 3000 | 1000 | 1000 |

## Equipment examples

Seed c2a. L≤30 generated. Later rows provisional D. Each comma separates Dice, + denotes a Forge. Focus T before specialist, then rerolls.


### Wanderer

| L | Equipment | T | RR |
| --- | --- | --- | --- |
| 1 | basic 1 | 1 | 2 |
| 5 | basic 2, basic 1 | 2 | 2 |
| 10 | basic 2, basic 2 | 3 | 3 |
| 20 | basic 3+weighted 1, basic 3, weighted 1 | 6 | 4 |
| 30 | basic 4+flywheel 2, basic 3, weighted 2, clockwork 1 | 9 | 4 |
| 50 | basic 8+weighted 2, basic 8, weighted 2, clockwork 1, basic 8 | 18 | 4 |
| 100 | basic 32+weighted 2, basic 32, weighted 2, clockwork 1, basic 32 | 72 | 4 |
| 250 | basic 64+weighted 2, basic 64, weighted 2, clockwork 1, basic 64 | 144 | 4 |

### Police

| L | Equipment | T | RR |
| --- | --- | --- | --- |
| 1 | basic 1, basic 1, basic 1 | 1 | 2 |
| 5 | weighted 1, weighted 1, clockwork 1, basic 1 | 3 | 3 |
| 10 | weighted 2, weighted 2, clockwork 1, basic 2, basic 2 | 5 | 4 |
| 20 | weighted 3, weighted 3, clockwork 2, basic 3+magic 1, basic 3 | 10 | 6 |
| 30 | weighted 4, weighted 4, clockwork 3, basic 4+flywheel 2, basic 4 | 14 | 7 |
| 50 | weighted 4+basic 8, weighted 4+basic 8, clockwork 3, basic 8+magic 2, basic 8 | 28 | 7 |
| 100 | weighted 4+basic 32, weighted 4+basic 32, clockwork 3, basic 32+magic 2, basic 32 | 112 | 7 |
| 250 | weighted 4+basic 64, weighted 4+basic 64, clockwork 3, basic 64+magic 2, basic 64 | 224 | 7 |

### Hunter

| L | Equipment | T | RR |
| --- | --- | --- | --- |
| 1 | magic 1, chameleon 1, clockwork 1, weighted 1 | 2 | 3 |
| 5 | magic 1, chameleon 1, clockwork 2, weighted 1 | 6 | 4 |
| 10 | magic 1, chameleon 1, clockwork 2, weighted 1 | 10 | 5 |
| 20 | magic 2, chameleon 2+basic 1, clockwork 3, weighted 2 | 18 | 6 |
| 30 | magic 3, chameleon 3+basic 2, clockwork 3, weighted 3 | 24 | 7 |
| 50 | magic 3+bonus 2, chameleon 3+basic 8, clockwork 3+bonus 2, weighted 3+basic 8 | 48 | 7 |
| 100 | magic 3+bonus 8, chameleon 3+basic 32, clockwork 3+bonus 8, weighted 3+basic 32 | 192 | 7 |
| 250 | magic 3+bonus 16, chameleon 3+basic 64, clockwork 3+bonus 16, weighted 3+basic 64 | 384 | 7 |

### Enforcer

| L | Equipment | T | RR |
| --- | --- | --- | --- |
| 1 | basic 1, basic 1, basic 1, basic 1, tank 1 | 1 | 6 |
| 5 | weighted 1, weighted 1, bootleg 1, bootleg 1, tank 1 | 2 | 8 |
| 10 | bootleg 1, bootleg 1, bootleg 1, bootleg 1, tank 1 | 3 | 10 |
| 20 | bootleg 1+weighted 1, bootleg 1, bootleg 1, bootleg 1, tank 2 | 5 | 12 |
| 30 | bootleg 1+weighted 2, bootleg 1, bootleg 1, bootleg 1, tank 3 | 7 | 14 |
| 50 | bootleg 1, bootleg 1, bootleg 1, bootleg 1, tank 6+basic 2 | 14 | 14 |
| 100 | bootleg 1, bootleg 1, bootleg 1, bootleg 1, tank 24+basic 8 | 56 | 14 |
| 250 | bootleg 1, bootleg 1, bootleg 1, bootleg 1, tank 48+basic 16 | 112 | 14 |
