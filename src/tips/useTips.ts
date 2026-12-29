import { useEffect, useMemo, useRef, useState } from 'react';
import { HANDS } from '../game/hands';
import type { Action, DiceSlotRef, GameEvent, GameState } from '../game/types';
import { collectibleDieName, evaluateTip, seenKeysForTopic } from './catalog';
import type { ScoreTipSnapshot, StorageTipSnapshot } from './types';

function scoreSnapshot(event: GameEvent): ScoreTipSnapshot | null {
  if (event.type !== 'HAND_SCORE_FINALIZED' || event.playSource !== 'manual' || !event.hand) return null;
  return {
    hand: event.hand,
    handName: HANDS[event.hand].name,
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
    const update = () => setOpen(!!document.querySelector('[role="dialog"]:not([data-tip-definition])'));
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
  const opportunity = `${runId}/${state.round}/${state.roundAttemptNumber}/${state.phase}/${state.shop?.visitId ?? ''}`;
  const [retired, setRetired] = useState({ opportunity: '', keys: [] as string[] });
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
    setOpeningStage(enabled && (freshRun || (state.phase === 'round' && state.round === 1 && state.nextActionId === 0)) ? welcomeUnseen ? 'welcome' : goalUnseen ? 'goal' : 'done' : 'done');
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
  }, [active, enabled, freshRun, ready, runId, seen, state]);

  useEffect(() => {
    if (!active || !enabled || !ready || !events.length) return;
    const snapshot = events.map(scoreSnapshot).find((candidate): candidate is ScoreTipSnapshot => candidate !== null);
    setFirstScore(snapshot && state.roundPlayCount <= 1 ? snapshot : null);
    setNaturalRefreshSeen(events.some(candidate => candidate.type === 'SCORECARD_REFRESHED'
      && candidate.refreshCause === 'all_hands_used'));
  }, [active, enabled, events, ready, state.roundPlayCount]);

  useEffect(() => {
    if (!active || !ready || inventoryRef.current.runId !== runId) return;
    const next = inventoryLocations(state);
    if (storageSnapshot && state.diceInventory.storage[storageSnapshot.storageIndex] !== storageSnapshot.dieId) setStorageSnapshot(null);
    if (enabled) {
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

  useEffect(() => {
    if (openingStage === 'welcome' && seen.has('welcome@1'))
      setOpeningStage(seen.has('round-goal@1') ? 'done' : 'goal');
    else if (openingStage === 'goal' && seen.has('round-goal@1')) setOpeningStage('done');
  }, [openingStage, seen]);

  const facts = useMemo(() => ({ state, event, openingStage, scoreSnapshot: firstScore,
    naturalRefreshSeen, storageSnapshot }), [state, event, openingStage, firstScore, naturalRefreshSeen, storageSnapshot]);
  const currentTip = useMemo(() => {
    if (!active || !enabled || !ready) return null;
    const excluded = retired.opportunity === opportunity ? new Set([...seen, ...retired.keys]) : seen;
    return evaluateTip(facts, excluded);
  }, [active, enabled, ready, seen, retired, opportunity, facts]);

  function advance(action: Action) {
    if (!currentTip || action.type === 'UNLOCK_SHOP_EXIT') return;
    // A required arrival can cover a newly earned Item. Retire only a
    // decision the player could actually see, never the automatic handoff.
    if (currentTip.topicId === 'item-storage' &&
        (suspended || action.type === 'ACK_CAMP' || action.type === 'CONTINUE_BOSS_INTRO')) return;
    retire();
    if (openingStage !== 'done') setOpeningStage('done');
  }
  function retire() {
    if (!currentTip) return;
    // A player can pass this decision without acknowledging the lesson for future runs.
    const keys = currentTip.topicId === 'first-shop' ? seenKeysForTopic('first-shop') : currentTip.acknowledgeKeys;
    setRetired(previous => ({ opportunity, keys: [...(previous.opportunity === opportunity ? previous.keys : []), ...keys] }));
  }
  function acknowledge() {
    if (!currentTip) return;
    currentTip.acknowledgeKeys.forEach(markSeen);
    if (currentTip.topicId === 'welcome') {
      const goalUnseen = seenKeysForTopic('round-goal').some(key => !seen.has(key));
      setOpeningStage(goalUnseen ? 'goal' : 'done');
    } else if (currentTip.topicId === 'round-goal') setOpeningStage('done');
  }

  function toggle(nextEnabled: boolean) {
    setEnabled(nextEnabled);
    if (!nextEnabled) retire();
    // A fresh guidance session only considers the player's current decision.
    setOpeningStage('done');
    setFirstScore(null);
    setNaturalRefreshSeen(false);
    setStorageSnapshot(null);
    inventoryRef.current = { runId, locations: inventoryLocations(state) };
  }

  return { tip: suspended ? null : currentTip, applicableTopic: currentTip?.topicId, advance, acknowledge, toggle };
}
