# Accuracy register

[Review index](README.md) · 28 CORRECT rows and two additional P1 risks. Multiple rows can refer to one rule. These are assessments of the published promise against source, not 30 proven gameplay bugs. The IDs point to the exact comparison in the category tables.

## Rule conflicts and misleading omissions

| IDs | Evidence and boundary | Editorial disposition |
|---|---|---|
| B08, B09, B10, B11 | Each promises a Chapter clear. The server takes the highest Chapter of **any** cleared attempt with a non-null boss. The Treasury uses a boss mechanic too. Rounds 3, 27, 87 and 177 independently qualified Chapters 1, 5, 15 and 30 in the local evidence check below. | Hold all four. Confirm conquest intent before changing either promise or award criteria. |
| B27 | Gift From the Hexer uses the same broad clear check with a Cursed Die at attempt start. “Boss round” is no longer the common name for a Treasury. | Inclusion is confirmed in the predicate. Desired scope is open. |
| V30 | Left Hand lists six ranks. src/game/hands.ts 48–74 includes Chance, unlocked Odds and Evens and virtual 7–9. | Lead with visible Hands. Explain virtual exceptions under Curtain Call and Jumping Bean. |
| H28, R25 | XL Straight’s acquisition text lists 1–6. straightValid accepts consecutive windows in HAND_RANKS through 9. | Use “any 6 consecutive ranks” on unlock and in Help. Do not generalize Odd or Even Straight. |
| D18 | Missing Link promises a needed value for a Straight. hands.ts 417 and 435–48 permit Mini, Small, Large and XL only. Odd, Even and Wide use actual ranks. | Name all four supported patterns. |
| D10, Z10 | Jackpot’s description requires the Goal and its status says winning Hand. effects.ts 2827–45 pays a qualifying scoring Die on taking a strict lead in battle. | Fix full text and status separately. Repeated contributions do not make multiple payouts. |
| I16, A12 | Hot Iron’s offer and armed status both require winning. The next committed Hand can pay 25 Temper on a strict lead change, even on a preparation Free Play. | Show battle-specific trigger on both surfaces. Tying or extending an existing lead fails. See src/game/battle.test.ts lead-change cases. |
| I18 | Growth Hormone promises every effect. effects.ts 1038–54 skips capped effects. An uncapped companion still makes the Die eligible. | Show exactly which levels will rise, including unchanged capped rows. |
| D12 | Flywheel’s “whole action is free” means no Manual Rerolls. A battle still consumes AP. | Show both costs on a covered selection. |
| V26, U08 | The glossary, tip and AP popover imply every Play or reroll costs AP. battle.ts resolves AP from the manual action. | Name manual Plays and one reroll action. Automatic rolls, Free Plays and retriggers are not extra actions. |
| V27 | End Zone says end your turn. teamBattle.ts continues to the ally before checking the team lead. | Use the already correct allied Battle Tips wording at BattlePreview.tsx 1643. |
| V28 | Last Stand’s personal deadline suggests losing before an ally can act. | Require a deficit strictly below the zone by team turn end. At a 100-point zone and 100-point deficit, 1 point is still needed. |
| V23 | Round requires reaching a Goal in all cases. Guardian battles finish by competitive outcomes. | Separate ordinary and Treasury clears from battles. A Reference Goal sets scale. |
| P12 | Refresh says every Hand. bosses.ts 338–44 excludes structurally impossible Hands and active encounter locks. effects.ts checks the entire eligible cycle. | Describe the possible set. Never promise the natural +2 Temper on Item refresh. |
| P18 | “Without scoring” fails for Curtain Call before a Manual Reroll or Jumping Bean on a qualifying result. | Describe input and cost. Explain triggers on the owning Die. |
| U02 | Help quotes the base Manual Reroll count as universal. Royal Vault starts with no ordinary allowance. Rewards can increase the base. | Use a qualified default or the live allowance. |
| A01 | ShopScreen.tsx 227 and 552 hard-code five for a low-Roster warning. Its own dock at 353 uses actual length. | Keep the below-five trigger. For 4 of 7 equipped, say 4 of 7. |
| V51 | Engulfment says the player can choose Flames. selectRequestedFlameSubset and createInfernoEvaluation in engulfment.ts freeze a request. | Name the proposed sacrifice and accept or decline. A Die may also be requested. |
| U07 | Help describes latest six clears. engulfment.ts 176–84 uses one qualifying clear per Round in the current Chapter when the cutoff exists. | Keep legacy fallback with historical rules only. “Canonical” is an implementation word. |
| G04 | The Blight’s suppression shorthand obscures surviving Curse mechanics. effects.ts 1155 and 1328 preserve cursed behavior such as Jealous. | Give an explicit exception. Avoid promising that every beneficial side of a Curse survives. |
| Q14 | “Copies do not count” can wrongly reassure a player with a clone. cartel.ts manifest and patrol.ts use permanent effects on active bodies. | Temporary Bootleg copies are excluded. Permanent components on clones count. |
| I05 | The Item correctly describes Interest but omits its independent Police exposure. patrol.ts uses an additional 25 percentage points, then disposition, clamp and suppression. | Add risk at use. Do not promise an exact 25% final chance. |
| Y11 | Scenario Browser promises every normal system. All six definitions pin revision 11. | Describe curated rules without promising the current campaign. |

