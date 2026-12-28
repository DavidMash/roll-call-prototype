import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { FocusTrap } from '@mantine/core';
import './encounterIntro.css';

type Intro = {
  identityMs?: number; name: string; accent: string; artwork: ReactNode; line: string; subtitle?: ReactNode;
  narration?: boolean; instant?: boolean; accelerated?: boolean; done: () => void;
};

export function guardIntroSkip(input?: {x:number; y:number} | 'key') {
    // Consume the trailing click of a double tap, even if React has replaced the screen.
    if (input) {
      const until = performance.now() + 300;
      const guard = (e: MouseEvent | KeyboardEvent) => {
        if (performance.now() >= until) return;
        if (e instanceof KeyboardEvent && !e.repeat) return;
        if (e instanceof MouseEvent && (!e.detail || input === 'key' || Math.hypot(e.clientX-input.x,e.clientY-input.y) > 32)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      window.addEventListener('click', guard, true);
      window.addEventListener('keydown', guard, true);
      window.setTimeout(() => {
        window.removeEventListener('click', guard, true);
        window.removeEventListener('keydown', guard, true);
      }, 300);
    }
}

// Presentation only. Callers own the existing visit, command or map barrier.
export function EncounterIntro({ identityMs, name, accent, artwork, line, subtitle, narration, done, accelerated, instant }: Intro) {
  const [stage, setStage] = useState<'fade' | 'line' | 'identity' | 'exit'>('fade');

  const latest = useRef(done);
  latest.current = done;
  const finished = useRef(false);
  const rate = (accelerated ?? (import.meta.env.DEV && new URLSearchParams(location.search).has('fast'))) ? .42 : 1;
  const hold = identityMs ?? (narration && subtitle ? 2250 : 1250);
  function finish(input?: {x:number; y:number} | 'key') {
    if (finished.current) return;
    finished.current = true;
    guardIntroSkip(input);
    latest.current();
  }
  useLayoutEffect(() => {
    if (instant) { finish(); return; }
    const timers = [
      window.setTimeout(() => setStage('line'), 250 * rate),
      window.setTimeout(() => setStage('identity'), 2250 * rate),
      window.setTimeout(() => setStage('exit'), (2250 + hold) * rate),
      window.setTimeout(() => finish(), (2500 + hold) * rate),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [instant, rate, hold]);
  if (instant) return null;
  const reveal = stage === 'identity' || stage === 'exit';
  return <FocusTrap active><section role="dialog" aria-modal="true" aria-label="Introduction">
    <button type="button" autoFocus className="royal-intro encounter-intro" data-beat={stage} data-narration={narration || undefined}
    style={{ '--royal': accent, '--fade-time': 250 * rate + 'ms' } as CSSProperties}
    aria-label="Skip dialogue" onClick={event => {
      event.stopPropagation();
      finish({x:event.clientX,y:event.clientY});
    }} onKeyDown={event => {
      if (['Escape','Enter',' '].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) finish('key');
      }
    }}>
    <div aria-hidden="true">
      {narration && artwork}
      {stage !== 'fade' && (narration ? <p>{line}</p> : <q>{line}</q>)}
      {reveal && narration && subtitle && <p>{subtitle}</p>}
      {reveal && !narration && <>
        <div className="intro-art">{artwork}</div>
        <strong>{name.toUpperCase()}</strong>
        {subtitle && <em>{subtitle}</em>}
      </>}
    </div>
    <small>SKIP</small>
  </button>
  <span className="visually-hidden" role="status" aria-atomic="true">{stage !== 'fade' && line} {reveal && (narration ? subtitle : <>{name} {subtitle}</>)}</span>
  </section></FocusTrap>;
}
