import {sanitizeReliability, type Reliability} from '../src/reliability.ts';
import { decodePortableJson } from '../src/game/portableJson.ts';
import type { PortableRunSnapshot, RunSlot } from '../src/game/runRepository.ts';
import type { RunHistoryV2Event } from '../src/game/runHistoryV2.ts';
import { renderRunHistoryV2Event } from '../src/game/runHistoryV2Renderer.ts';

export const PLAYTEST_REACTIONS = [
  'amazing', 'positive', 'neutral', 'negative', 'confused', 'frustrated',
] as const;
export type PlaytestReaction = typeof PLAYTEST_REACTIONS[number];
export type RunStatus = 'active' | 'lost' | 'completed';
export type ArchivedRunMode = RunSlot;

export interface RunSummaryProjection {
  runId: string;
  testerName: string;
  testerImage: string | null;
  lastActivity: number;
  runMode: ArchivedRunMode;
  gameVersion: string;
  furthestRoundCleared: number;
  currentRound: number;
  currentScreen: string;
  status: RunStatus;
  noteCount: number;
  reactions: Record<PlaytestReaction, number>;
}

export interface PlaytestNoteRecord {
  diagnostics?: Reliability;
  id: string;
  runId: string;
  scope: 'mid_run' | 'overall';
  round: number | null;
  screen: string | null;
  latestActionId: number | null;
  body: string;
  reaction: PlaytestReaction | null;
  createdAt: number;
}

export interface RunExplorerEvent {
  seq: number;
  actionId: number;
  round: number;
  attempt: number;
  kind: string;
  text: string;
}

export interface RunDetailProjection {
  summary: RunSummaryProjection;
  notes: PlaytestNoteRecord[];
  events: RunExplorerEvent[];
}

export interface RunFilters {
  hasNotes?: boolean;
  reaction?: PlaytestReaction;
  gameVersion?: string;
  runMode?: ArchivedRunMode;
}

export interface SavePlaytestNoteInput {
  diagnostics?: Reliability;
  id: string;
  runId: string;
  scope: 'mid_run' | 'overall';
  round: number | null;
  screen: string | null;
  latestActionId: number | null;
  body: string;
  reaction: PlaytestReaction | null;
}

export interface RunArchiveStore {
  syncRun(userId: string, snapshot: PortableRunSnapshot, snapshotJson: string, updatedAt: number): Promise<void> | void;
  saveNote(userId: string, input: SavePlaytestNoteInput): Promise<PlaytestNoteRecord> | PlaytestNoteRecord;
  listRuns(filters: RunFilters): Promise<RunSummaryProjection[]> | RunSummaryProjection[];
  getRun(runId: string): Promise<RunDetailProjection | null> | RunDetailProjection | null;
}

export class RunOwnershipError extends Error {}
export class NoteIdempotencyError extends Error {}

export interface DerivedRunArchive {
  runMode: ArchivedRunMode;
  gameVersion: string;
  status: RunStatus;
  furthestRoundCleared: number;
  currentRound: number;
  currentScreen: string;
  latestActionId: number;
  latestEventSeq: number;
  events: RunHistoryV2Event[];
}

const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : {};

