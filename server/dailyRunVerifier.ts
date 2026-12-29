import { CURRENT_RULESET, rulesRevision, supportedRuleset, type SnapshotRuleset } from '../src/game/rulesRevision.ts';
import { dispatch, newRun, validateAction } from '../src/game/engine.ts';
import { chunkForResolution, cloneGameState, ledgerForState, sessionForState } from '../src/game/ledger.ts';
import {
  higherExactScore, playerRecordsFromCommittedState, type PlayerRecords,
} from '../src/game/playerRecords.ts';
import {
  MemoryRunRepository, type PortableRunSnapshot,
} from '../src/game/runRepository.ts';
import { ROLL_CALL_GAME_VERSION } from '../src/game/gameVersion.ts';
import type { Action, Resolution, RunLedgerChunk } from '../src/game/types.ts';

export const DAILY_RUN_TIME_ZONE = 'America/New_York';
export const DAILY_RUN_RESET_HOUR = 2;
export const DAILY_RUN_FORMAT_VERSION = 2 as const;
export const DAILY_RUN_STARTING_SETUP = 'standard-v2' as const;

export interface DailyChallenge {
  formatVersion: typeof DAILY_RUN_FORMAT_VERSION;
  /** Date-only player-facing label; `id` is versioned for storage and authority. */
  date: string;
  id: string;
  seed: string;
  ruleset: SnapshotRuleset;
  gameVersion: string;
  startingSetup: string;
  startsAt: number;
  cutoffAt: number;
}

export interface DailyActionBatch {
  batchId: string;
  firstActionOrdinal: number;
  actions: Action[];
}

export interface DailyAttemptView {
  attemptId: string;
  challengeId: string;
  acceptedActionCount: number;
  highestScore: string | null;
  furthestRoundReached: number | null;
}

export interface DailyBatchReceipt extends DailyAttemptView {
  batchId: string;
  receivedAt: number;
  status: 'accepted' | 'after_cutoff' | 'rejected';
  error?: string;
}

import { replayBattleStep, type Launch } from '../src/game/battlePersistence.ts';
import { controllerVersion, planNpc } from '../src/game/npcController.ts';
import { observeBattle } from '../src/game/npcObservation.ts';
import { sameSaveValue } from '../src/cloud/saveTransfer.ts';

import { guardianLaunch } from '../src/dev/king.ts';
import { streetLaunch } from '../src/dev/alliedTrial.ts';
import { trialAt } from '../src/game/kingdoms.ts';
import { compactCore } from '../src/game/runRepository.ts';
import { decodePortableJson, encodePortableJson } from '../src/game/portableJson.ts';

// The server reconstructs the launch. A client may never choose the controller or team.
function campaignLaunch(state: Resolution['state'], action: Action) {
  if ((state.rulesRevision ?? 1) < 19) return;
  const gate = state.routing?.gate;
  if (gate?.stage === 'ready' && gate.stop.initiative &&
    (gate.stop.at === 'patrol' || ((state.rulesRevision??1)>=27 && state.shop?.road === 'police' && gate.stop.source === 'police') || gate.stop.source === 'cartel-debt' || ((state.rulesRevision ?? 1) >= 30 && gate.stop.source==='hexer-revenge'))) return streetLaunch(state);
  if (action.type !== 'BATTLE' || action.op !== 'enter' || state.phase !== 'shop') return;
  if (!trialAt(state, state.round + Number(!state.bust))) return;
  if (validateAction({...state, battleJournal:undefined}, {type:state.bust?'RETRY_ROUND':'NEXT_ROUND'})) return;
  return guardianLaunch(state);
}

export type DailySetupFactory = ((challenge: DailyChallenge) => Resolution) & {
  encounter?: (challenge:DailyChallenge,state:Resolution['state'])=>Launch|undefined
};

