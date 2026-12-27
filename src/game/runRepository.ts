import { checkBattleSave } from './battlePersistence';
import { createDebugTrace } from './debugTrace';
import { attachLedger, compactRuntimeLedger, compactRuntimeStats, createRunLedger, freezeHistory, ledgerForState, sessionForState } from './ledger';
import { normalizeGameState } from './engine';
import { createStats } from './telemetry';
import type { GameState, RunLedgerChunk, RunSession } from './types';
import { type RunHistoryV2Coverage, type RunHistoryV2Event } from './runHistoryV2';
import { decodePortableJson, encodePortableJson, type PortableJsonValue } from './portableJson';
import { CURRENT_RULESET, ITEM_OFFERS_RULESET, snapshotRuleset, supportedRuleset, type SnapshotRuleset } from './rulesRevision';

export type RunSlot = 'normal' | 'tutorial' | 'scenario' | 'daily';
export type PersistenceStatus =
  | { kind: 'loading' }
  | { kind: 'loadFailed' }
  | { kind: 'saved' }
  | { kind: 'unsaved'; message: string; partialHistory: boolean };

export interface StoredRunSession {
  session: RunSession;
  scenario?: unknown;
}

export interface RunRepository {
  bindDaily?(owner: string | null, legacyOwner: string | null, seed: string, ruleset: SnapshotRuleset,
    current: () => boolean, completed?: PortableRunSnapshot | null, expired?: boolean): Promise<boolean>;
  load(slot: RunSlot): Promise<StoredRunSession | null>;
  commit(slot: RunSlot, session: RunSession, chunks: RunLedgerChunk[], scenario?: unknown): Promise<void>;
  exportSnapshot(slot: RunSlot, options?: { reuseHistory: boolean }): Promise<PortableRunSnapshot | null>;
  importSnapshot(snapshot: unknown, options: ImportRunSnapshotOptions): Promise<void>;
  remove(slot: RunSlot): Promise<void>;
  recentHistory(runId: string, limit?: number): Promise<RunHistoryV2Event[]>;
  readLedger(runId: string): Promise<{ actions: RunSession['ledger']['actions']; events: RunHistoryV2Event[] }>;
}

export const RUN_DATABASE_NAME = 'roll-call-runs';
export const RUN_DATABASE_VERSION = 1;
export const SESSION_FORMAT_VERSION = 3;
export const RUN_SNAPSHOT_FORMAT_VERSION = 1 as const;
export const RUN_SNAPSHOT_RULESET = CURRENT_RULESET;
const SESSION_STORE = 'sessions';
const LEDGER_STORE = 'ledgerChunks';
const RUN_INDEX = 'runId';

interface SessionRecord {
  dailyOwner?: string;
  historyGeneration?: string;
  slot: RunSlot;
  formatVersion: typeof SESSION_FORMAT_VERSION;
  runId: string;
  state: GameState;
  coverage: RunHistoryV2Coverage;
  committedActionId: number;
  committedHistorySeq: number;
  scenario?: unknown;
}

type StoredChunk = RunLedgerChunk & { key: [string, number] };

export interface PortableRunSnapshot {
  formatVersion: typeof RUN_SNAPSHOT_FORMAT_VERSION;
  ruleset: SnapshotRuleset;
  slot: RunSlot;
  runId: string;
  committedActionId: number;
  committedHistorySeq: number;
  session: {
    id: { slot: RunSlot; runId: string };
    formatVersion: typeof SESSION_FORMAT_VERSION;
    state: PortableJsonValue;
    coverage: PortableJsonValue;
    committedActionId: number;
    committedHistorySeq: number;
    scenario?: PortableJsonValue;
  };
  chunks: Array<{
    id: { runId: string; ordinal: number };
    runId: string;
    ordinal: number;
    actionId: number | null;
    action: PortableJsonValue | null;
    events: PortableJsonValue[];
  }>;
}

export interface ImportRunSnapshotOptions {
  /** Existing data in the snapshot's slot is never replaced unless this is true. */
  replaceExisting: boolean;
  /** Compare-and-swap guard for cloud reconciliation, checked inside the destination transaction. */
  expectedLocal?: PortableRunSnapshot | null;
}

export class LocalSaveChanged extends Error {
  constructor() { super('The device save changed while comparing progress.'); }
}

const exportGenerations = new WeakMap<PortableRunSnapshot, string | undefined>();

const requestValue = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
});

const transactionDone = (transaction: IDBTransaction) => new Promise<void>((resolve, reject) => {
  transaction.oncomplete = () => resolve();
  transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction was aborted.'));
  transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed.'));
});

