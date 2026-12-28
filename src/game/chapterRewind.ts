import { chapterNumberForRound, firstRoundOfChapter } from './chapters';
import { compactRuntimeStats } from './ledger';
import { decodePortableJson, encodePortableJson } from './portableJson';
import { captureRollbackState, restoreRollbackState } from './rollback';
import type { GameState } from './types';

// Store one immutable payload. Never traverse the action journal, ledger or older checkpoints.
function opening(s: GameState) {
  const snapshot = { ...s, stats: structuredClone(s.stats) };
  compactRuntimeStats(snapshot);
  const journal = s.quests && { ...s.quests, contracts: undefined, count: s.quests.contracts.length };
  return {
    seed: s.seed,
    rollback: captureRollbackState(s),
    stats: snapshot.stats,
    npcProgression: s.npcProgression,
    routing: s.routing,
    specialOfferRepetition: s.specialOfferRepetition,
    quests: journal,
    receipts: s.battleJournal?.receipts.length,
  };
}
export function captureChapter(s: GameState, chapter: number) {
  if (s.chapterOpening?.chapter === chapter || s.participant) return;
  s.chapterOpening = {
    chapter,
    firstSeq: s.nextHistorySeq,
    rewinds: 0,
    payload: JSON.stringify(encodePortableJson(opening(s))),
  };
}
export function rewindChapter(s: GameState, itemId: number) {
  const checkpoint = s.chapterOpening!;
  const saved = decodePortableJson(JSON.parse(checkpoint.payload)) as ReturnType<typeof opening>;
  if (
    !Number.isSafeInteger(checkpoint.firstSeq) ||
    checkpoint.firstSeq < 0 ||
    checkpoint.firstSeq >= s.nextHistorySeq ||
    !Number.isSafeInteger(checkpoint.rewinds) ||
    checkpoint.rewinds < 0 ||
    (saved.quests && saved.quests.count > (s.quests?.contracts.length ?? -1)) ||
    (saved.receipts !== undefined && saved.receipts > (s.battleJournal?.receipts.length ?? -1)) ||
    saved.seed !== s.seed ||
    checkpoint.chapter !== chapterNumberForRound(s.round + Number((s.rulesRevision ?? 1) >= 26 && s.shop?.kind === 'post_boss' && !s.bust)) ||
    saved.rollback.board.round !== firstRoundOfChapter(checkpoint.chapter) - Number((s.rulesRevision ?? 1) >= 26 && checkpoint.chapter > 1) ||
    saved.rollback.board.rulesRevision !== s.rulesRevision
  )
    throw Error('Invalid Chapter checkpoint.');
  const items = saved.rollback.board.itemInventory;
  // Only debit an opening copy if it is the instance that actually travelled.
  const slot = items.slots.findIndex((i) => i?.id === itemId && i.type === 'timeMachine');
  if (slot >= 0) items.slots[slot] = null;
  items.nextItemId = Math.max(items.nextItemId, s.itemInventory.nextItemId);
  s.chapterOpening = {
    ...checkpoint,
    rewinds: checkpoint.rewinds + 1,
    payload: JSON.stringify(encodePortableJson(saved)),
  };
  delete s.silencerUsed;
  delete s.prey;
  delete s.merchant;
  delete s.infernoVisit;
  restoreRollbackState(s, saved.rollback);
  s.roundCheckpoint = null;
  s.badDreamCheckpoint = null;
  s.stats = saved.stats;
  s.npcProgression = saved.npcProgression;
  s.specialOfferRepetition = saved.specialOfferRepetition;
  if (saved.routing) s.routing = saved.routing;
  else delete s.routing;
  if (saved.quests) {
    const { count, ...journal } = saved.quests;
    s.quests = { ...journal, contracts: s.quests!.contracts.slice(0, count) };
  } else delete s.quests;
  if (saved.receipts !== undefined)
    s.battleJournal = { receipts: s.battleJournal!.receipts.slice(0, saved.receipts) };
  else delete s.battleJournal;
  return checkpoint.firstSeq;
}
