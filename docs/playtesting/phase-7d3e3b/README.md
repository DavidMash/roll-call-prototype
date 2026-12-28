# Favor, dialogue and collection on the castle road

Phase 7D.3E.3B · local dev · December 28, 2026

Six presenters now greet the player according to the surviving relationship and respond to the actual delivery. Empty Cartel shipments need one report. A real debt survives preparation at Camp and takes the road before the Guardian. The existing engine already enforces that order. Hexer retaliation remains a development experiment.

[Exact dialogue and historical pools](dialogue.md) · [Matched schedules](results.md)

## Relationship matrix

QuestJournal.favor stays private to the run and keyed by presenter. Bounds are -3 to +3. Friendly begins at +2, unfriendly at -2. The middle three values are neutral. Ordinary optional declines have no cost except teaching. The revision 29 presentation reads current trust before the handover. Only the committed outcome owns the change. Success gives one Item selection, including successful teaching without needing a Guardian win.

| Character | Favor and other effects | Existing payment |
|---|---|---|
| Caravan | +1 complete, -1 incomplete, -3 keep. Cargo quantities 3 to 6 | 5 Gold per contracted level per available Round |
| Cartel | Compulsory. +1 complete, -1 short, -3 refusal. Surrender costs -3 once | 15 Gold per contracted level |
| Hunter | 0 / 1 / 2-3 / 4+ delivered give -1 / 0 / +1 / +2. Growth at four | 20 Gold per Pelt |
| Collector | +1 complete, 0 incomplete. Refusal costs 0 / 1 / 2 for none / some / sufficient | Rounded 1.5 times requested base value |
| Wanderer | Success +1 trust and growth, decline -1 both, graduation +3 standing. Incomplete adds no generic penalty | Guaranteed assistance |
| Hexer | Compulsory. +1 retained, -1 removed while active | Twice original removal cost |

- Caravan quantity weights in neutral, friendly and unfriendly order are 50/30/15/5, 0/20/45/35 and 100/0/0/0. Cartel quantities 2 to 4 use 50/35/15, 15/45/40 and 100/0/0. Both prorate partial deliveries at half value. The contract retains the accepted terms.
- Collector rarity weights move from 80/20/0/0 at -3 through 40/30/25/5 at zero to 5/15/45/35 at +3, filtered for eligible requests. Partial credit uses requested base price. A Forged contribution can impress the Collector without selling its extra effects separately.
- Hunter success needs three Pelts on leg one or two later. Partial progress can improve trust. Ordinary sales remain separate. Hunter volunteer rates at 0 to +3 are 0/0/10/20 percent. Wanderer rates are 0/10/25/40 or 60 after graduation. One Heart doubles eligible rates up to 100%. Teaching takes precedence and risks two Hearts.
- Hexer tracks the assigned physical Die through Forge, its permanent curse and level. Removal after successful settlement cannot undo that success. No new relationship effects or player-facing meters.

## Dialogue and presentation decisions

The read-only selector in assignmentLines.ts uses the existing contract journal, character stages and recorded observations. Prior same-presenter visits rotate takes without drawing gameplay randomness. Friendly refusals can express surprise before the penalty. A damaged crate takes precedence over a generic shortfall. For missing Contraband, explicit surrender wins. A sale or confiscation needs the issued physical ID on the current timeline since assignment. If that evidence is unavailable, use a neutral shortfall. Never infer a sale from the balance. A manifest selection can change the provisional line before confirmation.

The roadside still opens anonymously. At Camp the visitor arrives and is identified first. The Wanderer's promise survives in dialogue and the Item receipt. The panel between them states the lesson result once. The voluntary intervention pool is unchanged.

Report loss submits the established review and settlement commands. The accepted empty review arms a single continuation scoped to run, assignment and timeline above the transient panel. Reloading a pending review leaves Continue to Camp available. No automatic submission survives reload. Physical selections still expose storage and whole-Die warnings. A qualifying departure line appears only against a real next-leg debt. Instant may omit the decorative departure.

The upcoming encounter moves above progressive tabs at Camp panel widths up to 34rem. Wider panels keep the shared row. A single service needs no tab strip. Diminished now explains the lowest ranks alone and the highest with Pandora's. Jealous clarifies mandatory manual selection and the automatic single-Die Free Play exception.

## Road ownership

