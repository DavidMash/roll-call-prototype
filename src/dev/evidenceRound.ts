import type { GameState } from '../game/types';
import type { RunHistoryV2Event } from '../game/runHistoryV2';
export function appendEvidenceRound(
  state: GameState,
  round: number,
  flames: readonly { instanceId: number; factor: number }[],
  scores: readonly { dieIds: number[]; awarded?: bigint; hand?: 'ones' | 'twos' }[] = [{ dieIds: [0] }],
): void {
  const timelineId = state.historyV2TimelineId;
  scores.forEach((item, handIndex) => {
    const factor = flames.reduce((product, flame) => product * flame.factor, 1);
    const awarded = item.awarded ?? BigInt(Math.round(100 * factor));
    state.historyV2.push({
      kind: 'hand_scored',
      seq: state.nextHistorySeq++,
      round,
      attempt: 1,
      actionId: state.nextActionId++,
      timelineId,
      scorePackageId: `test:${round}:${handIndex}`,
      rootPlayId: `test:${round}:${handIndex}`,
      parentPlayId: null,
      hand: item.hand ?? 'ones',
      level: 1,
      playSource: 'manual',
      selectedDice: item.dieIds,
      scoringDice: [],
      scoreOccurrences: item.dieIds.map((dieId, index) => ({
        id: `s:${round}:${handIndex}:${index}`,
        rootId: `s:${round}:${handIndex}:${index}`,
        dieId,
        cause: 'play_selection',
        originallySelected: true,
        playerSelected: true,
        additional: false,
        suppressedEffects: [],
      })),
      consumed: true,
      score: {
        infernoMultiplier: 1n,
        finalPips: 100,
        handMult: 1,
        finalMult: 1,
        finalXMult: factor,
        bossFactor: 1,
        raw: awarded.toString(),
        awarded,
        rounding: { mode: 'nearest_integer', delta: '0' },
      },
      roundScore: { before: 0n, afterAward: awarded, after: awarded },
      pipsContributions: [],
      resolvedDicePips: [],
      multContributions: [],
      xMultContributions: flames.map((flame) => ({
        sourceId: 'ultimate',
        origin: 'bonfire',
        factor: flame.factor,
        sourceInstanceId: flame.instanceId,
      })),
      sideEffects: [],
    } as unknown as RunHistoryV2Event);
  });
  state.historyV2.push({
    kind: 'round_attempt_finished',
    seq: state.nextHistorySeq++,
    round,
    attempt: 1,
    actionId: state.nextActionId++,
    timelineId,
    outcome: 'cleared',
    score: 1_000n,
    target: 1n,
    boss: null,
    livesBefore: 3,
    livesAfter: 3,
  } as RunHistoryV2Event);
}
