import { describe, expect, it } from 'vitest';
import { infernoBattleUpgrades, generateInfernoRewardSelection } from '../game/infernoRewards';
import { addressedRng } from '../game/rng';
import { Resolver } from '../game/effects';
import { itemRewardScope } from '../game/itemRewards';
import { chunkForResolution } from '../game/ledger';
import { dispatch, newRun } from '../game/engine';
import { MemoryRunRepository, type PortableRunSnapshot } from '../game/runRepository';
import { CloudApiError, type CloudSaveApi, type RemoteSave } from './cloudApi';
import { compareSaves, reconcileSave } from './reconcileSave';
import { CloudSaveCoordinator } from './cloudSync';
import { applyNpcInteraction, resolveInteraction } from '../game/npcProgression';

async function runSnapshot(seed: string, rerolls = 0, offer = false): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  let resolution = newRun(seed);
  if (offer) {
    resolution.state.round = 3; resolution.state.phase = 'specialOffer'; resolution.state.shop = null;
    resolution.state.roundSummary = null; resolution.state.flameSelection = null;
    resolution.state.specialOffer = { offers: [{ id: 901, type: 'carePackage' }], acquired: false };
  }
  await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  for (let index = 0; index < rerolls; index++) {
    resolution = dispatch(resolution.state, { type: 'MANUAL_REROLL', dieIds: [index] });
    await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  }
  return (await repository.exportSnapshot('normal'))!;
}

async function localWith(snapshot: PortableRunSnapshot): Promise<MemoryRunRepository> {
  const repository = new MemoryRunRepository();
  await repository.importSnapshot(snapshot, { replaceExisting: false });
  return repository;
}