| Situation | Disposition |
|---|---|
| Shortfall or refusal without a selection reward, resulting Cartel trust at most -2 | One Enforcer stop on the next castle leg, even with no goods |
| Complete, surrendered or insufficient debt | No new Enforcer. Protected Storage stays protected |
| Existing Enforcer versus Police | Debt first. No second stop. Resolve and resume the original castle |
| Failed Hexer, final trust at least -1 / -2 / -3 | Development probe only, 0 / 50 / 100 percent |
| Future simultaneous mandatory tickets | Enforcer first. Retain Hexer for a subsequent eligible journey, never chain before the same Round |
| Lower priorities | Police, available Quest, other traveler, Merchant. Recheck optional eligibility at the next legal window. No backlog |

The final Camp consumes no roadside slot. Both assignments use the single Chapter opportunity. Current settlements cannot create both tickets. Historical fixed encounters own their routes, and no historical save has a Hexer debt. A carried mandatory collision is a defensive test case. A future carry needs durable ownership and expiry rules before it can ship. A consumed Enforcer stop clears routing and the resolved road prevents another stop. Mandatory retry also suppresses roadside selection.

The pure experimental input is a committed failed dynamic curse assignment with zero retained progress and its frozen resulting Favor. The revenge address is independent of removal and presenter rolls. A ticket carries the settlement ID and curse. Recomputing with the same seed and Chapter cannot reroll it. Victory projects +1 from the frozen result once. No state writes, Item grant, battle registration or campaign obligations. Integration must consume the ticket by settlement and surviving timeline, persist its resolution with the battle receipt, and discard abandoned timeline effects on rewind.

## Matched exposure

2,000 surviving road schedules per policy, seeds road-ash-0 through road-ash-1999. Chapters 3 to 30 keep all five early presenters and add Cartel from 5. The primary series preserves the previous registry order and weights 50/32/15 with reserve redraw after a repeat. A separate check uses Chapter catalog order. Arrival uses conditional 60/75/100 percent windows. Both models share every addressed removal and retaliation draw. The first failure from zero cannot trigger. With an alternative presenter available the first possible and earliest observed trigger is Chapter 5. A constrained pool allowing consecutive gifts could permit Chapter 4.

At 50% removal by Chapter 20 the previous 78/2,000 becomes 147/2,000. By Chapter 30 it is 246/2,000. Winning every fight reduces repeat paths from 78 to 48 without changing first exposure. Always removing reaches 1,096/2,000 by Chapter 30, with 565 repeat paths without victory credit. Occasional rejection stays rare. Persistent rejection becomes discoverable, often quite late. Keep the approved values for focused combat review.

An illustrative Cartel policy with the same 50% loss rate gives 393 paths with debt and 546 collections versus 350 Hexer triggers without recovery. Refusal and surrender would change this comparison. Guarding against consecutive presenters redistributes common repeats toward rarer presenters. Losing an entire opportunity reduces exposure. A blocked early road can defer to the protected Treasury leg. These are opportunity estimates conditional on survival. No death, graduation, changing roster eligibility or actual human decisions are modeled.

## Approved future specification only

On the Guardian approach, preserve the destination, show !!, then "You don't seem very fond of my dice. Well, let me show you just how powerful they can be!" Reveal existing eyes and THE HEXER. No second settlement and no bonus Quest Item.

Keep Model E D1 Jealous I + Bonus II, D2 Brittle II + Bonus III, D3 Pandora's I + Diminished III + Basic II, D4 personalized to the removed curse, D5 Basic I. Preserve D1 and test duplicate mandatory Jealous before deciding D4. Hexer-only Greedy should take at most 5 gross Gold per battle from available human funds, refund on victory and preserve applicable loss on defeat. No ally theft or changes to human Greedy. The combined cap and refund, post-cap behavior, Escape Rope and rewind handling need verification. Universal NPC XMULT belongs to Phase 7F. None of this combat behavior is enabled.

## Local review and reproduction

Use http://127.0.0.1:5174/favor-review?id=caravan&mood=friendly for greetings, outcomes, relationship and alternate takes. Switch to id=hexer&scene=pending&after=bottom for the experimental probe. The probe compares the resulting tier and seeded draw only. The pure scheduler additionally requires the failed contract.

Open http://127.0.0.1:5174/camp-review?pockets&reset&results&leg=2&assignment=cartel&scene=fail&mood=wary and select Continue Free Play. Reset applies only to the isolated fixture. Reload without reset to inspect a saved decision. These are controlled Chapter 5 holdings using campaign rendering, commands and inventory. Sold and seized evidence is constructed for inspection. No synthetic transaction is uploaded.

