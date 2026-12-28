import { useLayoutEffect, useRef, useState, type ReactElement, cloneElement } from 'react';
import { names } from './clearing';
import { Awakening, director } from './Awakening';
import { rate, roles, shot, type Film } from './discovery';
import type { Props } from './Scene';
import type { PlaybackSpeed } from '../../game/playback';

type Options = {
  film: Film;
  speed: PlaybackSpeed;
  still: boolean;
  paused: boolean;
  seek: number;
  reaction: boolean;
  previous?: number;
  children: ReactElement<Props>;
  onComplete: (destination: string) => void;
};

export function Cinema(p: Options) {
  const [step, setStep] = useState(0);
  const { index: i, previous, duration } = shot(p.film, step);
  const prior = p.film === 'Sequence' ? previous : (p.previous ?? previous);
  const gate = useRef(0);
  const sequence = p.film === 'Sequence';
  return (
    <Take
      key={step}
      {...p}
      prior={prior}
      i={i}
      duration={duration}
      gate={gate}
      onComplete={(dest) => {
        if (sequence && step < 8) setStep(step + 1);
        else p.onComplete(dest);
      }}
    />
  );
}

function Take({
  children,
  prior,
  i,
  duration,
  still,
  speed,
  paused,
  seek,
  reaction,
  gate,
  onComplete,
}: Options & { prior: number; i: number; duration: number; gate: { current: number } }) {
  const root = useRef<HTMLDivElement>(null);
  const visit = i < 0,
    instant = speed === 'instant';
  const time = useRef(instant ? duration : seek);
  const finished = useRef(false);
  const action = useRef(() => {});
  const [ready, setReady] = useState(visit || time.current >= duration);
  const done = useRef(onComplete);
  useLayoutEffect(() => {
    done.current = onComplete;
  });
  useLayoutEffect(() => {
    const stage = root.current!;
    const button = stage.querySelector('button')!;
    const paint = visit ? null : director(stage, i, still, reaction);
    const slider = document.querySelector<HTMLInputElement>('#camp-seek');
    let frame = 0,
      last = 0;
    function complete() {
      if (finished.current) return;
      finished.current = true;
      cancelAnimationFrame(frame);
      done.current(visit ? 'Camp menu' : roles[i][2]);
    }
    function render() {
      const t = Math.min(1, time.current / duration);
      paint?.(t);
      if (slider) {
        slider.max = String(duration);
        slider.value = String(Math.round(time.current));
      }
      if (t >= 1) {
        if (visit) {
          if (!paused || instant) complete();
        } else if (!stage.hasAttribute('data-ready')) {
          stage.dataset.ready = '';
          gate.current = performance.now() + 320;
          setReady(true);
        }
      }
    }
    action.current = () => {
      if (finished.current || performance.now() < gate.current) return;
      gate.current = performance.now() + 320;
      if (visit || time.current >= duration) complete();
      else {
        time.current = duration;
        cancelAnimationFrame(frame);
        render();
      }
    };
    function tick(now: number) {
      if (last) time.current = Math.min(duration, time.current + Math.min(100, now - last) * rate(speed));
      last = now;
      render();
      if (!finished.current && time.current < duration) frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!paused && !document.hidden && !finished.current && time.current < duration)
        frame = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(render);
    observer.observe(stage.querySelector('svg')!);
    const mutation = new MutationObserver(render);
    mutation.observe(stage.querySelector('svg')!, { attributes: true, attributeFilter: ['viewBox'] });
    document.addEventListener('visibilitychange', sync);
    render();
    sync();
    if (stage.closest('.clean')) button.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      mutation.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [duration, i, paused, still, reaction, speed, visit, instant, gate]);
  const color = visit ? '#ffce84' : roles[i][0];
  return (
    <div
      ref={root}
      className={'camp-film' + (paused || still ? ' quiet' : '')}
      data-paused={paused}
      data-take={visit ? 'Visit' : names[i]}
      style={{ color }}
    >
      {cloneElement(children, {
        visible: names.map((_, j) => j < prior && j !== i),
        paused: paused || still || (!visit && ready),
        frame: seek / 1000,
        children: visit ? null : <Awakening index={i} still={still} />,
      })}
      {!visit && (
        <div id="camp-description" className="camp-title" aria-live="polite" aria-hidden={!ready}>
          <h1>THE {names[i].toUpperCase()}</h1>
          <div data-service="">
            {roles[i][1]}
            {i === 2 && <p>Select your first Flame.</p>}
          </div>
        </div>
      )}
      <button
        style={{color:ready?color:'#a8b2ba'}}
        aria-describedby={ready && !visit ? 'camp-description' : undefined}
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
        onClick={() => action.current()}
      >
        {ready ? 'CONTINUE' : 'SKIP'}
      </button>
    </div>
  );
}
