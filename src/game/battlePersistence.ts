import {parkInteraction} from './encounterRoutes';
import type { GameState, Resolution } from './types';
import type { BattleCommand, CompetitiveBattle } from './battle';
import { enterRunBattle, settleRunBattle, type RunBattleOffer } from './runBattle';
import { chunkForResolution, cloneGameState, ledgerForState, sessionForState } from './ledger';
import type { ControllerConfig } from './npcController';
import { encodePortableJson } from './portableJson';

export type Launch = { offer: RunBattleOffer; controller: ControllerConfig; version: number };
export type BattleStep = { type: 'BATTLE'; id: string } & (
  | { op: 'enter'; version: number }
  | { op: 'move'; command: BattleCommand }
  | { op: 'ack' }
);
export type Flight = Launch & { entry: number; sequence: number; position: string };

function position(b: CompetitiveBattle) {
  return JSON.stringify(
    encodePortableJson([
      b.active,
      b.turn,
      b.ap,
      b.bonusAPRemaining,
      b.flurryTriggered,
      b.lastStand,
      b.required,
      b.endZone,
      ...(['human', 'opponent'] as const).map((id) => {
        const s = b.inspect(id).board;
        return [
          s.score,
          s.manualRerollsRemaining,
          s.gold,
          s.temper,
          s.lives,
          s.dice.map((d) => [d.id, d.value]),
          s.consumed,
          b.status(id).stage,
        ];
      }),
    ]),
  );
}
function record(run: GameState, step: BattleStep, start: number): Resolution {
  const ledger = ledgerForState(run);
  ledger.actions.push(structuredClone(step));
  return {
    state: run,
    session: sessionForState(run),
    events: [],
    ledgerChunk: chunkForResolution(run, step, run.nextActionId, start),
  };
}
function boundary(run: GameState, b: CompetitiveBattle, step: BattleStep) {
  const start = run.nextHistorySeq;
  if (b.result) {
    const receipt = settleRunBattle(run, b, b.result.id);
    run.battleJournal!.awaiting = receipt.result.id;
  } else {
    run.nextActionId++;
    const f = run.battleJournal!.flight!;
    f.sequence = b.sequence;
    f.position = position(b);
  }
  return record(run, step, start);
}
function validController(f: Launch) {
  return (
    f.version === 3 &&
    !!f.controller &&
    ['Wanderer', 'Enforcer', 'Hunter', 'Police'].includes(f.controller.profile) &&
    [1, 2, 3].includes(f.controller.tier)
  );
}
export function openBattle(run: GameState, launch: Launch) {
  if (!validController(launch)) throw Error('Unsupported controller configuration.');
  const battle = enterRunBattle(run, launch.offer);
  const id = run.battleJournal!.pending!.id;
  run.battleJournal!.flight = {
    ...structuredClone(launch),
    entry: run.nextActionId + 1,
    sequence: 0,
    position: '',
  };
  return {
    battle,
    resolution: boundary(run, battle, { type: 'BATTLE', op: 'enter', version: launch.version, id }),
  };
}
/** Called on the synchronous success path, before visual playback. */
export function acceptedBattleCommand(run: GameState, b: CompetitiveBattle, command: BattleCommand) {
  const j = run.battleJournal;
  if (
    !j?.pending ||
    !j.flight ||
    command.encounterId !== j.pending.id ||
    command.sequence !== j.flight.sequence ||
    JSON.stringify(b.lastCommand) !== JSON.stringify(command) ||
    b.sequence !== command.sequence + 1 ||
    b.scope('human').encounterId !== j.pending.id
  )
    throw Error('Stale battle command.');
  return boundary(run, b, { type: 'BATTLE', op: 'move', id: j.pending.id, command });
}
export function acknowledgeBattle(run: GameState, id: string) {
  const j = run.battleJournal;
  if (!j || !id || id !== j.awaiting || j.receipts.at(-1)?.result.id !== id)
    throw Error('Stale battle acknowledgment.');
  delete j.awaiting;
  parkInteraction(run);
  run.nextActionId++;
  return record(run, { type: 'BATTLE', op: 'ack', id }, run.nextHistorySeq);
}