async function cleanupOrphanedChunks(database: IDBDatabase): Promise<void> {
  // Keep the live-session read and ledger scan in one transaction. Besides
  // avoiding an extra transaction, this prevents a cleanup from observing an
  // old session list and then deleting chunks committed by a newer session.
  const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readwrite');
  const done = transactionDone(transaction);
  const sessions = await requestValue(transaction.objectStore(SESSION_STORE).getAll()) as SessionRecord[];
  const liveRunIds = new Set(sessions.map(record => record.runId));
  const store = transaction.objectStore(LEDGER_STORE);
  const request = store.openCursor();
  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor) return;
    const chunk = cursor.value as StoredChunk;
    if (!liveRunIds.has(chunk.runId)) cursor.delete();
    cursor.continue();
  };
  await done;
}

let maintenanceDatabase: IDBDatabase | null = null;
let maintenanceRequested = false;
let maintenanceScheduled = false;
let maintenanceRunning = false;

function scheduleOrphanCleanup(database: IDBDatabase): void {
  maintenanceDatabase = database;
  maintenanceRequested = true;
  if (maintenanceScheduled || maintenanceRunning) return;
  maintenanceScheduled = true;
  const start = () => {
    maintenanceScheduled = false;
    if (maintenanceRunning || !maintenanceRequested || !maintenanceDatabase) return;
    const target = maintenanceDatabase;
    maintenanceRequested = false;
    maintenanceRunning = true;
    void cleanupOrphanedChunks(target).catch(() => {
      // Orphan cleanup is maintenance. The active run was committed before it
      // was scheduled, so a maintenance failure must not block gameplay or
      // change save status.
    }).finally(() => {
      maintenanceRunning = false;
      if (maintenanceRequested && maintenanceDatabase) scheduleOrphanCleanup(maintenanceDatabase);
    });
  };
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window)
    window.requestIdleCallback(start, { timeout: 5_000 });
  else setTimeout(start, 1_000);
}

