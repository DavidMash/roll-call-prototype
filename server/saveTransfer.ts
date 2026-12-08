import { MAX_SAVE_PARTS, MAX_SAVE_UPDATE_BYTES, SAVE_PART_CHARS, saveDigest } from '../src/cloud/saveTransfer.ts';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import type { CloudSaveRecord } from './cloudSaveStore.ts';

export const MAX_WIRE_BYTES = 1_950_000;
export const MAX_DECODED_REQUEST_BYTES = 4 * 1024 * 1024;
export interface SavePartStore {
  put(key: string, value: string): Promise<void>;
  get(key: string): Promise<string | null>;
}

export class SaveTransferError extends Error {
  constructor(readonly status: number, message: string, readonly save?: CloudSaveRecord | null) { super(message); }
}

function bounded(limit: number): TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>> {
  let total = 0;
  return new TransformStream({ transform(chunk, controller) {
    total += chunk.byteLength;
    if (total > limit) throw new SaveTransferError(413, 'save_too_large');
    controller.enqueue(chunk);
  } });
}

export async function readSaveJson(request: Request, modern: boolean): Promise<Record<string, unknown>> {
  if (Number(request.headers.get('content-length')) > MAX_WIRE_BYTES)
    throw new SaveTransferError(413, 'save_too_large');
  if (!request.body) throw new SaveTransferError(400, 'invalid_request');
  let stream = request.body.pipeThrough(bounded(MAX_WIRE_BYTES));
  const encoding = request.headers.get('content-encoding');
  if (encoding && encoding !== 'identity') {
    if (encoding !== 'gzip' || !modern) throw new SaveTransferError(415, 'unsupported_encoding');
    stream = stream.pipeThrough(new DecompressionStream('gzip')).pipeThrough(bounded(MAX_DECODED_REQUEST_BYTES));
  }
  let body: unknown;
  try { body = JSON.parse(await new Response(stream).text()); }
  catch (error) {
    if (error instanceof SaveTransferError) throw error;
    throw new SaveTransferError(400, 'invalid_request');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SaveTransferError(400, 'invalid_request');
  return body as Record<string, unknown>;
}

const hashPattern = /^[a-f0-9]{64}$/;
async function partPrefix(userId: string, writeId: string) {
  return 'save-uploads/' + await saveDigest(userId) + '/' + writeId + '/';
}
export async function stageSavePart(store: SavePartStore, userId: string, writeId: string, body: Record<string, unknown>) {
  if (typeof body.text !== 'string' || body.text.length > SAVE_PART_CHARS || !body.text.length)
    throw new SaveTransferError(400, 'invalid_part');
  // Hash and store the JSON string, preserving split surrogate pairs exactly.
  const value = JSON.stringify(body.text);
  const hash = await saveDigest(value);
  await store.put(await partPrefix(userId, writeId) + hash, value);
  return hash;
}

export async function readSaveParts(body: Record<string, unknown>, store: SavePartStore | null | undefined,
  userId: string, writeId: string): Promise<Record<string, unknown>> {
  if (!store || !Array.isArray(body.parts) || !body.parts.length || body.parts.length > MAX_SAVE_PARTS
    || !body.parts.every(hash => typeof hash === 'string' && hashPattern.test(hash)))
    throw new SaveTransferError(400, 'invalid_parts');
  const prefix = await partPrefix(userId, writeId);
  const pieces: string[] = [];
  let bytes = 0;
  for (const hash of body.parts as string[]) {
    const value = await store.get(prefix + hash);
    if (!value) throw new SaveTransferError(409, 'upload_parts_missing');
    if (await saveDigest(value) !== hash) throw new Error('Save part failed its integrity check.');
    const piece = JSON.parse(value) as string;
    bytes += new TextEncoder().encode(piece).byteLength;
    const previous = pieces.at(-1);
    if (previous && /[\uD800-\uDBFF]$/.test(previous) && /^[\uDC00-\uDFFF]/.test(piece)) bytes -= 2;
    if (bytes > MAX_SAVE_UPDATE_BYTES) throw new SaveTransferError(413, 'save_too_large');
    pieces.push(piece);
  }
  let update: Record<string, unknown>;
  try { update = JSON.parse(pieces.join('')); } catch { throw new SaveTransferError(400, 'invalid_parts'); }
  if (!update || typeof update !== 'object' || update.writeId !== writeId || 'parts' in update)
    throw new SaveTransferError(400, 'invalid_parts');
  return update;
}

export function restorePrefix(body: Record<string, unknown>, current: CloudSaveRecord | null) {
  const count = body.baseChunks;
  if (!Number.isSafeInteger(count) || Number(count) < 1) throw new SaveTransferError(400, 'invalid_prefix');
  if (!current || body.runId !== current.runId || body.expectedRunId !== current.runId
    || (current.revision !== body.expectedRevision && !(current.revision === Number(body.expectedRevision) + 1
      && current.writeId === body.writeId))
    || Number(count) > current.snapshot.chunks.length) throw new SaveTransferError(409, 'revision_conflict', current);
  // On a lost response the store checks the original write ID and reconstructed snapshot hash.
  const suffix = body.snapshot as PortableRunSnapshot | null;
  if (!suffix || !Array.isArray(suffix.chunks)) throw new SaveTransferError(400, 'invalid_snapshot');
  body.snapshot = { ...suffix, chunks: current.snapshot.chunks.slice(0, Number(count)).concat(suffix.chunks) };
}
