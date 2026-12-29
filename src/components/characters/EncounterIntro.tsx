import { loadDialogueAuto } from '../../uiSettings';
import { useVisibleTime } from '../useVisibleTime';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { FocusTrap } from '@mantine/core';
import './encounterIntro.css';

type Intro = {
  name: string; accent: string; artwork: ReactNode; line: string; subtitle?: ReactNode;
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
export function EncounterIntro({ name, accent, artwork, line, subtitle, narration, done, accelerated, instant }: Intro) {
  const [auto] = useState(loadDialogueAuto);
  const [stage,setStage] = useState<'fade'|'line'|'identity'>(instant?'identity':'fade');
  const [seconds,setSeconds] = useState(4);
  const finished = useRef(false);
  const rate = (accelerated ?? (import.meta.env.DEV && new URLSearchParams(location.search).has('fast'))) ? .42 : 1;
  const reveal = instant || stage==='identity';
  function finish(input?: Parameters<typeof guardIntroSkip>[0]) {
    if (finished.current) return;
    finished.current = true;
    guardIntroSkip(input);
    done();
  }
  useVisibleTime(!reveal, ms=>{
    if(ms>=2250*rate) setStage('identity');
    else if(ms>=250*rate && stage==='fade') setStage('line');
  });
  // Begin at the painted identity, allowing the entrance to finish before reading.
  useVisibleTime(!!reveal && auto, ms=>{
    const left=4000 + (instant?0:500*rate) - ms;
    if(left<=0) finish();
    else if(Math.ceil(left/1000)<seconds) setSeconds(Math.ceil(left/1000));
  });
  return <FocusTrap active><section role="dialog" aria-modal="true" aria-label="Introduction"
    className="royal-intro encounter-intro" data-beat={reveal?'identity':stage} data-narration={narration || undefined}
    data-instant={instant} style={{ '--royal': accent, '--fade-time': 250 * rate + 'ms' } as CSSProperties}>
    <div aria-hidden="true">
      {narration && artwork}
      {narration ? <p>{line}</p> : <q>{line}</q>}
      {narration ? subtitle && <p className="intro-extra">{subtitle}</p> : <>
        <div className="intro-art">{reveal && artwork}</div>
        <strong>{name.toUpperCase()}</strong>
        {subtitle && <em>{subtitle}</em>}
      </>}
    </div>
    <button type="button" autoFocus aria-label="Continue · Skip dialogue" onClick={event=>{
      event.stopPropagation();
      finish(event.detail ? {x:event.clientX,y:event.clientY} : 'key');
    }} onKeyDown={event=>{
      if (['Escape','Enter',' '].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) finish('key');
      }
    }}>CONTINUE <span aria-hidden>{auto && reveal ? seconds : '→'}</span></button>
    <span className="visually-hidden" role="status" aria-atomic="true">{stage !== 'fade' && line} {reveal && (narration ? subtitle : <>{name} {subtitle}</>)}</span>
  </section></FocusTrap>;
}