export function compactCore(state: GameState): GameState {
  const compact = structuredClone(state) as GameState;
  compactRuntimeStats(compact);
  const empty = createStats(state.seed);
  compact.stats.busts = empty.busts;
  compact.stats.mapTransitions = empty.mapTransitions;
  compact.stats.lifeRestores = empty.lifeRestores;
  compact.stats.trainingPurchases = empty.trainingPurchases;
  compact.stats.flameAcquisitions = empty.flameAcquisitions;
  compact.stats.flameStokes = empty.flameStokes;
  compact.stats.handScores = empty.handScores;
  compact.stats.jumpingBeanFreePlays = empty.jumpingBeanFreePlays;
  compact.stats.loss = null;
  const trace = createDebugTrace('bounded');
  trace.critical = structuredClone(state.debugTrace.critical);
  compact.debugTrace = trace;
  return compact;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isSafeCounter = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

function snapshotError(message: string): Error {
  return new Error(`Invalid run snapshot: ${message}`);
}

function requireSlot(value: unknown): asserts value is RunSlot {
  if (value !== 'normal' && value !== 'tutorial' && value !== 'scenario' && value !== 'daily')
    throw snapshotError('slot is not recognized.');
}

function snapshotFromRecords(record: SessionRecord, chunks: StoredChunk[]): PortableRunSnapshot {
  const sorted = [...chunks].sort((a, b) => a.ordinal - b.ordinal);
  return {
    formatVersion: RUN_SNAPSHOT_FORMAT_VERSION,
    ruleset: record.state.adoptedItemOffers ? ITEM_OFFERS_RULESET : snapshotRuleset(record.state.rulesRevision),
    slot: record.slot,
    runId: record.runId,
    committedActionId: record.committedActionId,
    committedHistorySeq: record.committedHistorySeq,
    session: {
      id: { slot: record.slot, runId: record.runId },
      formatVersion: record.formatVersion,
      state: encodePortableJson(record.state),
      coverage: encodePortableJson(record.coverage),
      committedActionId: record.committedActionId,
      committedHistorySeq: record.committedHistorySeq,
      ...(record.scenario === undefined ? {} : { scenario: encodePortableJson(record.scenario) }),
    },
    chunks: sorted.map(chunk => ({
      id: { runId: chunk.runId, ordinal: chunk.ordinal },
      runId: chunk.runId,
      ordinal: chunk.ordinal,
      actionId: chunk.actionId,
      action: chunk.action === null ? null : encodePortableJson(chunk.action),
      events: chunk.events.map(event => encodePortableJson(event)),
    })),
  };
}

function recordsFromSnapshot(value: unknown, base?: PortableRunSnapshot): { record: SessionRecord; chunks: StoredChunk[] } {
  if (!isRecord(value)) throw snapshotError('root must be an object.');
  if (value.formatVersion !== RUN_SNAPSHOT_FORMAT_VERSION)
    throw snapshotError('transport format is incompatible.');
  if (!supportedRuleset(value.ruleset)) throw snapshotError('ruleset is incompatible.');
  requireSlot(value.slot);
  if (typeof value.runId !== 'string' || !value.runId) throw snapshotError('run ID is missing.');
  if (!isSafeCounter(value.committedActionId) || !isSafeCounter(value.committedHistorySeq))
    throw snapshotError('committed IDs are invalid.');
  if (!isRecord(value.session)) throw snapshotError('session is missing.');
  const session = value.session;
  if (!isRecord(session.id) || session.id.slot !== value.slot || session.id.runId !== value.runId)
    throw snapshotError('session identity does not match the envelope.');
  if (session.formatVersion !== SESSION_FORMAT_VERSION)
    throw snapshotError('session format is incompatible.');
  if (session.committedActionId !== value.committedActionId
    || session.committedHistorySeq !== value.committedHistorySeq)
    throw snapshotError('session committed IDs do not match the envelope.');

  let decodedState: unknown;
  let decodedCoverage: unknown;
  let decodedScenario: unknown;
  try {
    decodedState = decodePortableJson(session.state);
    decodedCoverage = decodePortableJson(session.coverage);
    if (Object.prototype.hasOwnProperty.call(session, 'scenario'))
      decodedScenario = decodePortableJson(session.scenario);
  } catch (error) {
    throw snapshotError(error instanceof Error ? error.message : String(error));
  }
  if (!isRecord(decodedState)) throw snapshotError('session state is invalid.');
  const startingRuleset = snapshotRuleset(decodedState.rulesRevision);
  if (decodedState.adoptedItemOffers && value.slot === 'daily') throw snapshotError('Daily rules are fixed.');
  if ((decodedState.adoptedItemOffers ? ITEM_OFFERS_RULESET : startingRuleset) !== value.ruleset)
    throw snapshotError('session rules revision does not match the envelope.');
  if (typeof decodedState.seed !== 'string' || !decodedState.seed)
    throw snapshotError('session seed is missing.');
  if (decodedState.nextActionId !== value.committedActionId
    || decodedState.nextHistorySeq !== value.committedHistorySeq)
    throw snapshotError('state counters do not match the committed IDs.');
  if (!isRecord(decodedCoverage) || typeof decodedCoverage.complete !== 'boolean'
    || !isSafeCounter(decodedCoverage.firstRound) || decodedCoverage.firstRound < 1
    || !isSafeCounter(decodedCoverage.firstActionId) || !isSafeCounter(decodedCoverage.firstSeq))
    throw snapshotError('ledger coverage is invalid.');
  const stateCoverage = decodedState.historyV2Coverage;
  if (!isRecord(stateCoverage)
    || stateCoverage.complete !== decodedCoverage.complete
    || stateCoverage.firstRound !== decodedCoverage.firstRound
    || stateCoverage.firstActionId !== decodedCoverage.firstActionId
    || stateCoverage.firstSeq !== decodedCoverage.firstSeq)
    throw snapshotError('state and session ledger coverage differ.');

  if (!Array.isArray(value.chunks)) throw snapshotError('ledger chunks are missing.');
  // A server-reconstructed prefix has already passed validation. Require the
  // exact stored chunk objects before using its committed sequence boundary.
  const reuseBase = !decodedState.battleJournal && base && base.runId === value.runId && base.slot === value.slot
    && base.ruleset === value.ruleset && base.formatVersion === value.formatVersion
    && base.chunks.every((chunk, index) => chunk === (value.chunks as unknown[])[index]);
  const firstOrdinal = reuseBase ? base.chunks.length : 0;
  const firstSeq = reuseBase ? base.committedHistorySeq : 0;
  const chunks: StoredChunk[] = value.chunks.slice(firstOrdinal).map((item, index) => {
    if (!isRecord(item) || !isRecord(item.id)) throw snapshotError(`chunk ${index} is malformed.`);
    if (item.runId !== value.runId || item.id.runId !== value.runId)
      throw snapshotError(`chunk ${index} belongs to a different run.`);
    if (!isSafeCounter(item.ordinal) || item.id.ordinal !== item.ordinal)
      throw snapshotError(`chunk ${index} identity is invalid.`);
    if (item.actionId !== null && !isSafeCounter(item.actionId))
      throw snapshotError(`chunk ${index} action ID is invalid.`);
    if (!Array.isArray(item.events)) throw snapshotError(`chunk ${index} events are invalid.`);
    let action: unknown = null;
    let events: unknown[];
    try {
      action = item.action === null ? null : decodePortableJson(item.action);
      events = item.events.map(decodePortableJson);
    } catch (error) {
      throw snapshotError(error instanceof Error ? error.message : String(error));
    }
    if (action !== null && !isRecord(action)) throw snapshotError(`chunk ${index} action is invalid.`);
    if (!events.every(isRecord)) throw snapshotError(`chunk ${index} contains an invalid event.`);
    return {
      key: [value.runId as string, item.ordinal] as [string, number], runId: value.runId as string, ordinal: item.ordinal,
      actionId: item.actionId, action: action as RunLedgerChunk['action'],
      events: events as unknown as RunHistoryV2Event[],
    };
  }).sort((a, b) => a.ordinal - b.ordinal);

  if (firstOrdinal + chunks.length !== value.committedActionId + 1)
    throw snapshotError('ledger chunk set is incomplete.');
  const eventSeqs: number[] = [];
  for (let index = 0; index < chunks.length; index++) {
    const chunk = chunks[index];
    const ordinal = index + firstOrdinal;
    if (chunk.ordinal !== ordinal) throw snapshotError('ledger chunk ordinals are incomplete or duplicated.');
    if (ordinal === 0) {
      if (chunk.actionId !== null || chunk.action !== null)
        throw snapshotError('initial ledger chunk is invalid.');
    } else if (chunk.actionId !== ordinal || chunk.action === null) {
      throw snapshotError(`ledger chunk ${ordinal} does not match its action.`);
    }
    for (const event of chunk.events) {
      if (event.kind === 'run_started' && snapshotRuleset(event.rulesRevision) !== startingRuleset)
        throw snapshotError('run start rules revision does not match the envelope.');
      if (!isSafeCounter(event.seq) || !isSafeCounter(event.actionId))
        throw snapshotError(`ledger chunk ${ordinal} contains invalid event IDs.`);
      eventSeqs.push(event.seq);
    }
  }
  eventSeqs.sort((a, b) => a - b);
  if (firstSeq + eventSeqs.length !== value.committedHistorySeq
    || eventSeqs.some((seq, index) => seq !== index + firstSeq))
    throw snapshotError('ledger event sequence is incomplete or duplicated.');

  const ledger = createRunLedger(decodedState.seed, value.runId);
  ledger.coverage = decodedCoverage as unknown as RunHistoryV2Coverage;
  ledger.actions = chunks.flatMap(chunk => chunk.action ? [structuredClone(chunk.action)] : []);
  ledger.events = chunks.flatMap(chunk => structuredClone(chunk.events)).sort((a, b) => a.seq - b.seq);
  ledger.committedActionId = value.committedActionId;
  ledger.committedHistorySeq = value.committedHistorySeq;
  const validationState = structuredClone(decodedState) as unknown as GameState;
  attachLedger(validationState, ledger);
  try {
    checkBattleSave(validationState);
    normalizeGameState(validationState);
  } catch (error) {
    throw snapshotError(`session state cannot be loaded: ${error instanceof Error ? error.message : String(error)}`);
  }

  return {
    record: {
      slot: value.slot, formatVersion: SESSION_FORMAT_VERSION, runId: value.runId,
      state: decodedState as unknown as GameState,
      coverage: decodedCoverage as unknown as RunHistoryV2Coverage,
      committedActionId: value.committedActionId,
      committedHistorySeq: value.committedHistorySeq,
      ...(Object.prototype.hasOwnProperty.call(session, 'scenario') ? { scenario: decodedScenario } : {}),
    },
    chunks,
  };
}

/** Validates an untrusted transport payload without reading or writing a repository. */
export function validatePortableRunSnapshot(value: unknown, trustedBase?: PortableRunSnapshot): PortableRunSnapshot {
  recordsFromSnapshot(value, trustedBase);
  return value as PortableRunSnapshot;
}

function storedSessionFromRecords(record: SessionRecord, chunks: RunLedgerChunk[]): StoredRunSession {
  const ledger = createRunLedger(record.state.seed, record.runId);
  ledger.coverage = { ...record.coverage };
  ledger.actions = chunks.flatMap(chunk => chunk.action ? [structuredClone(chunk.action)] : []);
  ledger.events = chunks.flatMap(chunk => structuredClone(chunk.events)).sort((a, b) => a.seq - b.seq);
  ledger.committedActionId = record.committedActionId;
  ledger.committedHistorySeq = record.committedHistorySeq;
  const raw = structuredClone(record.state);
  attachLedger(raw, ledger);
  const state = normalizeGameState(raw);
  checkBattleSave(state);
  const normalizedLedger = ledgerForState(state);
  normalizedLedger.committedActionId = record.committedActionId;
  normalizedLedger.committedHistorySeq = record.committedHistorySeq;
  compactRuntimeLedger(state);
  return { session: sessionForState(state),
    ...(record.scenario === undefined ? {} : { scenario: structuredClone(record.scenario) }) };
}

export class IndexedDbRunRepository implements RunRepository {
  private loadedDailyGeneration?: string;
  private dailyOwner: string | null | undefined;

  // Move the complete record and its chunks together. Protected keys are never
  // read by load/export or orphan cleanup as an active slot.
  async bindDaily(owner: string | null, legacyOwner: string | null, seed: string, ruleset: SnapshotRuleset,
    current: () => boolean, completed?: PortableRunSnapshot | null, expired = false) {
    const db = await this.open();
    const tx = db.transaction([SESSION_STORE, LEDGER_STORE], 'readwrite');
    const done = transactionDone(tx);
    const sessions = tx.objectStore(SESSION_STORE);
    const ledger = tx.objectStore(LEDGER_STORE);
    let protectedLocal = false;
    try {
      const record = await requestValue(sessions.get('daily')) as SessionRecord | undefined;
      if (!current()) throw new LocalSaveChanged();
      if (record) {
        const previous = record.dailyOwner ?? legacyOwner;
        const matches = owner && previous === owner && record.state.seed === seed
          && snapshotRuleset(record.state.rulesRevision) === ruleset;
        if (!matches || completed !== undefined) {
          const range = IDBKeyRange.bound([record.runId, 0], [record.runId, Number.MAX_SAFE_INTEGER]);
          const chunks = await requestValue(ledger.getAll(range)) as StoredChunk[];
          if (!current()) throw new LocalSaveChanged();
          if (!matches || !completed || JSON.stringify(snapshotFromRecords(record, chunks)) !== JSON.stringify(completed)) {
            // A different account's status says nothing about the parked attempt.
            // A stray localStorage binding cannot vouch for a different owner.
            const recoverable = record.dailyOwner && record.dailyOwner !== owner;
            sessions.add({ slot: recoverable ? ['bound-daily', previous] : ['protected-daily', crypto.randomUUID()], record, chunks });
            sessions.delete('daily');
            ledger.delete(range);
            protectedLocal = true;
          } else sessions.put({ ...record, dailyOwner: owner });
        } else if (!record.dailyOwner) sessions.put({ ...record, dailyOwner: owner });
      }
      if (owner && !expired && (!record || protectedLocal) && completed === undefined) {
        const saved = await requestValue(sessions.get(['bound-daily', owner]));
        if (!current()) throw new LocalSaveChanged();
        if (saved?.record.dailyOwner === owner && saved.record.state.seed === seed && snapshotRuleset(saved.record.state.rulesRevision) === ruleset) {
          sessions.add({ ...saved.record, dailyOwner: owner });
          for (const chunk of saved.chunks) ledger.add(chunk);
          sessions.delete(['bound-daily', owner]);
        }
      }
      await done;
      if (!current()) throw new LocalSaveChanged();
      this.dailyOwner = owner;
      this.exports.delete('daily');
      return protectedLocal;
    } catch (error) {
      try { tx.abort(); } catch { /* transaction already closed */ }
      await done.catch(() => undefined);
      throw error;
    }
  }

  private checkDaily(slot: RunSlot, record?: SessionRecord) {
    if (slot === 'daily' && record && this.dailyOwner !== undefined && record.dailyOwner !== this.dailyOwner)
      throw new LocalSaveChanged();
  }

  constructor(private readonly databaseName = RUN_DATABASE_NAME) {}
  private database: Promise<IDBDatabase> | null = null;
  private readonly exports = new Map<RunSlot, { generation: string; chunks: PortableRunSnapshot['chunks'] }>();

  private open(): Promise<IDBDatabase> {
    if (this.database) return this.database;
    this.database = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB is unavailable.')); return; }
      const request = indexedDB.open(this.databaseName, RUN_DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(SESSION_STORE))
          database.createObjectStore(SESSION_STORE, { keyPath: 'slot' });
        if (!database.objectStoreNames.contains(LEDGER_STORE)) {
          const chunks = database.createObjectStore(LEDGER_STORE, { keyPath: 'key' });
          chunks.createIndex(RUN_INDEX, 'runId', { unique: false });
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        resolve(database);
        scheduleOrphanCleanup(database);
      };
      request.onerror = () => reject(request.error ?? new Error('Unable to open IndexedDB.'));
    });
    return this.database;
  }

  private async chunks(runId: string): Promise<RunLedgerChunk[]> {
    const database = await this.open();
    const transaction = database.transaction(LEDGER_STORE, 'readonly');
    const done = transactionDone(transaction);
    const request = transaction.objectStore(LEDGER_STORE).index(RUN_INDEX).getAll(IDBKeyRange.only(runId));
    const stored = await requestValue(request) as StoredChunk[];
    await done;
    return stored.sort((a, b) => a.ordinal - b.ordinal).map(({ key: _key, ...chunk }) => chunk);
  }

  async load(slot: RunSlot): Promise<StoredRunSession | null> {
    const database = await this.open();
    // A concurrent replacement must not splice a new ledger onto an older core.
    const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readonly');
    const done = transactionDone(transaction);
    const record = await requestValue(transaction.objectStore(SESSION_STORE).get(slot)) as SessionRecord | undefined;
    if (!record || record.formatVersion !== SESSION_FORMAT_VERSION) { await done; return null; }
    const stored = await requestValue(transaction.objectStore(LEDGER_STORE).index(RUN_INDEX)
      .getAll(IDBKeyRange.only(record.runId))) as StoredChunk[];
    await done;
    this.checkDaily(slot, record);
    if (slot === 'daily') this.loadedDailyGeneration = record.historyGeneration;
    const chunks = stored.sort((a,b) => a.ordinal - b.ordinal).map(({key: _key, ...chunk}) => chunk);
    return storedSessionFromRecords(record, chunks);
  }

  async commit(slot: RunSlot, session: RunSession, chunks: RunLedgerChunk[], scenario?: unknown): Promise<void> {
    const database = await this.open();
    const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readwrite');
    const chunkStore = transaction.objectStore(LEDGER_STORE);
    const sessionStore = transaction.objectStore(SESSION_STORE);
    const previousRequest = sessionStore.get(slot);
    const ledger = session.ledger;
    for (const chunk of chunks) chunkStore.put({ ...structuredClone(chunk), key: [chunk.runId, chunk.ordinal] } satisfies StoredChunk);
    const record: SessionRecord = {
      slot, formatVersion: SESSION_FORMAT_VERSION, runId: ledger.runId,
      state: compactCore(session.state), coverage: { ...ledger.coverage },
      committedActionId: session.state.nextActionId,
      committedHistorySeq: session.state.nextHistorySeq,
      ...(scenario === undefined ? {} : { scenario: structuredClone(scenario) }),
    };
    previousRequest.onsuccess = () => {
      const previous = previousRequest.result as SessionRecord | undefined;
      if (slot === 'daily' && this.dailyOwner !== undefined) {
        if (!this.dailyOwner || (previous && previous.dailyOwner !== this.dailyOwner)
          || (!previous && chunks[0]?.ordinal !== 0)
          || (previous && previous.historyGeneration !== this.loadedDailyGeneration)
          || (previous && previous.runId !== record.runId)
          || (previous && chunks.length && chunks[0].ordinal !== previous.committedActionId + 1)) {
          transaction.abort();
          return;
        }
        record.dailyOwner = this.dailyOwner;
      }
      if (record.state.battleJournal && chunks[0]?.ordinal !== 0 &&
          (previous?.runId !== record.runId || previous.committedActionId !== chunks[0]?.ordinal - 1)) {
        transaction.abort();
        return;
      }
      const appending = previous?.runId === record.runId && previous.committedActionId <= record.committedActionId
        && chunks.every(chunk => chunk.ordinal > previous.committedActionId);
      record.historyGeneration = appending && previous.historyGeneration ? previous.historyGeneration : globalThis.crypto?.randomUUID?.();
      sessionStore.put(record);
    };
    await transactionDone(transaction);
    if (slot === 'daily') this.loadedDailyGeneration = record.historyGeneration;
    ledger.committedActionId = record.committedActionId;
    ledger.committedHistorySeq = record.committedHistorySeq;
    const previous = previousRequest.result as SessionRecord | undefined;
    if (previous && previous.runId !== record.runId) scheduleOrphanCleanup(database);
  }

  async exportSnapshot(slot: RunSlot, options?: { reuseHistory: boolean }): Promise<PortableRunSnapshot | null> {
    const database = await this.open();
    // One transaction is the consistency boundary. If a write is queued or in
    // flight, IndexedDB serializes this read wholly before or after that commit.
    const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readonly');
    const done = transactionDone(transaction);
    const record = await requestValue(transaction.objectStore(SESSION_STORE).get(slot)) as SessionRecord | undefined;
    if (!record || record.formatVersion !== SESSION_FORMAT_VERSION) {
      await done;
      return null;
    }
    this.checkDaily(slot, record);
    const cached = options?.reuseHistory ? this.exports.get(slot) : undefined;
    const prefix = cached && cached.generation === record.historyGeneration ? cached.chunks : [];
    const chunks = await requestValue(transaction.objectStore(LEDGER_STORE).getAll(
      IDBKeyRange.bound([record.runId, prefix.length], [record.runId, Number.MAX_SAFE_INTEGER]))) as StoredChunk[];
    await done;
    const snapshot = snapshotFromRecords(record, chunks);
    if (options?.reuseHistory && record.historyGeneration) {
      // Sync consumers share immutable chunks. Ordinary portable exports remain independent.
      for (const chunk of snapshot.chunks) freezeHistory(chunk);
      snapshot.chunks = prefix.concat(snapshot.chunks);
      this.exports.set(slot, { generation: record.historyGeneration, chunks: snapshot.chunks.slice() });
    }
    exportGenerations.set(snapshot, record.historyGeneration);
    return snapshot;
  }

  async importSnapshot(snapshot: unknown, options: ImportRunSnapshotOptions): Promise<void> {
    if (!options || typeof options.replaceExisting !== 'boolean')
      throw snapshotError('replaceExisting must be specified.');
    // Decode, check compatibility, and construct a loadable ledger before the
    // destination transaction exists. Any rejection therefore leaves it alone.
    const { record, chunks } = recordsFromSnapshot(snapshot);
    const database = await this.open();
    const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readwrite');
    const done = transactionDone(transaction);
    const sessionStore = transaction.objectStore(SESSION_STORE);
    const chunkStore = transaction.objectStore(LEDGER_STORE);
    let explicitError: Error | null = null;
    const existingRequest = sessionStore.get(record.slot);
    existingRequest.onsuccess = () => {
      const existing = existingRequest.result as SessionRecord | undefined;
      if (record.slot === 'daily' && this.dailyOwner !== undefined) {
        if (!this.dailyOwner || (existing && existing.dailyOwner !== this.dailyOwner)) {
          explicitError = new LocalSaveChanged(); transaction.abort(); return;
        }
        record.dailyOwner = this.dailyOwner;
      }
      if (options.expectedLocal !== undefined) {
        const expected = options.expectedLocal;
        const matches = expected ? existing && existing.runId === expected.runId
          && existing.historyGeneration === exportGenerations.get(expected)
          && JSON.stringify(snapshotFromRecords(existing, []).session) === JSON.stringify(expected.session)
          : !existing;
        if (!matches) { explicitError = new LocalSaveChanged(); transaction.abort(); return; }
      }
      if (existing && !options.replaceExisting) {
        explicitError = new Error(`Run slot "${record.slot}" already contains a save; replacement was not authorized.`);
        transaction.abort();
        return;
      }
      if (existing) chunkStore.delete(IDBKeyRange.bound(
        [existing.runId, 0], [existing.runId, Number.MAX_SAFE_INTEGER]));
      for (const chunk of chunks) chunkStore.put(structuredClone(chunk));
      sessionStore.put({ ...record, historyGeneration: globalThis.crypto?.randomUUID?.() });
    };
    try {
      await done;
    } catch (error) {
      if (explicitError) throw explicitError;
      throw error;
    }
  }

  async remove(slot: RunSlot): Promise<void> {
    this.exports.delete(slot);
    const database = await this.open();
    const read = database.transaction(SESSION_STORE, 'readonly');
    const readDone = transactionDone(read);
    const record = await requestValue(read.objectStore(SESSION_STORE).get(slot)) as SessionRecord | undefined;
    await readDone;
    const transaction = database.transaction([SESSION_STORE, LEDGER_STORE], 'readwrite');
    transaction.objectStore(SESSION_STORE).delete(slot);
    if (record) {
      const index = transaction.objectStore(LEDGER_STORE).index(RUN_INDEX);
      const request = index.openKeyCursor(IDBKeyRange.only(record.runId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        transaction.objectStore(LEDGER_STORE).delete(cursor.primaryKey);
        cursor.continue();
      };
    }
    await transactionDone(transaction);
    scheduleOrphanCleanup(database);
  }

  async recentHistory(runId: string, limit = 200): Promise<RunHistoryV2Event[]> {
    const database = await this.open();
    const transaction = database.transaction(LEDGER_STORE, 'readonly');
    const done = transactionDone(transaction);
    const index = transaction.objectStore(LEDGER_STORE).index(RUN_INDEX);
    const request = index.openCursor(IDBKeyRange.only(runId), 'prev');
    const events: RunHistoryV2Event[] = [];
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor || events.length >= limit) return;
      const chunk = cursor.value as StoredChunk;
      events.unshift(...chunk.events.slice(Math.max(0, chunk.events.length - (limit - events.length))));
      cursor.continue();
    };
    await done;
    return events.sort((a, b) => a.seq - b.seq).slice(-limit);
  }

  async readLedger(runId: string) {
    const chunks = await this.chunks(runId);
    return {
      actions: chunks.flatMap(chunk => chunk.action ? [chunk.action] : []),
      events: chunks.flatMap(chunk => chunk.events).sort((a, b) => a.seq - b.seq),
    };
  }
}

