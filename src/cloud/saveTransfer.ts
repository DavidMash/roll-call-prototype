import type { PortableRunSnapshot } from '../game/runRepository';

// Parts contain slices of the serialized update, so even one very large event can span requests.
export const SAVE_PART_CHARS = 512 * 1024;
export const MAX_SAVE_PARTS = 32;
export const MAX_SAVE_UPDATE_BYTES = 16 * 1024 * 1024;
export const SAVE_PROTOCOL = 'parts-v1';
export const SAVE_PROTOCOL_HEADER = 'x-roll-call-save-protocol';

export async function saveDigest(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

// JSON object key order can change when a snapshot is reconstructed or normalized.
export function sameSaveValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object'
    || Array.isArray(left) !== Array.isArray(right)) return false;
  const a = left as Record<string, unknown>, b = right as Record<string, unknown>;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key =>
    Object.hasOwn(b, key) && sameSaveValue(a[key], b[key]));
}

// Branches of the same run can have identical ordinals and different actions.
export function sharedChunkCount(snapshot: PortableRunSnapshot, base?: PortableRunSnapshot): number {
  if (!base || snapshot.runId !== base.runId || snapshot.ruleset !== base.ruleset || snapshot.slot !== base.slot
    || snapshot.formatVersion !== base.formatVersion || !Array.isArray(base.chunks)) return 0;
  const length = Math.min(snapshot.chunks.length, base.chunks.length);
  let index = 0;
  while (index < length) {
    const current = snapshot.chunks[index], previous = base.chunks[index];
    if (!sameSaveValue(current, previous)) break;
    index++;
  }
  return index;
}
