import { useLayoutEffect, useReducer, useRef } from 'react';
import type { Board } from '../game/types';
import type { DecisionTimer } from '../game/decisionTimer';

// decisionId also advances for non-consuming abilities. Only a new board,
// actual Play, reroll or competitive turn starts a fresh timed opportunity.
export function useDecisionClock(timer: DecisionTimer, board: Board, enabled: boolean, blocked: boolean, turn = 0) {
  const key = JSON.stringify([board.participant?.encounterId, board.participant?.attempt, turn,
    board.round, board.roundAttemptNumber, board.roundPlayCount, board.manualRerollsUsedThisRound]);
  const previous = useRef<string | null>(null);
  const [, update] = useReducer(n => n + 1, 0);
  useLayoutEffect(() => {
    if (!enabled) return;
    if (previous.current !== key) {
      previous.current = key;
      timer.reset(performance.now(), true);
    }
    const stop = () => timer.setBlocked(true, performance.now());
    const sync = () => timer.setBlocked(blocked || document.hidden || !!document.querySelector('[role="dialog"]'), performance.now());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {childList:true, subtree:true});
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('freeze', stop);
    document.addEventListener('resume', sync);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', sync);
    const tick = window.setInterval(() => {
      if (blocked || document.hidden) return;
      update();
      if (timer.elapsed(performance.now()) >= 5000) window.clearInterval(tick);
    }, 100);
    return () => {
      stop();
      observer.disconnect();
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('freeze', stop);
      document.removeEventListener('resume', sync);
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', sync);
    };
  }, [key, timer, enabled, blocked]);
  return enabled && key === previous.current ? timer.elapsed(performance.now()) : 0;
}
