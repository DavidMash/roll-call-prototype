import { useEffect, useMemo, useRef, useState } from 'react';
import { HANDS } from '../game/hands';
import type { DiceSlotRef, GameEvent, GameState, Rank } from '../game/types';
import { collectibleDieName, evaluateTip, seenKeysForTopic } from './catalog';
import type { ScoreTipSnapshot, StorageTipSnapshot, TipPresentation } from './types';

function describeRanks(ranks: Rank[]): string {
  if (ranks.length === 0) return 'the selected dice';
  if (ranks.length === 1) return `a die showing ${ranks[0]}`;
  return `dice showing ${ranks.slice(0, -1).join(', ')}${ranks.length > 2 ? ',' : ''} and ${ranks.at(-1)}`;
}

function scoreSnapshot(event: GameEvent): ScoreTipSnapshot | null {
  if (event.type !== 'HAND_SCORE_FINALIZED' || event.playSource !== 'manual' || !event.hand) return null;
  const ranks = (event.resolvedDicePips ?? []).filter(die => die.role === 'selected').map(die => die.face.rank);
  return {
    hand: event.hand,
    handName: HANDS[event.hand].name,
    diceDescription: describeRanks(ranks),
    pipsCount: event.pips ?? event.handScore?.currentPips ?? 0,
    handMultiplier: event.handScore?.handMultiplier ?? event.multiplier ?? 1,
    consumed: event.handConsumed !== false,
  };
}

function inventoryLocations(state: GameState): Map<number, DiceSlotRef> {
  const result = new Map<number, DiceSlotRef>();
  state.diceInventory.roster.forEach((id, index) => { if (id !== null) result.set(id, { area: 'roster', index }); });
  state.diceInventory.storage.forEach((id, index) => { if (id !== null) result.set(id, { area: 'storage', index }); });
  return result;
}

export function useAnyDialogOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const update = () => setOpen(!!document.querySelector('[role="dialog"]'));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['role'] });
    return () => observer.disconnect();
  }, []);
  return open;
}

export function useTips({ active, enabled, setEnabled, ready, seen, markSeen,
  freshRun, runId, state, event, events, suspended }: {
  active: boolean;
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  ready: boolean;
  seen: ReadonlySet<string>;
  markSeen: (key: string) => void;
  freshRun: boolean;
  runId: string;
  state: GameState;
  event: GameEvent | null;
  events: GameEvent[];
  suspended: boolean;
}) {
  const [openingStage, setOpeningStage] = useState<'welcome' | 'goal' | 'done'>('done');
  const [currentTip, setCurrentTip] = useState<TipPresentation | null>(null);
  const [firstScore, setFirstScore] = useState<ScoreTipSnapshot | null>(null);
  const [naturalRefreshSeen, setNaturalRefreshSeen] = useState(false);
  const [storageSnapshot, setStorageSnapshot] = useState<StorageTipSnapshot | null>(null);
  const inventoryRef = useRef<{ runId: string; locations: Map<number, DiceSlotRef> }>({ runId: '', locations: new Map() });
  const initializedRun = useRef('');

  useEffect(() => {
    if (!active || !ready || initializedRun.current === runId) return;
    initializedRun.current = runId;
    const welcomeUnseen = seenKeysForTopic('welcome').some(key => !seen.has(key));
    const goalUnseen = seenKeysForTopic('round-goal').some(key => !seen.has(key));
    setOpeningStage(enabled && freshRun ? welcomeUnseen ? 'welcome' : goalUnseen ? 'goal' : 'done' : 'done');
    setCurrentTip(null);
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
  }, [active, enabled, freshRun, ready, runId, seen, state]);

  useEffect(() => {
    if (!active || !enabled || !ready) return;
    const snapshot = events.map(scoreSnapshot).find((candidate): candidate is ScoreTipSnapshot => candidate !== null);
    if (snapshot) setFirstScore(current => current ?? snapshot);
    if (events.some(candidate => candidate.type === 'SCORECARD_REFRESHED'
      && candidate.refreshCause === 'all_hands_used')) setNaturalRefreshSeen(true);
  }, [active, enabled, events, ready]);

  useEffect(() => {
    if (!active || !ready || inventoryRef.current.runId !== runId) return;
    const next = inventoryLocations(state);
    if (enabled && !storageSnapshot) {
      for (const [dieId, slot] of next) {
        if (slot.area !== 'storage') continue;
        const previous = inventoryRef.current.locations.get(dieId);
        if (previous?.area === 'storage') continue;
        const die = state.diceInventory.instances[dieId];
        if (die) {
          setStorageSnapshot({ dieId, dieName: collectibleDieName(die), storageIndex: slot.index });
          break;
        }
      }
    }
    inventoryRef.current = { runId, locations: next };
  }, [active, enabled, ready, runId, state, storageSnapshot]);

  useEffect(() => {
    if (state.phase !== 'round' && state.phase !== 'roundSummary') setFirstScore(null);
    if (state.phase !== 'round') setNaturalRefreshSeen(false);
    if (state.phase !== 'shop' || state.shop?.stage !== 'shop') setStorageSnapshot(null);
  }, [state.phase, state.shop?.stage]);

  useEffect(() => {
    if (openingStage !== 'done' && (state.phase !== 'round' || state.score !== 0n
      || state.stats.handScores.some(score => score.playSource === 'manual'))) setOpeningStage('done');
  }, [openingStage, state.phase, state.score, state.stats.handScores]);

  const facts = useMemo(() => ({ state, event, openingStage, scoreSnapshot: firstScore,
    naturalRefreshSeen, storageSnapshot }), [state, event, openingStage, firstScore, naturalRefreshSeen, storageSnapshot]);
  const candidate = useMemo(() => {
    if (!active || !enabled || !ready || suspended) return null;
    const evaluationSeen = currentTip
      ? new Set([...seen].filter(key => key !== currentTip.seenKey)) : seen;
    const result = evaluateTip(facts, evaluationSeen);
    if (openingStage !== 'done' && result
      && result.topicId !== 'welcome' && result.topicId !== 'round-goal') return null;
    return result;
  }, [active, currentTip, enabled, facts, openingStage, ready, seen, suspended]);

  useEffect(() => {
    if (candidate?.seenKey === currentTip?.seenKey) return;
    setCurrentTip(candidate);
    if (candidate) markSeen(candidate.seenKey);
  }, [candidate, currentTip?.seenKey, markSeen]);

  function acknowledge() {
    if (!currentTip) return;
    setCurrentTip(null);
    if (currentTip.topicId === 'welcome') {
      const goalUnseen = seenKeysForTopic('round-goal').some(key => !seen.has(key));
      setOpeningStage(goalUnseen ? 'goal' : 'done');
    } else if (currentTip.topicId === 'round-goal') setOpeningStage('done');
  }

  function toggle(nextEnabled: boolean) {
    setEnabled(nextEnabled);
    if (!nextEnabled) {
      setCurrentTip(null);
      setOpeningStage('done');
      setFirstScore(null);
      setNaturalRefreshSeen(false);
      setStorageSnapshot(null);
      return;
    }
    // Re-enabling starts a new guidance session in the current context, never a new-run opening.
    setOpeningStage('done');
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
  }

  return { tip: currentTip, acknowledge, toggle };
}
