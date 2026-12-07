import { useEffect, useMemo, useRef, useState } from 'react';
import { HANDS } from '../game/hands';
import type { DiceSlotRef, GameEvent, GameState, Rank } from '../game/types';
import { collectibleDieName, evaluateTip, hasFirstShopTipVariant } from './catalog';
import { loadTipAcknowledgements, saveTipAcknowledgements } from './persistence';
import type { ScoreTipSnapshot, StorageTipSnapshot, TipTopicId } from './types';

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

export function useTips({ active, enabled, setEnabled, freshRun, runId, state, event, events, suspended }: {
  active: boolean;
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  freshRun: boolean;
  runId: string;
  state: GameState;
  event: GameEvent | null;
  events: GameEvent[];
  suspended: boolean;
}) {
  const [acknowledged, setAcknowledged] = useState<Set<TipTopicId>>(new Set());
  const [openingStage, setOpeningStage] = useState<'welcome' | 'goal' | 'done'>('done');
  const [firstScore, setFirstScore] = useState<ScoreTipSnapshot | null>(null);
  const [naturalRefreshSeen, setNaturalRefreshSeen] = useState(false);
  const [storageSnapshot, setStorageSnapshot] = useState<StorageTipSnapshot | null>(null);
  const inventoryRef = useRef<{ runId: string; locations: Map<number, DiceSlotRef> }>({ runId: '', locations: new Map() });
  const initializedRun = useRef('');

  useEffect(() => {
    if (!active || initializedRun.current === runId) return;
    initializedRun.current = runId;
    setAcknowledged(new Set(loadTipAcknowledgements(runId)));
    setOpeningStage(enabled && freshRun ? 'welcome' : 'done');
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
  }, [active, enabled, freshRun, runId, state]);

  useEffect(() => {
    if (!active || !enabled) return;
    const snapshot = events.map(scoreSnapshot).find((candidate): candidate is ScoreTipSnapshot => candidate !== null);
    if (snapshot) setFirstScore(current => current ?? snapshot);
    if (events.some(candidate => candidate.type === 'SCORECARD_REFRESHED'
      && candidate.refreshCause === 'all_hands_used')) setNaturalRefreshSeen(true);
  }, [active, enabled, events]);

  useEffect(() => {
    if (!active || inventoryRef.current.runId !== runId) return;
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
  }, [active, enabled, runId, state, storageSnapshot]);

  useEffect(() => {
    if (!active || !enabled || state.phase !== 'shop' || state.shop?.stage !== 'shop'
      || state.shop.visitId !== 1 || hasFirstShopTipVariant(state)) return;
    setAcknowledged(current => {
      if (current.has('first-shop')) return current;
      const next = new Set(current);
      next.add('first-shop');
      saveTipAcknowledgements(runId, next);
      return next;
    });
  }, [active, enabled, runId, state]);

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
  const tip = useMemo(() => {
    if (!active || !enabled || suspended) return null;
    if (openingStage !== 'done') {
      const openingAcknowledged = new Set([...acknowledged].filter(id => id === 'welcome' || id === 'round-goal'));
      return evaluateTip(facts, openingAcknowledged);
    }
    return evaluateTip(facts, acknowledged);
  }, [acknowledged, active, enabled, facts, openingStage, suspended]);

  function persist(next: Set<TipTopicId>) {
    setAcknowledged(next);
    saveTipAcknowledgements(runId, next);
  }

  function acknowledge() {
    if (!tip) return;
    const next = new Set(acknowledged);
    next.add(tip.topicId);
    persist(next);
    if (tip.topicId === 'welcome') setOpeningStage('goal');
    else if (tip.topicId === 'round-goal') setOpeningStage('done');
  }

  function toggle(nextEnabled: boolean) {
    setEnabled(nextEnabled);
    if (!nextEnabled) {
      setOpeningStage('done');
      setFirstScore(null);
      setNaturalRefreshSeen(false);
      setStorageSnapshot(null);
      persist(new Set());
      return;
    }
    // Re-enabling starts a new guidance session in the current context, never a new-run opening.
    setOpeningStage('done');
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
    persist(new Set());
  }

  return { tip, acknowledge, toggle };
}
