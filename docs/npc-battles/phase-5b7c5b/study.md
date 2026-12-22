# Allied intervention study

The early Wanderer helped in two of 32 cases that the solo player lost. At one Heart per solo loss and two per guaranteed teaching loss, unprotected mean cost rose from 14/32 = 0.4375 to 24/32 = 0.75 Hearts per attempt. Matching solo risk would require at least 25 early wins here. This comparison excludes protection, retries, teaching rewards and the value of later development. Review more natural mid-level pairings before changing any values.

## Matched sample

[Commands](verification.md) run study.ts then summarize.py. Sixteen seeds allied-study-0 through -15, both initiatives per seed, five variants per case. Each matched group shares player, opponent, seed, initiative and unmodified revision-17 Goal for round 6 × Chapter. Chapters 2, 5, 10 and 15 rotate across Police, Hunter, Enforcer and Wanderer at Chapter level. Synthetic basic, balanced, Right and Left builds select the highest immediate preview, then available recovery or a single-Die reroll. NPCs plan normally. This small design samples combinations, with no estimate of their population frequencies. The diagnostic stops at 90 commands, with zero unresolved or stalemate cases in 160 battles.

Early and developed are level 1 and 50 Wanderers taught Pair at level 1 with Training baseline 5. Graduate adds the remaining education at level 50 with baseline 5. Hunter uses level 10. The two level-50 cases deliberately exceed opponent development. Their strength includes physical equipment and Training. The comparison between them isolates the extra repertoire. Neither is a typical early teaching ally.

| Variant | Home wins /32 | Solo losses reversed | KOs / Stands | Human / ally finished | Mean human / ally Score |
|---|---:|---:|---:|---:|---:|
| Solo | 18 (56%) | 0 | 0 / 0 | 16 / — | 709 / — |
| Early | 20 (63%) | 2 | 0 / 0 | 14 / 24 | 708 / 89 |
| Developed | 32 (100%) | 14 | 8 / 8 | 1 / 0 | 533 / 41,236 |
| Graduate | 32 (100%) | 14 | 8 / 8 | 1 / 0 | 533 / 42,052 |
| Hunter | 24 (75%) | 6 | 2 / 2 | 10 / 19 | 667 / 1,071 |

No solo victory became a loss. Every observed Last Stand failed, so recoveries and counterattacks were both 0/18. Controlled regression fixtures separately force strict boundaries, shared recovery and alternating replies. The level-50 loadouts dominated even without frequent knockouts. Additional education increased average allied Score about 2% without changing wins. These data cannot establish unavoidable pressure at matched development. Keep current rules and sample closer contests with less greedy human play next.

## Work per encounter

Mean / maximum. Turns count individual participants. AP counts paid actions across all owners. Autonomous continuation includes both sides after human exhaustion and zeros for all other encounters. Times measure local computation, excluding animations and Worker messaging.

| Variant | Turns | AP | Autonomous commands | Autonomous ms | Final JSON length |
|---|---:|---:|---:|---:|---:|
| Solo | 18.34 / 29 | 20.09 / 30 | .34 / 6 | .93 / 17.50 | 6521 / 8394 |
| Early | 25.28 / 42 | 27.03 / 42 | .53 / 8 | 1.23 / 18.35 | 9700 / 12968 |
| Developed | 16.44 / 42 | 17.97 / 42 | .06 / 2 | .22 / 6.98 | 9711 / 14094 |
| Graduate | 16.44 / 42 | 17.97 / 42 | .06 / 2 | .39 / 12.42 | 10172 / 14596 |
| Hunter | 22.56 / 34 | 30 / 42 | .34 / 6 | .89 / 15.13 | 11056 / 14174 |

| Variant | Observation + plan ms/NPC move | Commit including scheduling ms/command | Restore ms | JSON growth/command |
|---|---:|---:|---:|---:|
| Solo | 1.72 | 1.75 | 56.98 | 137 |
| Early | 1.13 | 1.56 | 99.06 | 164 |
| Developed | 2.12 | 1.70 | 14.03 | 164 |
| Graduate | 12.54 | 1.93 | 26.73 | 165 |
| Hunter | 2.14 | 1.63 | 120.82 | 165 |

JSON lengths count serialized characters. Commit timings include engine work, so differences do not isolate scheduler overhead. Restore times average the first two Chapter 2 trials per variant, including parsing and journal verification. Different prefix lengths prevent direct throughput comparisons. Graduate search is the largest measured planning cost. Keep it off the rendering thread and profile longer restored journals on mobile before presentation work.
