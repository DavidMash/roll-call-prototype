# Portable run snapshots

`RunRepository.exportSnapshot(slot)` exports the last committed session and all
of that run's committed ledger chunks in one JSON-safe envelope. IndexedDB reads
both stores in one transaction, so an export requested during a commit observes
either side of that commit, never a session/chunk mixture.

The envelope is transport format `1` and carries the current gameplay ruleset,
slot, run ID, committed action/history IDs, one identifiable session, and
individually identifiable chunks. Bigints use an explicit tagged decimal value;
plain `JSON.stringify` and `JSON.parse` therefore preserve their type and value.
The envelope is the import and export format. Cloud sync uses its chunk
identities to transfer only the suffix following an acknowledged common prefix.
Cloud revisions and conflict handling are described in `account-cloud-saves.md`.

Import with `RunRepository.importSnapshot(snapshot, { replaceExisting })`.
Replacement permission is mandatory and explicit. The repository validates the
format, ruleset, identities, counters, complete chunk ordinals, complete event
sequence, JSON codec, and loadability before opening a destination write. The
IndexedDB session replacement, removal of the replaced run's chunks, and all new
chunk writes share one transaction. A rejected import leaves the current slot
unchanged, and chunks from another run cannot be added to the bundle.

## Open resume behavior

Speed Demon's `DecisionTimer` is UI runtime state and is not in the committed
run snapshot. A refresh or device switch creates a new timer for the current
decision, so the next Play's time-derived multiplier can differ from the source
browser. Once a Play is committed, its `decisionMs` and resulting gameplay are
part of the action/ledger and remain portable. Defining cross-device timer
semantics is follow-up gameplay work, not transport work.
