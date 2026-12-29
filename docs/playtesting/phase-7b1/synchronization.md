# Daily continuity · R6, P7-N050 and N051

## What can be proved

On 26 December 2026 the feedback anchors at 17:02:19.124 and 17:05:17.128 UTC both refer to action 24 at the Round 1 Shop. The available Daily cloud snapshot and archived journal end at 11, score 71/100. The gap is **13 action numbers**, not proof of 13 deleted commands. Neither the originating device's IndexedDB, browser binding, failed requests nor acknowledgments are available for that interval. These two reports are observations of one position. No live account access or replay of a fabricated continuation was used.

## Trace

1. App's feedback context samples session.ledger.committedActionId from the displayed application session. Feedback is its own HTTP path. The available archive captures available saved history, not an atomic cut of the reporting device. ensureArchived does not continually extend an already present archive. A feedback acknowledgment does not attest to a save upload.
2. useGame commit around 190–211 queues local runRepository.commit before notifying sync. Local chunks and snapshot are transactional in IndexedDB. A page may display an accepted action before durable completion. A hard close can cut across either side of that boundary.
3. src/cloud/useDailyRun.ts:41–107 binds the shared daily slot to account, challenge and attempt via roll-call.daily-run-binding.v1 in **localStorage**, a separate store. Missing, unreadable, denied and malformed bindings can all look absent. Writes may fail silently. Status reconciliation can remove the slot on mismatch or absent attempt **before comparing histories**. A completed attempt follows cloud authority. On a valid binding, reconcileSave compares slot, run, ruleset, format and common chunks. Equal-length state disagreement or fork requires conflict handling. Cloud ahead imports against expected local state. Local ahead queues upload.
4. Lines 112–203 reset the session generation and cancel obsolete requests on identity changes. Signing out alone is not proof of deletion. Pending intent, write identity and in-flight snapshot live in memory. The upload supplies expected run and server revision. Acknowledgment can be followed by another queued commit. Conflict triggers reconciliation. A network error can reuse the write on retry. Continuing, new local commits and online refresh provide further opportunities. Size rejection and cutoff are distinct from ordinary retry. A cutoff message about device storage does not extend eligibility.
5. Submission waits for sync and has its own idempotence. Background suspension freezes work. Closing can discard unsent in-memory intent. A bound, compatible local prefix can recover on next status check. A different account, a rollover, stale status or inaccessible binding changes that path. There is no evidence the two feedback requests forced a successful continuation, submission or archive refresh.

## Reproduced risk, not a historical attribution

daily.cjs mounts the actual React hook and reconciliation code in disposable Chrome pages with a synthetic common prefix, a memory repository and stub status/upload responses. Both start local 24 and server 11, same active attempt and owner in the scenario.

|Only difference|Observed calls|Ready local endpoint|
|---|---|---:|
|Matching binding|put24|24|
|Absent binding|remove → import|11|

This is a credible silent replacement path even if the connection works perfectly. The repository double records destructive calls. It does not test physical disk persistence or prove the historical browser was unbound. A failed upload followed by no further login, local-only continuation, a stale archive, different session or interrupted durable commit also fit the evidence. Repeating the old cloud export cannot distinguish them.

## Smallest safe response

Protect the local candidate before destructive reconciliation. If ownership cannot be established, quarantine it privately without rendering or uploading it to the new account. A matching run ID alone is insufficient. Within verified ownership, compare the prefix first, use conditional import and recheck generation immediately before mutation. Preserve unresolved branches and expired attempts without authorizing late ranking. Distinguish local-only, pending, server-confirmed, blocked and conflicting states. Do not force feedback to wait for networking.

Record bounded device-local status transitions with action sequence, last durable sequence, last acknowledged sequence/revision, binding result, retry category, online/visibility transition, archive endpoint and coarse timestamp. Never log tokens, identity, raw commands, feedback text or board contents. Include only consented status counters in future reports. Test missing/blocked storage, matching and mismatched owners, overlapping fetch and local commit, two devices, interrupted close before/after acknowledgment, conflict, oversize, completed and expired challenges. Require explicit disposition for both copies, no cross-account disclosure, no duplicate submission and no automatic resurrection. See implementation plan for sequencing.
