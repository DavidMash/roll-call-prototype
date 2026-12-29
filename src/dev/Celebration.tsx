import { CharacterEyes } from '../components/characters/CharacterEyes';
import { useEffect, useState, useMemo, useRef, useLayoutEffect, type CSSProperties } from 'react';
import { WorldMap } from '../components/WorldMap';
import { RoadArt } from './RoadArt';
import { Crown } from './Guardian';
import { AchievementBadgeIcon } from '../components/AchievementBadge';
import { compactScore, formatExactScore } from '../game/copy';
import { beats, progress, type Scene } from './conquest';
import './battleFinish.css';
import './conquest.css';
const end = beats.Ready;
function Landscape({ s, resolved, still }: { s: Scene; resolved: boolean; still: boolean }) {
  const trail = resolved ? s.final : { ...s.initial, final: true };
  return (
    <WorldMap
      {...s.view}
      id={s.id}
      chapter={s.chapter}
      treasury={s.bank.name}
      treasuryColor={s.bank.primary}
      step={6}
      trail={trail}
      damage={s.bands}
      instant={still}
      roadLayer={<RoadArt view={s.view} step={6} t={1} damage={s.bands} trail={trail} flag logs pulse={0} />}
    />
  );
}

export function Celebration({
  s,
  t,
  variant,
  flag,
  dim,
  local,
  still,
  paused,
  onContinue,
  skip,
  expand,
}: {
  s: Scene;
  t: number;
  variant: string;
  flag: string;
  dim: number;
  local: boolean;
  still: boolean;
  paused: boolean;
  onContinue: () => void;
  skip: () => void;
  expand?: () => void;
}) {
  const done = t >= end,
    resolved = t >= 1700;
  const map = useMemo(() => <Landscape s={s} resolved={resolved} still={still} />, [s, resolved, still]);
  const plane = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, inspect] = useState('');

  useLayoutEffect(() => {
    const node = plane.current;
    if (!node) return;
    for (const a of node.getAnimations({ subtree: true })) {
      if (still || paused) {
        a.pause();
        a.currentTime = still ? 620 : t;
      } else if (a.playState === 'paused') a.play();
    }
  }, [paused, still, resolved, s, paused ? t : 0]);
  useEffect(() => {
    if (!done) dialog.current?.close();
  }, [done]);
  const fade = progress(t, 3830, 510),
    raise = progress(t, 2010, 780);
  const style = {
    '--ignite': s.initial.castle === 0 ? progress(t, 1700, 440) : 1,
    '--accent': s.g.primary,
    '--dim': (fade * dim) / 100,
    '--map': progress(t, 1010, 510),
    '--hoist': still ? 1 : raise,
    '--cloth': still ? 1 : progress(t, 2340, 510),
    '--flag': progress(t, 2010, still ? 650 : 300),
    '--flare': flag === 'B' ? progress(t, 2240, 500) * (1 - progress(t, 2740, 770)) : 0,
    '--trace': flag === 'C' ? progress(t, 1770, 580) * (1 - progress(t, 2380, 650)) : 0,
    '--title': progress(t, 3960, 380),
    '--realm': progress(t, variant === 'A' ? 3960 : 4270, 360),
    '--facts': progress(t, variant === 'A' ? 4220 : 4570, 400),
    '--badges': progress(t, variant === 'A' ? 4430 : 4850, 430),
    '--reaction': '1150ms',
    '--first': 1,
    '--last': 0.82,
    '--look': '0px',
    '--time': -t + 'ms',
  } as CSSProperties;
  function show(text: string) {
    inspect(text);
    dialog.current?.showModal();
  }
  function number(n: bigint, label: string, suffix = '') {
    return (
      <button
        className="cq-number"
        aria-label={label + ' ' + formatExactScore(n) + suffix}
        onClick={() => show(label + ' · ' + formatExactScore(n) + suffix)}
      >
        {compactScore(n)}
        {suffix}
      </button>
    );
  }
  const small = s.badges.length <= 3;
  return (
    <section
      className={'cq-scene cq-' + variant}
      style={style}
      data-still={still}
      data-local={local}
      data-ready={done}
      data-flag={flag}
      data-final={resolved}
      aria-label={s.g.name + ' conquest'}
    >
      <div className="cq-plane" ref={plane}>
        {map}
      </div>
      {t < 1150 && (
        <div className="cq-king" style={{ opacity: still ? 1 - progress(t, 710, 440) : 1 }}>
          <div className="finish-eyes">
            <Crown g={s.g} />
          </div>
        </div>
      )}
      <div className="cq-shade" />
      <div className="cq-copy" inert={!done}>
        <header>
          {s.wanderer && <div style={{width:'min(150px, 26vh)',margin:'auto'}}><CharacterEyes character="pilgrim" pose="pleased"/></div>}
          <h1>KINGDOM CONQUERED</h1>
          <h2>{s.g.name}</h2>
          {s.chapter>1 && <div>CHAPTER {s.chapter} COMPLETE</div>}
        </header>
        <div className="cq-facts">
          {s.hand && (
            <div>
              <span>Greatest Hand</span>
              <strong>
                {s.hand} <i>for</i> {number(s.score, 'Greatest Hand')}
              </strong>
            </div>
          )}
          {s.gold !== undefined && (
            <div>
              <span>Gold Earned</span>
              <strong>{number(s.gold, 'Gold Earned', 'G')}</strong>
            </div>
          )}
          {!!s.badges.length && (
            <div className="cq-badges">
              <span>Badges Obtained</span>
              <div className="cq-awards">
                {s.badges.slice(0, small ? 3 : 5).map((b) => (
                  <button
                    key={b.key}
                    aria-label={b.name}
                    title={b.name}
                    className={'achievement-badge accent-' + b.accent}
                    onClick={() => show(b.name + ' · ' + b.goal)}
                  >
                    <span className="achievement-badge-icon">
                      <AchievementBadgeIcon badge={b} size={21} />
                    </span>
                    {small && b.name}
                  </button>
                ))}
                {s.badges.length > 5 && (
                  <button
                    onClick={() => {
                      show('Badges Obtained');
                      expand?.();
                    }}
                    aria-label="View all obtained badges"
                  >
                    +{s.badges.length - 5}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <button
        className="cq-action"
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
        onClick={() => (done ? onContinue() : skip())}
      >
        {done ? 'CONTINUE' : 'SKIP'}
      </button>
      <dialog ref={dialog} aria-label="Chapter detail">
        <div>{detail}</div>
        {detail === 'Badges Obtained' &&
          s.badges.map((b) => (
            <p key={b.key}>
              <AchievementBadgeIcon badge={b} />
              {b.name}
            </p>
          ))}
        <button onClick={() => dialog.current?.close()}>CLOSE</button>
      </dialog>
    </section>
  );
}
