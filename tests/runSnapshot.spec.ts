import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { MAX_CLOUD_SAVE_REQUEST_BYTES } from '../server/accountApi';

async function modulePage(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto('/@vite/client');
  return page;
}

test('portable snapshot restores a committed mid-round run in a fresh browser with matching next RNG', async ({ browser }) => {
  const sourceContext = await browser.newContext();
  const destinationContext = await browser.newContext();
  try {
    const source = await modulePage(sourceContext);
    const transfer = await source.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch, newRun } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      const initial = newRun('snapshot-browser-mid-round');
      initial.state.target = 2n ** 200n + 123n;
      await repository.commit('normal', initial.session, [initial.ledgerChunk]);
      const committed = dispatch(initial.state, { type: 'MANUAL_REROLL', dieIds: [0, 1] });

      // Deliberately do not await the commit before requesting the export.
      const committing = repository.commit('normal', committed.session, [committed.ledgerChunk]);
      const exporting = repository.exportSnapshot('normal');
      await committing;
      const snapshot = await exporting;
      const next = dispatch(committed.state, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
      return {
        json: JSON.stringify(snapshot),
        current: {
          faces: committed.state.dice.map((die: { face: string }) => die.face),
          score: committed.state.score.toString(), gold: committed.state.gold, temper: committed.state.temper,
          rerolls: committed.state.manualRerollsRemaining, actionId: committed.state.nextActionId,
        },
        next: { faces: next.dice.map((die: { face: string }) => die.face), rngState: next.rngState },
      };
    });

    const destination = await modulePage(destinationContext);
    const restored = await destination.evaluate(async (payload) => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      await repository.importSnapshot(JSON.parse(payload), { replaceExisting: false });
      const state = (await repository.load('normal'))!.session.state;
      const next = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
      return {
        current: {
          faces: state.dice.map((die: { face: string }) => die.face), score: state.score.toString(),
          gold: state.gold, temper: state.temper, rerolls: state.manualRerollsRemaining,
          actionId: state.nextActionId, target: state.target.toString(), targetType: typeof state.target,
        },
        next: { faces: next.dice.map((die: { face: string }) => die.face), rngState: next.rngState },
      };
    }, transfer.json);

    expect(restored.current).toMatchObject(transfer.current);
    expect(restored.current.target).toBe((2n ** 200n + 123n).toString());
    expect(restored.current.targetType).toBe('bigint');
    expect(restored.next).toEqual(transfer.next);
  } finally {
    await sourceContext.close();
    await destinationContext.close();
  }
});

test('portable snapshot restores a pending Special Offer and commits its effect once', async ({ browser }) => {
  const sourceContext = await browser.newContext();
  const destinationContext = await browser.newContext();
  try {
    const source = await modulePage(sourceContext);
    const transfer = await source.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { newRun } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      const initial = newRun('snapshot-browser-offer', { next: () => .25 });
      initial.state.round = 3;
      initial.state.phase = 'specialOffer';
      initial.state.shop = null;
      initial.state.roundSummary = null;
      initial.state.flameSelection = null;
      initial.state.specialOffer = { offers: [{ id: 901, type: 'carePackage' }], acquired: false };
      await repository.commit('normal', initial.session, [initial.ledgerChunk]);
      return { json: JSON.stringify(await repository.exportSnapshot('normal')),
        offers: initial.state.specialOffer.offers };
    });

    const destination = await modulePage(destinationContext);
    const result = await destination.evaluate(async (payload) => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      await repository.importSnapshot(JSON.parse(payload), { replaceExisting: false });
      const before = (await repository.load('normal'))!.session.state;
      const accepted = dispatch(before, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 901 });
      await repository.commit('normal', accepted.session, [accepted.ledgerChunk]);
      const after = (await repository.load('normal'))!.session.state;
      return {
        offers: before.specialOffer?.offers,
        rerolls: after.specialOfferEffects.carePackageRerolls,
        actions: after.actionJournal.filter((action: { type: string }) => action.type === 'CHOOSE_SPECIAL_OFFER').length,
        advancedBy: after.nextActionId - before.nextActionId,
      };
    }, transfer.json);

    expect(result.offers).toEqual(transfer.offers);
    expect(result).toMatchObject({ rerolls: 3, actions: 1, advancedBy: 1 });
  } finally {
    await sourceContext.close();
    await destinationContext.close();
  }
});

