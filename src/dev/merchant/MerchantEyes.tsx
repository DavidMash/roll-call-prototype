import { MerchantEyes as CheerfulEyes } from '../../components/merchant/MerchantEyes';
import { useId } from 'react';
import type { CSSProperties } from 'react';
import '../../components/characters/characterEyes.css';
import './merchantEyes.css';

export const concepts = {
  cheerful: 'The Cheerful Merchant',
  opportunist: 'The Opportunist',
  showman: 'The Showman',
} as const;
export type Concept = keyof typeof concepts;
export const poses = [
  'entrance',
  'idle',
  'speaking',
  'pleased',
  'displeased',
  'purchase',
  'refresh',
  'departure',
  'high-value',
  'exit',
] as const;
export type MerchantPose = (typeof poses)[number];

// Paths are in eye-local coordinates. Both contours are authored so the tilt,
// smile and aperture of the two eyes can differ without changing the framing.
const drawings = {
  opportunist: {
    ink: '#f3ac42',
    left: 'M-37 -11 Q-10 -12 33 -1 Q25 12 4 12 Q-20 12 -37 -11Z',
    right: 'M-30 0 Q0 -9 37 -15 Q26 7 5 10 Q-19 14 -30 0Z',
    pupils: [4.5, 5],
    y: 1,
  },
  showman: {
    ink: '#ffdc51',
    left: 'M-38 -24 Q-16 -23 13 -12 L33 -4 Q22 15 8 21 Q-14 20 -25 0Z',
    right: 'M-29 -2 Q-12 -14 2 -22 L33 -31 Q28 -5 13 13 Q0 27 -14 14Z',
    pupils: [9, 7],
    y: -3,
  },
} as const;

export function MerchantEyes({ concept, pose = 'idle' }: { concept: Concept; pose?: MerchantPose }) {
  if(concept==='cheerful') return <CheerfulEyes pose={pose}/>;
  return <AlternateEyes concept={concept} pose={pose}/>;
}

function AlternateEyes({concept,pose}:{concept:Exclude<Concept,'cheerful'>;pose:MerchantPose}) {
  const id = useId();
  const art = drawings[concept];
  const base =
    pose === 'purchase' || pose === 'high-value' ? 'pleased' : pose === 'departure' ? 'displeased' : pose;
  return (
    <div
      className="character-art merchant-art"
      data-character={concept}
      data-pose={base}
      data-reaction={pose}
      aria-hidden="true"
      style={
        {
          color: art.ink,
          '--period-offset': '0s',
          '--drift': concept === 'opportunist' ? '9px' : '4px',
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 480 174" className="portrait-canvas">
        <g transform="translate(240 91) scale(1.12)" data-lead="true">
          <g className="eye-arrival">
            <g className="eye-idle">
              <g className="eye-speech">
                <g className="merchant-reaction">
                  {([art.left, art.right] as const).map((d, i) => (
                    <g
                      key={i}
                      transform={'translate(' + (i ? 44 : -44) + ' ' + (concept === 'showman' && i ? -5 : 0) + ')'}
                    >
                      <defs>
                        <clipPath id={id + i}>
                          <path d={d} />
                        </clipPath>
                      </defs>
                      <g className="eye-blink">
                        <g className="eye-expression">
                          <path d={d} className="eye-lid" />
                          <g clipPath={'url(#' + id + i + ')'}>
                            <g className="eye-gaze">
                              <ellipse
                                cx={i ? -3 : 4}
                                cy={art.y}
                                rx={art.pupils[i]}
                                ry={concept === 'showman' ? 12 : art.pupils[i]}
                                fill="#100e09"
                              />
                            </g>
                          </g>
                        </g>
                      </g>
                    </g>
                  ))}
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
