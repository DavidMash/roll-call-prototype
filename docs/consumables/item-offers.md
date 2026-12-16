# Phase 1 Item rewards

Gameplay revision 11 moves The Hexer into the Chapter character pool and retires Hexer Lure. This document describes the earlier phase. [Current encounter and compatibility rules](../chapter-hexer/README.md)


Each new Special Offer presents three distinct Item families from the eligible pool. Take grants a held copy with its own instance ID. Use is a separate player action. A full inventory offers replacement of a held copy. When every slot is active, the cards explain the restriction and the player can skip. Item Stockpile uses its original pool of 16 Items.

| Previous offer | Item | Rarity | Use during | Effect |
|---|---|---|---|---|
| Focus | Playbook | Rare | Round | Arm a permanent three-level gain for the next manual Hand. That play scores with the new level. Each explicitly armed copy resolves once. |
| Team Training | Whistle | Uncommon | Round or Shop | Raise the six lowest-level available Hands by one. The current Bench Warmer ranking supplies the preview and the recipients. |
| Bottled Fairy | Fairy in a Bottle | Uncommon | Round or Shop | Restore missing Lives up to the current maximum. A full-health player can hold the bottle. |
| Tax Evasion | Tax Evasion | Uncommon | Shop | Double Interest for two settled Rounds. Zero-Interest settlements count. The active slot and HUD show the remaining duration. |
| Silence | Silencer | Rare | Boss Round | Suppress a remaining Boss Effect for the current Round. |
| Time Travel | Time Machine | Legendary | Shop | Spend the copy and start Round 1 of the Shop’s current Chapter with the current build and resources. |

On the House, Care Package, Great Fairy, Bad Dream, and Fire Keeper have left the new pool. The two fairy rewards have one successor. Ordinary rerolls, Flywheel, and Emergency Pack keep their existing spending rules.

## Other Items in the Special Offer pool

The six conversions above join these sixteen existing Items. Firewood unlocks after completing Chapter 1, Inferno Lure after encountering the Inferno, and Hexer Lure after receiving a curse.

| Item | Rarity | Use during | Effect |
|---|---|---|---|
| Discount Card | Common | Shop | Halve Die purchase prices for this visit. |
| Emergency Pack | Common | Round | Add five Manual Rerolls for this Round. |
| Escape Rope | Common | Round | Retreat without losing a Life. |
| Firewood | Common | Round or Shop | Stoke one Ember by 30. |
| Rewinder | Common | Round | Refill limited-use Dice Effects for this Round. |
| Battery Pack | Uncommon | Round | Triple stored Charge up to Max Charge. |
| Hexer Lure | Uncommon | Round | Advance the Hexer encounter calculation by five Rounds. |
| Life Insurance | Uncommon | Round | On Bust, earn 10 Gold per Hand played this Round, up to 100. |
| Refreshment | Uncommon | Round | Restore all consumed Hand uses. |
| Andre's Hammer | Rare | Shop | Make the next Forge operation cost zero Temper. |
| Cherry Bomb | Rare | Round | Add Score equal to 40% of the Round Goal. |
| Hot Iron | Rare | Round | Earn 25 Temper if the next played Hand wins the Round. |
| Inferno Lure | Rare | Round | Multiply perceived power by 1.65 for this Round's Inferno evaluation. |
| Little Inferno | Rare | Round | Give a chosen Hand ×5 XMULT for the rest of this Round. |
| Clone Machine | Legendary | Shop | Duplicate a chosen Die. |
| Growth Hormone | Legendary | Shop | Raise every existing Effect on a chosen Die by one level. |

## Acquisition, use, and history

The addressed Special Offer stream draws Item rarity first, with weights of 50 Common, 32 Uncommon, 15 Rare, and 3 Legendary. Discovery, duplicate exclusion, and deterministic rarity fallback use the Item catalog. Accepted families are excluded for three experienced screens and unselected families for one. The generator relaxes unselected families first, then accepted families oldest first.

Life Insurance illustrates the existing Item lifecycle. Selecting the card commits acquisition into an empty or explicitly replaced slot. The inventory Use action arms the policy. Only an active policy pays on Bust. Historical Focus took a different path and changed the printed Hand’s level inside reward selection. New cards all follow the inventory path. The action journal records commands and Run History V2 distinguishes acquisition, activation, application, and resolution. Canceling a replacement preserves the frozen cards, reward history, and RNG.

Whistle uses a single pre-use ranking. Playbook resolves after qualification and before the Hand level and scoring modifiers are captured. Free Plays and additional Score occurrences leave armed copies alone. Permanent training survives attempt rollback. Tax Evasion applies only at the authoritative Round payout. Reloading a summary or retrying an unsettled attempt preserves the remaining duration.

## Boss and rewind behavior

Silencer releases Warden dice, Magician’s missing die, Neglected Hands, Marathon cooldowns, and ongoing Infected face penalties. Caller deadlines, Juggler rolls, Capital Return charges, Crawler roll restrictions, Pendulum requests, Quickdraw and Fly multipliers, and new Snake Eyes mutations stop affecting play. An unspent legacy Mugger ambush can be suppressed. A completed restriction or Tightrope’s settled opening setup cannot consume a Silencer. Previously awarded Score, spent Gold, changed Snake Eyes ranks, opening reroll allocations, the goal, and the Boss reward survive suppression.

Time Machine opens a new timeline and uses the normal destination opening roll. The Shop after Round 12 belongs to Chapter 2 and returns to global Round 7. The current inventory, Dice, Flames, Hand levels, Lives, wallet, claimed rewards, repetition memory, and Inferno evidence carry forward. Round-local scoring, rerolls, and Charge follow normal opening rules. A repeat clear can earn its ordinary payout. Settled reward selections stay settled.

## Compatibility

New runs use rules revision 3. Archived journals and pinned Daily challenges replay with their starting rules. A resumed ordinary run adopts Item-only generation on its first accepted command, which records the transition in the journal. An already-open legacy screen keeps its frozen choices, replacement, and original effects. Already-earned legacy effects and Shop entitlements run to completion using their saved rules. Legacy Tax Evasion retains its original counter. The new Item has an independent two-payout active state.

Local save version 41 reads version 40. Portable saves retain the original run-start revision and history. After adoption, their envelope requires a client that understands Item offers. The Daily verifier keeps the challenge’s original rules. Character-system POLICE interactions and future settled Quest rewards are deferred. Future Time Machine support must carry those settled Quest rewards forward.

## Screenshots

[Desktop offer cards and Whistle recipients](screenshots/item-offers/offers-desktop.png) · [320 px inventory replacement](screenshots/item-offers/replacement-320.png) · [390 px held bottle and armed Playbook](screenshots/item-offers/inventory-390.png)
