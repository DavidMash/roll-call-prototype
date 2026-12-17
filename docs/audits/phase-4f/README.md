# Phase 4F — Integrated gameplay, economy, balance and stability

Revision 15 · local commit `950f0eeb3332179ec2a1309a3e28efbc3df8673d` · December 17, 2026

## 1. Executive summary

**B. Complete a focused stabilization and balance phase before Phase 5.** A fresh player can clear the first kingdom, receive a Flame, reach the Hunter in Chapter 2 and become unable to advance or save that state. This reproduced in Chrome through normal play. The strongest balance signal is the length of The Endless Harvest. The strongest Treasury contrast is Vault versus Mint. Neither result calls for redesigning the six-Round Chapter.

| Priority and confidence | Finding and player impact | Recommended response and complexity |
|---|---|---|
| P0, confirmed | Ordinary Chapter-opening Quest commands and save preparation throw after Inferno departure. | Correct the continuation invariant, recover affected saves and add a real Chapter regression. Medium. See §15. |
| P1, confirmed | Rewinder can spend a copy for zero benefit on fresh Clockwork and refuses an exhausted Clockwork-only Roster. | Correct the used-versus-available count and verify both endpoints under revision rules. Small. See §10. |
| P1, high for duration | Harvest required a median 35 manual Hands and up to 89. Long runs of safe actions may crowd out the interesting decisions. | Compare the isolated shorter-Goal experiment with human judgments. Small parameter change, medium validation. |
| P2, high | Vault awarded the maximum on 38/46 clears. Mint awarded zero on 18/34. | Observe intended choices and whether players understand why they earned the amount before changing rewards. Small. |
| P2, medium | Four of eight fresh Round 5 Merchant visits had no affordable Item. A later stop may mean a poorer customer. | Test whether players plan around the map marker. Small. |
| P2, medium | Hunter's high marginal payments depend on having open Item slots. A retained Pelt can crowd out a Merchant purchase. | Test three-, four- and five-slot inventories with real holdings. Small study. |
| P2, high for tested wallets | None of 23 natural final Camps had 100G. Quest payments could materially change immediate Bonfire affordability. | Obtain ordinary successful Quest journeys after stabilization. Medium. |
| P2, medium | Developed builds can clear several Trials before a second decision. Weak builds experience almost all of the restriction. | Measure changes to opening decisions separately from outright clear rate. Medium. |
| P2, high for reproduction | Six recurring browser failures reproduced independently. Their causes and user implications differ. | Triage by assertion; preserve behavioral and pixel coverage. See [verification](verification.md). Small to medium. |
| P3, medium | Pending encounters infer their next destination from unrelated state. More interrupting characters and independent scorecards would magnify the risk. | Make continuation and actor ownership explicit when integrating the next mechanics. Medium to large. |

No unlimited-resource exploit was confirmed. Ordinary rewind income, voluntary Item liquidation and compensation for cloned Cargo have finite inputs. The evidence does not establish exhaustive exploit freedom.

## 2. Current implementation inventory

| System | Authoritative code under src/game unless indicated | Earlier evidence |
|---|---|---|
| Six-Round plans, two independent bags, Merchant stop | chapters, kingdoms, treasuries, rng, progression | [Kingdoms](../../kingdoms/phase-4b2/README.md), [Treasuries](../../kingdoms/phase-4b3/balance.md) |
| Quest choice, commitments and settlements | quests, caravan, collector, hunter, hexer, effects | [Foundations](../../quest-foundations/README.md), [Caravan](../../caravan/README.md), [Collector](../../collector/README.md), [Hunter](../../hunter/README.md), [Hexer](../../chapter-hexer/README.md) |
| Camp, paid stock and Item ownership | merchant, items, itemRewards, engine | [Merchant](../../merchant/phase-4c3/README.md), [Item selling](../../item-selling/README.md) |
| Chapter-end Deal, Flame Gift and investment | effects, engulfment, components/ChapterInferno.tsx | [Inferno study](../../inferno/phase-4d/README.md) |
| Writing, history and persistence | encounterDialogue, persistence, runRepository, history V2, Daily verification | [Dialogue reference](../../dialogue/phase-4e/README.md) |

## 3. Methodology and limitations

The [Phase 4A audit](../../kingdoms/phase-4a-boss-audit.md) provides **historical human evidence** from 52 archives and player feedback. Its 311 clears among 371 finished attempts concern earlier rules and a small, unevenly represented group. This audit used published aggregates; it did not access production player records. No revision-15 human comprehension, enjoyment or retention rate was measured.

