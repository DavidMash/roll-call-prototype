import { useLayoutEffect, useRef } from 'react';

// A presentation clock. Suspend the unread portion, including across page freezes.
export function useVisibleTime(active: boolean, tick: (ms:number) => void) {
  const latest = useRef(tick);
  latest.current = tick;
  useLayoutEffect(() => {
    if (!active) return;
    let elapsed=0, last=performance.now(), frame=0, disposed=false;
    function step(now:number) {
      if (disposed || document.hidden) return;
      if (now-last >= 30) {
        // Do not charge the player for time spent suspended without visibility events.
        if (now-last < 500 && !document.querySelector('dialog[open]:not(.engulf-film), .mantine-Modal-content')) elapsed += now-last;
        last=now;
        latest.current(elapsed);
      }
      if (!disposed) frame=requestAnimationFrame(step);
    }
    function resume(){
      cancelAnimationFrame(frame);
      last=performance.now();
      if (!document.hidden) frame=requestAnimationFrame(step);
    }
    resume();
    document.addEventListener('visibilitychange',resume);
    return ()=>{disposed=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',resume);};
  },[active]);
}