async function waitFor(check: () => boolean): Promise<void> {
  for (let index = 0; index < 100; index++) {
    if (check()) return;
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  throw new Error('Condition was not reached.');
}

class AccountCloudApi implements CloudSaveApi {
  offline = false;
  loseNextResponse = false;
  readonly records = new Map<string, RemoteSave>();
  readonly writes: Array<{ account: string; writeId: string; runId: string }> = [];
  readonly lastWrite = new Map<string, { writeId: string; save: RemoteSave }>();

  async getActiveSave(accountId: string): Promise<RemoteSave | null> {
    if (this.offline) throw new TypeError('offline');
    return this.records.get(accountId) ?? null;
  }
  async putActiveSave(input: Parameters<CloudSaveApi['putActiveSave']>[0]): Promise<RemoteSave> {
    const account = input.accountId;
    this.writes.push({ account, writeId: input.writeId, runId: input.runId });
    if (this.offline) throw new TypeError('offline');
    const replay = this.lastWrite.get(account);
    if (replay?.writeId === input.writeId) return replay.save;
    const current = this.records.get(account) ?? null;
    if ((current?.revision ?? 0) !== input.expectedRevision || (current?.runId ?? null) !== input.expectedRunId)
      throw new CloudApiError(409, 'revision_conflict', current);
    const save = { revision: input.expectedRevision + 1, runId: input.runId,
      snapshot: input.snapshot, updatedAt: Date.now() };
    this.records.set(account, save);
    this.lastWrite.set(account, { writeId: input.writeId, save });
    if (this.loseNextResponse) { this.loseNextResponse = false; throw new TypeError('response lost'); }
    return save;
  }
}

describe('cloud save coordinator', () => {
  it('recognizes identical saves, continuations in either direction, and unequal branches', async () => {
    const base = await runSnapshot('same-seed');
    const advance = async (initial: PortableRunSnapshot, dieId: number) => {
      const repo = await localWith(initial);
      const next = dispatch((await repo.load('normal'))!.session.state, { type: 'MANUAL_REROLL', dieIds: [dieId] });
      await repo.commit('normal', next.session, [next.ledgerChunk]);
      return (await repo.exportSnapshot('normal'))!;
    };
    const first = await advance(base, 0), second = await advance(first, 1);
    expect(compareSaves(structuredClone(base), base)).toBe('identical');
    expect(compareSaves(base, second)).toBe('cloud');
    expect(compareSaves(second, first)).toBe('local');
    expect(compareSaves(await advance(base, 2), second)).toBe('diverged');
    expect(compareSaves(await runSnapshot('same-seed'), base)).toBe('different_run');
    const changed = structuredClone(base);
    Object.assign(changed.session.state as object, { lives: 1 });
    expect(compareSaves(changed, base)).toBe('different_state');

    const repo = await localWith(base);
    const originalImport = repo.importSnapshot.bind(repo);
    repo.importSnapshot = async (snap, options) => {
      const concurrent = dispatch((await repo.load('normal'))!.session.state, { type: 'MANUAL_REROLL', dieIds: [2] });
      await repo.commit('normal', concurrent.session, [concurrent.ledgerChunk]);
      await originalImport(snap, options);
    };
    expect(await reconcileSave(repo, 'normal', second, () => true)).toMatchObject({ kind: 'conflict', reason: 'diverged' });
    expect((await repo.exportSnapshot('normal'))!.committedActionId).toBe(1);
  });

  it.each([21,22,23] as const)('keeps a guest growth receipt through account binding and a fresh device import v%i',async(rulesRevision)=>{
    const local=new MemoryRunRepository();
    const r=newRun('guest-npc',undefined,{rulesRevision});
    r.state.npcProgression.education={pair:{baseline:5,chapter:1,level:1}};
    const receipt={sequence:1,chapter:1,source:'fixture',target:'Hunter',growth:1,favor:-1} as const;
    expect(applyNpcInteraction(r.state,receipt,'Hunter')).toBe(true);
    const decision={chapter:1,sequence:2,source:'delivery'} as const;
    const rules={delivery:{actor:'Cartel',outcome:'completed',changes:[{target:'Cartel',favor:1},{target:'Enforcer',growth:1}]}} as const;
    expect(resolveInteraction(r.state,decision,rules)).toBe(true);
    await local.commit('normal',r.session,[r.ledgerChunk]);
    const api=new AccountCloudApi();
    const first=new CloudSaveCoordinator(local,api,()=>undefined);
    await first.bindAccount('alice');
    await waitFor(()=>first.snapshot.status==='saved');
    const remote=new MemoryRunRepository();
    const second=new CloudSaveCoordinator(remote,api,()=>undefined);
    await second.bindAccount('alice');
    const copy=(await remote.load('normal'))!.session.state;
    expect(copy.rulesRevision).toBe(rulesRevision);
    expect(copy.npcProgression).toEqual(r.state.npcProgression);
    expect(copy.quests?.favor.hunter).toBe(-1);
    expect(copy.quests?.favor.cartel).toBe(1);
    expect(resolveInteraction(copy,decision,rules)).toBe(false);
    expect(applyNpcInteraction(copy,receipt,'Hunter')).toBe(false);
  });

  it('uploads the latest committed guest run immediately when an account binds', async () => {
    const local = await localWith(await runSnapshot('guest-mid-run', 1));
    const api = new AccountCloudApi();
    const coordinator = new CloudSaveCoordinator(local, api, () => undefined);
    await coordinator.bindAccount('alice');
    await waitFor(() => coordinator.snapshot.status === 'saved');
    expect(api.records.get('alice')?.snapshot.committedActionId).toBe(1);
    expect(api.writes).toHaveLength(1);
  });

  it('imports a fresh-browser cloud run and preserves next RNG and a pending offer', async () => {
    const source = await localWith(await runSnapshot('cloud-rng', 1));
    const sourceState = (await source.load('normal'))!.session.state;
    const expectedNext = dispatch(sourceState, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
    const api = new AccountCloudApi();
    api.records.set('alice', { revision: 4, runId: sourceState.seed + ':unused',
      snapshot: (await source.exportSnapshot('normal'))!, updatedAt: Date.now() });
    api.records.get('alice')!.runId = api.records.get('alice')!.snapshot.runId;
    const destination = new MemoryRunRepository();
    let imported = 0;
    const coordinator = new CloudSaveCoordinator(destination, api, () => { imported++; });
    await coordinator.bindAccount('alice');
    const restored = (await destination.load('normal'))!.session.state;
    const restoredNext = dispatch(restored, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
    expect(imported).toBe(1);
    expect(restoredNext.rngState).toBe(expectedNext.rngState);
    expect(restoredNext.dice.map(die => die.value)).toEqual(expectedNext.dice.map(die => die.value));

    const offerSnapshot = await runSnapshot('cloud-offer', 0, true);
    api.records.set('bob', { revision: 1, runId: offerSnapshot.runId, snapshot: offerSnapshot, updatedAt: Date.now() });
    const offerDestination = new MemoryRunRepository();
    const offerCoordinator = new CloudSaveCoordinator(offerDestination, api, () => undefined);
    await offerCoordinator.bindAccount('bob');
    const offer = (await offerDestination.load('normal'))!.session.state;
    const accepted = dispatch(offer, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 901 }).state;
    expect(offer.specialOffer?.offers).toEqual([{ id: 901, type: 'carePackage' }]);
    expect(accepted.specialOfferEffects.carePackageRerolls).toBe(3);
    expect(accepted.actionJournal.filter(action => action.type === 'CHOOSE_SPECIAL_OFFER')).toHaveLength(1);
  });

  it('retries an uncertain write with the same write ID', async () => {
    const local = await localWith(await runSnapshot('lost-response', 1));
    const api = new AccountCloudApi();
    api.loseNextResponse = true;
    const coordinator = new CloudSaveCoordinator(local, api, () => undefined);
    await coordinator.bindAccount('alice');
    await waitFor(() => coordinator.snapshot.status === 'offline');
    expect(api.records.get('alice')?.revision).toBe(1);
    const firstWriteId = api.writes[0].writeId;
    coordinator.retry();
    await waitFor(() => coordinator.snapshot.status === 'saved');
    expect(api.writes.map(write => write.writeId)).toEqual([firstWriteId, firstWriteId]);
    expect(api.records.get('alice')?.revision).toBe(1);
  });

  it('pauses an offline device when another device advances the revision', async () => {
    const base = await runSnapshot('shared-offline');
    const local = await localWith(base);
    const api = new AccountCloudApi();
    api.records.set('alice', { revision: 1, runId: base.runId, snapshot: base, updatedAt: Date.now() });
    const coordinator = new CloudSaveCoordinator(local, api, () => undefined);
    await coordinator.bindAccount('alice');
    const state = (await local.load('normal'))!.session.state;
    const progressed = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [0] });
    await local.commit('normal', progressed.session, [progressed.ledgerChunk]);
    api.offline = true;
    await coordinator.committed();
    await waitFor(() => coordinator.snapshot.status === 'offline');

    const other = await localWith(base);
    const otherState = (await other.load('normal'))!.session.state;
    const otherProgress = dispatch(otherState, { type: 'MANUAL_REROLL', dieIds: [1] });
    await other.commit('normal', otherProgress.session, [otherProgress.ledgerChunk]);
    api.records.set('alice', { revision: 2, runId: base.runId,
      snapshot: (await other.exportSnapshot('normal'))!, updatedAt: Date.now() });
    api.offline = false;
    coordinator.retry();
    await waitFor(() => coordinator.snapshot.status === 'conflict');
    expect(coordinator.snapshot.conflict?.reason).toBe('diverged');
    expect((await local.load('normal'))!.session.state.dice.map(die => die.value))
      .toEqual(progressed.state.dice.map(die => die.value));
  });

  it('retries a stale revision against the accepted history and includes later local commits', async () => {
    const base = await runSnapshot('stale-write');
    const repo = await localWith(base);
    const api = new AccountCloudApi();
    const remote = { revision: 1, runId: base.runId, snapshot: base, updatedAt: Date.now() };
    api.records.set('alice', remote);
    const coordinator = new CloudSaveCoordinator(repo, api, () => undefined);
    await coordinator.bindAccount('alice');
    api.offline = true;
    for (const id of [0, 1]) {
      const next = dispatch((await repo.load('normal'))!.session.state, { type: 'MANUAL_REROLL', dieIds: [id] });
      await repo.commit('normal', next.session, [next.ledgerChunk]);
      await coordinator.committed();
      await waitFor(() => coordinator.snapshot.status === 'offline');
    }
    api.records.set('alice', { ...remote, revision: 2 });
    api.offline = false;
    coordinator.retry();
    await waitFor(() => api.records.get('alice')?.revision === 3);
    expect(api.records.get('alice')?.snapshot.committedActionId).toBe(2);
    expect(coordinator.snapshot.conflict).toBeNull();
  });

  it('pauses an oversized cloud upload while keeping the local run playable', async () => {
    const local = await localWith(await runSnapshot('oversized-local-run', 1));
    let writes = 0;
    const api: CloudSaveApi = {
      async getActiveSave() { return null; },
      async putActiveSave() { writes++; throw new CloudApiError(413, 'save_too_large'); },
    };
    const coordinator = new CloudSaveCoordinator(local, api, () => undefined);
    await coordinator.bindAccount('alice');
    await waitFor(() => coordinator.snapshot.status === 'too-large');
    expect(coordinator.snapshot.message).toContain('still saved and playable on this device');
    expect(writes).toBe(1);

    const state = (await local.load('normal'))!.session.state;
    const progressed = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [2] });
    await local.commit('normal', progressed.session, [progressed.ledgerChunk]);
    await coordinator.committed();
    expect(writes).toBe(1);
    expect((await local.load('normal'))!.session.state.nextActionId).toBe(progressed.state.nextActionId);

    coordinator.retry();
    await waitFor(() => writes === 2);
  });

  it('invalidates old-account work before loading another account', async () => {
    const alice = await runSnapshot('alice-private');
    const bob = await runSnapshot('bob-private');
    const api = new AccountCloudApi();
    api.records.set('alice', { revision: 1, runId: alice.runId, snapshot: alice, updatedAt: Date.now() });
    api.records.set('bob', { revision: 1, runId: bob.runId, snapshot: bob, updatedAt: Date.now() });
    const destination = new MemoryRunRepository();
    const coordinator = new CloudSaveCoordinator(destination, api, () => undefined);
    await coordinator.bindAccount('alice');
    expect((await destination.load('normal'))!.session.state.seed).toBe('alice-private');
    await destination.remove('normal');
    await coordinator.bindAccount('bob');
    expect((await destination.load('normal'))!.session.state.seed).toBe('bob-private');
    expect(api.writes).toHaveLength(0);
  });

  it('keeps both different runs intact until the player confirms a conflict choice', async () => {
    const localSnapshot = await runSnapshot('keep-local-choice', 1);
    const cloudSnapshot = await runSnapshot('load-cloud-choice', 1);
    const local = await localWith(localSnapshot);
    const api = new AccountCloudApi();
    api.records.set('alice', { revision: 3, runId: cloudSnapshot.runId,
      snapshot: cloudSnapshot, updatedAt: Date.now() });
    let imported = 0;
    const coordinator = new CloudSaveCoordinator(local, api, () => { imported++; });
    await coordinator.bindAccount('alice');
    expect(coordinator.snapshot.status).toBe('conflict');
    expect((await local.load('normal'))!.session.state.seed).toBe('keep-local-choice');
    expect(api.records.get('alice')?.snapshot.runId).toBe(cloudSnapshot.runId);

    await coordinator.chooseLocal();
    await waitFor(() => coordinator.snapshot.status === 'saved');
    expect(api.records.get('alice')?.revision).toBe(4);
    expect(api.records.get('alice')?.runId).toBe(localSnapshot.runId);
    expect((await local.load('normal'))!.session.state.seed).toBe('keep-local-choice');
    expect(imported).toBe(0);

    const secondLocal = await localWith(localSnapshot);
    api.records.set('alice', { revision: 5, runId: cloudSnapshot.runId,
      snapshot: cloudSnapshot, updatedAt: Date.now() });
    const cloudCoordinator = new CloudSaveCoordinator(secondLocal, api, () => { imported++; });
    await cloudCoordinator.bindAccount('alice');
    expect(cloudCoordinator.snapshot.status).toBe('conflict');
    await cloudCoordinator.chooseCloud();
    expect((await secondLocal.load('normal'))!.session.state.seed).toBe('load-cloud-choice');
    expect(api.records.get('alice')?.runId).toBe(cloudSnapshot.runId);
    expect(imported).toBe(1);
  });

  it('never rebinds an in-flight upload to a newly selected account', async () => {
    const local = await localWith(await runSnapshot('account-bound-upload', 1));
    let releaseAlice!: () => void;
    const aliceGate = new Promise<void>(resolve => { releaseAlice = resolve; });
    const writes: Array<{ account: string; runId: string }> = [];
    const api: CloudSaveApi = {
      async getActiveSave() { return null; },
      async putActiveSave(input) {
        const account = input.accountId;
        writes.push({ account, runId: input.runId });
        if (account === 'alice') await aliceGate;
        return { revision: 1, runId: input.runId, snapshot: input.snapshot, updatedAt: Date.now() };
      },
    };
    const coordinator = new CloudSaveCoordinator(local, api, () => undefined);
    await coordinator.bindAccount('alice');
    await waitFor(() => writes.length === 1);
    await coordinator.bindAccount('bob');
    await waitFor(() => writes.length === 2 && coordinator.snapshot.status === 'saved');
    releaseAlice();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(writes.map(write => write.account)).toEqual(['alice', 'bob']);
    expect(coordinator.snapshot.accountId).toBe('bob');
  });

  it('resumes a Chapter rewind from cloud without refunding the spent machine', async () => {
    const {rewindCamp} = await import('../dev/inferno/rewind');
    const {chunkForResolution,sessionForState} = await import('../game/ledger');
    const s = rewindCamp();
    const local = new MemoryRunRepository();
    await local.commit('normal', sessionForState(s), [chunkForResolution(s,null,null,0)]);
    const action = {type:'ACTIVATE_ITEM',itemId:s.itemInventory.slots[0]!.id} as const;
    const rewind = dispatch(s,action);
    expect(rewind.error).toBeFalsy();
    await local.commit('normal',rewind.session,[rewind.ledgerChunk]);
    const api = new AccountCloudApi();
    const upload = new CloudSaveCoordinator(local,api,()=>undefined);
    await upload.bindAccount('alice');
    await waitFor(()=>upload.snapshot.status==='saved');
    const device = new MemoryRunRepository();
    await new CloudSaveCoordinator(device,api,()=>undefined).bindAccount('alice');
    const copy = (await device.load('normal'))!.session.state;
    expect(copy.chapterOpening).toEqual(rewind.state.chapterOpening);
    expect(copy.diceInventory).toEqual(rewind.state.diceInventory);
    expect(copy.itemInventory.slots.filter(Boolean)).toHaveLength(0);
    expect(dispatch(copy,action).error).toBeTruthy();
  });

  it('keeps competitive Inferno claims through portable cloud import and rejects a duplicate', async () => {
    const initial = newRun('powers-121');
    const s = initial.state;
    s.infernoRewards.competitivePowers = true;
    s.infernoRewards.pending = generateInfernoRewardSelection(s, addressedRng(s.seed, 'offer.inferno', 1), 2);
    s.infernoRewards.screenCount = 1;
    s.phase = 'infernoReward';
    const local = new MemoryRunRepository();
    await local.commit('normal', initial.session, [initial.ledgerChunk]);
    const action = { type: 'CHOOSE_INFERNO_REWARD', offerId: 'quicken' } as const;
    const first = dispatch(s, action);
    expect(first.error).toBeFalsy();
    await local.commit('normal', first.session, [first.ledgerChunk]);
    const api = new AccountCloudApi();
    const upload = new CloudSaveCoordinator(local, api, () => undefined);
    await upload.bindAccount('alice');
    await waitFor(() => upload.snapshot.status === 'saved');
    const remote = new MemoryRunRepository();
    await new CloudSaveCoordinator(remote, api, () => undefined).bindAccount('alice');
    const copy = (await remote.load('normal'))!.session.state;
    expect(copy.infernoRewards).toEqual(first.state.infernoRewards);
    expect(dispatch(copy, action).error).toBeTruthy();
    const next = dispatch(copy, { type: 'CHOOSE_INFERNO_REWARD', offerId: 'flurry' });
    expect(infernoBattleUpgrades(next.state.infernoRewards)).toEqual({ quicken: 1, flurry: true });
  });

  it('uploads and restores a partially claimed screen and resumes its remaining selection once', async () => {
    const initial = newRun('cloud-multi-reward');
    new Resolver(initial.state).openItemReward({ source: 'quest', heading: 'QUEST REWARDS', allowance: 2, continuation: 'openShop' });
    const local = new MemoryRunRepository();
    // The fixture opens the earned reward inside the initial action's ledger chunk.
    await local.commit('normal', initial.session, [chunkForResolution(initial.state, null, null, 0)]);
    const screen = initial.state.specialOffer!;
    const first = dispatch(initial.state, { type: 'CHOOSE_SPECIAL_OFFER', scope: itemRewardScope(screen), offerId: screen.offers[0].id });
    expect(first.error).toBeFalsy();
    await local.commit('normal', first.session, [first.ledgerChunk]);
    const remote = new AccountCloudApi();
    const upload = new CloudSaveCoordinator(local, remote, () => undefined);
    await upload.bindAccount('alice');
    await waitFor(() => upload.snapshot.status === 'saved');
    const empty = new MemoryRunRepository();
    const download = new CloudSaveCoordinator(empty, remote, () => undefined);
    await download.bindAccount('alice');
    const state = (await empty.load('normal'))!.session.state;
    expect(state.specialOffer).toEqual(first.state.specialOffer);
    expect(state.itemInventory).toEqual(first.state.itemInventory);
    expect(state.specialOfferRepetition).toEqual(first.state.specialOfferRepetition);
    const command = { type: 'CHOOSE_SPECIAL_OFFER', scope: itemRewardScope(state.specialOffer!), offerId: screen.offers[2].id } as const;
    const next = dispatch(state, command);
    expect(next.error).toBeFalsy();
    expect(next.state.phase).toBe('shop');
    expect(next.state.itemInventory.slots.filter(Boolean)).toHaveLength(2);
    expect(dispatch(next.state, command).error).toBeTruthy();
  });
});
