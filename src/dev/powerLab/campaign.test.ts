import { test, expect } from 'vitest';
import { checkpoint } from './checkpoint';
import { pilot } from './model';
import { resumeLesson } from '../alliedTrial';
import { TeamBattle } from '../../game/teamBattle';
import { observeBattle } from '../../game/npcObservation';
import { planNpc } from '../../game/npcController';
import { cloneGameState } from '../../game/ledger';
import { participantLoadout } from '../participantFixture';
import { ParticipantEncounter } from '../../game/participants';
import { progressionPower } from '../../game/npcPower';
import { newRun, dispatch } from '../../game/engine';
import {
  acknowledgeBattle,
  replayBattleStep,
  acceptedBattleCommand,
  openEncounter,
} from '../../game/battlePersistence';
import { MemoryRunRepository } from '../../game/runRepository';
import { guardCamp } from '../guardianFixture';
import { guardianLaunch } from '../king';
import { snapshotRuleset, rulesRevision } from '../../game/rulesRevision';
import { canonicalPlayPreview } from '../../game/playPreview';
import { themes } from '../../game/npcPower';

test('revision boundary and Kingdom equipment', () => {
  for (const rev of [23, 30, 31, 32, 33, 34] as const) {
    const s = guardCamp('clockwork', 0, undefined, 7, undefined, rev);
    expect(rulesRevision(snapshotRuleset(rev))).toBe(rev);
    delete s.shop!.arrival;
    const before = cloneGameState(s);
    const launch = guardianLaunch(s),
      { battle: b, resolution } = openEncounter(s, launch);
    const step = resolution.ledgerChunk.action!;
    if (step.type !== 'BATTLE') throw Error('Expected battle entry');
    const replay = replayBattleStep(before, step, guardianLaunch(before));
    expect(replay.state.battleJournal).toEqual(s.battleJournal);
    const g = b.configuration.opponent;
    if (rev < 34) expect(g).toEqual(launch.offer.opponent);
    else expect(g.levels).toMatchObject({ smallStraight: 5, ones: 2 });
    expect(b.inspect('human').board.participant?.npcPower).toBeUndefined();
  }
  for (const [i, name] of Object.keys(themes).entries()) {
    const key = [2, 5, 7, 10, 15, 16, 20][i] + '-' + name;
    const a = checkpoint(key).run.state.battleJournal!.flight!.offer.opponent;
    expect(a).toEqual(checkpoint(key).run.state.battleJournal!.flight!.offer.opponent);
    expect(a.npcPower).toBeDefined();
    expect(a.levels![a.signature!.hand]).toBe(i === 0 ? 3 : i === 1 ? 4 : 5);
  }
}, 30000);
for (const key of [
  'earned',
  '1-clockwork',
  '2-clockwork',
  '5-draconian-ally',
  '7-militant',
  '10-hypnotized',
  '15-clockwork',
  '16-corrupted',
  '20-feudal',
  '30-draconian',
  '50-vassalized',
  '100-clockwork',
  'police',
  'failed',
  'hexer',
  'enforcer',
  '5-clockwork-win',
  '5-clockwork-loss',
]) {
  test(
    'campaign checkpoint ' + key,
    async () => {
      const { run, chunks } = checkpoint(key);
      const repo = new MemoryRunRepository();
      await repo.commit('normal', run.session, chunks);
      const s = run.state;
      expect(s.rulesRevision).toBe(34);
      const f = s.battleJournal!.flight!;
      expect(f).toBeDefined();
      const b = resumeLesson(s);
      const p = b.inspect('opponent').board.participant!.npcPower;
      if (key === '1-clockwork') expect(p).toBeUndefined();
      else expect(p).toBeDefined();
      if (key === '5-draconian-ally')
        expect(b instanceof TeamBattle && b.inspect('ally').board.participant?.npcPower?.exact).toBe('150');
      const stands: string[] = [];
      let savedStand = false;
      for (let i = 0; i < 72 && !b.result; i++) {
        if (i === 1 || (!savedStand && b.lastStand)) {
          if (b.lastStand) savedStand = true;
          const other = new MemoryRunRepository();
          await other.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
            replaceExisting: false,
          });
          const restored = resumeLesson((await other.load('normal'))!.session.state);
          expect(restored.configuration.opponent).toEqual(b.configuration.opponent);
          expect([restored.turn, restored.required, restored.active]).toEqual([b.turn, b.required, b.active]);
        }
        const actor = b.active!,
          board = b.inspect(actor as 'opponent' | 'human').board;
        if (b.lastStand) stands.push(actor + '@' + b.turn);
        const a =
          actor === 'human'
            ? pilot(b)
            : b instanceof TeamBattle
              ? null
              : planNpc(observeBattle(b), f.controller).action;
        if (b instanceof TeamBattle) {
          if (a) b.human(b.ticket(), a);
          else b.step();
        } else {
          const r = b.submit(b.command(a!));
          expect(r.error).toBeFalsy();
          if (a?.type === 'PLAY' && actor === 'opponent') {
            expect(r.events.find((e) => e.type === 'HAND_SCORE_FINALIZED')?.handScore?.finalScore).toBe(
              canonicalPlayPreview(board, a.hand, a.dieIds, 0, a.qualificationClaims).score,
            );
          }
        }
        const next = acceptedBattleCommand(s, b, b.lastCommand!);
        await repo.commit('normal', next.session, [next.ledgerChunk]);
      }
      expect(b.result).toBeTruthy();
      expect(s.battleJournal!.receipts.at(-1)?.power?.opponent).toEqual(p?.exact);
      const copy = new MemoryRunRepository();
      await copy.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
        replaceExisting: false,
      });
      expect((await copy.load('normal'))!.session.state.battleJournal).toEqual(s.battleJournal);
      if (key === '5-clockwork-loss' || key === '5-draconian-ally') {
        let again = acknowledgeBattle(s, b.result!.id).state;
        if (again.shop?.arrival) {
          const ack = dispatch(again, { type: 'ACK_CAMP', visitId: again.shop.visitId! });
          expect(ack.error).toBeFalsy();
          again = ack.state;
        }
        const next = openEncounter(again, guardianLaunch(again)).battle;
        expect(next.configuration.opponent).toEqual(b.configuration.opponent);
        expect(again.battleJournal?.pending?.attempt).toBe(2);
        expect(again.battleJournal?.flight?.team?.ally).toEqual(f.team?.ally);
      }
      console.log('journey', key, s.seed, b.result!.outcome, b.result!.reason, b.turn, stands.join(','));
    },
    30000,
  );
}
test('opening Jumping Bean Free Play uses the scoring owner and historical revision', () => {
  function open(rulesRevision: 33 | 34) {
    const state = newRun('bean', undefined, { rulesRevision }).state;
    const human = { ...participantLoadout(), origin: { state, additional: true, runId: 'bean' } };
    const bean = participantLoadout([[['jumpingBean', 1]]], [1]);
    const opponent = { ...bean, npcPower: progressionPower(12, 'Guardian', '#fff') };
    const b = new ParticipantEncounter('bean', state.seed, human, opponent, 12, 1600n, bean);
    const score = (participantId: 'opponent' | 'ally') => b.inspect({ encounterId: 'bean', participantId }).board.score;
    return [score('opponent'), score('ally')];
  }
  const [base, ally] = open(33);
  expect(base).toBeGreaterThan(0n);
  expect(open(34)).toEqual([4n * base, ally]);
});
