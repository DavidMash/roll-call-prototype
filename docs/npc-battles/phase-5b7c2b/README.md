# Phase 5B.7C.2B · Recurring NPC equipment

**Model D is active in authored competitive fixtures and progression-backed development encounters.** All 36 distinct previously unfinished Enforcer starts settled within 17 participant turns. No new encounter is scheduled. No player economy, refresh, settlement, tactics, End Zone, AP, Flame, Inferno or stalemate rule changed.

[Exact equipment and Training at all review levels](gear.md) · [Results by profile, growth and build](results.md) · [Previous mathematical audit](../phase-5b7c2a/README.md)

## Review

Run the usual local development client. The links below use the existing localhost server. Use a fresh browser tab to restart an identical URL if a previous preview is stored. Open Equipment to see physical components, resolved right-neighbor copies, exact MULT, rerolls and AP. The level selector overrides the lab preview only. Reset to Run progression to compare different histories. The preview's illustrative zone is 1,000 × gear level³. This is an explicit fixture override, independent of encounter calculations and the study.

- [Progression](http://localhost:4000/npc-progression) · [helped](http://localhost:4000/npc-progression?scenario=Helped) · [rejected](http://localhost:4000/npc-progression?scenario=Rejected) · [level 250](http://localhost:4000/npc-progression?level=250)
- [Beginning Wanderer](http://localhost:4000/battle-preview?character=Wanderer&level=1&first=opponent) · [developed Wanderer](http://localhost:4000/battle-preview?character=Wanderer&level=100&first=opponent&zone=1000000000)
- [Police](http://localhost:4000/battle-preview?character=Police&level=50&first=opponent&zone=3000000) · [Hunter succession](http://localhost:4000/battle-preview?character=Hunter&level=10&seed=lab0&first=opponent&zone=50000) · [advanced Hunter inspection](http://localhost:4000/battle-preview?character=Hunter&level=250&first=opponent&pause=1&zone=100000000000)
- [Enforcer preparing](http://localhost:4000/battle-preview?character=Enforcer&level=10&seed=lab0&first=opponent&zone=50000) · [fully deployed](http://localhost:4000/battle-preview?character=Enforcer&level=250&formation=ready&steps=tank0,tank1,tank2,tank3,tank4&pause=1&zone=100000000000)
- [Fixed pursuit](http://localhost:4000/battle-preview?character=Enforcer&level=100&formation=pursuit) · [legal Straight then refresh](http://localhost:4000/battle-preview?character=Enforcer&level=10&formation=refresh&steps=smallStraight) · [overwhelming player](http://localhost:4000/battle-preview?character=Enforcer&level=100&build=extreme&zone=1000000000000). The first two start with the leading player exhausted. The Straight uses seed renew14 and a real Play. Select Instant for quick settlement. The last uses the existing seven-Die lab preset.
- [Run-backed Hunter](http://localhost:4000/battle-integration?case=growth&seek=1&speed=Instant) · [manual editor](http://localhost:4000/battle-lab?character=Enforcer&level=75). Explicit editor configurations remain independent of authored validation.

Local screenshots [copies](../../../artifacts/phase-5b7c2b/equipment.png), [320 Hunter](../../../artifacts/phase-5b7c2b/Hunter.png), [390 Enforcer](../../../artifacts/phase-5b7c2b/Enforcer.png), [768 Wanderer](../../../artifacts/phase-5b7c2b/Wanderer.png), [1280 Police](../../../artifacts/phase-5b7c2b/Police.png).

## Curves and mechanical boundaries

The current Chapter can affect encounter identity and the opponent’s accumulated progress. Only the opponent's own whole level and equipment seed select gear. The original 1/3/5/10/15/20/30 stage catalog controls roster, utility, tier and rerolls. In combatProfiles.ts the development table adds direct and secondary power and focus Training. For adjacent anchors (a,x), (b,y) use x + floor((L−a)(y−x)/(b−a)). Default designs below are implementation choices for review. They strengthen the middle stages and smooth the audit's large doubling steps.

| Base focus | 10 | 15 | 20 | 30 | 50 | 100 | 250+ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Wanderer | 3 | 5 | 8 | 13 | 23 | 68 | 144 |
| Police | 5 | 8 | 13 | 20 | 34 | 105 | 224 |
| Hunter | 10 | 16 | 23 | 36 | 60 | 180 | 383 |
| Enforcer | 3 | 5 | 7 | 10 | 17 | 52 | 112 |

Below 10 use original stage values. One seeded original focus gains +1 from L3. Other Hands receive ceil(focus/4), becoming ceil(focus/2) for Police and Wanderer from L15. Hunter's added Left Hands receive full focus. Stable addressed variation uses the L10 namespace across levels to avoid repeatedly swapping seeded specialists and utility. Different encounters can still roll different variants. Some newly generated early fixtures therefore differ from old seeds. Original early replacements such as Basic to Weighted trade direct PIPS for reliability. No monotonic guarantee applies to every random attack.

- Wanderer keeps rank Training, one AP and four late rerolls. Chance arrives at 15, Bonus on the second Basic at 25, Four Kind and Small Straight at 30, fifth Basic and Full House at 40. Maximum Basic 64 and Bonus 16.
- Police retains one AP, seven late rerolls, two Weighted IV and Clockwork III. Add Basic on Weighted slots at 15 and 20, Bonus on Clockwork at 25, Small Straight and Chance at 15, Large Straight and Five Kind at 20. Maximum Basic 80 and Bonus 24.
- Hunter retains two AP, four under Adrenaline, seven late rerolls and four utility Dice. Bonus on Magic at 15 and Clockwork at 20, Basic on Weighted at 25. Odds and Evens arrive at 15 and Chance at 25. Maximum Basic 64 and Bonus 24.
- Enforcer retains one AP and up to 14 rerolls. From L10 four Bootleg I copy the primary Tank. From 15 they also copy Bonus. First Bootleg can retain a seeded Basic or Weighted component. Maximum Tank 48, Bonus 16. Five deployed sixes at these ceilings give 5 × (6+960+64) = 5,150 PIPS before the optional extra Basic. Multiplying component levels through higher Bootlegs, Kingpin and occurrence expansion are deliberately excluded. The audit's Team Player II chain raised 2,640 to 23,760 and copied Kingpin II to 191,664 even at Bootleg I. Bonus is less volatile and needs no growing event chain.

Signed catalog limits include ≤5 physical Dice in these profiles, ≤2 permanent components per Die and ≤3 after copying. No Jealous, Double Time, automatic Free Play, Sustainable or copyable face control on Tanks. NPC level continues past 250 within the existing quarter-unit range. Only authored components plateau. No extrapolation silently increases Training, use counts or ability levels. A higher ceiling needs fresh review.

## Why the formation finishes

Small Straight enters at the first fully copyable stage, L10. It requires four distinct consecutive ranks. Full House enters at 15, Ones and Sixes at 20. All are reachable with the ordinary six faces before deployment. Five deployed matching Tanks can score the three matching Hands plus at most one of the two ranks. No authored Tank configuration has Magic, Clockwork, Magnetic, substitutions or any other way to break that hold. Weighted biases ordinary draws only. Even a *nonmatching* fixed five-Die board cannot support both a Five Kind and Small Straight.

If every incompatible Hand was already consumed, at most one normal refresh can follow deployment. That restores the incompatible Hands and grants the ordinary 2 Temper. At most eight further manual scores are possible from a fresh five-matching lock with prior consumption, across both cards. The renew14 test demonstrates a complete legal history. Separate tests cover fresh, partial and prior-complete cards from L10 through 250, duplicate-free restoration after two Plays and exact transfers. A deliberately restored legacy three-Hand fixture still renews. There is no detector or forced exhaustion specific to the NPC.

Earlier Enforcers have ordinary rolling slots. The other profiles have mutually exclusive rank requirements on fewer than six physical Dice. Finite control uses, permanent Chameleon changes and random rolls can still allow repeated cycles. There is no claim that every stochastic path terminates. No positive-scoring chase has been reclassified as a stalemate.

## Safety and restoration

The recurrence in hands.ts shares exact prefixes by starting MULT through level 512. Each of 11 existing starting values needs at most 513 numbers. The initial sentinel is s−0.25. Every new value uses the same rounded power and previous increment, including across the boundary. Cold work is bounded by the authored 384 Training maximum. Player levels above 512 retain the iterative tail and existing costs without growing the cache. At 384 even the largest starting MULT of 12 produces fewer than 12 million in MULT, well within quarter precision. No new guarantee is made for arbitrary extreme manual overrides.

NPC MULT and result labels use compact notation from 10,000. Accessible row names retain exact values, MULT has a title and the inspector shows exact values. Existing low-level Roman labels already switch to decimal above 20. No Rive inputs were clamped. Authored levels and counters fit well within single-precision integer resolution. Browser checks assert actual canvas ink and initialized Rive surfaces. They do not validate every keyframe or physical GPU.

Revision 17, controller v3 and the portable format are unchanged. The launch freezes actual gear, scorecard, controller and level. Restoration replays the accepted commands from the parked origin and stored offer. Retry uses the frozen offer. A regression changes the simulated world from C300 to C305 after one deployment and compares opponent state and the next decision. Full serialization matches before the deliberate change to the human origin. Trial retries, IndexedDB and verifier checks use existing integration routes. Old in-flight equipment remains readable. Regenerating a historical development fixture from a URL or replaying only commands against a newly generated offer is not a compatibility guarantee. No production competitive schedule exists.

## Results and limitations

The main matrix ran 560 battles. All resolved within 32 participant turns, including 355 exhaustion decisions, 165 comparisons and 40 knockouts. Four NPC first turns produced pressure and none converted directly into a failed first response. NPC Last Stand recoveries were 8/47. All 120 developed Enforcer cases with L≥10 completed a five-Tank lock in this small sample and made three or four subsequent Plays with no refresh. This high formation reliability warrants playtesting under faster early pressure. Earlier Enforcers refreshed 16 times across 14 battles. Hunters and Wanderers also refreshed. No stalemates or diagnostic cutoffs occurred.

The prior 38 limit rows represent 36 unique inputs because two included both historical models. Every corresponding run resolved within 17 turns, 36 by exhaustion and two by comparison counting duplicated rows. The longest main case (Police, C30, developed player, human first, c2a-0) used 19 NPC turns, 12 Plays and no refresh, ending by comparison. No evidence of repeated fixed pursuits. The study's 64-command bound affects only the diagnostic process.

| Mean NPC points per turn vs balanced | C30 old | C30 new | C50 old | C50 new |
| --- | ---: | ---: | ---: | ---: |
| Wanderer | 62 | 250 | 204 | 1,922 |
| Police | 2,239 | 16,549 | 2,239 | 130,969 |
| Hunter | 1,700 | 31,980 | 1,700 | 243,936 |
| Enforcer | 15,263 | 35,178 | 15,263 | 189,628 |

At C50 against developed, Hunter averaged 12,878 / 238,296 / 2,915,247 per turn at 0.5 / 1 / 1.5 growth. This is material divergence. The developed synthetic player won every natural matchup from C5 through C30. At C50 it won 8/8 against Wanderer, 6/8 against Enforcer and 2/8 each against Hunter and Police. It lost all C100 and C250 trials once its Training stopped at 60. A separate five-Kingpin benchmark won all 96 encounters from C5 through C250, including 16 knockouts. Neither is a population crossover estimate. No compounded Inferno is assumed. A reliable Police Full House or Five Kind can exceed a single Enforcer hit. Police produced the largest main action at 1,937,560,320. Review that relative burst, Hunter's accelerated growth and the Enforcer's preparation window before further tuning.

Observation plus planning averaged 2.01 / 5.12 / 3.03 / 3.20 ms per NPC command for Wanderer / Police / Hunter / Enforcer. Mean battle lengths were 17.7 / 21.2 / 17.5 / 13.2 turns. No NPC command returned more than 21 events. The largest cumulative serialized NPC Play event payload was 3,666,757 characters in a battle. This measures transient presentation data including repeated snapshots, not stored journal size. Aggregate timings vary by machine. No cinematic wall time is inferred.

[Verification, commands and file inventory](verification.md)
