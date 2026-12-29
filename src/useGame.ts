import { tracePackage, traceBeat } from './scoreTrace';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { CONFIG } from './game/config';
import { dispatch, newRun } from './game/engine';
import { savePersistedRun } from './game/persistence';
import type { Action, Resolution, RunLedgerChunk } from './game/types';
import { appendCriticalDiagnostic, type DebugTraceMode } from './game/debugTrace';
import { browserRunRepository, type PersistenceStatus, type RunRepository, type RunSlot } from './game/runRepository';
import { chunkForResolution, compactRuntimeLedger } from './game/ledger';
import { stringifyExactJson } from './game/scoreMath';
import { firstPresentedEventIndex, isChapterMapTransition, isPlaybackBarrier, isPlaybackCheckpoint,
  nextPresentedEventIndex, playbackBoard, playbackTickMs,
  SCORECARD_REFRESH_HOLD_MS, SCORE_SUMMARY_HOLD_MS, scoreSummaryJump,
  type ScoreSummaryJump } from './game/playback';
import { rivePlaybackDelay } from './game/riveDicePresentation';
import { projectHandPlayback, usesSequencedPlayback } from './game/handPlayback';
import { isRoundOpeningRoll, settledOpeningRollBoard } from './game/openingThrow';
import { useOpeningThrowPlayback } from './useOpeningThrowPlayback';

export type PlaybackSpeed = keyof typeof CONFIG.tickMs;

export function persistResolvedRun(storage: Parameters<typeof savePersistedRun>[0], state: Resolution['state']): boolean {
  const saved = savePersistedRun(storage, state);
  if (!saved) appendCriticalDiagnostic(state.debugTrace, { round: state.round,
    attempt: state.roundAttemptNumber, actionId: state.nextActionId },
  { kind: 'persistence_failure', detail: 'Browser storage write failed; this run is not safely resumable.', occurrences: 1 });
  return saved;
}

