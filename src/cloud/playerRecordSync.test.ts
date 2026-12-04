import { describe, expect, it } from 'vitest';
import type { PlayerRecords } from '../game/playerRecords';
import { emptyPlayerRecords, mergePlayerRecords } from '../game/playerRecords';
import { newRun } from '../game/engine';
import { MemoryRunRepository, type PortableRunSnapshot, type RunRepository } from '../game/runRepository';
import type { PlayerRecordApi } from './cloudApi';
import { PlayerRecordCoordinator } from './playerRecordSync';

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

async function snapshot(seed: string, score: bigint, round: number): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const resolution = newRun(seed);
  resolution.state.score = score; resolution.state.round = round; resolution.state.stats.roundReached = round;
  await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  return (await repository.exportSnapshot('normal'))!;
}

const settle = () => new Promise(resolve => setTimeout(resolve, 10));

describe('player record sync', () => {
  it('claims guest records once, isolates account caches, and loads both maxima in a fresh browser', async () => {
    let current = await snapshot('guest-record', 999999999999999999999999n, 3);
    const repository = { exportSnapshot: async () => current } as unknown as RunRepository;
    const remote = new Map<string, PlayerRecords>([['alice', { highestScore: '10', furthestRoundReached: 14 }]]);
    const api: PlayerRecordApi = {
      async getRecords(accountId) { return remote.get(accountId) ?? emptyPlayerRecords(); },
      async mergeRecords(accountId, records) {
        const merged = mergePlayerRecords(remote.get(accountId) ?? emptyPlayerRecords(), records);
        remote.set(accountId, merged); return merged;
      },
    };
    const storage = new MemoryStorage();
    const coordinator = new PlayerRecordCoordinator(storage, api, repository);
    await coordinator.committed();
    coordinator.bindAccount('alice');
    await settle();
    expect(coordinator.snapshot).toEqual({ highestScore: '999999999999999999999999', furthestRoundReached: 14 });

    coordinator.bindAccount('bob');
    await settle();
    expect(coordinator.snapshot).toEqual(emptyPlayerRecords());
    expect(remote.get('bob')).toEqual(emptyPlayerRecords());

    coordinator.bindAccount(null);
    current = await snapshot('new-guest-record', 1000000000000000000000000n, 20);
    await coordinator.committed();
    coordinator.bindAccount('bob');
    await settle();
    expect(remote.get('bob')).toEqual({ highestScore: '1000000000000000000000000',
      furthestRoundReached: 20 });

    const fresh = new PlayerRecordCoordinator(new MemoryStorage(), api, repository);
    fresh.bindAccount('alice');
    await settle();
    expect(fresh.snapshot).toEqual({ highestScore: '999999999999999999999999', furthestRoundReached: 14 });
    coordinator.dispose(); fresh.dispose();
  });
});
