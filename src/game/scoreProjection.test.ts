import { expect, it } from 'vitest';
import { goalProjection, fitScoreText } from './scoreProjection';
import { battleProjection } from '../dev/battleProjection';
import { CompetitiveBattle } from './battle';
import { configuredBattle, fixtureSettings, equipHuman } from '../dev/battleFixtures';
import { kingdomFixture } from '../dev/kingdoms/fixtures';
import { battlePlays } from './battleAvailability';
import { dispatch, newRun } from './engine';
import { canonicalPlayPreview } from './playPreview';
import { emptySelection, selectBoardHand, toggleBoardDie } from './selection';
import { formatExactScore } from './copy';

it('keeps exact endpoints while clamping only the visible Goal segment', () => {
  const n = 10n ** 405n;
  expect(goalProjection(4500n, 10000n, 7700n)).toEqual({ endpoint: 7700n, from: 45, to: 77, reaches: false });
  for (const endpoint of [n, n + 1n, n * 99n])
    expect(goalProjection(n / 2n, n, endpoint)).toEqual({ from: 50, to: 100, endpoint, reaches: true });
  const exactTarget = formatExactScore(10n ** 24n + 25n ** 12n);
  expect(fitScoreText(exactTarget)).toBe(exactTarget);
  expect(fitScoreText(formatExactScore(n))).toBe('1.000e405');
  expect(goalProjection(0n, 100n, null)).toBeNull();
  expect(goalProjection(50n, 100n, 50n)).toBeNull();
  expect(goalProjection(51n, 100n, 50n)).toBeNull();
});
it('uses signed positions across center and preserves huge deficits outside both End Zones', () => {
  const n = 10n ** 405n;
  expect(battleProjection('human', n + 4000n, n + 6000n, 10000n, 7500n)).toMatchObject({
    position: 77.5,
    difference: 5500n,
  });
  expect(battleProjection('opponent', 6000n, 4000n, 10000n, 7500n)).toMatchObject({
    position: 22.5,
    difference: -5500n,
  });
  expect(battleProjection('opponent', 0n, 10n, 100n, n)).toMatchObject({
    position: 0,
    threatens: true,
    difference: -n - 10n,
  });
  expect(battleProjection('human', 0n, n, 100n, 1n)).toMatchObject({ position: 0, remaining: n - 100n });
  expect(battleProjection('human', 0n, 0n, 100n, 0n)).toBeNull();
});
it.each([
  [3000n, 2001n],
  [5000n, 1n],
  [5001n, 0n],
  [25000n, 0n],
])('recovery after %s is strict for both participants', (score, remaining) => {
  for (const side of ['opponent', 'human'] as const) {
    const projected = battleProjection(
      side,
      side === 'opponent' ? 15000n : 0n,
      side === 'human' ? 15000n : 0n,
      10000n,
      score,
    );
    expect(projected).toMatchObject({ remaining, threatens: score === 25000n });
  }
});
it.each(['round', 'treasury', 'trial'] as const)(
  'projection matches a manual %s receipt without changing future resolution',
  (scene) => {
    const state =
      scene === 'round'
        ? newRun('projections').state
        : kingdomFixture('clockwork', scene, true, scene === 'treasury' ? 'mint' : undefined).state;
    const before = structuredClone(state);
    const sel = selectBoardHand(state, emptySelection(), 'chance');
    expect(sel.hand).toBe('chance');
    const action = { type: 'PLAY', hand: 'chance', dieIds: sel.dieIds } as const;
    const expected = dispatch(structuredClone(state), action);
    expect(expected.error).toBeUndefined();
    const score = canonicalPlayPreview(state, 'chance', sel.dieIds).score;
    for (let i = 0; i < 10; i++) {
      const pick = selectBoardHand(state, emptySelection(), 'chance');
      toggleBoardDie(state, pick, pick.dieIds[0]);
      goalProjection(
        state.score,
        state.target,
        state.score + canonicalPlayPreview(state, 'chance', pick.dieIds).score,
      );
    }
    expect(state).toEqual(before);
    const actual = dispatch(state, action);
    expect(actual.state).toEqual(expected.state);
    expect(actual.events.find((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')?.amount).toBe(
      score,
    );
  },
);
it.each(['pair', 'density', 'forged', 'free', 'rogue'])(
  'repeated %s inspection preserves both boards, commands, AP and score receipts',
  (build) => {
    const settings = fixtureSettings('Equal boards');
    equipHuman(settings, build);
    settings.upgrades = { quicken: 2, flurry: true };
    const battle = new CompetitiveBattle(configuredBattle(settings));
    const before = battle.serialize(),
      boards = [battle.inspect('human'), battle.inspect('opponent')],
      ap = battle.ap;
    const play = battlePlays(boards[0].board).find((a) => a.hand === (build === 'pair' ? 'pair' : 'chance'))!;
    const project = () => battle.preview('human', play.hand, play.dieIds, play.qualificationClaims);
    const preview = project();
    if (build === 'pair') {
      expect(preview.score).toBe(6n);
      expect(preview.projectsFlurry).toBe(true);
    }
    for (let i = 0; i < 10; i++)
      battleProjection('human', boards[0].board.score, boards[1].board.score, battle.endZone, project().score);
    expect(battle.serialize()).toEqual(before);
    expect(battle.ap).toEqual(ap);
    expect([battle.inspect('human'), battle.inspect('opponent')]).toEqual(boards);
    const result = battle.submit(battle.command(play));
    expect(result.error).toBeUndefined();
    expect(result.events.find((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')?.amount).toBe(
      preview.score,
    );
  },
);

it('does not forecast extra random Jumping Bean Hands', () => {
  const settings = fixtureSettings('Equal boards');
  settings.seed = 'jump2';
  settings.zone = '101';
  settings.human.dice = [[['jumpingBean', 1]], [['jumpingBean', 1]], [['jumpingBean', 1]]];
  const battle = new CompetitiveBattle(configuredBattle(settings));
  const play = battlePlays(battle.inspect('human').board).find((a) => a.hand === 'chance')!;
  const preview = battle.preview('human', play.hand, play.dieIds);
  expect(preview.score).toBe(10n);
  const events = battle.submit(battle.command(play)).events;
  expect(events.filter((e) => e.type === 'HAND_SCORE_FINALIZED').map((e) => e.amount)).toEqual([10n, 1n]);
});