Fresh runs used 12 shared seeds under five policies with actual validation and dispatch. Reserve, aggressive scoring, economy, Quest and Flame policies differ in reroll decisions, training budgets, purchases and investment. They use playable combinations and visible score estimates. None optimizes a whole build. All 60 ended in loss (51) or the confirmed exception (9) by Round 10. This is **not** an estimate of a typical player's failure rate.

Additional samples answer different questions. Each Trial and Treasury has 64 attempts (four seeds × eight builds × two policies), from basic Dice to developed Forge/Inferno builds. Independent cross-sections at Chapters 1, 2, 3, 5, 10, 15 and 20 play all six Rounds with a strong Goal-scaled multiplier. A single-seed trained 7 × 7 matrix holds starting power constant. A separate 2,000-seed scheduling experiment holds eligibility constant through Chapter 30. The browser journey started from empty guest storage with default Tips and normal animations. Samples, raw files and commands are indexed in §19.

## 4. Integrated Chapter pacing

Introduction → eligible character → map → Board. Round 3 is the Treasury. Clear and payout precede the Merchant (after 3, 4 or 5) and Camp. Round 6 acknowledges conquest and pays out before pending Quest settlement, earned Item selections and final Camp. Inferno evaluation, any Deal and rewards, Flame Gift, optional investment and closing precede the new introduction. The first Chapter has a Gift without qualifying Flame history. Camp can change which assets remain available to sacrifice.

The fresh reserve journey on `4f-road-0` took 45 manual scoring commands, five Manual Rerolls, six summary continuations, sixteen Trainings, one Merchant departure, two retries and two preparation intros. Engine unlocks are automatic presentation gates. Buying, training, investment and replacement are optional. At the fresh journey’s median 3.60 seconds per PLAY step, 35 manual Hands alone represent roughly two minutes. This is a default-settings automation proxy, excluding player deliberation and other actions. The longest non-Round stretch across these policies was 10–12 commands, including optional spending. The strong Draconian/Bank control had 29 screen entries including Camp tabs. Map movement, Tips and Chapter splashes are overlays, so counting only engine phases understates presentation transitions. See [per-action browser timings](timing.jsonl) and [screen sequences](natural.jsonl).

A Quest adds dialogue and a decision; success can add up to three inventory acquisitions and replacement. A Deal adds evaluation, sacrifice and rewards. These are meaningful choices. Repeated acknowledgement of an already displayed result is a better consolidation candidate than deleting a decision. The fresh sample could not provide a valid natural Quest-completion timing.

## 5. Final Trial comparison

[Full matched counts, Free Plays, manual Hands, rerolls and one-Hand clears](balance.md). Hardest to easiest by observed clears out of 64: Grand Illusion 9, Dungeon and Pendulum 10, Royal Decree and First Legion 11, Blight 14, Endless Harvest 46. Small differences across only four independent seeds are weak evidence for ordering.

| Trial | Counterplay and interpretation |
|---|---|
| The Dungeon | Choose the starting Die; one manual Hand releases the next in Roster order. A three-Die Roster requires two releases, a seven-Die Roster six. The first choice matters even on a one-Hand clear. |
| The Pendulum | Wrong-side scoring costs half the score. Matched midpoint cleared 23/64 versus 10/64 as Final Trial. The basic Goal rose from 200 to 400. Normal Camp preparation, placement and Goal scaling are confounded outside these controls. |
| The Grand Illusion | Race with fewer Dice or play three requested Left Hands to recover the missing Die. Eight of nine clears used at most one manual Hand. Racing works. One clear matched all three requests; 52 Busts also matched all three. Recovery is feasible but rarely sufficient in these builds. |
| The Blight | Exposed infected faces suppress abilities and reduce Pips. Concentrating effects on one Die increases the potential cost. The Forge sample also changes Roster and Flames; it cannot isolate suppression's marginal effect. |
| The Royal Decree | Matching the demand competes with maximizing current score. Eight of eleven clears used at most one manual Hand. Test understanding of the deadline and threatened score on a Board that actually reaches it. |
| The Endless Harvest | Returning Hands improve survival and repeatability. Current ×1.5 yielded median 35 manual Hands, maximum 89, yet eight clears took ≤1. A shorter target trades fewer cooldown cycles against easier developed builds. See [alternative target](harvest125.csv). |
| The First Legion | Scored faces become Ones in the Trial pool. Inspect the pool before choosing Weighted, Clockwork or Magic. Eight of eleven clears used ≤1 manual Hand. Later altered rolls matter most to middling builds. |

