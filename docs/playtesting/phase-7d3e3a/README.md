# The Hexer • Phase 7D.3E.3A

## Decision

Start artistic review with E. The same mandatory Die keeps coming back, a second lands one costly burst and a third visibly favors high ranks. The Hexer won 23/48 versus 19/48 for the Police control. C won 27 but asks the player to read five simultaneous combinations. E is easier to explain even though the first slot dominates. No experimental roster forced a Last Stand. Do not raise Training to chase a target win rate.

Keep native owner funding. If theft gets a further trial, restrict it to this opponent, cap gross loss at five AND refund on victory. This combined safeguard is a recommendation, not a measured sixth model. Keep retaliation rare and failure-specific. No campaign change, new save state, Favor mutation or additional XMULT. Development remains 29 and production/Daily 23.

See [results](results.md) for all tables including the 36 by 6 matrix. The local archive contains JSON, 13 playable card examples, captures and recordings.

## What the engine resolves

Reviewed specialDice, effectDescriptions, dice, scoring, effects, qualification, forge, contraband, participants, npcController, quests, relationships, assignment and the associated regression tests. Level-I short descriptions are included verbatim in matrix.json. L denotes effective level.

- Jealous (jealous). Required in each manually selected Hand while available. Each existing occurrence branches into 1+L. Qualification precedes scoring. Conjoined claims, Double Time and solo manual Lone Wolf can compound. Automatic Free Plays bypass the inclusion requirement but a participating Jealous still repeats. A bad rank can lock out an entire Hand family. Multiple compulsory Dice can be worse than one.
- Brittle (brittle). Non-base PIPS scale by 1+L, including the increment from Basic levels. All occurrences finish, then the physical Die breaks once. It cannot reroll or participate again until repair. Automatic scoring can spend it before a manual decision. A broken Jealous stops constraining the board.
- Greedy (greedy). Before any occurrence, each participating physical Die spends min(L, remaining owner Gold) in participant order. Zero is legal. Extra occurrences do not multiply the bill. A new Free Play can. Furnace and Vintage on that host can share the same spend. Grease the Engine and pending Bribery depend on the owner's actual Flame state. Reroll alone costs no Greedy Gold. New earnings cannot fund an earlier step.
- Hollow (hollow). Base PIPS zero. Rank, qualification and other components survive. Divide the combined normal Forge or Fusion price by 2^L, round up, minimum one Temper. No combat discount for an already assembled NPC. Hollow II takes a nominal 13 to 4. Basic III on a Hollow Four retains 8 bonus PIPS.
- Pandora's (pandora, cap III). Rank pool 1 through 6+L. No random component draw. High ranks help raw PIPS but have no dedicated Sevens through Nines boxes on an ordinary card.
- Diminished (diminished, cap V). Keep 6-L outcomes. Alone these start at 1. With Pandora they end at 6+Pandora level, regardless of Forge order. Short text claims the highest ranks even alone. Reproduce with twins, Diminished V gives only 1. Long details distinguish the combined case. Jealous reveal copy also omits the automatic exception. Leave mechanics and shipping copy unchanged for review.

The two rank effects rebuild physical outcomes before roll selection. Later temporary faces and controllers operate on available faces. Other curses do not change roll weights. Brittle removes a future reroll target. Jealous affects what a reroll can make legal. These six add no resource cost beyond Greedy and the sale or crafting rules above.

## Ownership, access and copying

Manifestation supplies a new physical Die when there is space. Affliction can add a curse to eligible equipped gear. Permanent instances can be stored and combined. Sale is signed salvage plus complexity and appreciation less 40 Gold per permanent curse level. Basic I with Jealous I costs 33 to dispose of. Insufficient Gold, selling the last equipped Die and bypass via Make Room are restricted. Keeping a gift costs no additional activation fee.

