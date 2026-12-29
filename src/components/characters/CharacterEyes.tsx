import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { HexerEyes } from '../EncounterEyes';
import { apertures, characters, ensembles, type Character, type EyeShape, type Pose } from './portraits';
import './characterEyes.css';

function Accessory({ character }: { character: Character }) {
  switch (character) {
    case 'collector':
      return <g className="eye-hardware" transform="translate(40 -1)" strokeWidth="3.4">
        <path d="M22 21 L36 37" /><circle r="30" />
      </g>;
    case 'broker':
      return <path className="eye-hardware" strokeWidth="2.4"
        d="M-79 -9 L-68 -7 M-68 -11 Q-42 -14 -10 -10 L-13 7 Q-15 14 -40 14 Q-62 14 -65 6Z M-11 -4 Q0 -10 11 -4 M10 -10 Q42 -14 68 -11 L65 6 Q62 14 40 14 Q15 14 13 7Z M68 -7 L79 -9" />;
    case 'police':
      return <g><path d="M-62 -22 L-23 -35 L5 -40 L61 -26 L51 -19 Q3 -30 -62 -22Z" fill="#4d607d" />
        <path d="M-54 -21 Q-2 -30 56 -20 Q24 -12 2 -16Z" fill="#8a9ab2" /></g>;
    case 'hunter':
      return <path d="M36 -24 L30 -13 M23 9 L18 18" fill="none" stroke="currentColor" opacity=".72" strokeWidth="2" />;
    default: return null;
  }
}

function Pupil({ shape }: { shape: EyeShape }) {
  switch (shape) {
    case 'grateful': return null;
    case 'wager': return <path d="M0 -10 L7 0 L0 10 L-7 0Z" />;
    case 'talon': case 'brute': return <path d="M0 -12 Q6 0 0 12 Q-6 0 0 -12Z" />;
    case 'rake': return <ellipse rx="4" ry="7" />;
    case 'lens': return <circle r="11" />;
    case 'crescent': return <circle cy="-7" r="4.5" />;
    default: return <circle r="6" />;
  }
}

function Eye({ shape, right, id }: { shape: EyeShape; right: boolean; id: string }) {
  const outline = apertures[shape];
  const clip = id + (right ? '-r' : '-l');
  const mirror = right ? 'scale(-1 1)' : undefined;
  const small = shape === 'lens' && !right;
  return <g transform={'translate(' + (right ? 40 : -40) + ' 0) scale(' + (small ? .82 : 1) + ')'}
    className={right ? 'right-eye' : 'left-eye'}>
    <defs><clipPath id={clip}><path d={outline} transform={mirror} /></clipPath></defs>
    <g className="eye-blink"><g className="eye-expression">
      <path className="eye-lid" d={outline} transform={mirror} />
      <g clipPath={'url(#' + clip + ')'}>
        <g className="eye-gaze" fill="#080a09"><Pupil shape={shape} /></g>
      </g>
    </g></g>
  </g>;
}

export function CharacterEyes({ character, pose = 'idle', royal }: { character: Character; pose?: Pose; royal?:{shape:EyeShape;color:string} }) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  // Offscreen cards and background tabs keep their pose without spending animation frames.
  useEffect(() => {
    const element = root.current!;
    let visible = true;
    const update = () => { element.dataset.paused = String(!visible || document.hidden); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <div ref={root} className="character-art" data-character={character} data-royal={royal ? true : undefined} data-pose={pose} aria-hidden="true">
    {character === 'hexer'
      ? <div className={'reference-frame eye-arrival ' + (pose === 'speaking' ? 'stage-second' : '')}><HexerEyes /></div>
      : <svg viewBox="0 0 480 174" className="portrait-canvas">
        {ensembles[character].map((member, index, members) => {
          const id = uid + '-' + index;
          const color = royal?.color ?? member.color ?? characters[character][2];
          const style = { color, '--arrival-delay': (member.delay ?? .05) + 's', '--phase': (-index * 2.17) + 's',
            '--drift': member.x > 250 ? '-6px' : '6px', '--period-offset': (index * .63) + 's' } as CSSProperties;
          const expression = character !== 'pilgrim' ? undefined :
            pose === 'pleased' ? 'grateful' : pose === 'displeased' ? 'weary' :
            pose === 'determined' ? 'patrol' : undefined;
          const shape = royal?.shape ?? expression ?? member.shape;
          const lead = index === members.length - 1;
          return <g key={index} style={style} data-lead={lead}
            transform={'translate(' + member.x + ' ' + member.y + ') rotate(' + (member.tilt ?? 0) + ') scale(' + member.scale + ')'}>
            <g className="eye-arrival"><g className="eye-idle"><g className="eye-speech">
              <Eye shape={shape} right={false} id={id}/><Eye shape={shape} right id={id}/>
              {lead && !royal && <Accessory character={character}/>}
            </g></g></g>
          </g>;
        })}
      </svg>}
  </div>;
}
