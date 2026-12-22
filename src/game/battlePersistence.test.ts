import { fixtureAction } from '../dev/characters/questFixtures';
import { savePersistedRun, loadPersistedRun } from './persistence';
import { verifyFixture } from '../../worker/battleVerification';
import { it, expect } from 'vitest';
import { cases, recoveryCases, recoveryFixture } from '../dev/integratedFixtures';
import { fixtureChunks } from '../dev/battleRecovery';
import { acceptedBattleCommand, acknowledgeBattle, openBattle, restoreBattle } from './battlePersistence';
import { MemoryRunRepository, validatePortableRunSnapshot } from './runRepository';
import { sessionForState } from './ledger';
import { planNpc } from './npcController';
import { observeBattle } from './npcObservation';
import { battlePlays } from './battleAvailability';
import { encodePortableJson } from './portableJson';
import type { CompetitiveBattle, BattleAction } from './battle';
import { dispatch } from './engine';
import { currentQuest } from './quests';

function view(b: CompetitiveBattle) {
  return encodePortableJson([
    b.turn,
    b.active,
    b.ap,
    b.flurryTriggered,
    b.lastStand,
    b.required,
    b.difference,
    b.endZone,
    ...(['human', 'opponent'] as const).map((id) => {
      const { board: s, inventory, quests } = b.inspect(id);
      return [
        s.score,
        s.gold,
        s.temper,
        s.lives,
        s.handLevels,
        s.dice,
        s.dieRoundState,
        s.consumed,
        s.manualRerollsRemaining,
        s.itemInventory,
        s.prey,
        s.flameSlots,
        s.chargeXMult,
        s.participant?.pressure,
        s.scoreWagers,
        inventory,
        quests,
        b.status(id).stage,
      ].map((x) => x ?? null);
    }),
  ]);
}

