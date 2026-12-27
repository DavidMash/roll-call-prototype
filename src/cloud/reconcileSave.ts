import { LocalSaveChanged, type PortableRunSnapshot, type RunRepository, type RunSlot } from '../game/runRepository';
import { sameSaveValue, sharedChunkCount } from './saveTransfer';

export type SaveConflictReason = 'different_run' | 'diverged' | 'different_state';

export function compareSaves(local: PortableRunSnapshot, cloud: PortableRunSnapshot) {
  if (local.slot !== cloud.slot || local.runId !== cloud.runId) return 'different_run';
  const shared = sharedChunkCount(local, cloud);
  if (!shared || shared !== Math.min(local.chunks.length, cloud.chunks.length)) return 'diverged';
  if (local.chunks.length === cloud.chunks.length)
    return sameSaveValue(local.session, cloud.session) ? 'identical' : 'different_state';
  return local.chunks.length > cloud.chunks.length ? 'local' : 'cloud';
}

type Reconciliation =
  | { kind: 'saved' | 'imported' | 'cancelled' }
  | { kind: 'upload'; local: PortableRunSnapshot }
  | { kind: 'conflict'; local: PortableRunSnapshot; reason: SaveConflictReason };

export async function reconcileSave(repository: RunRepository, slot: RunSlot, cloud: PortableRunSnapshot | null,
  current: () => boolean): Promise<Reconciliation> {
  if (cloud && cloud.slot !== slot) throw new Error('Cloud save belongs to another mode.');
  let races = 0;
  while (current()) {
    const local = await repository.exportSnapshot(slot, { reuseHistory: true });
    if (!current()) break;
    if (!cloud) return local ? { kind: 'upload', local } : { kind: 'saved' };
    if (local) {
      const relation = compareSaves(local, cloud);
      if (relation === 'identical') return { kind: 'saved' };
      if (relation === 'local') return { kind: 'upload', local };
      if (relation !== 'cloud') return { kind: 'conflict', local, reason: relation };
    }
    try {
      await repository.importSnapshot(cloud, { replaceExisting: true, expectedLocal: local });
      return { kind: 'imported' };
    } catch (error) {
      if (!(error instanceof LocalSaveChanged) || ++races >= 3) throw error;
    }
  }
  return { kind: 'cancelled' };
}
