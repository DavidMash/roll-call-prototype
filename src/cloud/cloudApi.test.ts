import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SavePlaytestNoteInput } from '../../server/runExplorer';
import { savePlaytestNoteWithArchive } from './cloudApi';

describe('playtest note archive fallback', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('registers an unknown run and retries the same idempotent note', async () => {
    const bodies: string[] = [];
    const fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(String(init?.body));
      return bodies.length === 1
        ? new Response(JSON.stringify({ error: 'run_not_owned' }), { status: 403 })
        : new Response(JSON.stringify({ note: { ...JSON.parse(String(init?.body)), createdAt: 123 } }), { status: 201 });
    });
    vi.stubGlobal('fetch', fetch);
    const ensureArchived = vi.fn(async () => undefined);
    const input: SavePlaytestNoteInput = {
      id: '50000000-0000-4000-8000-000000000001', runId: 'unregistered-run', scope: 'mid_run',
      round: 3, screen: 'shop:train', latestActionId: 12, body: 'Keep this text.', reaction: 'positive',
    };

    const saved = await savePlaytestNoteWithArchive('alice', input, ensureArchived);

    expect(ensureArchived).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(bodies[1]).toBe(bodies[0]);
    expect(saved).toMatchObject(input);
  });
});
