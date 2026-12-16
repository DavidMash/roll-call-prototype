import { useId } from 'react';
import type { CSSProperties } from 'react';
import '../../components/characters/characterEyes.css';
import './merchantEyes.css';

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
  cheerful: {
    ink: '#ffd76c',
    left: 'M-32 9 C-32 -8 -20 -24 -4 -25 C15 -26 29 -12 30 8 Q0 -4 -28 14 Q-32 15 -32 9Z',
    right: 'M-30 7 C-29 -10 -16 -21 1 -21 C19 -21 32 -8 32 9 Q31 14 27 12 Q0 -4 -30 10Z',
    pupils: [8.5, 9],
    y: -8,
  },
} as const;

export function MerchantEyes({ pose = 'idle' }: { pose?: MerchantPose }) {
  const id = useId();
  const art = drawings.cheerful;
  const base =
    pose === 'purchase' || pose === 'high-value' ? 'pleased' : pose === 'departure' ? 'displeased' : pose;
  return (
    <div
      className="character-art merchant-art"
      data-character="cheerful"
      data-pose={base}
      data-reaction={pose}
      aria-hidden="true"
      style={
        {
          color: art.ink,
          '--period-offset': '0s',
          '--drift': '4px',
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
                      transform={'translate(' + (i ? 44 : -44) + ' 0)'}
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
                                ry={art.pupils[i]}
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