## 6. Treasury comparison

[Clear/bust counts, bonus histograms, cap frequency, expenditure and all 49 pairings](balance.md). Vault's easier Goal and unspent reserve both favor a quick clear. Mint needs a manual Left Hand, spare Die and favorable face. Zero can be a correct outcome. Bank creates a preparatory decision about the first Right Hand; Tax makes a necessary Right Hand cost 5G from a finite reserve. Mine rewards physical participation and Free Plays, but gives nothing extra past cap. Archive creates a legitimate incentive to leave Hands unused before Round 3. Foundry pays once per distinct manual Hand including the clearing Hand. Deliberate delay has bounded value.

All 49 trained pairings cleared. None demonstrated structural incompatibility. The Hypnotized fixture finished with 0–6G, but small residual wallets after training do not establish a punishing pairing. Preserve the 15G/2T base. Comparing Foundry's **4.8 mean bonus Temper** to Mint's **4.7G** or Vault's **21.7G** requires marginal values of about 1 or 4.5 Gold per Temper respectively. These are indifference points, not universal exchange rates.

## 7. Economy and progression

[Chapter wallets, ledger sources and sinks, affordability by Treasury and visit timing](economy.md). Six clears contribute ordinary base Gold, unused rerolls, Interest, Treasury and Final Trial rewards. Conditional inflows include Dice, Flame effects, sales, Quest settlement, Life Insurance, Inferno rewards, overkill and Bonfire Temper. Outflows include Dice, Camp refreshes, Training, Merchant purchases/refreshes, stoking, curse removal, paid gameplay effects, Forge and Fusion. A zero ledger channel means the sampled policy did not use it.

In fresh starts the reserve policy averaged 17.1G at exit, aggressive training 4.5G and cash retention 38.6G. None of 23 naturally reached final Camps held 100G. The independently stocked Chapter samples ended with mean 10–18G and 12–21T. Training absorbed 122–147G per Chapter, including re-spent earnings and Interest beyond the initial 25G. The deliberately overpowered 20-Chapter endurance control reached 100G in eight of its final Camps, illustrating how different the surplus can look once repeated clears are assured. Gold has competing uses. Temper accumulated under policies that rarely Forge; this cannot establish late-game oversupply or the typical human Bonfire rate.

The older free midpoint choice retained the chosen Item's activation option. Immediate resale averaged 6.97G for the first option or 10.53G for the highest-value choice, on top of 15G/2T. Revised Gold Treasuries averaged 29.78G plus 2T on clear in the matched midpoint study. Foundry averaged 15G plus 6.81T. Buying a 30G Item after earning a 15G performance bonus still costs 15G beyond that bonus. Keeping, selling and buying equivalent Items therefore require different valuations. [Matched historical comparison](../../kingdoms/phase-4b3/balance.md)

## 8. Merchant analysis

Of 52 fresh shelves, five had no individually affordable Item and 40 had three individually affordable Items. This does not imply the whole shelf was affordable. All 34 Round 3 visits offered something affordable; four of eight Round 5 visits offered nothing affordable. Intermediate Camp spending and differential survival confound timing. Vault did not appear in this small natural sample; the controlled breakdown includes it. Foundry pays Temper, yet four of five fresh Foundry visits offered three individually affordable positions using accumulated Gold.

Regular/special/resale by rarity are 15/10/5, 30/20/10, 45/30/15 and 60/40/20G. Even Common specialty resale loses 5G. Buying a 45G Playbook with 35G cash and a 10G Whistle consumes both. Active copies remain locked. Stock history and Quest reward history are independent. A complimentary refresh saves 5G for one refresh and preserves the paid ladder. A specialty lasts one initial shelf with up to a 20G discount. One purchase per visit can increase future Favor by one. Buying an unwanted Item solely for Favor creates a certain immediate cost and an uncertain later benefit. The earlier 30,000-position revision-14 study measured mean whole-shelf costs of 76.77G at neutral, 68.55G at +2 and 81.72G at +3: the premium guarantee can raise the basket price despite its discount. Its pool still contained Inferno Lure. Preserve these limits. Observe actual activations and forgone Training before calling the Merchant equivalent in utility to the old free choice. [Generation and economy study](../../merchant/phase-4c3/README.md)

