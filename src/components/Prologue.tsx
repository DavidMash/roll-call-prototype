import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PlaybackSpeed } from '../game/playback';
import { guardian, type KingdomId } from '../game/kingdoms';
import { formatPlayerNumber } from '../game/copy';
import { guardIntroSkip } from './characters/EncounterIntro';
import { CampArrival } from './CampArrival';
import type { GameState } from '../game/types';
import './prologue.css';

export function Prologue({
  chapter,
  id,
  speed,
  still,
  done,
  run,
  treatment = 'B',
}: {
  chapter: number;
  id: KingdomId;
  speed: PlaybackSpeed;
  still: boolean;
  done: () => void;
  run?: GameState;
  treatment?: string;
}) {
  const title = chapter === 1;
  const [visit, setVisit] = useState(false);
  const completed = useRef(false);
  const callback = useRef(done);
  callback.current = done;
  const duration = (title ? 2500 : 2250) * (speed === 'accelerated' ? 0.5 : 1);
  const g = guardian(id);
  function finish() {
    if (completed.current) return;
    completed.current = true;
    if (run && chapter > 2 && speed !== 'instant') setVisit(true);
    else callback.current();
  }
  useEffect(() => {
    if (speed === 'instant') {
      finish();
      return;
    }
    const token = setTimeout(finish, duration);
    return () => clearTimeout(token);
  }, [duration, speed]);
  if (visit && run)
    return (
      <CampArrival run={run} visit={() => callback.current()} speed={speed} still={still} submit={() => {}} />
    );
  return (
    <section
      className="prologue"
      data-opening={chapter}
      data-treatment={still ? 'A' : treatment}
      style={{ '--length': duration + 'ms', '--primary': g.primary } as CSSProperties}
    >
      {title ? (
        <h1 aria-label="Roll Call Inferno">
          <span>ROLL CALL</span>
          <span className="title-heat">
            {Array.from('INFERNO', (c, i) => (
              <span key={i} style={{ '--i': i } as CSSProperties}>
                {c}
              </span>
            ))}
            {!still &&
              treatment !== 'A' &&
              Array.from({ length: treatment === 'C' ? 27 : 14 }, (_, i) => (
                <i
                  aria-hidden
                  key={i}
                  style={
                    {
                      left: ((i * 37) % 97) + '%',
                      bottom: ((i * 7) % 34) + '%',
                      animationDelay: duration * (0.32 + (i % 6) * 0.021) + 'ms',
                      '--drift': ((i % 5) - 2) * 0.28 + 'em',
                    } as CSSProperties
                  }
                />
              ))}
          </span>
        </h1>
      ) : (
        <h1 className="chapter-name">
          <span>CHAPTER {formatPlayerNumber(chapter)}</span>
          <strong>{g.name}</strong>
        </h1>
      )}
      <button
        autoFocus
        type="button"
        onClick={(e) => {
          guardIntroSkip(e.detail ? { x: e.clientX, y: e.clientY } : 'key');
          finish();
        }}
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
      >
        Skip
      </button>
    </section>
  );
}
