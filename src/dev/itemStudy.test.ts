import { it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dailyChallengeAt, replayDailyActions } from '../../server/dailyRunVerifier';
import { snapshotRuleset } from '../game/rulesRevision';
import { journey } from './camp/journey';

it.runIf(process.env.POCKET_STUDY)(
  'records first actual installs through three Chapters',
  () => {
    const rows = [];
    const seeds = [
      'castle-87',
      'castle-44',
      'clock-22',
      'dispatch-147',
      'roll-1ulvv9w-1gxjgop',
      'road-0',
      'castle-1',
      'castle-2',
      'castle-3',
      'castle-4',
      'castle-5',
      'castle-6',
    ];
    for (const seed of seeds.slice(0, Number(process.env.POCKET_STUDY))) {
      for (const policy of ['buy', 'pass'] as const) {
        try {
          const {
            run: { state: s },
            metrics: m,
          } = journey(seed, 29, 'right', 'leg-19', policy);
          if (seed === 'castle-87') {
            const challenge = { ...dailyChallengeAt(Date.UTC(2026, 11, 28), snapshotRuleset(29)), seed };
            expect(replayDailyActions(challenge, s.actionJournal).state.itemInventory).toEqual(
              s.itemInventory,
            );
          }
          const quest = s.quests?.contracts.at(-1);
          const row = {
            seed,
            policy,
            round: s.round,
            phase: s.phase,
            clears: m.clears,
            won: m.won,
            quest: quest?.character,
            arrival: quest?.arrival,
            outcome: quest?.stage,
            installs: m.installs,
            capacity: s.itemInventory.capacity,
            sold: s.actionJournal.filter((a) => a.type === 'SELL_ITEM' || a.type === 'RESOLVE_PELT').length,
          };
          rows.push(row);
          console.log('CASE', JSON.stringify(row));
        } catch (e) {
          console.log('STOP', seed, policy, String(e));
        }
      }
    }
    mkdirSync('artifacts/phase-7d3d', { recursive: true });
    writeFileSync('artifacts/phase-7d3d/study.json', JSON.stringify(rows, null, 2));
    expect(rows.length).toBe(Math.min(seeds.length, Number(process.env.POCKET_STUDY)) * 2);
  },
  180000,
);
