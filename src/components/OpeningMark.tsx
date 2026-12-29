import type { CSSProperties } from 'react';
import { LandingMark } from './LandingScreen';
import { ramp } from './infernoPalette';
export function Mark({ x = 1, still = false }: { x?: number; still?: boolean }) {
  return (
    <div
      className="landing-title-block id-mark"
      style={
        {
          '--ivory': ramp(x, 0.18, 0.38),
          '--ignite': ramp(x, 0.43, 0.57),
          '--front': (x - 0.44) * 490 + '%',
          '--heat': still ? 0 : ramp(x, 0.42, 0.51) * (1 - ramp(x, 0.57, 0.77)),
        } as CSSProperties
      }
    >
      <h1 aria-label="Roll Call Inferno">
        <LandingMark />
      </h1>
    </div>
  );
}
export function OpeningMark({ x, still }: { x: number; still: boolean }) {
  return (
    <>
      {' '}
      {x > 0.07 &&
        x < 1.1 &&
        !still &&
        Array.from({ length: 14 }, (_, i) => {
          const f = (x - 0.07 - ((i * 17) % 14) * 0.035) / 0.53;
          return (
            <i
              key={i}
              className="id-ash"
              style={{
                left: 24 + ((i * 37) % 53) + '%',
                top: 68 - f * (23 + (i % 6) * 4) + '%',
                opacity: f < 0 || f > 1 ? 0 : 0.75 * Math.sin(f * Math.PI),
              }}
            />
          );
        })}
      {x < 1 && (
        <div className="id-layer" style={{ opacity: 1 - ramp(x, 0.79, 0.99) }}>
          <Mark x={x} still={still} />
        </div>
      )}
    </>
  );
}