## 9. Quest and character analysis

[2,000-seed schedule counts and gap distributions](probe.json). With all four eligible, encounter rates were 39.2%, 54.7%, 69.5%, 80.4% and 89.9% in Chapters 2–4, 5–9, 10–14, 15–20 and 21–30. Chapter 1 had none. Conditional on being seen by 30, median first sightings were Chapter 6 for Caravan/Hunter, 8 for Collector and 12 for Hexer. Of 2,000 seeds 203 missed Hexer entirely. Median completed gaps were 2, 2, 4 and 5 Chapters respectively, maxima 23, 26, 27 and 27. There were 5,391 adjacent empty pairs among 56,000 pairs starting at Chapter 2; 9,126 of 31,642 adjacent encounters repeated the character. Weights are 50/50/32/15. An additional Common would reduce Hexer's conditional share from 10.2% to 7.6%. Many short runs cannot reach a second Quest with the same issuer. All nine natural pending contracts in this small sample were Hunter and blocked before acceptance. A current natural completion or refusal rate is unavailable.

- **Caravan.** Three to six shipment levels sell for 15–30G, failed delivery pays 30–60G and success pays 60–120G before additional Cargo and final-total rounding. Storage avoids active roll risk; Fragile checks only on played Left Hands, including eligible Free Plays. A sale causing shortage commits failure. Surplus, clones and previously retained Cargo count while owned. Unrelated Forged effects do not inflate compensation. Surrender can dispose of a Curse along with the entire valuable Die. At neutral the published expected shipment has 3.75 levels: 18.75G immediate liquidation versus 75G success. A Favored shipment averages 5.15 levels and 103G success, enough on average to materially finance a Bonfire. Accept-and-liquidate trades a finite contract, settlement upside and relationship for immediate cash.
- **Collector.** Payment uses requested permanent levels at 1.5× base salvage with final rounding. The published neutral model buys the entire request for 41.19G against 30.10G cash back before refreshes. By rarity, mean costs/payments were Common 50/31.67, Uncommon 40.63/33.13, Rare 28/24, Legendary 40/30G. Pre-owned, cloned or discounted specimens can reverse the margin. Surrendering a Forged or appreciated Vintage Die forfeits its other utility. Hidden matching assistance changes stock while short; the other available offers can also benefit the build. Current human ownership and partial completion rates remain unknown. [Collector simulation](../../collector/README.md)
- **Hunter.** Settlement at 0–5 held Pelts pays 0/25/50/100/150/200G. Three, four and five slots cap retained deliveries accordingly; selling surplus gains 10G per capture. An earlier five-Die capture simulation estimated 89.93/117.23/129.63G settlement at capacities 3/4/5 with empty starting slots. A useful held Item changes this trade considerably. PREY moves once per genuine roll batch, including Live Cargo; a matching genuine Free Play can capture before scoring consequences, with at most one capture per global Round. The highest modeled cash upside comes with repeated targeting decisions and potential exclusion from other acquisitions. [Hunter sample](../../hunter/README.md)
- **Hexer.** A mandatory single Curse comes from a shuffled bag. Manifestation can displace a useful Die to Storage; Affliction retains identity and other effects. Jealous, Greedy and Hollow constrain different builds; Brittle and Diminished can change later play. Pandora's volatility depends on rolls. The sale calculation subtracts a liability of 40G per Cursed level from the Die’s other components and appreciation (`forge.ts`). An unmodified single-Curse Die can therefore be costly to remove. Paid removal offers a poor early wallet less counterplay. Check consecutive Hexers before introducing another mandatory setback. [Placement and historical comparison](../../chapter-hexer/README.md)

## 10. Item usefulness and valuation

[All 20 ordinary Items and the Quest-exclusive Pelt](items.md), including rarity, actual regular/special/sale prices, activation windows, descriptions, and sale/use tradeoffs. Three initial slots, maximum five. Acquisition never activates a copy. An active delayed effect can occupy the slot a player needs for another purchase.