function dailyStep(challenge:DailyChallenge,setup:DailySetupFactory,state:Resolution['state'],action:Action):Resolution{
  const j=state.battleJournal;
  const launch=!j?.pending&&!j?.awaiting ? (setup === standardDailySetup ? campaignLaunch(state,action) : setup.encounter?.(challenge,state)):undefined;
  if(action.type!=='BATTLE'&&!launch&&!j?.pending&&!j?.awaiting)return dispatch(state,structuredClone(action));
  try{
    if(action.type!=='BATTLE'||action.adoptItemOffers||action.infernoActionId!==undefined)throw Error('Expected a battle step.');
    const copy=cloneGameState(state);
    if((launch??j?.flight)?.version!==controllerVersion&&action.op!=='ack')throw Error('Unauthorized battle.')
    const next=replayBattleStep(copy,action,launch,(b,command)=>{
      if(!sameSaveValue(b.command(command.action),command))throw Error('Invalid command envelope.')
      if(b.active==='opponent'&&!sameSaveValue(planNpc(observeBattle(b),j!.flight!.controller).action,command.action))
        throw Error('NPC decision differs from the pinned controller.')
    })
    if(!sameSaveValue(next.ledgerChunk.action,action))throw Error('Invalid battle envelope.');
    return next;
  }catch(e){
    return {state,session:sessionForState(state),events:[],ledgerChunk:chunkForResolution(state,null,null,state.nextHistorySeq),error:String(e)};
  }
}

