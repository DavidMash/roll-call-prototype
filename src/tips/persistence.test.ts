import { describe, expect, it } from 'vitest';
import {
  claimGuestTipSeen, loadTipSeen, tipsAccountProgressKey, TIPS_PROGRESS_CLAIM_KEY,
  TIPS_PROGRESS_STORAGE_KEY,
} from './persistence';

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe('tip progress persistence', () => {
  it('migrates and unions legacy run acknowledgments, including both Shop variants', () => {
    const storage = new MemoryStorage();
    storage.setItem(TIPS_PROGRESS_STORAGE_KEY, JSON.stringify({ version: 1, runs: {
      first: { acknowledged: ['welcome', 'first-shop'] },
      second: { acknowledged: ['round-goal', 'welcome'] },
    } }));
    expect(loadTipSeen(storage)).toEqual([
      'first-shop/buy-die@1', 'first-shop/train-or-save@1', 'round-goal@1', 'welcome@1',
    ]);
    expect(JSON.parse(storage.getItem(TIPS_PROGRESS_STORAGE_KEY)!)).toMatchObject({ version: 2 });
  });

  it('claims guest history once and isolates another account', () => {
    const storage = new MemoryStorage();
    storage.setItem(TIPS_PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, seen: ['welcome@1'] }));
    expect(claimGuestTipSeen(storage, 'alice')).toEqual(['welcome@1']);
    expect(JSON.parse(storage.getItem(TIPS_PROGRESS_CLAIM_KEY)!)).toEqual({ version: 1, accountId: 'alice' });
    expect(claimGuestTipSeen(storage, 'bob')).toEqual([]);
    expect(loadTipSeen(storage, tipsAccountProgressKey('alice'))).toEqual(['welcome@1']);
  });
});