Silencer is insurance against a particular active restriction. **Confirmed Rewinder defect.** With one Clockwork I and no other limited effect, set spent manual Clockwork uses to 0, 1, 2 or 3 and activate Rewinder. The engine reports 3, 2, 1 or 0 restorable uses instead. At zero spent it consumes the Item and restores nothing. At three spent it refuses to restore anything. The resolver counts Clockwork uses upward and resets to zero, while the eligibility helper incorrectly subtracts spent from capacity. A mixed Magic/Clockwork test permits activation for the Magic and masks both endpoints. Cargo uses are deliberately excluded from Rewinder. [Four exact command results](rewinder.jsonl) · [standalone repro](rewinder.ts) · [authority](../../../src/game/items.ts) Playbook can compound across Chapters and only a genuine manual Hand consumes it. Tax Evasion affects two Interest components, including zero-yield Rounds; buying for 30G requires more than 30G in extra Interest to make a cash profit, while keeping a held copy costs the opportunity of a 10G sale and a slot. **At the initial 10G Interest cap, the maximum direct extra return is 20G**, so a regular 30G purchase cannot repay itself in its two payouts. Even the 20G specialty only breaks even at maximum Interest twice, before accounting for the reduced wallet. The calculation changes with Inferno cap upgrades. This is a valuation/playtest concern, independent of the Rewinder defect. Life Insurance's 100G cap makes a deliberate Bust conceivable, at the cost of a Life, elapsed play and alternative rewards. Clone Machine consumes a scarce Legendary and placement to duplicate a real asset. Time Machine buys another opportunity to earn ordinary payouts; repeated play costs time and carries risk. Removing both Lures reduced encounter-manipulation utility without making an occupied slot available.

## 11. Inferno analysis

The first Flame Gift follows final Camp. Later evaluations use frozen realized Flame contributions, at least three evidence Rounds and geometric aggregation. A strong Hand can appear in the recorded evidence yet fail to lift the aggregate to ×15. A qualifying performance still requires a legal sacrifice among current holdings. A Flame disposed of in final Camp cannot be assumed available. Acceptance consumes the asset and pays the specified benefits; declining forgoes that Deal. The Gift and optional investment follow. Completing a Bonfire yields 10T. Previously invested Gold means a 100G wallet is an imperfect eligibility proxy.

[500 paired seeds through Chapter 12](inferno.json), using the Phase 4D synthetic model. Under decline, admission thresholds ×12/15/18 produced 8.95/8.22/7.63 Deals per run and first qualification at mean Chapter 3.74/4.38/4.95. Hypothetical admissions below ×15 received the minimum Interest tier. The [original 3,000-seed study](../../inferno/phase-4d/README.md) measured 4.84% of post-first Chapters with mid-Chapter qualification lost by the endpoint. Historical declines yielded 12.56 offers/run versus 8.27 at Chapter end. Chapter-end acceptance produced 6.12 Deals and tier shares 38/33/20/7/1/<1%; modeling stronger replacement Flames raised the count to 6.89. This model assumes a legal representative asset and no deaths. It cannot quantify missing sacrifice targets or subsequent real spending. Keep ×15 pending natural high-tier evidence. If players cannot explain the result, show the dominant contribution or lack of a legal target at evaluation; retain the absence of a live meter.

## 12. Cross-system interactions and exploits

| Interaction | Evidence and implication |
|---|---|
| Rewind and committed progression | Treasury, issuer, Merchant, chapterHexer and chapterInferno engine suites check Chapter receipts, attempts and identities. Merchant/Favor and opportunities survive rewind; captures are per Round, committed Quest failure and reward choices persist. Earning ordinary payouts again consumes the Time Machine. |
| Inferno, Gift and Bonfire | Visit stages and selected Flame identity separate a commitment from its animation. Prior Quest payments finance investment. A new Gift does not restore a sacrificed asset. No repeated Gift/Temper loop demonstrated. |
| Clone and surrender | Permanent owned levels determine Cargo/specimen compensation. A Cursed Die can deliberately leave through handover; unrelated Forge value and Vintage appreciation do not increase payment. |
| Sale, Interest and Treasury | Sale proceeds affect a later wallet-based Interest calculation. Tax Evasion doubles only Interest. Vault pays remaining reserve. Silencing Tax stops future deductions without refunding past ones; protecting at most 25G with a 45G Silencer is cash-negative. |
| Free Plays and automatic rolls | Mine counts participating physical Dice; Archive counts different eligible Hands; Foundry counts distinct manual Hands. A scoring retrigger is distinct from a genuine Hand. Heavy restraint release alone rolls no face; an actual Live Cargo roll can cause appropriate movement. |
| Inventory pressure | Pelts, active Items and full-slot Sell & Buy share capacity. Selling an earlier reward cannot refund its selection. Players who prefer cash can legitimately sell acquisitions. No cost-free input→output→same-input cycle was demonstrated. |

