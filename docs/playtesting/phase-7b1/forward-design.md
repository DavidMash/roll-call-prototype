# Future direction recorded for review

The following brief preserves the approved flow and the explicitly provisional tuning ideas. No part of it is active through this investigation.

## Opening experience

- Chapter 1 does not receive a conventional Chapter introduction.
- Begin with a short ROLL CALL INFERNO title sequence.
- Preserve genuine randomized gameplay and the possibility of failure.
- Avoid scripted outcomes and guaranteed victories.
- Chapter 2 is the first explicit Chapter reveal.
- Chapter 1 remains free of Quests and Merchant encounters.

## Four Camp entities

THE TRAINER:
- Introduced after Round 1.
- Unlocks Hand Training.
- Emerges from an existing book at Camp.
- Explanation: “You can now train your Hands at Camp.”

THE DEALER:
- Introduced after Round 3.
- Unlocks the Dice Shop.
- Emerges from an existing Dice-related Camp element.
- Explanation: “You can now purchase new Dice at Camp.”

THE INFERNO:
- Introduced during the opening Camp of Chapter 2.
- Emerges from the existing campfire.
- Its name is revealed immediately.
- Explanation: “You can now stoke your Flames at Camp.”
- Follow with “Select your first Flame.”
- Remains silent until the established recognition requirements are met.
- Select the first Flame and transition directly into ordinary Camp Flame investment.
- Eliminate the redundant separate post-acquisition investment screen.

THE SMITH:
- Introduced after Round 9, the Chapter 2 Treasury.
- Unlocks the Forge.
- Emerges from an existing anvil and hammer.
- Explanation: “You can now Forge Dice at Camp.”

All four entities:

- Use uppercase names and distinctive eyes.
- Emerge from Camp objects that have been present since the beginning.
- Use short, skippable introductions that remain unobtrusive across repeated runs.
- Do not deliver routine dialogue.
- Only THE INFERNO eventually speaks.
- Preserve the minimalist neon line-art aesthetic.
- Keep Camp artwork extremely simple.
- Do not show locked or premature service tabs.
- When Training is the only available service, avoid unnecessary tab navigation.

## Chapter structure

Chapter 1:
- Training after Round 1.
- Dealer after Round 3.
- No Quests.
- No Merchant.
- No Forge.
- No Inferno powers.
- End with the first Guardian conquest.

Chapter 2:
- First explicit Chapter and Kingdom introduction.
- Opening Camp.
- Inferno discovery and first Flame.
- Smith after the Treasury.
- No introductory Quest.
- No Merchant.

Chapter 3 onward:
- Chapter and Kingdom introduction.
- Opening Camp.
- Inferno interaction and evaluation where applicable.
- Chapter-opening Quest encounter upon departure from Camp.
- Merchant eligibility.
- Ordinary Rounds and Treasury.
- Quest resolution after Round 5, before the final Camp.
- Final Camp.
- Guardian encounter.
- Kingdom conquest celebration.

Move the existing post-conquest Camp to the beginning of the next Chapter.

Do not introduce additional routine Camp visits.

Evaluate implications for:

- Quest-specific exceptions.
- Guardian-dependent objectives.
- Wanderer assistance.
- Item rewards.
- Enforcer confrontations.
- Camp generation.
- Existing Merchant scheduling.
- Resource eligibility.
- Time Machine checkpoints.
- Inferno evaluation evidence.
- Daily replay.
- Existing saves.

## Map departure and Quest interruption

Starting with Chapter 2, the opening Camp should establish the departure point for the first Round.

Preserve the existing six Round destinations and deterministic 9 × 9 route grid.

The opening Camp should appear just outside the playable route near the lower-left corner where practical.

A dashed travel line progresses from Camp toward Round 1.

When an opening Quest encounter is eligible:

1. The line begins moving.
2. The line stops before reaching Round 1.
3. A glowing question mark appears and pulses.
4. The encounter presentation begins.
5. The player accepts or refuses the Quest.
6. The map returns.
7. The question mark disappears.
8. Travel resumes toward Round 1.