const localFormatter = new Intl.DateTimeFormat('en-US-u-ca-gregory', {
  timeZone: DAILY_RUN_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

interface LocalParts { year: number; month: number; day: number; hour: number; minute: number; second: number }

function localParts(timestamp: number): LocalParts {
  const values = Object.fromEntries(localFormatter.formatToParts(new Date(timestamp))
    .filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return values as unknown as LocalParts;
}

const dateId = ({ year, month, day }: Pick<LocalParts, 'year' | 'month' | 'day'>) =>
  `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

function adjacentDate(id: string, days: number): string {
  const [year, month, day] = id.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

const resetCache = new Map<string, number>();

/** Returns 02:00 local, or the first valid local minute after it on a DST gap day. */
export function dailyResetForLocalDate(id: string): number {
  const cached = resetCache.get(id);
  if (cached !== undefined) return cached;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) throw new Error('Invalid daily challenge date.');
  const [year, month, day] = id.split('-').map(Number);
  const searchStart = Date.UTC(year, month - 1, day) - 12 * 60 * 60 * 1_000;
  const searchEnd = searchStart + 48 * 60 * 60 * 1_000;
  for (let timestamp = searchStart; timestamp <= searchEnd; timestamp += 60_000) {
    const parts = localParts(timestamp);
    if (dateId(parts) === id && parts.hour * 60 + parts.minute >= DAILY_RUN_RESET_HOUR * 60) {
      const exact = timestamp - parts.second * 1_000;
      resetCache.set(id, exact);
      return exact;
    }
  }
  throw new Error(`Could not resolve the daily reset for ${id}.`);
}

export function dailyChallengeAt(timestamp = Date.now(), ruleset: SnapshotRuleset = CURRENT_RULESET): DailyChallenge {
  const today = dateId(localParts(timestamp));
  const challengeDate = timestamp >= dailyResetForLocalDate(today) ? today : adjacentDate(today, -1);
  const challengeId = `${challengeDate}@v${DAILY_RUN_FORMAT_VERSION}`;
  const startsAt = dailyResetForLocalDate(challengeDate);
  const cutoffAt = dailyResetForLocalDate(adjacentDate(challengeDate, 1));
  return {
    formatVersion: DAILY_RUN_FORMAT_VERSION,
    date: challengeDate,
    id: challengeId,
    seed: `daily:${challengeDate}:${ruleset}:${DAILY_RUN_STARTING_SETUP}`,
    ruleset,
    gameVersion: ROLL_CALL_GAME_VERSION,
    startingSetup: DAILY_RUN_STARTING_SETUP,
    startsAt,
    cutoffAt,
  };
}

export const standardDailySetup: DailySetupFactory = challenge => {
  if (!supportedRuleset(challenge.ruleset)) throw new Error('Daily ruleset is incompatible.');
  if (challenge.startingSetup !== DAILY_RUN_STARTING_SETUP)
    throw new Error('Daily starting setup is incompatible.');
  return newRun(challenge.seed, undefined, { rulesRevision: rulesRevision(challenge.ruleset) });
};

function view(attempt: Attempt): DailyAttemptView {
  return {
    attemptId: attempt.id,
    challengeId: attempt.challenge.id,
    acceptedActionCount: attempt.actions.length,
    highestScore: attempt.records.highestScore,
    furthestRoundReached: attempt.records.furthestRoundReached,
  };
}

function deriveRecords(resolution: Resolution): PlayerRecords {
  return playerRecordsFromCommittedState(resolution.state, ledgerForState(resolution.state).events);
}

function fingerprint(batch: DailyActionBatch): string {
  return JSON.stringify({ firstActionOrdinal: batch.firstActionOrdinal, actions: batch.actions });
}

function validateBatch(batch: DailyActionBatch): string | null {
  if (!batch || typeof batch !== 'object') return 'Action batch must be an object.';
  if (typeof batch.batchId !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(batch.batchId))
    return 'Action batch ID is invalid.';
  if (!Number.isSafeInteger(batch.firstActionOrdinal) || batch.firstActionOrdinal < 0)
    return 'First action ordinal is invalid.';
  if (!Array.isArray(batch.actions) || batch.actions.length === 0 || batch.actions.length > 2_000)
    return 'Action batch must contain between 1 and 2,000 actions.';
  if (batch.actions.some(action => !action || typeof action !== 'object' || typeof action.type !== 'string'))
    return 'Action batch contains a malformed action.';
  if (batch.actions.some(action => action.adoptItemOffers)) return 'Daily rules are fixed for the challenge.';
  return null;
}

interface StoredReceipt { fingerprint: string; receipt: DailyBatchReceipt }
interface Attempt {
  id: string;
  accountId: string;
  challenge: DailyChallenge;
  resolution: Resolution;
  chunks: RunLedgerChunk[];
  actions: Action[];
  records: PlayerRecords;
  receipts: Map<string, StoredReceipt>;
}

const attemptKey = (accountId: string, challengeId: string) => `${accountId}\u0000${challengeId}`;

/** In-memory prototype of the server authority. No browser-provided score is accepted. */
export class DailyRunPrototype {
  private readonly attempts = new Map<string, Attempt>();

  constructor(private readonly setup: DailySetupFactory = standardDailySetup,
    private readonly now: () => number = Date.now) {}

  start(accountId: string, challenge: DailyChallenge): DailyAttemptView {
    if (!accountId) throw new Error('A signed-in account is required.');
    if (challenge.formatVersion !== DAILY_RUN_FORMAT_VERSION || !supportedRuleset(challenge.ruleset))
      throw new Error('Daily challenge is incompatible.');
    const key = attemptKey(accountId, challenge.id);
    const existing = this.attempts.get(key);
    if (existing) return view(existing);
    const receivedAt = this.now();
    if (receivedAt < challenge.startsAt || receivedAt >= challenge.cutoffAt)
      throw new Error('Daily challenge is not accepting new attempts.');
    const resolution = this.setup(challenge);
    if (resolution.state.runMode !== 'normal' || resolution.state.scenario)
      throw new Error('Ranked Daily Runs require the fixed standard setup.');
    const attempt: Attempt = {
      id: crypto.randomUUID(), accountId, challenge, resolution,
      chunks: [resolution.ledgerChunk], actions: [], records: deriveRecords(resolution), receipts: new Map(),
    };
    this.attempts.set(key, attempt);
    return view(attempt);
  }

  submit(accountId: string, challenge: DailyChallenge, batch: DailyActionBatch): DailyBatchReceipt {
    const key = attemptKey(accountId, challenge.id);
    const attempt = this.attempts.get(key);
    if (!attempt) throw new Error('Start or resume the ranked attempt before submitting actions.');
    const malformed = validateBatch(batch);
    if (malformed) throw new Error(malformed);
    const serialized = fingerprint(batch);
    const prior = attempt.receipts.get(batch.batchId);
    if (prior) {
      if (prior.fingerprint !== serialized) throw new Error('Batch ID was already used for different actions.');
      return structuredClone(prior.receipt);
    }
    const receivedAt = this.now();
    if (receivedAt >= attempt.challenge.cutoffAt) {
      const receipt: DailyBatchReceipt = { ...view(attempt), batchId: batch.batchId, receivedAt,
        status: 'after_cutoff' };
      attempt.receipts.set(batch.batchId, { fingerprint: serialized, receipt });
      return structuredClone(receipt);
    }
    if (batch.firstActionOrdinal !== attempt.actions.length)
      throw new Error(`Expected action ordinal ${attempt.actions.length}.`);

    let state = cloneGameState(attempt.resolution.state);
    const chunks: RunLedgerChunk[] = [];
    for (const action of batch.actions) {
      const next = dailyStep(attempt.challenge,this.setup,state,action);
      if (next.error) {
        const receipt: DailyBatchReceipt = { ...view(attempt), batchId: batch.batchId, receivedAt,
          status: 'rejected', error: next.error };
        attempt.receipts.set(batch.batchId, { fingerprint: serialized, receipt });
        return structuredClone(receipt);
      }
      state = next.state;
      chunks.push(next.ledgerChunk);
    }
    const resolution: Resolution = {
      state, session: sessionForState(state), events: [], ledgerChunk: chunks.at(-1)!,
    };
    attempt.resolution = resolution;
    attempt.chunks.push(...chunks);
    attempt.actions.push(...structuredClone(batch.actions));
    attempt.records = deriveRecords(resolution);
    const receipt: DailyBatchReceipt = { ...view(attempt), batchId: batch.batchId, receivedAt, status: 'accepted' };
    attempt.receipts.set(batch.batchId, { fingerprint: serialized, receipt });
    return structuredClone(receipt);
  }

  async resumeSnapshot(accountId: string, challengeId: string): Promise<PortableRunSnapshot | null> {
    const attempt = this.attempts.get(attemptKey(accountId, challengeId));
    if (!attempt) return null;
    const repository = new MemoryRunRepository();
    await repository.commit('normal', attempt.resolution.session, attempt.chunks);
    return repository.exportSnapshot('normal');
  }
}

export interface DailyReplayResult extends DailyAttemptView {
  state: Resolution['state'];
  chunks: RunLedgerChunk[];
}

export function replayDailyActions(challenge: DailyChallenge, actions: readonly Action[],
  setup: DailySetupFactory = standardDailySetup): DailyReplayResult {
  let resolution = setup(challenge);
  const chunks = [resolution.ledgerChunk];
  for (let index = 0; index < actions.length; index++) {
    if (actions[index].adoptItemOffers) throw new Error('Daily rules are fixed for the challenge.');
    resolution = dailyStep(challenge,setup,resolution.state,actions[index]);
    if (resolution.error) throw new Error(`Action ${index} was rejected: ${resolution.error}`);
    chunks.push(resolution.ledgerChunk);
  }
  const records = deriveRecords(resolution);
  return {
    attemptId: 'replay', challengeId: challenge.id, acceptedActionCount: actions.length,
    ...records, state: resolution.state, chunks,
  };
}

/** Compare both the state and rank-bearing events before the D1 write. Only reuse
 * an exact prefix previously verified for this same attempt. */
export async function verifyDailySave(challenge: DailyChallenge, snapshot: PortableRunSnapshot, base?: PortableRunSnapshot) {
  if (snapshot.ruleset !== challenge.ruleset || snapshot.slot !== 'daily') throw Error('Wrong challenge');
  let state: Resolution['state'];
  let start = 0;
  if (base && base.runId === snapshot.runId && base.chunks.length <= snapshot.chunks.length &&
      base.chunks.every((c,i) => sameSaveValue(c,snapshot.chunks[i]))) {
    const repo = new MemoryRunRepository();
    await repo.importSnapshot(base, {replaceExisting:false});
    state = (await repo.load('daily'))!.session.state;
    start = base.chunks.length;
  } else {
    state = standardDailySetup(challenge).state;
    ledgerForState(state).runId = snapshot.runId;
  }
  for (let i = start; i < snapshot.chunks.length; i++) {
    const chunk = snapshot.chunks[i];
    let events;
    if (i === 0) events = ledgerForState(state).events;
    else {
      const action = decodePortableJson(chunk.action) as Action;
      if (!action || action.adoptItemOffers) throw Error('Invalid Daily action');
      const next = dailyStep(challenge, standardDailySetup, state, action);
      if (next.error || !sameSaveValue(next.ledgerChunk.action, action)) throw Error('Daily command rejected');
      state = next.state;
      events = next.ledgerChunk.events;
    }
    if (!sameSaveValue(encodePortableJson(events), chunk.events)) throw Error('Daily events differ at ' + i);
  }
  if (!sameSaveValue(encodePortableJson(compactCore(state)), snapshot.session.state))
    throw Error('Daily state differs');
}

export interface DailyReplayMeasurement {
  actionCount: number;
  checkpointActionCount: number;
  wholeReplayMs: number;
  checkpointContinueMs: number;
  result: PlayerRecords;
}

export function measureDailyReplay(challenge: DailyChallenge, actions: readonly Action[],
  checkpointActionCount: number, setup: DailySetupFactory = standardDailySetup): DailyReplayMeasurement {
  if (!Number.isSafeInteger(checkpointActionCount) || checkpointActionCount < 0
    || checkpointActionCount > actions.length) throw new Error('Checkpoint action count is invalid.');
  const wholeStart = performance.now();
  const whole = replayDailyActions(challenge, actions, setup);
  const wholeReplayMs = performance.now() - wholeStart;

  const checkpoint = replayDailyActions(challenge, actions.slice(0, checkpointActionCount), setup);
  const continueStart = performance.now();
  let state = cloneGameState(checkpoint.state);
  for (let index = checkpointActionCount; index < actions.length; index++) {
    const next = dailyStep(challenge,setup,state,actions[index]);
    if (next.error) throw new Error(`Action ${index} was rejected: ${next.error}`);
    state = next.state;
  }
  const continued = playerRecordsFromCommittedState(state, ledgerForState(state).events);
  const checkpointContinueMs = performance.now() - continueStart;
  if (higherExactScore(whole.highestScore, continued.highestScore) !== whole.highestScore
    || higherExactScore(whole.highestScore, continued.highestScore) !== continued.highestScore
    || whole.furthestRoundReached !== continued.furthestRoundReached)
    throw new Error('Checkpoint continuation did not reproduce the whole replay result.');
  return {
    actionCount: actions.length, checkpointActionCount, wholeReplayMs, checkpointContinueMs,
    result: { highestScore: whole.highestScore, furthestRoundReached: whole.furthestRoundReached },
  };
}

export function rankDailyResults(results: readonly (PlayerRecords & { attemptId: string })[]) {
  const sorted = [...results].sort((left, right) => {
    const score = higherExactScore(left.highestScore, right.highestScore);
    if (score !== left.highestScore) return 1;
    if (score !== right.highestScore) return -1;
    return (right.furthestRoundReached ?? 0) - (left.furthestRoundReached ?? 0);
  });
  let rank = 0;
  return sorted.map((result, index) => {
    const previous = sorted[index - 1];
    if (!previous || previous.highestScore !== result.highestScore
      || previous.furthestRoundReached !== result.furthestRoundReached) rank = index + 1;
    return { ...result, rank };
  });
}
