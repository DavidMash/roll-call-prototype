import { IndexedDbRunRepository } from '../game/runRepository';
import { cloneGameState, ledgerForState, sessionForState } from '../game/ledger';
import {
  acceptedBattleCommand,
  replayBattleStep,
  openBattle,
  restoreBattle,
} from '../game/battlePersistence';
import { dispatch } from '../game/engine';
import { planNpc } from '../game/npcController';
import { observeBattle } from '../game/npcObservation';
import { battlePlays } from '../game/battleAvailability';
import { decodePortableJson, encodePortableJson } from '../game/portableJson';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { recoveryFixture, type IntegrationCase, type RecoveryCase } from './integratedFixtures';
import type { Action, GameState, Resolution, RunLedgerChunk } from '../game/types';

export function fixtureChunks(run: GameState): RunLedgerChunk[] {
  const ledger = ledgerForState(run);
  return Array.from({ length: run.nextActionId + 1 }, (_, ordinal) => ({
    runId: ledger.runId,
    ordinal,
    actionId: ordinal || null,
    action: ordinal ? ledger.actions[ordinal - 1] : null,
    events: ledger.events.filter((e) => e.actionId === ordinal),
  }));
}

import { campaignStep, reviewStop, allCampaigns as campaigns, makeCampaign, campaignLaunch, type Campaign } from './campaign';
type Intent = { runId: string; ordinal: number; action: Action };
export async function resetIntegration(name: IntegrationCase | RecoveryCase | Campaign) {
  const key = 'roll-call.dev.battle-recovery.' + name;
  await new IndexedDbRunRepository(key).remove('normal');
  localStorage.removeItem(key);
  location.reload();
}
export async function loadIntegration(name: IntegrationCase | RecoveryCase | Campaign) {
  const key = 'roll-call.dev.battle-recovery.' + name;
  const repo = new IndexedDbRunRepository(key);
  const campaign = campaigns.find((c) => c === name);
  const initial = campaign ? makeCampaign(campaign) : undefined;
  const fixture = recoveryFixture(campaign ? 'trial' : (name as IntegrationCase | RecoveryCase));
  const saved = await repo.load('normal');
  let run = saved?.session.state ?? initial?.state ?? fixture.run;
  if (!saved) await repo.commit('normal', sessionForState(run), fixtureChunks(run));
  const launch = run.battleJournal?.flight ?? fixture.launch;
  const journal = () => decodePortableJson(JSON.parse(localStorage.getItem(key) ?? '[]')) as Intent[];
  let writeMs = 0;
  let tail = Promise.resolve();
  function persist(r: Resolution) {
    const { ledgerChunk: c } = r;
    if (r.error || !c.action) throw Error('Uncommitted command');
    const copy = cloneGameState(r.state);
    const intent = { runId: c.runId, ordinal: c.ordinal, action: c.action };
    const entries = journal();
    if (entries.some((e) => e.ordinal === c.ordinal)) throw Error('Conflicting device write');
    localStorage.setItem(key, JSON.stringify(encodePortableJson([...entries, intent])));
    tail = tail.then(async () => {
      const start = performance.now();
      await repo.commit('normal', sessionForState(copy), [c]);
      writeMs = performance.now() - start;
      localStorage.setItem(
        key,
        JSON.stringify(
          encodePortableJson(journal().filter((e) => e.ordinal !== c.ordinal || e.runId !== c.runId)),
        ),
      );
    });
    return tail;
  }
  // Commands written just before page teardown can outlive an aborted IDB transaction.
  for (const intent of journal()) {
    if (intent.runId !== ledgerForState(run).runId) throw Error('Different local battle branch');
    if (intent.ordinal <= run.nextActionId) {
      const stored = run.actionJournal.at(intent.ordinal - run.nextActionId - 1);
      if (
        !stored ||
        JSON.stringify(encodePortableJson(stored)) !== JSON.stringify(encodePortableJson(intent.action))
      )
        throw Error('Conflicting committed command');
      continue;
    }
    if (intent.ordinal !== run.nextActionId + 1) throw Error('Incomplete device write');
    const a = intent.action;
    let r: Resolution;
    if (a.type === 'BATTLE') {
      if (!campaign && a.op === 'enter') unlockFixtureShop(run);
      r = replayBattleStep(run, a, a.op === 'enter' ? (campaign ? campaignLaunch(run) : launch) : undefined);
    } else {
      if (!campaign && ['NEXT_ROUND', 'NEXT_CHAPTER', 'RETRY_ROUND'].includes(a.type)) unlockFixtureShop(run);
      r = dispatch(run, a);
    }
    if (r.error || r.ledgerChunk.ordinal !== intent.ordinal) throw Error('Invalid interrupted command');
    run = r.state;
    await repo.commit('normal', sessionForState(run), [r.ledgerChunk]);
  }
  localStorage.removeItem(key);
  // Optional review shortcut runs and persists the same legal commands as the step control.
  if (campaign && !saved && new URLSearchParams(location.search).has('seek')) {
    const target = reviewStop(campaign)?.source ?? initial!.state.routing!.stops.find((o) => o.source === campaign)?.source ?? 'trial1';
    for (let i = 0; i < 160 && run.routing?.gate?.stop.source !== target && run.round < 13; i++) {
      const result = campaignStep(run);
      await persist(result);
      run = result.state;
      initial!.events = result.events;
    }
  }
  let active = run.battleJournal?.pending ? restoreBattle(run) : undefined;
  if (
    !saved &&
    [
      'stand',
      'counter',
      'huge',
      'beforeFlurry',
      'afterFlurry',
      'pelt',
      'settled',
      'formation',
      'reroll',
      'hunterAP',
      'npc',
    ].includes(name)
  ) {
    const first = openBattle(run, launch);
    const b = (active = first.battle);
    await persist(first.resolution);
    const count =
      name === 'settled'
        ? 12
        : name === 'beforeFlurry' || name === 'npc'
          ? 0
          : name === 'formation'
            ? 2
            : name === 'counter'
              ? 3
              : 1;
    for (let i = 0; i < count && !b.result; i++) {
      if (b.active === 'human' && ['formation', 'reroll', 'hunterAP', 'npc'].includes(name)) break;
      const action =
        b.active === 'opponent'
          ? planNpc(observeBattle(b), launch.controller).action
          : (battlePlays(b.inspect('human').board).find((p) => p.hand === 'chance') ??
            battlePlays(b.inspect('human').board)[0]);
      const cmd = b.command(action);
      const answer = b.submit(cmd);
      if (answer.error) throw Error(answer.error);
      await persist(acceptedBattleCommand(run, b, cmd));
    }
    if (b.result) active = undefined;
  }
  return {
    run,
    campaign,
    initialEvents: saved ? [] : initial?.events,
    active,
    launch,
    settings: fixture.settings,
    persist,
    repo,
    async reset() {
      await tail.catch(() => {});
      await repo.remove('normal');
      localStorage.removeItem(key);
      location.reload();
    },
    async inspect() {
      await tail;
      const start = performance.now();
      const snap = await repo.exportSnapshot('normal');
      const exported = performance.now();
      const copy = (await repo.load('normal'))!.session.state;
      const b = copy.battleJournal?.pending ? restoreBattle(copy) : undefined;
      return JSON.stringify(
        encodePortableJson({
          writeMs,
          exportMs: exported - start,
          replayMs: performance.now() - exported,
          bytes: new TextEncoder().encode(JSON.stringify(snap)).length,
          ordinal: copy.nextActionId,
          npcLevel: copy.battleJournal?.pending?.npcLevel,
          phase: copy.phase,
          actor: b?.active,
          turn: b?.turn,
          ap: b?.ap,
          required: b?.required,
          last: copy.actionJournal.at(-1),
          stand: b?.lastStand,
          sequence: b?.sequence,
          receipts: copy.battleJournal?.receipts,
        }),
      );
    },
  };
}
