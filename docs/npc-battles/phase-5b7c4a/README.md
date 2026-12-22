# Phase 5B.7C.4A · Relationship ownership

[Current behavior](audit.md) · [Proposals requiring approval](proposals.md) · [Verification](verification.md)

The live balance remains in `QuestJournal.favor`. No new interaction is scheduled. A new run can still have no journal. Reading a missing owner balance yields zero without writing anything. A character without a relationship returns undefined. Internal classes in order from −3 through +3 are Adversarial, Hostile, Distrustful, Neutral, Appreciative, Friendly and Devoted. Clamping happens on every adjustment, so reversing direction works immediately at a boundary. Quest tiers remain a distinct three-band calculation.

## Integration contract

* `relationships.ts` maps identities to save keys. The Wanderer retains pilgrim. Enforcer disposition reads Cartel, with no independently writable Enforcer balance. Hexer has no balance or Growth. Inferno and Guardians are outside this registry. A catalog key reserves storage and does not authorize any consequences.
* Growth remains in `npcProgression.characters`. Wanderer begins at 1 with 3 quarters per transition, Police and Hunter at 1 with 4, Enforcer at 2 with 4. A signed step changes only the future rate, immediately bounded to 2–6 quarters. No recalculation of earned levels, encounter equipment or initiative.
* `eligibleVariant` evaluates the first matching rule per character against inclusive bounds and optional prior contact. No matching rule returns undefined. It neither schedules nor consumes an opportunity. Only the lab supplies example policies. To check first contact, query before creating the current encounter.
* Existing Quest handover and Merchant purchase resolution retain their own command validation, frozen terms and idempotency. They use the same balance arithmetic. Keep those transaction guards even if an authored consequence is added later. No relationship changes occur on dialogue, preview or re-render.
* For a future interaction, bind an engine-owned rule key and the next run-wide sequence to the pending decision **once**, within the authoritative action. Retain that identity across retries. At resolution call `resolveInteraction` with that identity, originating Chapter and trusted rules. Never allocate another sequence in response to a duplicate or accept deltas from a client. No such command was added. Invalid owners, duplicate targets, stale Chapters, sequence gaps and repeated ordinals fail before publication. Combine both attributes for one target in one entry. One receipt and the actor's fact commit with the entire set of changes. Affected third parties do not automatically witness the interaction. The old single-target adapter remains for trusted tools. A fresh lab button press deliberately models a new event.
* Counted authored events are independent contacts. For multi-stage Quests, use the contract projection instead of counting each stage as another meeting. A future integration should choose a single evidence source per event. Battle history counts settled attempts, including retries, independently of whether the story awards a consequence once per encounter.

## Persistence and compatibility

Revision 17 and the save envelope are unchanged. Existing keys and balances already cover all seven integers. Police is an additional optional key. Older single-target receipts remain valid. Missing progression initializes at the current Chapter with natural rates and retained balances. Missing optional memory implies no **additional** evidence. A legacy checkpoint cannot reconstruct unavailable pre-decision balances. No Favor inversion or invented outcomes.

Read-only summaries use contracts, battle receipts, Hexer events and the current shelf. Before replacement, an older Merchant visit folds once into a bounded counter. Retained Merchant ledger entries before the earliest known shelf fill historical gaps on inspection only. A truncated history can undercount older meetings. Neither ledger completeness nor summary queries affect live rules. Storage is bounded by contact count plus one last receipt and one opening copy. Inspection scans retained evidence on demand. No new action journal, history stream or random draw.

The existing run snapshot carries balances, rates, compact evidence and receipt through local, portable and account storage. Chapter advancement snapshots these alongside the opening ordinal. `openingWorld` returns a **detached relationship view** using only earlier Chapters for external evidence. A branch can reuse the discarded ordinal. It is unsuitable as a replacement for the entire run or Quest journal. Current Round rollback in `rollback.ts` restores board, Dice and random state while retaining run-level consequences. Phase 5B.8 still needs to restore the full Chapter, including opportunity flags, contracts, receipts, ledger timeline, RNG and pending choices together. Neither Bust nor presentation replay invokes a relationship rewind.

## Local review

Open [the inspector](http://localhost:4000/npc-progression?scenario=Natural). Each scenario uses isolated tab storage. Reset fixture restores its preset. Pin comparison before advancing or changing a contact. Resetting a contact restores natural development at this Chapter and clears that contact's balances and facts in the sandbox while keeping the sequence. Reset Cartel to change the Enforcer's inherited disposition.

| Scenario query | Review |
|---|---|
| Natural, Helped, Rejected, Help then reject, Betrayal | Unmet, bounds, reversals and explicit betrayal |
| Strong friend, Strong rival, Absent | Same fast Growth at opposite standings, or ten Chapters away |
| Independent, Fractional, Beyond 30, Restored | Growth alone, fractional boundary, high gear and JSON round trip |
| [Cartel support](http://localhost:4000/npc-progression?scenario=Cartel%20support), [Surrender](http://localhost:4000/npc-progression?scenario=Surrender) | Check Police stays neutral on undetected delivery. Compare with surrender |
| [Duplicate](http://localhost:4000/npc-progression?scenario=Duplicate) | Replay receipt, then inspect the three affected cards |
| [Checkpoint](http://localhost:4000/npc-progression?scenario=Checkpoint) | Restore Chapter start, then reject instead of betraying and compare the pinned branch |

All scenario consequences and variant labels are hypothetical. Ordinary gameplay has no new management screen, notification or dialogue.