test('reports JSON transport sizes for an early and long ledger-heavy committed run', async ({ page }) => {
  await page.goto('/@vite/client');
  const sizes = await page.evaluate(async () => {
    // @ts-expect-error Vite serves these browser-only module paths.
    const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
    // @ts-expect-error Vite serves these browser-only module paths.
    const { dispatch, newRun } = await import('/src/game/engine.ts');
    // @ts-expect-error Vite serves these browser-only module paths.
    const { Resolver } = await import('/src/game/effects.ts');
    // @ts-expect-error Vite serves these browser-only module paths.
    const { sessionForState, chunkForResolution } = await import('/src/game/ledger.ts');
    const repository = new IndexedDbRunRepository();
    const initial = newRun('snapshot-size-measurement', { next: () => .25 }, {rulesRevision:23});
    await repository.commit('normal', initial.session, [initial.ledgerChunk]);
    let started = performance.now();
    const earlySnapshot = await repository.exportSnapshot('normal');
    const earlyExportMs = performance.now() - started;
    started = performance.now();
    const earlyJson = JSON.stringify(earlySnapshot);
    const earlySerializeMs = performance.now() - started;

    let state = initial.state;
    new Resolver(state, { next: () => .25 }).openShop();
    const chunks = [chunkForResolution(state, null, null, 0)];
    const actionCount = 2_000;
    for (let index = 0; index < actionCount; index++) {
      const stage = state.shop?.stage === 'shop' ? 'train' : 'shop';
      const next = dispatch(state, { type: 'SET_SHOP_STAGE', stage });
      if (next.error) throw new Error(next.error);
      chunks.push(next.ledgerChunk);
      state = next.state;
    }
    await repository.commit('normal', sessionForState(state), chunks);
    started = performance.now();
    const longSnapshot = await repository.exportSnapshot('normal');
    const longExportMs = performance.now() - started;
    started = performance.now();
    const longJson = JSON.stringify(longSnapshot);
    const longSerializeMs = performance.now() - started;
    const uploadJson = JSON.stringify({ accountId: 'measurement-account', expectedRevision: 1,
      expectedRunId: longSnapshot?.runId, runId: longSnapshot?.runId,
      writeId: '00000000-0000-4000-8000-000000000000', snapshot: longSnapshot });
    const bytes = (text: string) => new TextEncoder().encode(text).byteLength;
    return { earlyBytes: bytes(earlyJson), longBytes: bytes(longJson), uploadBytes: bytes(uploadJson),
      earlyExportMs, longExportMs,
      earlySerializeMs, longSerializeMs, actions: longSnapshot?.committedActionId };
  });
  console.log(`portable snapshot sizes: ${JSON.stringify(sizes)}`);
  expect(sizes.actions).toBe(2_000);
  expect(sizes.longBytes).toBeGreaterThan(sizes.earlyBytes);
  expect(sizes.uploadBytes).toBeLessThan(MAX_CLOUD_SAVE_REQUEST_BYTES);
});

test('IndexedDB rejects invalid or unauthorized imports without changing the saved run', async ({ page }) => {
  await page.goto('/@vite/client');
  const result = await page.evaluate(async () => {
    // @ts-expect-error Vite serves these browser-only module paths.
    const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
    // @ts-expect-error Vite serves these browser-only module paths.
    const { newRun } = await import('/src/game/engine.ts');
    const repository = new IndexedDbRunRepository();
    const existing = newRun('snapshot-preserved-destination');
    await repository.commit('normal', existing.session, [existing.ledgerChunk]);
    const valid = await repository.exportSnapshot('normal');
    const attempts: unknown[] = [null, { ...structuredClone(valid), ruleset: 'future-ruleset' }];
    const incomplete = structuredClone(valid)!;
    incomplete.chunks.pop();
    attempts.push(incomplete);
    const errors: string[] = [];
    for (const attempt of attempts) {
      try { await repository.importSnapshot(attempt, { replaceExisting: true }); }
      catch (error) { errors.push(error instanceof Error ? error.message : String(error)); }
    }
    try { await repository.importSnapshot(valid, { replaceExisting: false }); }
    catch (error) { errors.push(error instanceof Error ? error.message : String(error)); }
    const loaded = await repository.load('normal');
    return { errors, seed: loaded?.session.state.seed, runId: loaded?.session.ledger.runId,
      expectedRunId: existing.session.ledger.runId };
  });
  expect(result.errors).toHaveLength(4);
  expect(result.errors.join('\n')).toContain('ruleset is incompatible');
  expect(result.errors.join('\n')).toContain('chunk set is incomplete');
  expect(result.errors.join('\n')).toContain('replacement was not authorized');
  expect(result).toMatchObject({ seed: 'snapshot-preserved-destination', runId: result.expectedRunId });
});

test('sync exports reuse appended chunks and invalidate them when another tab replaces the same run', async ({ page }) => {
  await page.goto('/@vite/client');
  const result = await page.evaluate(async () => {
    // @ts-expect-error Vite serves browser modules at these paths.
    const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
    // @ts-expect-error Vite serves browser modules at these paths.
    const { newRun, dispatch } = await import('/src/game/engine.ts');
    const first = new IndexedDbRunRepository(), other = new IndexedDbRunRepository();
    const options = { reuseHistory: true };
    const initial = newRun('cache-fork');
    await first.commit('normal', initial.session, [initial.ledgerChunk]);
    const original = await first.exportSnapshot('normal', options);
    const left = dispatch(initial.state, { type: 'MANUAL_REROLL', dieIds: [0] });
    await first.commit('normal', left.session, [left.ledgerChunk]);
    const appended = await first.exportSnapshot('normal', options);
    await other.importSnapshot(original, { replaceExisting: true });
    const right = dispatch((await other.load('normal')).session.state, { type: 'MANUAL_REROLL', dieIds: [1] });
    await other.commit('normal', right.session, [right.ledgerChunk]);
    const replaced = await first.exportSnapshot('normal', options);
    return { reused: original.chunks[0] === appended.chunks[0], action: replaced.chunks[1].action,
      matches: JSON.stringify(replaced) === JSON.stringify(await other.exportSnapshot('normal')) };
  });
  expect(result).toEqual({ reused: true, action: { type: 'MANUAL_REROLL', dieIds: [1] }, matches: true });
});