export function deriveRunArchive(snapshot: PortableRunSnapshot): DerivedRunArchive {
  const state = object(decodePortableJson(snapshot.session.state));
  const events = snapshot.chunks.flatMap(chunk => chunk.events.filter(value => {
    const kind = object(value).kind;
    return kind === 'run_started' || kind === 'run_finished' || kind === 'round_attempt_finished';
  }).map(value =>
    decodePortableJson(value) as RunHistoryV2Event)).sort((a, b) => a.seq - b.seq);
  const started = events.find(event => event.kind === 'run_started');
  const finished = [...events].reverse().find(event => event.kind === 'run_finished');
  const round = Number.isSafeInteger(state.round) && Number(state.round) > 0 ? Number(state.round) : 1;
  const phase = typeof state.phase === 'string' ? state.phase : 'unknown';
  const shop = object(state.shop);
  const screen = phase === 'shop' && typeof shop.stage === 'string' ? `shop:${shop.stage}` : phase;
  const status: RunStatus = finished?.kind === 'run_finished' ? finished.outcome
    : snapshot.slot === 'scenario' && phase === 'scenarioComplete' ? 'completed'
      : phase === 'lost' ? 'lost' : 'active';
  return {
    runMode: snapshot.slot,
    gameVersion: started?.kind === 'run_started' && started.gameVersion
      ? started.gameVersion : snapshot.ruleset,
    status,
    furthestRoundCleared: events.reduce((furthest, event) => event.kind === 'round_attempt_finished'
      && event.outcome === 'cleared' ? Math.max(furthest, event.round) : furthest, 0),
    currentRound: round,
    currentScreen: screen,
    latestActionId: snapshot.committedActionId,
    latestEventSeq: Math.max(0, snapshot.committedHistorySeq - 1),
    get events() {
      return snapshot.chunks.flatMap(chunk => chunk.events.map(value =>
        decodePortableJson(value) as RunHistoryV2Event)).sort((a, b) => a.seq - b.seq);
    },
  };
}

export function validateRunArchiveSnapshot(snapshot: PortableRunSnapshot): void {
  const state = object(decodePortableJson(snapshot.session.state));
  const stateMode = state.runMode;
  const scenario = state.scenario;
  const valid = snapshot.slot === 'normal'
    ? stateMode === 'normal' && scenario === null
    : snapshot.slot === 'daily'
      ? stateMode === 'normal' && scenario === null
      : snapshot.slot === 'scenario'
        ? stateMode === 'scenario' && !!scenario && typeof scenario === 'object' && !Array.isArray(scenario)
        : stateMode === 'tutorial' && scenario === null;
  if (!valid) throw new Error('Snapshot slot does not match its run mode.');
}

export function explorerEvents(snapshot: PortableRunSnapshot): RunExplorerEvent[] {
  return deriveRunArchive(snapshot).events.map(event => ({
    seq: event.seq, actionId: event.actionId, round: event.round, attempt: event.attempt,
    kind: event.kind, text: renderRunHistoryV2Event(event),
  }));
}

export function parseNoteInput(value: unknown): SavePlaytestNoteInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_request');
  const input = value as Record<string, unknown>;
  if (typeof input.id !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.id)
    || typeof input.runId !== 'string' || !input.runId
    || (input.scope !== 'mid_run' && input.scope !== 'overall')) throw new Error('invalid_request');
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (body.length > 500) throw new Error('note_too_long');
  const reaction = input.reaction === null || input.reaction === undefined ? null
    : PLAYTEST_REACTIONS.includes(input.reaction as PlaytestReaction) ? input.reaction as PlaytestReaction : undefined;
  if (reaction === undefined || (!body && reaction === null)) throw new Error('invalid_request');
  if (input.scope === 'overall') return { diagnostics:sanitizeReliability(input.diagnostics), id: input.id, runId: input.runId, scope: 'overall',
    round: null, screen: null, latestActionId: null, body, reaction };
  if (!Number.isSafeInteger(input.round) || Number(input.round) < 1
    || typeof input.screen !== 'string' || !input.screen.trim() || input.screen.length > 100
    || !Number.isSafeInteger(input.latestActionId) || Number(input.latestActionId) < 0)
    throw new Error('invalid_request');
  return { diagnostics:sanitizeReliability(input.diagnostics), id: input.id, runId: input.runId, scope: 'mid_run', round: Number(input.round),
    screen: input.screen.trim(), latestActionId: Number(input.latestActionId), body, reaction };
}

export const emptyReactionCounts = (): Record<PlaytestReaction, number> => ({
  amazing: 0, positive: 0, neutral: 0, negative: 0, confused: 0, frustrated: 0,
});

export function readDiagnostics(raw:string|null) {
  if (!raw) return;
  try {
    const parsed=JSON.parse(raw);
    const data=sanitizeReliability(parsed);
    if (data && Number.isSafeInteger(parsed.archived)) data.archived=parsed.archived;
    return data;
  } catch { return; }
}