let browserRepository: RunRepository | null = null;

export function browserRunRepository(): RunRepository {
  // Signed-out guest play must never expose a previous account's local checkpoint.
  browserRepository ??= new IndexedDbRunRepository(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('guest') === '1'
    ? RUN_DATABASE_NAME + '-guest' : RUN_DATABASE_NAME);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem('roll-call:active-run');
      window.localStorage.removeItem('roll-call:tutorial-run');
    } catch { /* Preferences can still work when legacy storage cleanup is unavailable. */ }
  }
  return browserRepository;
}

export class MemoryRunRepository implements RunRepository {
  private readonly records = new Map<RunSlot, SessionRecord>();
  readonly sessions = new Map<RunSlot, StoredRunSession>();
  readonly chunks = new Map<string, RunLedgerChunk[]>();
  failCommits = false;

  async load(slot: RunSlot) { return this.sessions.get(slot) ?? null; }
  async commit(slot: RunSlot, session: RunSession, chunks: RunLedgerChunk[], scenario?: unknown) {
    if (this.failCommits) throw new Error('Persistence failed.');
    const existing = this.chunks.get(session.ledger.runId) ?? [];
    for (const chunk of chunks) {
      const index = existing.findIndex(item => item.ordinal === chunk.ordinal);
      if (index >= 0) existing[index] = structuredClone(chunk); else existing.push(structuredClone(chunk));
    }
    existing.sort((a, b) => a.ordinal - b.ordinal);
    this.chunks.set(session.ledger.runId, existing);
    this.sessions.set(slot, { session, ...(scenario === undefined ? {} : { scenario }) });
    for (const runId of this.chunks.keys()) {
      if (![...this.sessions.values()].some(value => value.session.ledger.runId === runId)) this.chunks.delete(runId);
    }
    session.ledger.committedActionId = session.state.nextActionId;
    session.ledger.committedHistorySeq = session.state.nextHistorySeq;
    const ledger = session.ledger;
    const record: SessionRecord = {
      slot, formatVersion: SESSION_FORMAT_VERSION, runId: ledger.runId,
      state: compactCore(session.state), coverage: { ...ledger.coverage },
      committedActionId: ledger.committedActionId,
      committedHistorySeq: ledger.committedHistorySeq,
      ...(scenario === undefined ? {} : { scenario: structuredClone(scenario) }),
    };
    this.records.set(slot, record);
  }
  async exportSnapshot(slot: RunSlot) { return this.snapshot(slot); }
  private snapshot(slot: RunSlot): PortableRunSnapshot | null {
    const record = this.records.get(slot);
    if (!record) return null;
    // snapshotFromRecords encodes every action and event into fresh JSON objects.
    const chunks = (this.chunks.get(record.runId) ?? []).map(chunk =>
      ({ ...chunk, key: [chunk.runId, chunk.ordinal] } satisfies StoredChunk));
    return snapshotFromRecords(record, chunks);
  }
  async importSnapshot(snapshot: unknown, options: ImportRunSnapshotOptions): Promise<void> {
    if (!options || typeof options.replaceExisting !== 'boolean')
      throw snapshotError('replaceExisting must be specified.');
    const { record, chunks } = recordsFromSnapshot(snapshot);
    if (options.expectedLocal !== undefined
      && JSON.stringify(this.snapshot(record.slot)) !== JSON.stringify(options.expectedLocal))
      throw new LocalSaveChanged();
    const existing = this.sessions.get(record.slot);
    if (existing && !options.replaceExisting)
      throw new Error(`Run slot "${record.slot}" already contains a save; replacement was not authorized.`);
    // Build through the same normalization/load path before mutating either map.
    const loaded = storedSessionFromRecords(record, chunks);
    if (existing) this.chunks.delete(existing.session.ledger.runId);
    this.chunks.set(record.runId, chunks.map(({ key: _key, ...chunk }) => structuredClone(chunk)));
    this.sessions.set(record.slot, loaded);
    this.records.set(record.slot, record);
  }
  async remove(slot: RunSlot) { this.sessions.delete(slot); this.records.delete(slot); }
  async recentHistory(runId: string, limit = 200) {
    return (this.chunks.get(runId) ?? []).flatMap(chunk => chunk.events).sort((a, b) => a.seq - b.seq).slice(-limit);
  }
  async readLedger(runId: string) {
    const chunks = this.chunks.get(runId) ?? [];
    return { actions: chunks.flatMap(chunk => chunk.action ? [chunk.action] : []),
      events: chunks.flatMap(chunk => chunk.events).sort((a, b) => a.seq - b.seq) };
  }
}