Every level-I pair passes forgeCompatibilityError. Subset components Fuse, otherwise Forge. Levels add. Only Pandora II plus II failed the equal-II sweep. Diminished III plus III also exceeds its ceiling. Bootleg copies its right neighbor from right to left, excluding Bootleg, multiplying by copier level and adding permanent overlaps up to caps. Copied pools are reconciled. Bootleg II beside ridge gives a temporary single Eight. No copied sale liability or permanent Forge discount. Excessive copied and Kingpin score branches face the existing event budget.

Normal shop partners require actual ownership and Smith access. Cargo and Contraband require the appropriate assignment and retained physical components, potentially sacrificing deliveries. A single simultaneous assignment cannot supply two presenters. Multiple curses may require many cycles through the shuffled bag. The study proves component legality, not acquisition by the sampled Chapter. A complete early crown, identical kilns and high-level cards are constructed fixtures. No custom player component is needed.

Each combatant has a separate board. Collectible owner 'player' refers to that board, including NPCs. Human-specific account, commerce and Flame systems are not implied. Last Stand retains ordinary qualification, breakage, costs and pool restrictions. Allied score and recovery are shared but physical identity and funds remain scoped. The prototype accepts solo fixtures only. Existing Rive triggers cover Jealous, Greedy, Hollow, Pandora's and Diminished plus Brittle break and repair. The lab uses the shared static Die renderer, resolved PIPS and a short Gold destination highlight, not full campaign Rive playback.

## Ranked construction notes

Read these as tactical priorities, not sorted peak Scores. Examples are before Hand MULT and external modifiers. The card IDs select physical D1 in the inspector.

1. echo • Jealous I + Bonus II. A Four gives (4+8) twice = 24. At Jealous II it becomes 36. Repeated stable value if the rank fits.
2. glass • Brittle II + Bonus III. A Four gives 4+36 = 40 once. Brittle I would give 28. Save it for a trained combination if possible.
3. ridge • Pandora I + Diminished III + Basic II. 5, 6, 7 average 12 PIPS before selection. Better flexibility than a Nine. Pair with trained Fives and Sixes.
4. kiln • Greedy II + Furnace II. Two Gold gives +12 immediately. With repeated participation and one decay per Play the reserve goes 12, 23, 28 before decay. The third debit spends two but only one fits. Feeding four first then paying two consumes six for five credits. At zero reserve there is no new bonus.
5. wild • Jealous I + Mirror I. One matching claim can save a Pair, then the compulsory burden remains.
6. solo • Jealous I + Lone Wolf I. One manual Four scores four times for 16. Loses half in a group.
7. spring • Pandora III + Diminished V + Jumping Bean I. Nine is also lowest. Three bounded opening Free Plays produced 27 before the first decision. Expensive and visually busy.
8. recycle • Greedy I + Golden I + Jealous I. One Gold can become two after two Scores. Earnings stop at three, spending continues. Separate Golden Dice can fund later turns without compulsory inclusion.
9. shell • Hollow II + Bonus II. Flat 8 even on a One. Efficient assembly, modest combat value. A Team Player host can support neighboring PIPS despite its own lost base.
10. magnet • Pandora I + Diminished V + Magnetic I. Hold the Seven outside the rolling set. A neighboring Pandora I can receive it, a Basic cannot. First eligible controller in roster order wins. One pull occurred in the screen.
11. twins • Diminished V + Conjoined I. Fixed One and one double-count claim can support trained Ones or Pair. Only 4 total PIPS on three D1 resolutions here.
12. siege • Brittle I + Tank I. A deployed Five gives 45, but the pilot spent it undeployed for 3. Requires a setup plan.
13. crown • Pandora III + Diminished V. Guaranteed Nine, 320 gross liability. Played once with Chance available and unused in the earlier Police-card pilot without Chance. Fixed ranks do not guarantee a playable match.

## Rosters and policy

A is generated Police gear. B through E replace Dice only with five slots in this order. Blanks are Basic I. All use the same seeded Police AP, Training, Hands, rerolls and intelligence per match. G0 starts at 20 Gold, one Temper. No Hexer-only combat code.

