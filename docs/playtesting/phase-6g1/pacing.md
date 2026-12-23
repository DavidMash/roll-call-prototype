# Turn announcements

Duel and allied boards derive recurrence from an earlier accepted turn for this participant in the encounter journal. Same-turn commands, inspection and restoration create no new announcement. Stand, counterattack and Adrenaline take priority. Recurring ordinary calls use 600/750 ms after the first human/NPC 1250/1500 ms. NPC includes allies. Accelerated uses 40%, Instant zero. No change to Skip, reduced motion, AP, planning or score flights. The 150 ms rise finishes well before the repeated NPC banner fades at 77%. Ordinary expressions already use the current mood. Stand expression changes retain their original beat.

Both recorded histories contain eleven human and eleven opposing turns, all ordinary. Each saves 14.0 s of the original 30.25 s budget (46.3%). New Standard 16.25 s, Accelerated 6.5 s. After the decisive Full House, Horatio has 15 turns left and Magnus 17. Remaining Standard banner budgets fall from 20.75 to 10.2 and 23.5 to 11.55 s respectively. A two-turn duel stays at 2.75 s. The first human/ally/enemy trio stays at 4.25 s, subsequent trios take 2.1 s. A pair of counterattacks still takes 4 s. Additional AP adds no banners.

The optional pacing.spec.ts reads the local archive and drives the existing human handler as soon as available, checking all 22 actions including autonomous choices. Previous mode disables recurring timing in the served test module only. See verification for wall times.

## Measured Chrome playback

Seconds from first battle stage to finish entry (last stage change). Human handler scheduled after 20 ms when legal. Excludes travel, arrival, player thinking and result dismissal. Frames include reroll and resource events in the action queue. After-lead intervals start with the banner following the decisive Play, or next action in Instant. Browser rendering, NPC scheduling and persistence can overlap, so elapsed time differs from timer sums. One run per cell.

King | Mode | Total | Frames queued | Banner | After final lead
---|---|---:|---:|---:|---:
Horatio | [Previous](../../../artifacts/phase-6g1/timed/pacing-85-Previous-playback/video.webm) |99.09|65.03|30.81|67.97
Horatio | [Standard](../../../artifacts/phase-6g1/timed/pacing-85-Standard-playback/video.webm) |90.33|65.04|16.74|60.41
Horatio | Accelerated |40.53|28.56|6.98|26.78
Horatio | Instant |2.00|0|0|0.91
Magnus | [Previous](../../../artifacts/phase-6g1/timed/pacing-239-Previous-playback/video.webm) |114.39|80.31|30.71|77.88
Magnus | [Standard](../../../artifacts/phase-6g1/timed/pacing-239-Standard-playback/video.webm) |106.30|80.16|16.72|69.99
Magnus | Accelerated |48.00|35.61|6.92|31.24
Magnus | Instant |2.22|0|0|1.25

All eight won with the same respective 22 actions. The repeated text is only the actor and turn. The NPC band has about 450 ms fully opaque at Standard and 180 ms at Accelerated. Recognition of a familiar name is plausible. Confirm on physical phones before shortening further.
