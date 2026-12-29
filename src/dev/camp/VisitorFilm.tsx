import { cloneElement, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { guardIntroSkip } from '../../components/characters/EncounterIntro';
import { CharacterStage } from '../../components/characters/CharacterStage';
import type { PlaybackSpeed } from '../../game/playback';
import type { Props } from './Scene';
import { ease, rate } from './discovery';
import { density, dialogue, pathAt, reaction, type Direction, type Visitor } from './visitor';
import './visitor.css';

type FilmProps = {
  expression?: "pleased" | "displeased";
  original?: boolean;
  children: ReactElement<Props>;
  id: Visitor;
  side: Direction;
  duration: number;
  speed: PlaybackSpeed;
  still: boolean;
  paused: boolean;
  seek: number;
  guides: boolean;
  line: string;
  onDialogue?: () => void;
  onNext?: () => void;
};

export function VisitorFilm({
  expression,
  original = false,
  children,
  id,
  side,
  duration,
  speed,
  still,
  paused,
  seek,
  guides,
  line,
  onDialogue,
  onNext,
}: FilmProps) {
  const root = useRef<HTMLDivElement>(null);
  const ceiling = useRef(0);
  const instant = speed === 'instant';
  const end = (duration * dialogue) / 3500;
  const time = useRef(instant ? end : seek);
  const reported = useRef(false);
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onDialogue, onNext });
  callbacks.current = { onDialogue, onNext };
  const skip = useRef(() => {});
  const sign = side === 'Left' ? -1 : 1;
  const edge = density(children.props.sides[sign < 0 ? 0 : 1].kind);
  useLayoutEffect(() => {
    const stage = root.current!;
    const scene = stage.querySelector<SVGSVGElement>('.clearing')!;
    const portrait = stage.querySelector<HTMLElement>('.character-art')!;
    const title = stage.querySelector('h1')!;
    const copy = stage.querySelector<HTMLElement>('.encounter-line')!;
    const button = stage.querySelector('button')!;
    const slider = document.querySelector<HTMLInputElement>('#camp-seek');
    const people = Array.from(scene.querySelectorAll<SVGGElement>('[data-eye]'), (node) => {
      const id = Number(node.dataset.eye);
      return {
        id,
        eyes: node,
        group: node.parentElement!,
        alpha: Number(node.parentElement!.getAttribute('opacity')),
        pupils: Array.from(node.querySelectorAll('ellipse'), (p) => ({
          p,
          mirror: p.parentElement?.getAttribute('transform')?.includes('scale(-1') ? -1 : 1,
        })),
      };
    });
    let raf = 0,
      last = 0,
      disposed = false,
      width = 0,
      height = 0;
    const total = end + (onNext ? 2400 : 0);
    function paint() {
      if (disposed) return;
      const ms = time.current >= end ? dialogue : (time.current * 3500) / duration;
      const pose = pathAt(ms, sign, edge, width / height, still);
      ceiling.current = !original && width > height && height <= 500
        ? ease(ms, 1450, 1920) * (1 - ease(ms, 3150, 3500)) : 0;
      scene.style.opacity = String(pose.camp);
      for (const { id, group, pupils, alpha, eyes } of people) {
        const [start, withdraw, finish] = reaction[id];
        const retreat = ease(ms, withdraw, finish);
        group.style.opacity = String(alpha * (1 - retreat));
        if (!still) {
          const look = ease(ms, start, start + 165) * sign;
          const gaze = look * (id === 2 ? (original ? 17 : 22) : (original ? 6 : 8));
          for (const { p, mirror } of pupils)
            p.setAttribute('transform', 'translate(' + mirror * gaze + ' 0)');
          // The outer SVG transform belongs to layout, the inner one to blinking.

          eyes.style.translate = (original ? 0 : look * (1 - retreat) * 6) - sign * retreat * 9 + 'px ' + -retreat * 9 + 'px';
          eyes.style.scale = String(1 - retreat * 0.19);
        }
      }
      portrait.style.transform =
        'translate(-50%,-50%) translate(' +
        (pose.x - 0.5) * width +
        'px,' +
        (pose.y - 0.325) * height +
        'px) scale(' +
        pose.scale +
        ')';
      portrait.style.opacity = String(pose.opacity);
      title.style.opacity = String(pose.name);
      title.style.transform = 'translateY(' + (pose.y - 0.325) * height + 'px)';
      copy.style.opacity = String(pose.line);
      stage.dataset.ms = String(Math.round(ms));
      if (slider) slider.value = String(Math.round(Math.min(end, time.current)));
      if (time.current >= end && !reported.current) {
        reported.current = true;
        if (document.activeElement === button) stage.focus({ preventScroll: true });
        setReady(true);
        callbacks.current.onDialogue?.();
      }
    }
    function resize() {
      width = stage.clientWidth;
      height = Math.max(1, stage.clientHeight);
      const guide = stage.querySelector<SVGPolylineElement>('polyline[data-path]');
      if (guide)
        guide.setAttribute(
          'points',
          Array.from({ length: 61 }, (_, i) => {
            const { x, y } = pathAt(1600 + 31.67 * i, sign, edge, width / height, still);
            return x * 100 + ',' + y * 100;
          }).join(' '),
        );
      paint();
    }
    function tick(now: number) {
      if (disposed || document.hidden) return;
      const delta = last ? Math.min(100, now - last) : 0;
      last = now;
      time.current += delta * (time.current >= end ? 1 : rate(speed));
      if (time.current <= end || !reported.current) paint();
      if (time.current < total) raf = requestAnimationFrame(tick);
      else callbacks.current.onNext?.();
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = 0;
      if (!paused && !document.hidden && time.current < total) raf = requestAnimationFrame(tick);
    }
    skip.current = () => {
      if (reported.current || disposed) return;
      time.current = end;
      paint();
      sync();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    document.addEventListener('visibilitychange', sync);
    resize();
    sync();
    if (stage.closest('.clean') && !stage.contains(document.activeElement))
      stage.focus({ preventScroll: true });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [duration, end, paused, still, speed, sign, edge, original, onNext]);
  return (
    <div
      ref={root}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          if (!event.repeat) { guardIntroSkip('key'); skip.current(); }
        }
      }}
      role="region"
      aria-label="Camp visit"
      className="camp-film visitor-film"
      data-id={id}
      data-side={side}
      data-paused={paused}
      data-ready={ready}
      data-still={still}
    >
      {cloneElement(children, { ceiling, paused: paused || still || ready, frame: seek / 1000 })}
      <div className="visitor-stage" aria-hidden={!ready} aria-live="polite">
        <CharacterStage pose={expression ?? "idle"} id={id} line={line}>
          {null}
        </CharacterStage>
      </div>
      {guides && (
        <svg
          className="visitor-guides"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
          stroke="#59dde4"
          strokeWidth=".22"
        >
          <polyline data-path="" />
          <path d="M50 22V48M20 38.5H80" strokeDasharray="1 1" />
        </svg>
      )}
      <button
        hidden={ready}
        type="button"
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
        onClick={e=>{guardIntroSkip(e.detail ? {x:e.clientX,y:e.clientY} : 'key');skip.current()}}
      >
        SKIP
      </button>
    </div>
  );
}
