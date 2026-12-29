import { fireIdentity, ramp } from './infernoPalette';
import { CampaignTitle } from './pixel/Opening';
import { campaignArt } from './pixel/CampaignArt';
import { OpeningMark } from './OpeningMark';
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
  backdrop,
}: {
  chapter: number;
  id: KingdomId;
  speed: PlaybackSpeed;
  still: boolean;
  done: () => void;
  run?: GameState;
  treatment?: string;
  backdrop?: React.ReactNode;
}) {
  const title = chapter === 1;
  const [progress, advance] = useState(0);
  const [visit, setVisit] = useState(false);
  const completed = useRef(false);
  const callback = useRef(done);
  callback.current = done;
  const duration = (title ? 3500 : 2000) * (speed === 'accelerated' ? 0.5 : 1);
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
    if (!title) {
      const token = setTimeout(finish, duration);
      return () => clearTimeout(token);
    }
    const start = performance.now();
    let token = 0;
    function tick(now: number) {
      const x = (now - start) / duration;
      if (x >= 1) {
        finish();
        return;
      }
      advance(x);
      token = requestAnimationFrame(tick);
    }
    token = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(token);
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
      {import.meta.env.DEV && title && run && campaignArt(run.rulesRevision) ? (
        <CampaignTitle seed={run.seed} id={run.chapterPlans[1]?.kingdom??id} still={still} time={progress*3500}/>
      ) : title ? (
        <div className="first-title" data-logo="B" data-quiet={still} {...fireIdentity()}>
          {progress < 0.16 && backdrop && (
            <div inert className="opening-away" style={{ opacity: 1 - ramp(progress, 0, 0.16) }}>
              {backdrop}
            </div>
          )}
          <OpeningMark x={progress} still={still} />
        </div>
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