## Focused evidence

The local test used synthetic portable history in the normal slot, without credentials or network requests. It called server/gameplayAchievementEvidence.ts and server/achievementEvaluator.ts directly. The ordinary control at Round 1 gave zero, the Round 6 Guardian control gave Chapter 1. The four Treasury results above demonstrate a predicate mismatch, not actual grants to any player. src/game/bosses.ts 157–64 assigns a Treasury mechanic, effects.ts 292–304, 548–49 and 3840–42 retain it, and server/accountApi.ts 513 and 625 consume this evidence. No recommendation here authorizes removing badges.

The same probe passed ranks 2–7 and rejected 1,2,3,4,5,5 for XL Straight. At Quicken I with End Zone 100, inputs 0, 1, 19 and 20 gave 0, 1, 9 and 10 respectively. Only 1 and 9 satisfied the Flurry score predicate. This checks numerical conditions, not availability after a previous award.

<details><summary>Reproduce the synthetic checks locally</summary>

Save this snippet under artifacts/phase-6e1/proof.ts. From the repository root use the Windows monitor with fresh labels for each run.

```powershell
python docs/audits/memory-performance/monitor.py e1CheckBuild node_modules/@esbuild/win32-x64/esbuild.exe artifacts/phase-6e1/proof.ts --bundle --platform=node --outfile=artifacts/phase-6e1/proof.cjs '--define:import.meta.env.DEV=false'
python docs/audits/memory-performance/monitor.py e1CheckRun node artifacts/phase-6e1/proof.cjs
```

```ts
import {gameplayAchievementEvidence} from '../../server/gameplayAchievementEvidence'
import {eligibleGameplayBadgeKeys, EMPTY_ACHIEVEMENT_PROGRESS} from '../../server/achievementEvaluator'
import {encodePortableJson} from '../../src/game/portableJson'
import {TREASURIES} from '../../src/game/treasuries'
import {createCollectibleDie} from '../../src/game/dice'
import {planQualification} from '../../src/game/hands'
import {applyQuickenPenalty, qualifiesForFlurry} from '../../src/game/battleUpgrades'
for(const round of [1,3,6,27,87,177]){
 const event={kind:'round_attempt_finished',timelineId:1,attempt:1,round,outcome:'cleared',
 boss:round===1?null:round===6?'pendulum':TREASURIES.bank.mechanic,
 ...(round%6===3?{treasury:'bank'}:{})}
 const state=encodePortableJson({historyV2:[event]})
 const {facts}=gameplayAchievementEvidence({slot:'normal',session:{state},chunks:[]} as any)
 console.log(round,facts.highestChapterCleared,eligibleGameplayBadgeKeys({...EMPTY_ACHIEVEMENT_PROGRESS,...facts}))
}
for(const ranks of [[2,3,4,5,6,7],[1,2,3,4,5,5]]){
 const dice=ranks.map((rank,i)=>({...createCollectibleDie(i,'pandora'),value:rank}))
 console.log(ranks,planQualification(dice,'xlStraight',dice.map(d=>d.id)).legal)
}
for(const score of [0n,1n,19n,20n]){
 const post=applyQuickenPenalty(score,1)
 console.log(score,post,qualifiesForFlurry(post,100n))
}
```
</details>

## Decisions before editing

1. **Q1** Should Chapter badges require conquest? Recommend yes. Preserve existing awards. If Treasury progress is intentional, advertise that milestone explicitly instead.
2. **Q2** Should Gift From the Hexer include Treasury clears? Recommend naming both qualifying encounters if retaining today's predicate. Confirm historical handling separately.
3. **Q3** Show the Tax Evasion risk contribution before use and adjusted total in inspection? Recommend yes without revealing Favor.
4. **Q4** Is “classic rules” appropriate for the six Scenarios? “Preset rules” avoids suggesting a separate supported game edition.
5. **Q5** Use Hearts for individual losses and maximums, and Right Hand everywhere? Recommend yes. Retain Lives as a general heading and old terms as search aliases.
6. **Q6** Keep irreversible Cargo risk on the collapsed card even in Storage? Recommend yes, explicitly conditional on playing it.
7. **Q7** Show a calculated Flurry range beside the percentage in battle? Recommend range in inspection, percent on the reward. No award is possible for a zone of 10 or less.
8. **Q8** Keep the Deal threshold in revealed details only? Recommend yes. Keep recognition and the offer threshold distinct.
