# Scoring, payout and history

## Jackpot · measured rule and proposed alternative

effects.ts:2823–46 uses winning OR tookLead. participantScope.reachedRoundGoal excludes participants. ParticipantEncounter sets opposingScore to the sum of opponent scores less friendly support and adjusts for applicable tribute. Starting tied or behind and finishing that scoring Hand strictly ahead qualifies. resolveJackpot checks a Set of scoring IDs, active owned equipment and suppression, paying 3G per level per qualifying physical Die. This is not a repeated payout per retrigger. Crossing again can pay again. Hot Iron uses the **same Boolean** for its next-Hand 25 Temper. Changing that Boolean in place would unintentionally change a second Item. Fat Cat counts active equipment, not settlement receipts.

The Phase 7A direction favors the relevant winning Hand. My proposed competitive definition is the **last surviving positive scoring Hand by the winning team before the authoritative finish**. No search backward for a more profitable Jackpot. Capture eligible component levels, participant and physical IDs when scored, after suppression, alongside the package. Replace the candidate on a later qualifying team Hand. Confirm once on final victory. Do not require the last command itself to be PLAY. If a non-Hand change alone creates the decisive lead with no matching winning Hand, pay nothing. This last case and team ownership need approval.

|Finish|Proposed treatment|
|---|---|
|Immediate Knockout or opponent fails Last Stand|Retain the attack even if the losing side scores during failed recovery. Pay on the confirmed result.|
|Opponent exhausted, player continues|Later winning Hand may replace the candidate. Do not pay merely on exhaustion.|
|Player exhausted, wins on comparison|Use the retained winning Hand if still valid. Same for both exhausted. Existing tie breaker decides the winner. Explicitly decide whether a tied comparison merits Jackpot. I recommend requiring a positive winning margin.|
|Allied victory|Use the last team Hand. If the ally scored it, do not transfer the human's earlier Jackpot or pay NPC Gold to the player. Individual exhaustion alone has no payout.|
|Successful recovery or counterattack|Neither is settlement. A later reversal can displace the candidate. Only the eventual winning attack can pay.|
|Free Play, retrigger, wager|Use the last qualifying scored Hand including a genuine Free Play. Dedupe by physical Die within it. Invalidate removed wagers, rollback and canceled contributions. Do not count reversed score.|
|Escape, defeat, confirmed stalemate|No victory credit. No carry into retry, rewind or an unrelated encounter.|

### Economic check

journal.py scanned the seven journals. Battle payouts often arrive inside a later BATTLE chunk, so group by settlement and use the contained event's actionId for the actual play. R4 received 3G in battle. R5 received 162G across eight Die payments in six battles, part of its 951G Jackpot total. R5 A412 contains two 18G payments for Die 32 at nested actions 399 and 405. A800 contains two legitimate 27G payments for **different** Dice 49 and 50 on one action. A one-payment-per-battle cap would collapse those distinct investments.

As a composition-only estimate, take each victorious encounter's last stored friendly scoring Hand and count human Jackpot components there, holding every subsequent choice fixed. R4 falls 3 → 0. R5 rises 162 → 225. The latter loses 18 at A412 but adds 27 each at A993, A1303 and A1643. Combined 165 → 225, a 60G increase. This proxy does not revalidate suppression, ties, wager survival, affordability or branch changes. It establishes that eliminating repeated lead awards **can increase** payouts. Delaying spendable Gold changes Furnace, other spending and possibly end-wallet Interest. Test separately under a future revision. Do not silently issue a compensating debit after the player has spent the money.

## Firewood · additional confirmed duplicate

R5 A1337, instance 8 High Roller, sequences 3140–41. Resolver commits the object and stats once. The Firewood branch directly emits flame_changed/stoked, then emits FLAME_INVESTED which translates via the most recent flameStokes entry into another stoked. At cap the same error occurs for bonfire_created via BONFIRE_CREATED. No second item consumption, wallet credit or scoring multiplier was observed.

|Local revision 23 probe|Stats entries|History stokes|History Bonfires|Actual Temper|
|---|---:|---:|---:|---:|
|5 → 35|1|2|0|0|
|80 → 100|1|2|2|10|

The seven-archive identical-change scan excluding activations found only the A1337 pair. Other ordinary Stoke and Fire Keeper paths inspected use translated events. Repeated activation or identical-looking scores are not safe deduplication keys. runHistoryV2Summary.ts:910–11 sums records, runHistoryV2Export prints the total. R5 raw investment sum 1,530 versus 1,500 realized (1,470 paid plus 30 Firewood). A capped use can similarly inflate historical Bonfire counts. server/gameplayAchievementEvidence derives simultaneous Bonfires from actual slots and snapshots. Inferno contribution evidence comes from realized score packages. No duplicate achievement, Temper, Inferno power or second economic benefit established. Any external analytics counting raw events would inherit the distortion.

**Smallest correction.** Retain the presentation events. For a future rules revision omit only the two redundant direct history emissions after verifying translator metadata at partial and capped investments. Keep revision 23 exact. Daily verifier compares generated events and compact state, cloud prefix comparison checks actual chunks. Removing an old event shifts subsequent sequence numbers. If fixing only Run History now, collapse only a proven adjacent same-action Firewood duplicate in the read projection, including verified instance and before/after, and leave original records available. No database rewrite. Test old exports, rollback, repeated legitimate investments, new and old Daily verification.

## Presentation order · P7-N018

Resolve one authoritative action including any spending and rollback. Project PIPS, MULT, XMULT, Charge and contributions → transfer score → show the successful bar → present completion-only breaks, Jackpot and reward flights → release the receipt. Mid-Hand Golden, provisional Treasury and required decisions keep their timing. Preserve Pelt decisions and AP cues. Distinguish a temporary lead from victory. Instant and Skip settle the display and release the same barrier once. Keep authoritative actions gated while a shown balance is intentionally behind. Reload presents the committed result without resubmission.
