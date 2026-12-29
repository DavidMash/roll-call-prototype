import { encounterHandIds } from '../game/hands';
import { legalHandCombinations } from '../game/selection';
import { attachLedger, ledgerForState } from '../game/ledger';
import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { it, expect } from 'vitest';
import { dungeonReview } from './dungeonReview';
import { guardianLaunch } from './king';
import { openEncounter, restoreBattle, acceptedBattleCommand } from '../game/battlePersistence';
import { battlePlays } from '../game/battleAvailability';
import { TeamBattle } from '../game/teamBattle';
import { Resolver } from '../game/effects';
import { snapshotRuleset, rulesRevision, CURRENT_RULES_REVISION } from '../game/rulesRevision';
import { dispatch, validateAction } from '../game/engine';
import { acknowledgeBattle } from '../game/battlePersistence';
import { observeBattle } from '../game/npcObservation';
import { planNpc } from '../game/npcController';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { syncActiveDiceProjection } from '../game/inventory';
import { activeEncounterDice } from '../game/bosses';
import { journey } from './camp/journey';
import { normalizeGameState } from '../game/engine';
import { encodePortableJson, decodePortableJson } from '../game/portableJson';

it.each([2, 3, 4, 5, 6, 7])('uses physical order with %i Dice', (n) => {
  const s = dungeonReview(n),
    order = [...s.diceInventory.roster];
  s.round++;
  const r = new Resolver(s);
  r.startRound(false, 'forward', 'warden');
  s.target = 10n ** 20n;
  for (let i = 1; i <= n; i++) {
    expect(s.boss).toMatchObject({ activeDieIds: order.slice(0, i), startingDieId: 41 });
    expect(activeEncounterDice(s).map((d) => d.id)).toEqual(order.slice(0, i));
    expect(dispatch(s, { type: 'UNLOCK_WARDEN_DIE', dieId: 9 }).error).toBeTruthy();
    if (i === n) break;
    const acts = encounterHandIds(s)
      .filter((h) => !s.consumed.includes(h))
      .flatMap((hand) =>
        legalHandCombinations(s, hand).map((dieIds) => ({ type: 'PLAY' as const, hand, dieIds })),
      );
    const play = acts.find((a) => a.hand !== 'chance') ?? acts[0];
    expect(play).toBeTruthy();
    const result = dispatch(s, play);
    expect(result.error).toBeUndefined();
    Object.assign(s, result.state);
  }
});
it.each([30, 31] as const)('reconstructs revision %i', (rev) => {
  const s = dungeonReview(5, rev, true);
  const { battle: b } = openEncounter(s, guardianLaunch(s));
  if (b instanceof TeamBattle) throw Error('unexpected ally');
  expect(!!b.status('human').dungeon).toBe(rev === 30);
  if (rev === 30) {
    b.submit(b.command({ type: 'UNLOCK_WARDEN_DIE', dieId: 36 }));
    acceptedBattleCommand(s, b, b.lastCommand!);
  }
  const plays = battlePlays(b.inspect('human').board);
  expect(plays.length).toBeGreaterThan(0);
  b.submit(b.command(plays[0]));
  acceptedBattleCommand(s, b, b.lastCommand!);
  const stored = decodePortableJson(encodePortableJson(s)) as typeof s;
  attachLedger(stored, structuredClone(ledgerForState(s)));
  normalizeGameState(stored);
  const restored = restoreBattle(stored);
  expect(restored.inspect('human').board.boss).toMatchObject({
    activeDieIds: rev === 30 ? [36, 41] : [41, 9],
  });
  expect(CURRENT_RULES_REVISION).toBe(23);
  expect(rulesRevision(snapshotRuleset(rev))).toBe(rev);
});
it.each([30, 31] as const)(
  'walks and authoritatively replays the Dungeon v%i',
  (revision) => {
    const { run } = journey('clock-22', revision, 'right', 'leg-18');
    const challenge = { ...dailyChallengeAt(Date.now(), snapshotRuleset(revision)), seed: 'clock-22' };
    const replay = replayDailyActions(challenge, run.state.actionJournal).state;
    expect(replay.gold).toBe(run.state.gold);
    expect(replay.rngState).toEqual(run.state.rngState);
    expect(replay.battleJournal?.receipts.map((r) => r.result)).toEqual(
      run.state.battleJournal?.receipts.map((r) => r.result),
    );
    expect(
      run.state.actionJournal.some(
        (a) => a.type === 'BATTLE' && a.op === 'move' && a.command.action.type === 'UNLOCK_WARDEN_DIE',
      ),
    ).toBe(revision === 30);
    expect(run.state.phase === 'lost' || run.state.round === 17).toBe(true);
  },
  20000,
);

it('keeps unlocked identities through a reorder and ignores Free Plays', () => {
  const s = dungeonReview();
  s.round++;
  const r = new Resolver(s);
  r.startRound(false, 'forward', 'warden');
  s.target = 10n ** 20n;
  s.diceInventory.roster = [18, 53, 41, 36, 9];
  syncActiveDiceProjection(s);
  r.play('chance', [41], 'freePlay');
  expect(s.boss).toMatchObject({ activeDieIds: [41] });
  const hand = encounterHandIds(s).find((h) => h !== 'chance' && legalHandCombinations(s, h).length)!;
  r.play(hand, [41]);
  expect(s.boss).toMatchObject({ activeDieIds: [41, 18] });
});

it('recovers the opening before playback and resets physical locks on a compulsory retry', () => {
  const s = dungeonReview(2);
  const launch = guardianLaunch(s);
  const { battle: b } = openEncounter(s, launch);
  if (b instanceof TeamBattle) throw Error('unexpected ally');
  expect(restoreBattle(s).inspect('human').board.boss).toMatchObject({ activeDieIds: [41] });
  for (let i = 0; i < 96 && !b.result; i++) {
    const board = b.inspect('human').board;
    const reroll = board.dice
      .map((d) => ({ type: 'MANUAL_REROLL' as const, dieIds: [d.id] }))
      .find((a) => !validateAction(board, a));
    const move =
      b.active === 'opponent'
        ? planNpc(observeBattle(b), launch.controller).action
        : (battlePlays(board)[0] ?? reroll);
    if (!move) throw Error('No legal move');
    const cmd = b.command(move);
    expect(b.submit(cmd).error).toBeFalsy();
    acceptedBattleCommand(s, b, cmd);
  }
  expect(b.result?.outcome).toBe('defeat');
  acknowledgeBattle(s, b.result!.id);
  unlockFixtureShop(s);
  const retry = openEncounter(s, guardianLaunch(s)).battle;
  expect(retry.inspect('human').board.boss).toMatchObject({ activeDieIds: [41], startingDieId: 41 });
});