export function useGame(requestedSeed: string | null, fallbackSeed: string, preferredSpeed: PlaybackSpeed, active = true,
  debugTraceMode: DebugTraceMode = 'bounded', suppliedRepository?: RunRepository, slot: RunSlot = 'normal',
  rivePresentation = false, onCommitted?: () => void) {
  const reducedMotion = useReducedMotion();
  const [repository] = useState(() => suppliedRepository ?? browserRunRepository());
  // Keep recorded pre-Guardian journeys playable from the development title screen.
  const legacy = import.meta.env.DEV && new URLSearchParams(location.search).get('legacyCampaign');
  const campaignRevision = import.meta.env.DEV && slot === 'normal'
    ? legacy === '18' ? 18 as const : legacy === '19' ? 19 as const : legacy === '20' ? 20 as const : legacy === '21' ? 21 as const : legacy === '22' ? 22 as const : legacy === '23' ? 23 as const : legacy === '24' ? 24 as const : legacy === '25' ? 25 as const : legacy === '26' ? 26 as const : legacy === '27' ? 27 as const : legacy === '28' ? 28 as const : legacy === '29' ? 29 as const : legacy === '30' ? 30 as const : legacy === '31' ? 31 as const : legacy === '32' ? 32 as const : legacy === '33' ? 33 as const : 34 as const
    : undefined;
  const [initial] = useState(() => newRun(requestedSeed ?? fallbackSeed, undefined, { debugTraceMode, ...(campaignRevision && { rulesRevision: campaignRevision }) }));
  const [result, setResult] = useState<Resolution>(() => projectHandPlayback(initial, rivePresentation));
  const speed = preferredSpeed;
  const [hasStoredRun, setHasStoredRun] = useState(false);
  const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus>({ kind: 'loading' });
  const [saving, setSaving] = useState(false);
  const [index, setIndex] = useState(() => firstPresentedEventIndex(result.events));
  const [summaryJump, setSummaryJump] = useState<ScoreSummaryJump | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const durable = useRef<{runId:string; action:number} | null>(null);
  function remember(session: Resolution["session"]) {
    durable.current = {runId:session.ledger.runId, action:session.ledger.committedActionId};
  }
  const pendingChunks = useRef<RunLedgerChunk[]>([]);
  const retryAttempt = useRef(0);
  const initialSaveStarted = useRef(false);
  const playbackBusy = index < result.events.length;
  const roundOpeningRollPending = playbackBusy && result.events.some(isRoundOpeningRoll);
  const storageReady = persistenceStatus.kind !== 'loading' && persistenceStatus.kind !== 'loadFailed';
  const busy = !storageReady || saving || playbackBusy;
  const resultRef = useRef(result);
  resultRef.current = result;
  const advancePresentedEvent = useCallback((eventId: number) => {
    setIndex(current => {
      const events = resultRef.current.events;
      return events[current]?.id === eventId ? nextPresentedEventIndex(events, current) : current;
    });
  }, []);
  const currentEvent = playbackBusy ? result.events[index] : null;
  const openingPlayback = useOpeningThrowPlayback({ active, enabled: rivePresentation && speed !== 'instant', reducedMotion,
    event: currentEvent, events: result.events, eventIndex: index,
    runId: result.session.ledger.runId, state: result.state, advance: advancePresentedEvent });

  useEffect(() => {
    let cancelled = false;
    void repository.load(slot).then(stored => {
      if (cancelled) return;
      if (stored && (!requestedSeed || stored.session.state.seed === requestedSeed)) {
        remember(stored.session);
      const state = stored.session.state;
        setResult({ state, session: stored.session, events: [],
          ledgerChunk: chunkForResolution(state, null, null, state.nextHistorySeq) });
        setHasStoredRun(true);
      }
      setPersistenceStatus({ kind: 'saved' });
    }).catch(() => {
      // A failed read has no pending write. Never retry with the placeholder run.
      if (!cancelled) setPersistenceStatus({ kind: 'loadFailed' });
    });
    return () => { cancelled = true; };
  }, [initial, repository, requestedSeed, slot]);
  useEffect(() => {
    if (!active || hasStoredRun || persistenceStatus.kind !== 'saved' || initialSaveStarted.current) return;
    initialSaveStarted.current = true;
    pendingChunks.current = [result.ledgerChunk];
    setSaving(true);
    void repository.commit(slot, result.session, pendingChunks.current).then(() => {
      remember(result.session);
      pendingChunks.current = [];
      setHasStoredRun(true);
      onCommitted?.();
    }).catch(cause => setPersistenceStatus({ kind: 'unsaved', partialHistory: false,
      message: cause instanceof Error ? cause.message : 'Run storage is unavailable.' }))
      .finally(() => setSaving(false));
  }, [active, hasStoredRun, onCommitted, persistenceStatus.kind, repository, result, slot]);

  useEffect(() => {
    if (result.events.length === 0 || playbackBusy) return;
    setResult(current => current.events.length ? { ...current, events: [] } : current);
    setIndex(0);
  }, [playbackBusy, result.events.length]);
  useEffect(() => {
    if (persistenceStatus.kind !== 'unsaved' || saving) return;
    const delay = Math.min(30_000, 1_000 * (2 ** retryAttempt.current));
    const timeout = window.setTimeout(retryPersistence, delay);
    return () => window.clearTimeout(timeout);
  }, [persistenceStatus, saving]);
  useEffect(() => {
    if (!active || !playbackBusy) return;
    const currentEvent = result.events[index];
    traceBeat('enter-'+speed,currentEvent);
    if (currentEvent?.outcomeCue && speed !== 'instant') return; // The score transfer and outcome pulse own this beat.
    if (speed === 'instant' && !isPlaybackBarrier(currentEvent)) {
      const next = result.events.findIndex((e, i) => i > index && isPlaybackBarrier(e));
      setSummaryJump(null);
      setIndex(next < 0 ? result.events.length : next);
      return;
    }
    if (summaryJump && index === summaryJump.summaryIndex) {
      const timeout = window.setTimeout(() => {
        if (resultRef.current !== result) return;
        setIndex(current => current === index ? summaryJump.boundaryIndex : current);
        setSummaryJump(null);
      }, SCORE_SUMMARY_HOLD_MS);
      return () => window.clearTimeout(timeout);
    }
    if (speed === 'instant' && currentEvent?.type === 'CHAPTER_STARTED' && !currentEvent.kingdom) {
      setIndex(current => nextPresentedEventIndex(result.events, current));
      return;
    }
    if (currentEvent?.type === 'MAP_TRANSITION' && !isChapterMapTransition(currentEvent)) {
      setIndex(current => nextPresentedEventIndex(result.events, current));
      return;
    }
    if (currentEvent?.type === 'SCORECARD_REFRESHED') {
      const timeout = window.setTimeout(() => setIndex(current => resultRef.current === result && current === index ? nextPresentedEventIndex(result.events, current) : current), SCORECARD_REFRESH_HOLD_MS[speed]);
      return () => window.clearTimeout(timeout);
    }
    if (openingPlayback.openingThrow) return;
    if (isPlaybackBarrier(currentEvent)) return;
    const baseDelay = rivePresentation
      ? rivePlaybackDelay(currentEvent, speed, reducedMotion)
      : playbackTickMs(currentEvent, speed);
    const delay = !reducedMotion && currentEvent?.type === 'ROUND_BUST'
      ? Math.max(baseDelay, 1200) : baseDelay;
    traceBeat('schedule',currentEvent);
    let fired=false;
    const timeout = window.setTimeout(() => {
      fired=true;
      traceBeat('fire',currentEvent);
      setIndex(current => resultRef.current === result && current === index ? nextPresentedEventIndex(result.events, current) : current);
    }, delay);
    return () => {
      if (!fired) traceBeat('cancel',currentEvent);
      window.clearTimeout(timeout);
    };
  }, [result, index, speed, playbackBusy, reducedMotion, active, summaryJump, rivePresentation,
    openingPlayback.openingThrow?.key]);

  function publish(next: Resolution) {
    setError(null);
    let presented = projectHandPlayback(next, rivePresentation, preferredSpeed);
    if ((next.state.rulesRevision ?? 1) >= 26 && next.state.infernoVisit?.stage === 'intro'
        && presented.events.some(e => e.type === 'CHAPTER_STARTED')) {
      // The opening cinematic already shows this arrival. Keep the original journal intact.
      presented = {...presented, events: presented.events.filter(e =>
        e.type !== 'SPECIAL_EFFECT_TRIGGERED' || e.message !== 'You approach the campfire.')};
    }
    tracePackage(next.events, presented.events, next.state.nextActionId, rivePresentation);
    setResult(presented);
    const barrier = preferredSpeed === 'instant' ? presented.events.findIndex(isPlaybackBarrier) : -1;
    setIndex(preferredSpeed === 'instant' ? (barrier < 0 ? presented.events.length : barrier)
      : firstPresentedEventIndex(presented.events));
    setSummaryJump(null);
  }

  function enforcePendingLimit(next: Resolution): boolean {
    const limit = 16 * 1024 * 1024;
    const bytes = (chunk: RunLedgerChunk) => new TextEncoder().encode(stringifyExactJson(chunk)).byteLength;
    let total = pendingChunks.current.reduce((sum, chunk) => sum + bytes(chunk), 0);
    let partial = false;
    while (pendingChunks.current.length > 0 && total > limit) {
      const dropped = pendingChunks.current.shift()!;
      total -= bytes(dropped);
      partial = true;
    }
    if (partial) {
      const first = pendingChunks.current[0]?.events[0];
      next.session.ledger.coverage = { complete: false, firstRound: first?.round ?? next.state.round,
        firstActionId: first?.actionId ?? next.state.nextActionId, firstSeq: first?.seq ?? next.state.nextHistorySeq };
      next.state.historyV2Coverage = next.session.ledger.coverage;
    }
    return partial;
  }

  function commit(next: Resolution) {
    if (next.error) { setError(next.error); submitting.current = false; return; }
    const playNow = usesSequencedPlayback(next.ledgerChunk.action);
    if (playNow) publish(next);
    pendingChunks.current.push(next.ledgerChunk);
    const partial = enforcePendingLimit(next);
    setSaving(true);
    void repository.commit(slot, next.session, pendingChunks.current).then(() => {
      remember(next.session);
      pendingChunks.current = [];
      retryAttempt.current = 0;
      compactRuntimeLedger(next.state);
      setHasStoredRun(true);
      setPersistenceStatus({ kind: 'saved' });
      onCommitted?.();
    }).catch(cause => {
      retryAttempt.current++;
      setHasStoredRun(false);
      appendCriticalDiagnostic(next.state.debugTrace, { round: next.state.round,
        attempt: next.state.roundAttemptNumber, actionId: next.state.nextActionId },
      { kind: 'persistence_failure', detail: 'Browser storage write failed; this run is not safely resumable.', occurrences: 1 });
      setPersistenceStatus({ kind: 'unsaved', partialHistory: partial || !next.session.ledger.coverage.complete,
        message: cause instanceof Error ? cause.message : 'Run storage is unavailable.' });
    }).finally(() => {
      setSaving(false);
      submitting.current = false;
      if (!playNow) publish(next);
    });
  }

  function retryPersistence() {
    if (saving || persistenceStatus.kind !== 'unsaved') return;
    submitting.current = true;
    setSaving(true);
    void repository.commit(slot, result.session, pendingChunks.current).then(() => {
      remember(result.session);
      pendingChunks.current = [];
      retryAttempt.current = 0;
      compactRuntimeLedger(result.state);
      setHasStoredRun(true);
      setPersistenceStatus({ kind: 'saved' });
      onCommitted?.();
    }).catch(cause => { retryAttempt.current++; setPersistenceStatus({ kind: 'unsaved', partialHistory: !result.session.ledger.coverage.complete,
      message: cause instanceof Error ? cause.message : 'Run storage is unavailable.' }); })
      .finally(() => { submitting.current = false; setSaving(false); });
  }
  return {
    durability: () => ({saving, storage:persistenceStatus.kind, durable:durable.current?.runId===result.session.ledger.runId ? durable.current.action : null}),
    storageReady,
    state: result.state,
    board: playbackBusy
      ? openingPlayback.openingThrow
        ? playbackBoard(result.events, index, result.state)
        : settledOpeningRollBoard(result.events, index, result.state)
      : result.state,
    event: playbackBusy ? result.events[index] : null,
    events: result.events, finishOutcome: advancePresentedEvent, skipping: !!summaryJump, reducedMotion,
    busy, error, roundOpeningRollPending, playbackSpeed: speed,
    unlockingShopExit: result.ledgerChunk.action?.type === 'UNLOCK_SHOP_EXIT',
    hasStoredRun, persistenceStatus, retryPersistence, repository, session: result.session, runSession: result.session,
    progress: { current: Math.min(index + 1, result.events.length), total: result.events.length },
    commitBattle: (next: Resolution) => {
      if (resultRef.current.state !== result.state || busy || submitting.current) return false;
      submitting.current = true;
      commit(next);
      return true;
    },
    submit: (action: Action, onAccepted?: (resolution: Resolution) => void) => {
      if (resultRef.current.state !== result.state || busy || submitting.current) return false;
      submitting.current = true;
      const adoptItemOffers = slot !== 'daily' && (result.state.rulesRevision ?? 1) < 3 && !result.state.adoptedItemOffers;
      const next = dispatch(result.state, adoptItemOffers ? { ...action, adoptItemOffers: true } : action);
      if (next.error) {
        submitting.current = false;
        setError(next.error);
        return false;
      }
      onAccepted?.(next);
      commit(next);
      return true;
    },
    restart: (nextSeed: string) => {
      if (busy || submitting.current) return false;
      submitting.current = true;
      pendingChunks.current = [];
      commit(newRun(nextSeed, undefined, { debugTraceMode, ...(campaignRevision && { rulesRevision: campaignRevision }) }));
      return true;
    },
    restartResolution: (next: Resolution) => {
      // A mode browser may replace a dormant hook whose unplayed placeholder resolution is still queued.
      if (submitting.current || saving || !storageReady || (active && playbackBusy)) return false;
      submitting.current = true;
      pendingChunks.current = [];
      initialSaveStarted.current = true;
      commit(next);
      return true;
    },
    reloadStored: async () => {
      const stored = await repository.load(slot);
      if (!stored) { setHasStoredRun(false); return false; }
      remember(stored.session);
      const state = stored.session.state;
      setResult({ state, session: stored.session, events: [],
        ledgerChunk: chunkForResolution(state, null, null, state.nextHistorySeq) });
      setIndex(0);
      setSummaryJump(null);
      setHasStoredRun(true);
      setPersistenceStatus({ kind: 'saved' });
      return true;
    },
    clearStored: () => repository.remove(slot),
    skip: () => {
      traceBeat('skip',currentEvent);
      if (resultRef.current !== result || !playbackBusy || isPlaybackBarrier(currentEvent ?? undefined)) return;
      const jump = scoreSummaryJump(result.events, index);
      if (result.events[index]?.outcomeCue) {
        advancePresentedEvent(result.events[index].id);
      } else if (jump && jump.summaryIndex < index) {
        setIndex(jump.boundaryIndex);
      } else if (jump) {
        // Repeated skip input must not restart the final score hold.
        if (summaryJump?.summaryIndex !== index) {
          setSummaryJump(jump);
          setIndex(jump.summaryIndex);
        }
      }
      else {
        const refreshIndex = result.events.findIndex((e, i) => i > index && isPlaybackCheckpoint(e));
        setIndex(refreshIndex === -1 ? result.events.length : refreshIndex);
      }
    },
    continuePlayback: () => setIndex(current => nextPresentedEventIndex(result.events, current)),
    ...openingPlayback,
    clearError: () => setError(null),
  };
}
