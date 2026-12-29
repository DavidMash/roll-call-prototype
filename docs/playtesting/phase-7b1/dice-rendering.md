# P7-N044 and N048 · the missing roll command

## Reproduction and isolation

R5 C14, Horatio. Restore A2334 into a disposable guest IndexedDB. Play Ones through the visible UI, then let the opponent act. The human's fifth physical Die is 132. Its settled artwork initially shows one. A2335 changes it to four. The A2337 decision has faces 4, 6, 3, 4, 4. At 3.3 seconds the accessible labels agree. The actual visible artwork reads 4, 6, 3, 4, **1**.

The intercepted local bundle forwards the existing binding_write diagnostic and records its arguments. It retains the VM only for a separate post-observation control. No game action, roll, scoring function or shipped asset was patched. Only a screenshot of the actual foreground button counts as the visual oracle. Offscreen boards also have layout boxes, so a global nth(4) locator can accidentally scroll to the opponent. The final probes target the last human tile and check the full screenshot.

|Condition on that checkpoint|Last target|rollId|Pixels|Interpretation|
|---|---:|---:|---:|---|
|Restored A2334|1|0|1|Initial reference|
|Standard, 17 s|4|1|4|Reroll beat delivered|
|Accelerated from menu, 10.5 s|4|1|4|Same command, shorter schedule|
|Instant, 3.3 s|4|0|1|No reroll beat|
|Instant with reduced motion|4|0|1|Motion preference does not repair it|
|Instant, freeze 550 ms then active|4|0|1|Resume alone does not repair it|
|Standard, Skip requested at 390 ms, wait 13 s|4|0|1|A second path drops the same command|
|Standard, open menu at 500 ms and select Instant|4|1|4|Beat reached this VM despite speed change. Timing matters.|
|Fresh A2337 mount|4|0|4|New instance seeds correctly|

Five 5×5 patches sample the four possible corner pips and center in the 57×56 crop. Sum absolute brightness differences over 125 pixels. The two manually inspected references differ by 38,815. Each observed crop had zero difference from one reference. Four of seven action paths matched the wrong one. This is a two-rank test for one physical skin at one resolution. It makes no claim to classify arbitrary Rive artwork. Separate positive control after measuring the faulty frame changed only the existing VM's rollId from 0 to 1. The original target then displayed four without a new engine command. This establishes sufficiency for that stale instance. It does not establish that playing a full spin is appropriate in Instant.

## Lifecycle

- DiceRow keys Die by physical ID inside each participant tree. RiveDiceProvider supplies the file. RiveDice seeds initialFace once for an instance, initializes initialRoll and rollId before binding, caches accepted properties and schedules surface size/render work. The ordinary opening path holds initialRoll false during setup, publishes target first and releases the throw only when ready. The latch protects the opening against intermediate React snapshots.
- In the measured Instant path VM 11 bound initialFace=1, targetFace=1, initialRoll=true and rollId=0. It wrote targetFace=4 on the same VM with no associated event type. No new initial seed or roll edge followed. Standard wrote targetFace=4 and rollId=1 in the same DICE_REROLL_STARTED beat. The same canvas remained capable of drawing. The new target alone does not retire the old face.
- The RiveDice layout effect around lines 817–855 increments only for a new non-opening DICE_REROLL_STARTED targeting that physical ID, with an accepted target and no interception. The ordinary useGame path projects these events. Campaign AlliedStage.accept and laboratory BattleLab.commit instead construct empty Instant frame lists. Skip clears the remaining frames. Keeping the React key and last VM is normally correct, but now the only edge that advances this settled face is gone. Waiting for another resize or resetting the score did not supply it.
- This differs from an uninitialized opening or Time Machine replacing a whole board. Review useOpeningThrowPlayback, applyOpeningRiveCommand, openingRetryTick, the instance seed and tests/roundOpeningThrow.spec.ts and timeTravelDice.spec.ts. Reuse their target-before-trigger discipline and generation checks. Do not reset initialFace on every React render or replay the entry throw. No observed stale timer, canvas occlusion or missing asset was required to reproduce.
- The same Instant problem occurred outside Guardians. A452 Police, play Full House. After the opponent, accessible human ranks were 6,2,5,4,6 and the visible faces were 5,1,1,1,5. A1814 allied Molder, Large Straight, reached a Knockout receipt. The receipt masks the board, so it cannot prove a settled allied face. A2261 ordinary Small Straight delivered target 5 and rollId 1 to Die 132 even under the stored Instant preference. Its five-pip artwork agrees. Skipping that winning play reached results. No surviving board to certify on that branch.

## Minimum future correction and failing test

Give the existing surface an explicit final-face obligation at the transition to a decision. Key it by encounter, attempt, participant, physical ID, instance and last committed action. Keep normal beats, Magic interception, Clockwork, automatic and scoring rerolls, flips, copied effects and opening ownership intact. Record which face was actually commanded by a successful edge. A target write alone cannot acknowledge it. If cancellation leaves a changed face without an edge, deliver the final target once and settle it before interaction. Assess a non-animated settle via the existing VM first. If the asset requires a spin, compare a local seeded replacement of only the stale surface behind a correct static face. Avoid a mass remount. Never let old opening retries or deferred frames overwrite a newer generation. Cancel callbacks at scope change. No extra randomness or new game events.

Run pixels.py --require-four after probe.cjs. It deliberately fails on the current four wrong results. Retain the check with nonprivate fixtures using the same rank transition. Extend with same-rank rolls, intercepted Magic, automatic repeats, Trial mutation, a still-live allied turn, inspect away/back during landing and rewind into a reused ID. Check barriers after Skip, speed change and hidden-tab restore. Compare actual crops with fresh instances of the same skin and rank. Verify animation still occurs once in Standard. The current CDP freeze is a proxy, not a physical background test.