- B uses echo, glass, three blanks. Easy to follow but constrained by D1.
- C uses wild, ridge, glass, kiln, shell. Full themed formation, one matching escape, one burst and a reserve. Furnace events in 43/48 battles.
- D uses a personalized slot, glass, ridge and two blanks. Jealous gets echo, Brittle glass, Greedy kiln, Hollow shell, Pandora ridge and Diminished twins. Duplicate roles are possible.
- E uses echo, glass, ridge and two blanks. D1 contributed 5,158 PIPS across 48 games with 223 extra occurrences. Glass contributed in 38/48 and ridge in 30/48. At ash5-1 the policy opened for 38 and the Hexer replied with 529 via Three of a Kind.
- Greedy isolates two kilns and three blanks. Card isolates one candidate with Chance enabled and four blanks except the second Pandora for magnet. Recovery uses the existing fixed recover demonstration with a six-point boundary.

At ash5-1 both start with one AP. Police Soldier tier II has three rerolls, Ones through Threes and Pair I, Fours through Sixes and Four of a Kind III, Three of a Kind IV. Each study row carries exact opponent inventory, training, AP and controller. The generated specialist can change with seed. E is a fixed equipment proposal, not an alternate progression curve.

npcController screens legal plays then applies canonicalPlayPreview to a bounded shortlist. It evaluates finishing pressure, recovery, retained faces and projected rolls including restricted pools. It can consider deploying Tank or buying remaining Furnace capacity when the current best Hand includes the Die. C bought 60 Gold of feeds in aggregate. It does not plan a long-term budget or rearrange equipment. Immediate scoring sees effective copies but prospective repeats are heuristics. Failed Tank setup and unused Nines illustrate opportunity cost. First investigate one-turn setup versus immediate Play on breakable gear. No controller edits are recommended yet.


## Economics and safety

The shared fixture starts with 20 independent Gold, inherited through npcEquipment.progressionLaunch. G0 leaves this intact. G1 supplies five independently. G2 draws directly, G3 returns actual draws on victory only, G4 caps gross draws at five across both Dice with no refund. No new income is granted to the opponent. Automatic credit is limited to the amount actually spent and remaining Furnace room. G3 is a conditional refund of consumption, not spendable escrow. Nothing here pays an ordinary reward.

In the isolated Duel adapter the opponent sees its own balance during planning. During resolution only, a temporary budget mirrors available human funds. The accepted Greedy special events identify physical destinations. Debit the human once and remove the budget in finally, preserving unrelated earnings. Manual feeds never borrow. This deliberately reaches into the disposable battle and transfer internals, so neither preview nor authoritative history understands cross-board money. Controller forecasts can underestimate a funded Play. Do not reuse this adapter in a save, Daily verifier or campaign.

For example, with 20 Gold, forged vs coal on G3 spent 12 and returned 12. Basic lost and kept 8. With one Gold, income spent five in total because it earned more, then received five back. G2 left 15/24 empty versus 7/24 for G3 and 14/24 for G4. The five-Gold cap still drains small wallets. A pre-Guardian defeat could take away a purchase as well as a Heart. G1 avoids that double cost.

- Every sampled debit was checked against the live pre-command wallet. Duplicate completion throws. Restart creates an independent fixture. Flight cancellation cannot change the debit. Standard uses the existing coin layer, Accelerated shortens it and Instant or reduced motion snap. The event summary delays the Furnace caption until flight ends. The board already shows the committed Score.
- Native Greedy runs per participating Play including Free Plays. Recovery and counterattacks use the same board. Existing owner economy, team, replay and restoration tests remain independent. No allied attacker is admitted to the theft lab. No theft Free Play, counterattack, escape, surrender, mandatory retry, cross-device or Daily integration is claimed. Reload starts fresh.
- Before any real theft, require a versioned accepted ledger keyed by encounter, attempt, participant, command, package and physical Die. Validate human available funds at that instant, not at opening. Do not trigger human spend bonuses. Persist gross debits independently of reward settlement, atomically consume a single refund entitlement on confirmed victory and restore the ledger with the timeline. Do not reset a cap on retries or permit escape/refund loops. Decide loss policy for surrender and escape before integration. Historical command streams must remain owner-funded.

