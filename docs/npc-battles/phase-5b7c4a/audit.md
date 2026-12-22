# Relationship audit · revision 17

## Registration and ownership

Read together [catalog](../../../src/game/characters.ts), [selection and settlement](../../../src/game/quests.ts), [dialogue](../../../src/game/encounterDialogue.ts), [resolution](../../../src/game/effects.ts) and [progression](../../../src/game/npcProgression.ts). Catalog Chapter minima do not register encounters. In normal mode Chapter 1 has no opening Quest. Eligibility requires a registered handler, minimum Chapter, any character predicate, no outstanding contract, available opportunity and no applicable exclusion. The presented-Chapter guard allows the introduction continuation. Opportunity is consumed even on a missed chance. From Chapters 2/5/10/15/21 chance is 40/55/70/80/90 percent. Current weights per eligible character are 50/32/15/3 for common through legendary. A future guarantee of meaningful contact requires a separate scheduling decision.

Contracts are keyed by seed, Chapter and issuer. The journal retains opportunities, exclusions, offers, accepted progress, declines, failures, handover decisions, settlement and reward stages. Inspecting dialogue adds no separate contact. An offer decline ends the contract without a balance change. Acceptance reserves terms without granting Favor. A failed objective can precede settlement. The summary records final failures on settlement and keeps refusal separate from inferred intent. A pending review is reversible. Settlement identity and stage prevent paying again during rewards. The normal allowance is one selection plus high risk plus favored. The three-band Quest helper uses ≤−2 and ≥2, independently of the new names.

## Live participants

| Contact and eligibility | Existing effects and evidence | Dialogue, ownership and compatibility |
|---|---|---|
| Caravan · common C2, r5 | 3/4/5/6 Cargo weights 50/30/15/5 normally, 0/20/45/35 favored, 100/0/0/0 distrusted. Space gates acceptance. Five or more is high risk. Breakage and missing Cargo matter. Complete +1, incomplete −1 with applicable partial payment, explicit refusal −3. | Journal caravan and delivery snapshots. Family baggage, returning travelers, distrust, favored invitation, Draconian papers, incomplete or Cursed Cargo. No combat. Refusing to return goods differs from declining at introduction. |
| Collector · uncommon C2 since r8, registered r7 | Difficulty uses every integer. Common/uncommon/rare/legendary weights from −3 to +3 are 80/20/0/0, 65/30/5/0, 50/35/15/0, 40/30/25/5, 25/35/30/10, 15/25/40/20, 5/15/45/35. Availability and holdings constrain selection. Common 3–5, uncommon 2–3, rare or legendary one. Completion +1, partial/missing 0. Refusing with none/partial/enough yields 0/−1/−2. Paid handover uses the existing quote. Rare or legendary and favored each add one selection. | Journal collector, request and reviewed physical specimens. Enthusiast, Militant Ones, pure/Forged/Cursed and partial responses. No combat. Keep hidden Dice assistance and the full seven rows independent of broad labels. |
| Hunter · common C2, r10 | Captures and held Pelts are different. At 0/1/2–3/4+ delivered Favor changes −1/0/+1/+2. Gold before Quest rounding is 25n up to two, then 50(n−1). At 0/1/2–3/4/5+ base selections are 0/0/1/2/3. Favored at acceptance adds one to positive allowances up to three. | Journal hunter, captures and delivered count. Short tracking, favored and exceptional Hunt reactions. An empty Hunt can technically complete its empty requirements. Use delivered count for success dialogue. Pelt sales do not establish betrayal. Rogue combat Growth and lab receipts are independent. |
| Hexer · mandatory rare C2, r11 | Requires legal Curse. Manifestation or affliction, no agreement, payment, Favor or Growth. | Bag, encounter count, target, legacy cooldown and stats. Count actual applications only. Chuckle, returning lines, Corrupted kingdom and Inferno references. No combat profile. Preserve immediate resolution. |
| Merchant · r14, independent R3–5 stop including C1 | Frozen arrival benefits. At +1 free refresh, at +2 initial discounted specialty, at +3 high rarity where eligible. First purchase +1 once. Sales, refreshes and departure alone give zero. | Journal merchant, shelf, purchase counters and merchant_visit ledger. New/returning, Clockwork, specialty, commercial reactions and browsing. No combat. Never infer prior purchases from capped Favor. |
| Inferno · Chapter end | Separate evaluation, evidence, Deals, gifts and investment. No ordinary contract, combat profile, Growth or Favor. | Chapter lifecycle and Inferno visit/history. Familiarity, prior decisions and occasional other-character observations. Keep evaluation independent. |

First meetings and returning greetings use existing evidence, including occasional later Chapter variants from C8 for Quest issuers. No new dialogue consumes the projections. The current checkpoint stores balances and Growth directly. Contracts, receipts and Hexer stats stay in their owning run collections. See [opening projection and legacy coverage](README.md).

## Catalog and development only

These entries have preview lines, no live Quest acceptance, settlement, rewards or relationship-based encounter probability. Reserved keys default to neutral without creating evidence. Only the four combat profiles have independent background development and can have development battle receipts.

| Contact | Status and catalog floor | Existing representation and potential conflict |
|---|---|---|
| Wanderer | Common C2, travel invitation, Beginner | pilgrim remains the storage key. Growth alone cannot count as help. |
| Police | Special, patrol challenge, Soldier | New optional police key. Initiative depends on circumstances. No detection or surrender logic. |
| Cartel | Mandatory rare C5 catalog, syndicate shipment | cartel reserved, no combat or Growth. Do not confuse mandatory metadata with a registered obligation. |
| Enforcer | Special, debt warning, Heavy Hitter | Independent Growth, no own Favor. Reads organizational disposition only for explicitly requested policy. |
| Gambler | Uncommon C3, invitation to gamble | gambler reserved. A lost bet is not evidence of misconduct. No combat profile. |
| Broker | Uncommon C4, investment pitch | broker reserved. No return or debt rules. No combat profile. |
| Hitman | Legendary C8, contract pitch | hitman reserved. No combat profile or target history. |

Named challenges in [bosses.ts](../../../src/game/bosses.ts), including Juggler, Neglected, Crawler, Magician, Mugger, Caller, Warden, Fly and Infected, are encounter rules and telemetry, without recurring relationship owners. Kingdom Guardians remain future work. No save migration infers personal history from a Trial, an NPC level, a catalog entry or an unlocked portrait.