These conclusions combine source inspection, individual deterministic regression tests and integrated journeys. Coverage is weaker for chains combining several different Quests, high-tier Deals and repeated rewinds in one uninterrupted revision-15 run.

## 13. New-player experience

A genuinely fresh guest entered FREE PLAY, selected and scored Hands, acknowledged Tips, cleared a Treasury, visited the Merchant, trained at Camp, recovered from two Busts, conquered the kingdom, chose a Flame and reached Chapter 2. Chrome recorded 226.1 seconds inside the 101 command steps. PLAY and MANUAL_REROLL steps occupied 172.7 seconds (76.4%); the other actions occupied 53.4 seconds. These are automation task intervals, including animation, locator waits and intervening Tips. They do not measure human thinking time.

Two ordinary Rounds precede the first Treasury. “Earn more on clear” versus “must do this to clear” is worth asking about at the first encounter. The Merchant's portrait, three prices and departure into Camp distinguish Item purchases from Dice purchases. An explicit Use action distinguishes ownership from activation. At Chapter end the first Flame choice precedes optional investment, so a cash-poor player can leave immediately. Ask newcomers for their interpretation before showing an explanation. A new mandatory tutorial has little evidentiary support. [First Hand](media/first-hand.png) · [Fresh journey](media/chapter-one.webm)

## 14. Presentation and accessibility

[Visual evidence at 320, 390, 430, 768 and 1280 px](verification.md). In the compact Merchant layout cards become stacked rows; at desktop width the offers share one row. SOLD/Buy and the refresh price remain separate controls. Quest progress and offer composition occupy different screens. Full-suite checks include keyboard, touch-sized controls, reduced motion, glossary and mobile confirmation. Desktop Chrome viewport emulation cannot establish physical-device frame rate or screen-reader usability.

Dialogue remains concise and normally separates mechanically generated terms and quantities from character reactions. Gameplay facts for contextual remarks are derived from the run journal. First-visit browser playback did not expose hidden Favor or assistance. That short run cannot assess repetition in late Chapters. Retained internal Shop, Mini-Boss, Pilgrim and retired Lure identifiers support historical interpretation. The Silencer’s legacy catalog string says “Boss Effect”, but revision 15 Details explicitly says “detrimental Treasury or Final Trial rule”. The effect application ledger message still uses “Boss Effect” for a suppressed Final Trial. Treat that as a narrow history-copy review. [Dialogue conditions and review tooling](../../dialogue/phase-4e/README.md)

## 15. Persistence and technical stability

**P0 reproduction.** In ordinary Free Play, seed `4f-road-0`, follow the [101 legal actions](natural.jsonl.repro.json). After the first Gift and closing, the state is Round 7, phase `quest`, Hunter stage `encounter`, no Camp. Advancing the dialogue throws `Invalid Quest continuation.` The browser stack runs through `QuestEncounter`, `useGame.submit`, `dispatch`, normalization and `assertQuestJournal`. Five clean engine replays also failed `savePersistedRun` during compaction before storage writes. The first 100 actions produced a 257,008-byte portable snapshot that imported successfully; the 101st produced a 258,126-byte portable snapshot that the other local repository rejected. A second 390px reduced-motion browser run restored the last valid closing state, advanced by keyboard, and hit the same exception. [Restored encounter](media/restored-hunter-390.png) No remote records were read or modified, and destruction of existing user data has not been demonstrated. [Portable import results](boundary.jsonl) · [17-second reproduction recording](media/chapter-boundary.webm)

`src/game/effects.ts` clears Camp when entering the Chapter Inferno. Closing increments the Round and calls `startChapterRound`. In `src/game/quests.ts`, the journal invariant requires a Camp for the Quest phase unless its continuation is post-Round. Both persistence and dispatch normalize the state. Additional controlled Chapter exits reproduced the same next-command failure for 25 Caravan, 20 Collector and 10 Hunter contracts. Earlier tests that begin with an already prepared final Camp do not prove this composition works. Stabilization should handle existing affected revision-15 snapshots, all three Quest issuers, save/reload on each side, older Daily replay, normal no-character openings and immediate Hexer. Preserve the originally selected character and any commitments.