/** The parked run is the only origin. Archive actions are read, never re-issued to the run. */
export function restoreBattle(run: GameState): CompetitiveBattle {
  const j = run.battleJournal,
    f = j?.flight,
    p = j?.pending;
  if (
    !j ||
    !f ||
    !p ||
    j.awaiting ||
    !validController(f) ||
    !Number.isSafeInteger(f.sequence) ||
    f.sequence < 0 ||
    f.entry + f.sequence !== run.nextActionId ||
    p.runId !== ledgerForState(run).runId ||
    p.camp !== (run.shop?.visitId??0)
  )
    throw Error('Invalid battle origin.');
  const origin = cloneGameState(run);
  origin.nextActionId = f.entry - 1;
  delete origin.battleJournal!.pending;
  delete origin.battleJournal!.flight;
  const b = enterRunBattle(origin, f.offer);
  const attempt = origin.battleJournal!.pending!;
  if (Object.keys(attempt).some((k) => attempt[k as keyof typeof attempt] !== p[k as keyof typeof p]))
    throw Error('Encounter identity mismatch.');
  const steps = run.actionJournal.slice(-f.sequence - 1);
  if (steps.length !== f.sequence + 1) throw Error('Incomplete battle journal.');
  for (const [i, s] of steps.entries()) {
    if (
      s.type !== 'BATTLE' ||
      s.id !== p.id ||
      (i === 0 ? s.op !== 'enter' || s.version !== f.version : s.op !== 'move' || b.submit(s.command).error)
    )
      throw Error('Invalid battle journal at ' + i);
  }
  if (b.result || position(b) !== f.position) throw Error('Battle replay diverged.');
  return b;
}
export function checkBattleSave(run: GameState) {
  const j = run.battleJournal;
  const last = run.actionJournal.at(-1);
  if (!j) {
    if (last?.type === 'BATTLE') throw Error('Missing battle journal.');
    return;
  }
  if (
    j.awaiting !== undefined &&
    (last?.type !== 'BATTLE' || last.op === 'ack' || last.id !== j.receipts?.at(-1)?.id)
  )
    throw Error('Invalid acknowledgment boundary.');
  if (last?.type === 'BATTLE' && last.op !== 'ack' && !j.pending && !j.awaiting)
    throw Error('Missing battle result.');
  if (last?.type === 'BATTLE' && last.op === 'ack' && last.id !== j.receipts?.at(-1)?.result.id)
    throw Error('Invalid acknowledged result.');
  if (
    !Array.isArray(j.receipts) ||
    new Set(j.receipts.map((r) => r.id)).size !== j.receipts.length ||
    j.receipts.some(
      (r) =>
        r.runId !== ledgerForState(run).runId ||
        r.result.id !== r.id + '/settlement' ||
        typeof r.result.humanScore !== 'bigint' ||
        typeof r.result.opponentScore !== 'bigint',
    ) ||
    (j.awaiting !== undefined && j.awaiting !== j.receipts.at(-1)?.result.id)
  )
    throw Error('Invalid battle receipts.');
  if (j.pending || j.flight) restoreBattle(run);
}

/** Launch comes from the run's trusted scenario. Only Daily verification supplies a controller check. */
export function replayBattleStep(
  run: GameState,
  step: BattleStep,
  launch?: Launch,
  verify?: (b: CompetitiveBattle, c: BattleCommand) => void,
) {
  if (launch) {
    if (step.op !== 'enter' || step.version !== launch.version) throw Error('Expected authorized battle.');
    const next = openBattle(run, launch).resolution;
    if (next.ledgerChunk.action?.type !== 'BATTLE' || step.id !== next.ledgerChunk.action.id)
      throw Error('Wrong battle identity.');
    return next;
  }
  if (step.op === 'ack') return acknowledgeBattle(run, step.id);
  if (step.op !== 'move' || step.id !== run.battleJournal?.pending?.id) throw Error('Unauthorized battle.');
  const b = restoreBattle(run);
  verify?.(b, step.command);
  const reply = b.submit(step.command);
  if (reply.error) throw Error(reply.error);
  return acceptedBattleCommand(run, b, step.command);
}