## Favor and retaliation

QuestJournal.favor is hidden, stored per character, default zero and clamped to [-3,3]. At +2 favored, at -2 distrusted. Chapter-opening snapshots and retained contracts matter on rewind. No Favor term in presenter draw weights. Revision 29 assignment windows fix successful Item allowance to one. Older high-risk or favored extras do not stack on that selection. Optional decline ordinarily has no delta, distinct from refusing earned delivery.

- Caravan +1 full, -1 incomplete including partial, -3 refusal. Quantities 3/4/5/6 have neutral weights 50/30/15/5, favored 0/20/45/35, distrusted 100/0/0/0. Gold depends on units and window.
- Cartel compulsory, +1 full, -1 incomplete, -3 refusal. Police surrender can apply -3 without a second settlement penalty. Shipment 2/3/4 weights 50/35/15, 15/45/40 or 100/0/0 respectively. Contract 15 per level, partial half pro rata. The non-reward post-Round branch schedules debt at resulting Favor <= -2 unless surrendered. Enforcer reads Cartel disposition. Stored Contraband remains protected.
- Collector +1 complete, zero incomplete. Refusal costs zero with none, one with some, two with sufficient levels. Favor changes eligible rarity weights from 80/20/0/0 at -3 through 40/30/25/5 at neutral to 5/15/45/35 at +3. The request pays 1.5 times base unit price times required levels rounded.
- Hunter 0/1/2–3/4+ Pelts give -1/0/+1/+2, independent of the three or two Pelt success threshold. Thus a partial can improve standing. Four also gives growth. 20 Gold per delivered Pelt. Hunter voluntary rates 0/0/10/20 percent at nonnegative Favor 0–3.
- Wanderer stores pilgrim. Teaching gives +1 Favor and growth, decline -1 each, graduation sets +3. No generic settlement change for an unfinished lesson. This decline exception merits design review. Voluntary rates 0/10/25/40 or 60 graduated. One Heart doubles eligible volunteer rates capped at 100. Guaranteed teaching intervention takes priority and risks two Hearts.
- Hexer is compulsory. Keep the assigned permanent type at the recorded level or above for +1 and twice the quoted removal cost plus the selection. Removal gives -1. No hostile dialogue branch currently consumes the failure. The latest failed curse contract is better evidence than lastInflictedCurse or generic encounter memory. Engine remaps the tracked physical ID through Forge. Compare type, level, failed progress, settlement and surviving timeline. Missing legacy evidence should use E. No field needed for immediate retaliation. Deferred scheduling would need an authorized persistent trigger.

One personalized slot is enough. In the matched coal screen D with Jealous reached 736 on its best Hand versus 100–103 for the other five. This single seed cannot establish relative balance. Prefer E as a fixed reference and review D for narrative impact.

The Favor experiment uses 2,000 matched surviving schedules (road-ash-0 through 1999). Five available presenters from Chapter 3 and Cartel from 5. Registry order, rarity weights 50 common, 32 uncommon and 15 rare, first reserve redraw on repetition, addressed 60/75/100 percent conditional arrivals. Across 36,000 opportunities the three legs received 21,635 / 10,800 / 3,565, including 2,978 Hexer assignments overall. This eligibility envelope omits graduation, exclusions, inventory constraints, campaign deaths and actual decision histories. It estimates exposure, not player incidence.

Only failures after adjustment roll. No roll at -1 or above, 25 percent at -2, 50 at -3. Earliest normal case Chapter 5 after 3 and 5. At 50 percent removal only 15/2,000 reached hostility through Chapter 10 and 78/2,000 through 20. Even always removing reached 377/2,000 by 20. Keep this rare if intended as a consequence. A single +1 on beating the Hexer could reduce repeat pressure without changing first exposure. Nothing is scheduled here.

