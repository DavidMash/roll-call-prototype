import { useCallback, useRef } from 'react';
import { consumedOpeningThrowKeys, createOpeningThrowPresentation, isRoundOpeningRoll, OpeningThrowPlaybackGate,
  type OpeningThrowPresentation } from './game/openingThrow';
import type { GameEvent, GameState } from './game/types';

interface OpeningThrowPlaybackOptions {
  active: boolean;
  enabled: boolean;
  reducedMotion: boolean;
  event: GameEvent | null;
  events: GameEvent[];
  eventIndex: number;
  runId: string;
  state: Pick<GameState, 'historyV2TimelineId' | 'round' | 'roundAttemptNumber'>;
  advance: (eventId: number) => void;
}

export interface OpeningThrowPlayback {
  openingThrow: OpeningThrowPresentation | null;
  openingThrowPending: boolean;
  beginOpeningThrow: (key: string) => boolean;
  completeOpeningThrow: (key: string) => void;
  cancelOpeningThrow: (key: string) => void;
}

/** Keeps the one-shot presentation state transient and outside canonical game data. */
export function useOpeningThrowPlayback({ active, enabled, reducedMotion, event, events, eventIndex, runId, state,
  advance }: OpeningThrowPlaybackOptions): OpeningThrowPlayback {
  const gate = useRef(new OpeningThrowPlaybackGate(consumedOpeningThrowKeys));
  const eventIds = useRef(new Map<string, number>());
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  const presentationEnabled = active && enabled && !reducedMotion;
  const upcomingEvent = presentationEnabled
    ? events.find((candidate, index) => index >= eventIndex && isRoundOpeningRoll(candidate)) : undefined;
  const upcoming = upcomingEvent && isRoundOpeningRoll(upcomingEvent)
    ? createOpeningThrowPresentation(runId, state, upcomingEvent) : null;
  const candidate = presentationEnabled && isRoundOpeningRoll(event)
    ? createOpeningThrowPresentation(runId, state, event) : null;
  if (candidate) eventIds.current.set(candidate.key, candidate.eventId);
  const openingThrow = candidate && gate.current.canPresent(candidate.key) ? candidate : null;
  const openingThrowPending = !!upcoming && gate.current.canPresent(upcoming.key);

  const beginOpeningThrow = useCallback((key: string) => {
    return gate.current.begin(key);
  }, []);

  const finishOpeningThrow = useCallback((key: string) => {
    gate.current.finish(key);
    const eventId = eventIds.current.get(key);
    if (eventId !== undefined) advanceRef.current(eventId);
  }, []);

  return {
    openingThrow,
    openingThrowPending,
    beginOpeningThrow,
    completeOpeningThrow: finishOpeningThrow,
    cancelOpeningThrow: finishOpeningThrow,
  };
}
