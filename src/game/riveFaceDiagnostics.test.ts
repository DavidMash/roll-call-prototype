import { beforeEach, describe, expect, it } from 'vitest';
import {
  appendRiveFaceDiagnostic, clearRiveFaceDiagnostics, recordRiveOpeningLanding,
  registerAcceptedOpeningCommand, RIVE_FACE_TRACE_LIMIT, riveFaceDiagnosticSnapshot,
} from '../riveFaceDiagnostics';

describe('Rive face diagnostics', () => {
  beforeEach(() => clearRiveFaceDiagnostics());

  it('keeps a bounded trace containing the newest face events', () => {
    for (let index = 0; index < RIVE_FACE_TRACE_LIMIT + 5; index++) {
      appendRiveFaceDiagnostic({ kind: 'face_event', dieId: 1, instanceId: 'vm-1',
        engineResolvedFace: ((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6 });
    }
    const trace = riveFaceDiagnosticSnapshot();
    expect(trace.entries).toHaveLength(RIVE_FACE_TRACE_LIMIT);
    expect(trace.dropped).toBe(5);
    expect(trace.entries[0].sequence).toBe(6);
  });

  it('records the accepted target still held when an opening flight lands', () => {
    let acceptedTarget = 6;
    registerAcceptedOpeningCommand({ dieId: 3, instanceId: 'vm-3', commandKey: 'round:1',
      engineResolvedFace: 6, targetAccepted: 6, initialRollPublished: true,
      readTarget: () => acceptedTarget });
    recordRiveOpeningLanding({ commandKey: 'round:1', dieId: 3, engineResolvedFace: 6 });
    expect(riveFaceDiagnosticSnapshot().entries.at(-1)).toMatchObject({
      kind: 'opening_landed', dieId: 3, instanceId: 'vm-3', engineResolvedFace: 6,
      targetAccepted: 6, riveTargetAtLanding: 6, committedFace: 6, mismatch: false,
    });

    acceptedTarget = 2;
    registerAcceptedOpeningCommand({ dieId: 3, instanceId: 'vm-3', commandKey: 'round:2',
      engineResolvedFace: 5, targetAccepted: 5, initialRollPublished: true,
      readTarget: () => acceptedTarget });
    recordRiveOpeningLanding({ commandKey: 'round:2', dieId: 3, engineResolvedFace: 5 });
    expect(riveFaceDiagnosticSnapshot().entries.at(-1)).toMatchObject({
      kind: 'opening_landed', riveTargetAtLanding: 2, committedFace: 2, mismatch: true,
    });
  });
});
