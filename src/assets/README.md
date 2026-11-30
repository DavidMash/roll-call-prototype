`roll_call_dice.riv` is the shared Roll Call die animation exported for the Dice Animation Tester.

Inspected export metadata:

- Artboard: `Die`
- State machine: `State Machine 1`
- Runtime view model: `DieVM`

The export exposes the expected face, active-state, effect-level, current `UsesRemaining`,
amount, and trigger properties through `@rive-app/react-canvas` 4.41.0. The source model may
be labeled `ViewModel1` in the editor, but its exported runtime name is `DieVM`; the host must
use that exact name. The integration loads the file once and creates a separate view-model
instance for every visible die.