- caravan with mood=friendly or unfriendly, scene=offer, full, partial or forged. Use sequenced playback for the anonymous approach.
- cartel with scene=full for delivery or Refuse delivery, partial, sold, seized, surrendered or fail. Wary starts one point below neutral. Complete the obligation and leave Camp to see the applicable interruption. Use /camp-review?routes&reset&journey=collision for the separate Police collision fixture.
- hunter with full or fail. collector with full, then select the matching Forged Die. pilgrim with full or fail. hexer with full or fail, adding mood=unfriendly for the repeated-rejection tone.
- /camp-review?pockets&reset&demo=ally for loaded Camp and Royal Decree. Use stop=trainer, dealer, before or full in place of demo for seeded service stops. Use assignment=caravan&leg=3&scene=wealth for Treasury and large balances.

Run from the checkout under docs/audits/memory-performance/monitor.py with a unique label per workload, one worker at a time. Use the standard Playwright setup with no other listener on 5174 or the same verified watch-free review server with external setup disabled. The classic Hexer spec requires the standard local guest setup.

1. Set FAVOR=1 for Vitest favorStudy.test.ts, then run python docs/playtesting/phase-7d3e3b/results.py.
2. Set VISIT_MEDIA=1 for Playwright phase7d3e3b.spec.ts. For the baseline only, run the Camp width test against 59f58cc with FAVOR_BEFORE=1. Copy the prior phase-7d3e2 pilgrim-decision screenshot as before-lesson.png. Keep capture.json with the monitored server start time for the revised captures.
3. Run python docs/playtesting/phase-7d3e3b/review.py. It checks source and media freshness, decodes each WebM using FFmpeg, renders each PDF page, compares bookmarks and checks all ZIP CRCs. The ignored folder artifacts/phase-7d3e3b holds Favor.pdf, Favor.zip, study.json and recordings/cartel-fail.webm, cartel-refuse.webm and pilgrim-full.webm.

## Verification record

- TypeScript, optimized client and server builds passed. Production JS contained no review route, probe or study seed. Existing Vite extension warnings and large chunk advisory remain. No change to rules registration, save schema, recorded contracts, live accounts or Daily issuance. Development 29, production and Daily 23.
- Focused Vitest batches passed 296 dialogue, curse and visitor checks, 260 Quest and battle checks, 101 historical, portable, rewind, replay and roadside checks, and 18 classic Hexer and matched study checks. The Cartel suite includes live Enforcer play after loss, sale, confiscation, partial delivery and Forged refusal. It rejects repeated commands and opens the original Guardian after acknowledgment. Separate surrender coverage includes protected Storage.
- Chrome passed 26 phase checks and four historical Hexer cases. Tested all twelve established sizes from 320 by 568 to 1920 by 1080, including short landscape, 120% root text, service counts, encounter details, visitor Skip, reload during partial review and pending betrayal. The local Worker passed all three focused cases for older devices, Daily ownership and cutoff, and lost-response reconciliation. Comprehensive suites remain deferred to Phase 7H. No physical phone or live account was used.
- Initial Instant playback lost a component-local continuation during unmount. Moving it above the panel fixed the reproduction. A modal assertion targeted the zero-size wrapper and now verifies the visible Royal Decree heading. Type errors in preview props and take indexing were corrected. An extra classic test launch on the external server lacked the guest flag and was stopped. All four passed on the normal harness.
- Peak monitored private memory 1,942 MiB, minimum available RAM 9,531 MiB, minimum remaining commit 44,529 MiB, peak system commit 45.64%, maximum 462 high TCP ports. Final capture server peaked at 358.48 MiB independently. No resource limit interruption. Server watch and HMR disabled, strict localhost port. Repository inventory found no duplicate binaries. No new binary assets.

## File ownership

Game copy and selection live in effectDescriptions, hexer and assignmentLines. App, CampBusiness, Cartel, QuestEncounter, HexerEncounterScreen, ShopScreen, FaceDetailsModal and styles own presentation. main gates FavorReview. Development modules cover retaliation, assignmentReview, camp/review and HexLab. Focused tests cover cursedEffects, cartel, favorReview, favorStudy, hexerPhase3 and both settlement specs. This folder holds the report and generators.