for (const name of [...cases, ...recoveryCases])
  it(
    'portable battle interruptions ' + name,
    async () => {
      const { run, launch } = recoveryFixture(name);
      const repo = new MemoryRunRepository();
      await repo.commit('normal', sessionForState(run), fixtureChunks(run));
      const initialBytes = JSON.stringify(await repo.exportSnapshot('normal')).length;
      const { battle: b, resolution: first } = openBattle(run, launch);
      await repo.commit('normal', first.session, [first.ledgerChunk]);
      const moves = [];
      const metric = [];
      for (let i = 0; i < 80; i++) {
        const snapshot = (await repo.exportSnapshot('normal'))!;
        const begin = performance.now();
        const wire = JSON.stringify(snapshot);
        const elapsed = performance.now() - begin;
        const other = new MemoryRunRepository();
        const start = performance.now();
        await other.importSnapshot(JSON.parse(wire), { replaceExisting: false });
        const copy = (await other.load('normal'))!.session.state;
        expect(copy.npcProgression).toEqual(run.npcProgression);
        metric.push([new TextEncoder().encode(wire).length, performance.now() - start, elapsed]);
        if (b.result) {
          if (name === 'allIn' || name === 'allInMiss') {
            expect(b.events.flatMap(r=>r.history)).toContainEqual(expect.objectContaining({
              kind:'all_in',phase:'resolved',success:name==='allIn'
            }));
          }
          if (name === 'doubleOrNothing') {
            expect(moves).toContain('ACCEPT_DOUBLE_OR_NOTHING');
            expect(b.events.flatMap(r=>r.history).some(e=>e.kind==='double_or_nothing' && e.phase==='redeemed')).toBe(true);
          }
          expect(copy.battleJournal).toEqual(run.battleJournal);
          if (name === 'stalemate') {
            expect(b.result).toMatchObject({reason:'stalemate', outcome:'defeat', outstanding:true});
            expect(copy.battleJournal!.receipts).toHaveLength(1);
            expect(copy.lives).toBe(b.result.livesBefore - 1);
          }
          if (
            [
              'trial',
              'stalemate',
              'allIn','allInMiss','doubleOrNothing','fullOfGrace',
              'retry',
              'intercept',
              'interceptEscape',
              'additional',
              'stand',
              'counter',
              'formation',
              'hunterAP',
              'huge',
              'afterFlurry',
              'chapter',
            ].includes(name)
          ) {
            const actions = JSON.parse(JSON.stringify(copy.actionJournal));
            const daily = verifyFixture({ name, actions });
            // Fresh Daily replay allocates its own server run id.
            for (const receipt of daily.state.battleJournal!.receipts)
              receipt.runId = copy.battleJournal!.receipts[0].runId;
            expect(encodePortableJson(daily.state.battleJournal)).toEqual(
              encodePortableJson(copy.battleJournal),
            );
            if (name === 'formation') {
              actions[1].command.action = { type: 'MANUAL_REROLL', dieIds: [1] };
              expect(() => verifyFixture({ name, actions })).toThrow(/pinned controller/);
            }
          }
          expect(copy.gold).toBe(run.gold);
          expect(copy.lives).toBe(run.lives);
          expect(copy.temper).toBe(run.temper);
          expect(copy.phase).toBe(run.phase);
          expect(copy.quests).toEqual(run.quests);
          expect(dispatch(copy, { type: 'NEXT_ROUND' }).error).toBeTruthy();
          const ack = acknowledgeBattle(copy, b.result.id);
          expect(() => acknowledgeBattle(copy, b.result!.id)).toThrow();
          await other.commit('normal', ack.session, [ack.ledgerChunk]);
          validatePortableRunSnapshot(await other.exportSnapshot('normal'));
          if (name === 'retry' || name === 'stalemate') {
            let s = copy;
            for (let i = 0; i < 5; i++) {
              const a = fixtureAction(s)!;
              if (a.type === 'RETRY_ROUND') break;
              const next = dispatch(s, a);
              expect(next.error).toBeFalsy();
              s = next.state;
            }
            const second = openBattle(s, launch);
            const verified = verifyFixture({ name, actions: JSON.parse(JSON.stringify(s.actionJournal)) });
            expect(view(restoreBattle(verified.state))).toEqual(view(second.battle));
            expect(verified.state.battleJournal?.pending?.attempt).toBe(2);
          }
          break;
        }
        if (i === 1 || ['allIn','allInMiss','doubleOrNothing','fullOfGrace'].includes(name)) {
          let data = '';
          const store = {
            setItem: (_k: string, s: string) => {
              data = s;
            },
            getItem: () => data,
          };
          expect(savePersistedRun(store, copy)).toBe(true);
          expect(view(restoreBattle(loadPersistedRun(store, copy.seed)!))).toEqual(view(b));
        }
        const restored = restoreBattle(copy);
        expect(view(restored)).toEqual(view(b));
        const { board, quests } = b.inspect(b.active);
        const q = quests && currentQuest({ quests });
        const choices = battlePlays(board);
        let action: BattleAction;
        if (b.active === 'opponent') action = planNpc(observeBattle(b), launch.controller).action;
        else if ((name === 'allIn' || name === 'allInMiss') && i === 0) action = {type:'TOGGLE_ALL_IN'};
        else if (b.wagerDecision) action = i === 1 ? {type:'ACCEPT_DOUBLE_OR_NOTHING'} : {type:'DECLINE_DOUBLE_OR_NOTHING',reason:'ignored'};
        else if (q?.hunt?.pendingRound)
          action = { type: 'RESOLVE_PELT', questId: q.id, round: q.hunt.pendingRound, decision: 'sell' };
        else if (i === 0 && (name.endsWith('Escape') || name === 'fairy' || name === 'active'))
          action = {
            type: 'ACTIVATE_ITEM',
            itemId: board.itemInventory.slots.find((s) => s?.state === 'held')!.id,
          };
        else if (choices.length) action = choices.find((a) => a.hand === 'chance') ?? choices[0];
        else if (b.status('human').stage === 'recovery') action = { type: 'DECLINE_RECOVERY' };
        else action = { type: 'MANUAL_REROLL', dieIds: [board.dice[0].id] };
        const cmd = b.command(action);
        moves.push(action.type);
        expect(restored.submit(cmd).error).toBeFalsy();
        expect(b.submit(cmd).error).toBeFalsy();
        expect(restored.submit(cmd).error).toBeTruthy();
        const step = acceptedBattleCommand(run, b, cmd);
        acceptedBattleCommand(copy, restored, cmd);
        expect(copy.battleJournal).toEqual(run.battleJournal);
        expect(restored.result).toEqual(b.result);
        await repo.commit('normal', step.session, [step.ledgerChunk]);
      }
      console.log(
        'RECOVERY',
        name,
        metric.length,
        Math.max(...metric.map((m) => m[0])),
        Math.round(Math.max(...metric.map((m) => m[1]))),
        moves.join(','),
        initialBytes,
        metric[0][0],
        Math.max(...metric.map((m) => m[2])),
      );
      expect(b.result).toBeTruthy();
    },
    90000,
  );

it('rejects corrupt controller, incomplete ledger, stale attempts and divergent position', () => {
  for (const key of ['sequence', 'version', 'position', 'identity'] as const) {
    const { run, launch } = recoveryFixture('trial');
    openBattle(run, launch);
    const f = run.battleJournal!.flight!;
    if (key === 'identity') run.battleJournal!.pending!.id += 'stale';
    else if (key === 'position') f.position = '[]';
    else f[key]++;
    expect(() => restoreBattle(run)).toThrow();
  }
});