The question mark is not visible before the interruption.

The opening Camp is the only Camp represented on the map.

Preserve the existing hidden route behavior and retro DOS-inspired neon aesthetic.

Design the eventual mechanism to support reusable travel interruptions without implementing additional encounter types prematurely.

## Kingdom conquest

Every Kingdom conquest should feel like a meaningful achievement.

- Preserve defeated King eye reactions.
- Preserve competitive outcome feedback.
- Consolidate redundant victory and Round Results presentation.
- Create a distinct Kingdom conquest celebration.
- Emphasize the Kingdom name and its colors.
- Include relevant rewards and battle details.
- Require an explicit Continue action.
- Avoid revealing Chapter 2 prematurely during the first conquest.
- End each Chapter with its conquest celebration.

## Treasury direction

- Do not impose new Chapter-based Treasury restrictions at this stage.
- All seven existing Treasuries require a dedicated design review.
- Investigate how each Treasury remains meaningful before the Forge becomes available.
- The Royal Reserve is a useful example of an understandable Treasury decision.
- Treasury redesign remains a separate discussion.

## Difficulty direction

Roll Call should remain theoretically endless.

Achievements provide personal long-term objectives.

The difficulty curve should eventually catch up with even extraordinary builds.

We are considering:

- Gentler early progression.
- Increasing Chapter growth factors.
- Strong acceleration in later Chapters.
- Extremely high pressure around Chapter 20.
- Engulfments as the principal means of sustaining extraordinary late-game growth.
- Periods of overwhelming power immediately following Engulfments, followed by renewed pressure.
- Improved Guardian scaling independent of actual player equipment.

Preserve the player's ability to construct extraordinary builds.

Do not introduce player-relative rubber-banding.

The mathematical investigation and exact balance decisions remain future work.

## Implications for a later implementation

- Model the old post-conquest Camp and the new opening Camp as one visit. Choose the next Chapter before generating its stock. Keep offers, rerolls, unlocks, discounts, wallet and inventory stable through reload. Test Trainer alone after R1, Dealer after R3, silent first Flame and immediate Camp investment in C2, Smith after R9. Check first affordable purchases and sources of Temper before Forge availability. Review the brief's Royal Reserve name against the current Royal Vault before changing copy.
- Do not roll and discard a Merchant or opening presenter for C1–2. Decide which previous-presenter guard carries into C3. Version scheduling and RNG changes. Avoid consuming gameplay RNG for eyes, campfire or interrupted travel. C2 has departure travel without a Quest. C3+ persists departure, encounter pending, decision accepted and travel remainder separately. Never add a seventh destination. Resume past the question mark on reload after choice, with a static reduced-motion alternative.
- After local R5, settle eligible Caravan and Collector deliveries before final Camp with explicit exceptional surrender review. Resolve Hunter Pelts, reward choices, capacity and replacements before generating offers that depend on them. Decide whether granted Items and Gold are immediately usable at final Camp. A shorter collection window changes risk. Do not silently count the Guardian as already completed.
- Keep teaching assistance and conquest-dependent promises pending until the actual battle result. Preserve their retry and Life consequences. Do not erase a qualifying voluntary ally when clearing an unrelated Quest. Resolve outstanding Police or mandatory Enforcer debt in explicit order before advancing the route. Define whether their costs precede final shopping. Do not bypass a mandatory decision with Continue.
- Freeze the previous Chapter's realized Inferno evidence before evaluating it at the next visit. Do not count mere ownership, abandoned timelines or newly invested Gold as historical use. Decide whether the Time Machine anchor is before stock generation and first-Flame choice. Replaying the same checkpoint must never duplicate a grant or reroll the shop by reopening.
- Commit conquest once. Display outcome, King reaction and reward evidence in one skippable animation with explicit Continue into the next Chapter. Do not preannounce Chapter 2. Preserve exact old command semantics and issued Dailies. Require versioned replay fixtures before moving Camp, reward or eligibility boundaries. Difficulty, Treasury rework and checkpoint policy require separate review.
