# Special Delivery and debt

Current behavior from cartel.ts, patrol.ts, quests.ts, runBattle.ts, effects.ts and components/characters/Cartel.tsx. The manifest includes Roster and Storage. Matching is by permanent type and level rather than original serial. A surplus in one type cannot cover another. Review selected whole Dice, cancel, confirm delivery, report loss or keep. The current generic line is “Let's see what made it through.” The interface warns about trust and possible collection. Only confirmation of refusal proves the keep decision. Absence alone cannot prove intent.

| Evidence | Current result | Proposed response where missing |
|---|---|---|
|Offer declined|−1 Cartel, no shipment|No additional line|
|Full matching return|Double component value, +1 Favor, Growth and picks|Existing receipt|
|Keep confirmed with goods|0, −3, retain goods|“So you’re keeping our shipment.”|
|Sale with traceable issued goods missing|Missing levels at review, no automatic debt at sale|“You found another buyer.”|
|Selected partial or wrong mix|Single component value, −1, no picks|“This isn’t the whole shipment.”|
|Police defeat|Seize active Contraband. Recheck remainder at return.|“The patrol got to you first.”|
|Surrender|Active goods lost, Police +1, Cartel −3 for loss or contract, active contract immediately unsuccessful and settled at zero|“We heard you handed it over.” Only if a later meeting is separately approved.|
|Forge, clone, replacement or other loss|Actual surviving levels decide. No automatic offense solely from transformation.|“What’s left of it?”|
|No verifiable cause|Review loss, avoid accusation|“Nothing made it through?”|
|Mandatory debt already recorded|Preserve priority and collect even if inventory empty|Existing Enforcer introduction|

Current postRound path without reward picks checks updated Cartel Favor ≤ −2. Neutral partial reaches −1, prior −1 partial reaches −2, neutral refusal reaches −3. Surrender uses its own terminal branch. Do not infer a second settlement or new retaliation from that branch. Store a future obligation once by settlement ID and target Round. Capture explicit choice and depletion cause only from reliable operations against physical lineage, including replacement, Forging, confiscation and rewind. Use neutral language when attribution is mixed. No new penalties approved.

Police risk per active permanent component is 10 + 10 per level, plus 25 for Tax Evasion, minus five times Police Favor, clamp 0–100 on exposed unsuppressed runs. Storage protects against patrol, never debt repossession. Success on flight is 75% with −1 Police Favor. Failure gives Police initiative. Fighting and winning suppresses patrols and costs two Police Favor. Enforcer takes precedence. No retroactive detection on the issuing journey.