## Reproduction and limits

Open http://127.0.0.1:5174/hex-lab?model=E&seed=ash5-1&gold=1&auto for the complete recommended fight. Omit auto for manual Hand selection. Click any Die for inspection. Opponent Scorecard shows Training. The policy handles recovery decisions and rolls when no Play remains. This compact table does not reproduce full campaign controls.

- ?model=D&curse=greedy for the personalized introduction
- ?model=Greedy&fund=G3&build=forged&gold=20&auto for the refund
- ?model=Greedy&fund=G4&gold=1&auto or gold=100 for scarcity
- ?model=Card&card=spring&auto for the opening chain. Substitute any ranked ID.
- ?model=Recovery&auto for a controlled recovery. Guardian&build=archiveProxy&ch=3&seed=ash3-7 with model=Guardian also produced a natural recovery.
- speed=Accelerated or Instant, still for reduced motion, skip to bypass introduction and sheet for compact capture. G funding only affects custom rosters. Ordinary campaign URLs have no lab controls.

476 bounded fixtures. 336 main battles use Chapters 3, 5, 8, 10, 15 and 20 with eight profiles in builds order and seed ash{chapter}-{zero-based index}. Basic, balanced, Right, forged, Burn It Down, sustained Epinephrine and Punch Card, income and a Phase 6A approximation with Flywheel and Right IV. No private historical command data. Gold 0/1/2/5/20/100/10/20. Best preview first, decline optional recovery, roll when blocked. Burn It Down was equipped but not fired by that policy. A separate Chapter 3 probe activated it, armed Charge and played across A–E. The 120 funding battles cross four profiles with six balances and five funding models on coal in Chapter 5. Also 13 single-card screens, six personalized and one controlled recovery.

All main matches use human initiative, a Round 5 Goal reference and no Trial. Police and Enforcer are generated level-equals-Chapter controls. The Horatio equipment reference retains its 33 percent boundary but omits Trial routing. These are equipment comparisons, not replays of campaign launches. The standard participant resolver uses its existing default rules. Fixed builds at late Chapters are stress cases. No inference about human win rates or actual Chapter survival.

## Verification

Run from checkout under docs/audits/memory-performance/monitor.py, one workload at a time. Use the existing monitored watch-free port 5174 and local external config as in the previous Camp review. Create the ignored screenshots, recordings and raw directories first.

- Set $env:HEX=1 for node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/dev/hexLab and node node_modules/@playwright/test/cli.js test phase7d3e3a.spec --workers=1 --config artifacts/phase-7d3e3a/external.ts. Without HEX, long studies and recording capture are opt-in. The external config imports playwright.config and disables globalSetup with testDir ../../tests.
- Run python docs/playtesting/phase-7d3e3a/results.py and then review.py. The second requires local PyMuPDF, ffmpeg and the monitor's server.json. Outputs live under artifacts/phase-7d3e3a. Four uninterrupted Standard videos show the hybrid introduction, refund, fixed Nine and Brittle burst.
- TypeScript, Vite production build, server build, repository inventory, 354 equipment and competitive regressions, 213 compatibility and interaction checks including nine direct probes, five study checks and four Chrome journeys passed. Initial type narrowing and a test assuming no mid-battle Gold income were corrected. Production JS contains neither the route nor the hostile line. Six layout checks from 320×568 to 1280×800 verify horizontal fit and selection. Vertical scrolling is intentional.
- Peak monitored workload 1,331 MiB private. Minimum available RAM 9,860 MiB and commit headroom 42,564 MiB. Peak commit 48.1 percent or less, high TCP count 214. Separate watch-free Vite PID 28956 started 16:43:28 local, peak 263 MiB rounded up. No threshold interruption. Full application and Worker suites deferred to Phase 7H. No live account access or new binary assets.
