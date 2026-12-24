import { newRun, dispatch } from '../src/game/engine';
import { cloneGameState, ledgerForState } from '../src/game/ledger';
import { replayBattleStep, type BattleStep } from '../src/game/battlePersistence';
import { guardianLaunch } from '../src/dev/king';
import { decodePortableJson } from '../src/game/portableJson';
import type { Action } from '../src/game/types';
import fs from 'node:fs';

export const archive = 'artifacts/phase-6a/archive.json';
// Optional local reproduction. Never check in the private archive or the resulting session.
export function recordedBefore(ordinal: number, rulesRevision: 21 | 22 = 21) {
  const a=JSON.parse(fs.readFileSync(archive,'utf8'));
  let state=newRun(a.session.state.seed,undefined,{rulesRevision}).state;
  ledgerForState(state).runId=a.runId;
  for (const chunk of a.chunks) {
    if (chunk.ordinal>=ordinal) break;
    const x=decodePortableJson(chunk.action) as Action | BattleStep | null;
    if (x) state=x.type==='BATTLE' ? replayBattleStep(cloneGameState(state),x,x.op==='enter'?guardianLaunch(state):undefined).state : dispatch(state,x).state;
  }
  return state;
}