The local Worker suite exercised isolated cloud and Daily logic, cross-device transfers and oversized uploads. Other coverage includes partial Item rewards, committed sales, Scenarios, checkpoints, retreat, Bust, Time Machine and older revisions. Those tests remain valuable; none overrides the reproducible boundary failure.

## 16. Performance and architectural concerns

Five replays of the same 101 actions reached the same 282 history records and failure state. [Local timings](probe.json) include dispatch and state cloning under concurrent verification. At 1/51/100 actions, actual uncompressed portable JSON measured 24,770/138,566/257,008 bytes. Full-state JSON, compact core and portable wire sizes are different measures. In a controlled 20-Chapter endurance journey, compact core grew from 21,698 bytes after Chapter 1 to 161,369 after Chapter 20, with 916 actions and 2,941 history records. The fixture deliberately excludes the three optional Quest issuers and has overwhelming starting power; it measures growth rather than balance. [Growth by Chapter](endurance.jsonl.growth)

The [prior performance audit](../../gameplay-performance-audit.md) measured a 293ms median largest task on its 454-event fixture at 4× CPU throttling after optimization. The fresh audit does not establish current physical-phone heap retention, garbage collection across 20 mounted Chapters, or a leak. Profile ledger serialization, large Forged multi-effect chains, Rive instance disposal and retained heap after GC before adding a second scorecard. Separate cumulative history bytes, per-action latency and retained renderer memory.

Police and Enforcer interruptions need a resumable destination. Broker/Gambler need per-actor or per-Round transaction and prediction state. Cargo/Contraband handovers need durable physical identities and settlement receipts. The single active ordinary contract and “last contract” accessors are appropriate today; they cannot describe two independent actors' scorecards or nested mandatory decisions by themselves. The current P0 gives a specific reason to avoid inferring a continuation from another screen's presence.

## 17. Prioritized recommendations

1. Correct the Quest boundary and recover affected saves. A fresh six-Round journey, persisted Chapter 2 offer and a replayed next command should gate release.
2. Correct the Rewinder counter and cover sole Clockwork at zero, partial and full exhaustion. Triage the six recurring browser assertions against the actual engine payload and rendered pixels. Preserve the coverage each was intended to provide.
3. Compare Harvest ×1.5 with ×1.25. In 64 matched attempts, the shorter control reduced median manual Hands from 35 to 27.5, yielded 48 clears versus 46, and left three attempts capped at 90 actions versus five. Both had 13 Busts. Test whether 27.5 Hands still feels repetitive. The lower target was applied after opening resolution; opening-only clears were unchanged by construction.
4. Playtest Mint, Vault, Foundry and Merchant timing as one wallet. Record activation, sale and forgone purchases. Retain prices and base payouts during the comparison.
5. Revisit Hunter upside, Collector opportunity cost and actual Bonfires after natural Quest progression works. Profile a surviving run before introducing independent NPC boards.

## 18. Suggested human playtesting plan

Recruit 4–6 new and 4–6 returning players. Counterbalance seed order. New players start with empty progression and default Tips through Chapter 2. Use `4f-road-0` for regression after stabilization; rotate `4f-road-1`, `4f-road-4` and unseen seeds for observation. Have returning players compare small/large Rosters on Harvest, Mint/Vault, Hunter at three/five slots and matched low/high cash final Camps. Follow willing survivors to Chapters 5–10; sample established Chapters 15/20 separately from natural survival. With consent, collect time to act, decisions, visible confusion and voluntary exits. Keep account identifiers out of analysis.

**Post-session questionnaire**

1. What were you trying to accomplish during the Treasury?
2. What did you save or spend Gold for? What did you pass up?
3. Which decision felt closest, and why?
4. What changed how you played the Final Trial?
5. What determined the Inferno's offer, as you understood it?
6. When did you most want to roll again? When did you want more time?
7. Which outcome felt most or least fair? What would you try next Chapter?

Ask before explaining the rules. Distinguish a satisfying endurance challenge from an equally long sequence with few new decisions.

## 19. Reproduction and verification

[Full results, browser classifications, screenshots and reproduction commands](verification.md) · [Matched runner](matched.mjs) · [Journey policies](journeys.ts) · [Portable boundary probe](boundary.ts) · [Scheduling and replay probe](probe.ts) · [Inferno sensitivity](sensitivity.mjs) · [Table generator](summarize.py). Only the audit directory was added to the working checkout. All test accounts, snapshots and Worker data used for verification were isolated local fixtures. No deployment or live data operation was performed.
