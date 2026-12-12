import { describe, expect, it } from 'vitest';
import type { AccountTipProgress } from '../../server/tipProgressStore';
import { TIPS_ENABLED_STORAGE_KEY } from '../uiSettings';
import { saveTipSeen, tipsAccountEnabledDirtyKey, tipsAccountEnabledKey,
  TIPS_PROGRESS_STORAGE_KEY } from '../tips/persistence';
import type { TipProgressApi } from './cloudApi';
import { TipProgressCoordinator } from './tipProgressSync';

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

class TipApiMock implements TipProgressApi {
  readonly values = new Map<string, AccountTipProgress>();
  failNextGet = false;
  getCalls = 0;
  getProgress(accountId: string) {
    this.getCalls++;
    if (this.failNextGet) {
      this.failNextGet = false;
      return Promise.reject(new TypeError('offline'));
    }
    return Promise.resolve(this.read(accountId));
  }
  mergeSeen(accountId: string, seen: readonly string[]) {
    const current = this.read(accountId);
    const next = { ...current, seen: [...new Set([...current.seen, ...seen])].sort() };
    this.values.set(accountId, next); return Promise.resolve(next);
  }
  setEnabled(accountId: string, enabled: boolean) {
    const next = { ...this.read(accountId), enabled };
    this.values.set(accountId, next); return Promise.resolve(next);
  }
  private read(accountId: string): AccountTipProgress {
    return structuredClone(this.values.get(accountId) ?? { seen: [], enabled: null });
  }
}

describe('TipProgressCoordinator', () => {
  it('unions guest and remote history while the established account preference wins', async () => {
    const storage = new MemoryStorage();
    saveTipSeen(storage, ['welcome@1'], TIPS_PROGRESS_STORAGE_KEY);
    storage.setItem(TIPS_ENABLED_STORAGE_KEY, 'false');
    const api = new TipApiMock();
    api.values.set('alice', { seen: ['round-goal@1'], enabled: true });
    const coordinator = new TipProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);
    expect([...coordinator.snapshot.seen].sort()).toEqual(['round-goal@1', 'welcome@1']);
    expect(coordinator.snapshot.enabled).toBe(true);
    expect(api.values.get('alice')?.seen).toEqual(['round-goal@1', 'welcome@1']);
    coordinator.dispose();
  });

  it('persists acknowledged lessons and preference changes without sharing them with another account', async () => {
    const storage = new MemoryStorage();
    const api = new TipApiMock();
    const coordinator = new TipProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);
    coordinator.markSeen('play-hand@1');
    coordinator.setEnabled(false);
    await expect.poll(() => api.values.get('alice')).toEqual({ seen: ['play-hand@1'], enabled: false });
    coordinator.bindAccount('bob');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);
    expect([...coordinator.snapshot.seen]).toEqual([]);
    expect(coordinator.snapshot.enabled).toBe(true);
    coordinator.dispose();
  });

  it('keeps additional acknowledgments made while a previous batch is in flight', async () => {
    const storage = new MemoryStorage();
    const api = new TipApiMock();
    const coordinator = new TipProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);
    const original = api.mergeSeen.bind(api);
    let release!: () => void;
    const delay = new Promise<void>(resolve => { release = resolve; });
    let pending = false;
    api.mergeSeen = async (account, keys) => { pending = true; await delay; return original(account, keys); };
    coordinator.markSeen('read-score@1');
    await expect.poll(() => pending).toBe(true);
    coordinator.markSeen('used-hands@1');
    coordinator.markSeen('reroll-dice@1');
    release();
    await expect.poll(() => api.values.get('alice')?.seen).toEqual(['read-score@1', 'reroll-dice@1', 'used-hands@1']);
    expect(coordinator.snapshot.seen.size).toBe(3);
    coordinator.dispose();
  });

  it('keeps local changes through a network failure and retries them', async () => {
    const storage = new MemoryStorage();
    const api = new TipApiMock();
    const coordinator = new TipProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);

    api.failNextGet = true;
    const callsBeforeChange = api.getCalls;
    coordinator.markSeen('round-goal@1');
    coordinator.setEnabled(false);
    await expect.poll(() => api.getCalls).toBeGreaterThan(callsBeforeChange);
    expect([...coordinator.snapshot.seen]).toContain('round-goal@1');
    expect(coordinator.snapshot.enabled).toBe(false);

    coordinator.retry();
    await expect.poll(() => api.values.get('alice')).toEqual({ seen: ['round-goal@1'], enabled: false });
    coordinator.dispose();
  });

  it('retries an offline account preference after a reload before accepting the remote value', async () => {
    const storage = new MemoryStorage();
    const api = new TipApiMock();
    api.values.set('alice', { seen: [], enabled: true });
    storage.setItem(tipsAccountEnabledKey('alice'), 'false');
    storage.setItem(tipsAccountEnabledDirtyKey('alice'), 'true');

    const coordinator = new TipProgressCoordinator(storage, api);
    coordinator.bindAccount('alice');
    await expect.poll(() => coordinator.snapshot.ready).toBe(true);
    expect(coordinator.snapshot.enabled).toBe(false);
    expect(api.values.get('alice')?.enabled).toBe(false);
    expect(storage.getItem(tipsAccountEnabledDirtyKey('alice'))).toBe('false');
    coordinator.dispose();
  });
});
