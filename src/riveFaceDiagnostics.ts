import type { Rank } from './game/types';

export const RIVE_FACE_TRACE_LIMIT = 256;

export type RiveFaceDiagnosticKind =
  | 'instance_seeded'
  | 'binding_write'
  | 'face_event'
  | 'opening_command'
  | 'opening_landed';

export interface RiveFaceDiagnosticEntry {
  sequence: number;
  at: number;
  kind: RiveFaceDiagnosticKind;
  dieId: number;
  instanceId: string;
  presentationId?: string;
  commandKey?: string;
  eventId?: number;
  eventType?: string;
  engineResolvedFace?: Rank;
  binding?: string;
  attemptedValue?: number | boolean;
  writeSucceeded?: boolean;
  acceptedValue?: number | boolean;
  failure?: string;
  initialFace?: Rank;
  targetAccepted?: Rank;
  initialRollPublished?: boolean;
  riveTargetAtLanding?: number;
  committedFace?: number;
  mismatch?: boolean;
}

export interface RiveFaceDiagnosticTrace {
  startedAt: number;
  limit: number;
  dropped: number;
  entries: RiveFaceDiagnosticEntry[];
}

interface AcceptedOpeningCommand {
  dieId: number;
  instanceId: string;
  presentationId?: string;
  commandKey: string;
  engineResolvedFace: Rank;
  targetAccepted: Rank;
  initialRollPublished: boolean;
  readTarget: () => number | undefined;
}

const now = () => typeof performance === 'undefined' ? Date.now() : performance.now();
const trace: RiveFaceDiagnosticTrace = {
  startedAt: now(),
  limit: RIVE_FACE_TRACE_LIMIT,
  dropped: 0,
  entries: [],
};
let nextSequence = 1;
let nextInstanceId = 1;
const instanceIds = new WeakMap<object, string>();
const acceptedOpeningCommands = new Map<string, AcceptedOpeningCommand>();

// Install the bounded buffer when the presentation module loads, before a
// Round can mount. It is intentionally diagnostic-only and never enters save
// data or authoritative history.
if (typeof window !== 'undefined') {
  (window as typeof window & { __rollCallRiveFaceTrace?: RiveFaceDiagnosticTrace })
    .__rollCallRiveFaceTrace = trace;
}

export function riveInstanceDiagnosticId(instance: object): string {
  const existing = instanceIds.get(instance);
  if (existing) return existing;
  const id = `rive-vm-${nextInstanceId++}`;
  instanceIds.set(instance, id);
  return id;
}

export function appendRiveFaceDiagnostic(input: Omit<RiveFaceDiagnosticEntry, 'sequence' | 'at'>): void {
  trace.entries.push({ sequence: nextSequence++, at: now(), ...input });
  while (trace.entries.length > trace.limit) {
    trace.entries.shift();
    trace.dropped++;
  }
}

export function riveFaceDiagnosticSnapshot(): RiveFaceDiagnosticTrace {
  return structuredClone(trace);
}

export function clearRiveFaceDiagnostics(): void {
  trace.entries.splice(0);
  trace.dropped = 0;
  trace.startedAt = now();
  nextSequence = 1;
  acceptedOpeningCommands.clear();
}

function openingRegistryKey(commandKey: string, dieId: number): string {
  return `${commandKey}:${dieId}`;
}

export function registerAcceptedOpeningCommand(command: AcceptedOpeningCommand): void {
  acceptedOpeningCommands.set(openingRegistryKey(command.commandKey, command.dieId), command);
}

/**
 * Records the face contract at the instant the CSS flight lands. The current
 * export does not expose its private displayed-face variable, so
 * `committedFace` is the targetFace value read back from the Luau input after
 * initialRoll was accepted, not a claim derived from canvas pixels.
 */
export function recordRiveOpeningLanding({ commandKey, dieId, engineResolvedFace }: {
  commandKey: string;
  dieId: number;
  engineResolvedFace: Rank;
}): void {
  const key = openingRegistryKey(commandKey, dieId);
  const command = acceptedOpeningCommands.get(key);
  if (!command) return;
  const riveTargetAtLanding = command.readTarget();
  const committedFace = command.initialRollPublished ? riveTargetAtLanding : undefined;
  appendRiveFaceDiagnostic({
    kind: 'opening_landed',
    dieId,
    instanceId: command.instanceId,
    presentationId: command.presentationId,
    commandKey,
    engineResolvedFace,
    targetAccepted: command.targetAccepted,
    initialRollPublished: command.initialRollPublished,
    riveTargetAtLanding,
    committedFace,
    mismatch: committedFace !== engineResolvedFace,
  });
  acceptedOpeningCommands.delete(key);
}
