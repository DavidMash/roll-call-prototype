import { memo, useLayoutEffect, useRef } from 'react';
import { OpeningMark } from '../OpeningMark';
import { LandingMark } from '../LandingScreen';
import { Scene, type Props as SceneProps } from '../../dev/camp/Scene';
import { names, clearing, campGround } from '../../dev/camp/clearing';
import { departure } from '../../dev/departure';
import { guardian, type KingdomId } from '../../game/kingdoms';
import { fireIdentity, hearth, palette, ramp } from '../infernoPalette';
import { useViewport } from './Grid';

export function Clearing({
  id,
  map,
  sides,
  moon,
  count,
  heat,
  hue,
  still,
  paused = false,
  frame = 0,
  far = false,
  ...film
}: {
  id: KingdomId;
  map: Parameters<typeof clearing>[0];
  sides: ReturnType<typeof clearing>;
  moon: number;
  count: number;
  heat: number;
  hue: Parameters<typeof palette>[0];
  still: boolean;
  paused?: boolean;
  frame?: number;
  far?: boolean;
} & Partial<Pick<SceneProps, 'visible' | 'children' | 'ceiling'>>) {
  return (
    <Scene
      variant="B"
      sides={sides}
      uniform={id === 'hypnotized'}
      guides={false}
      surround={{
        frame: 'F2',
        reach: 1,
        ambient: 1.15,
        fuller: true,
        shade: 1,
        warmth: 1,
        ink: guardian(id).primary,
        far:
          far && sides.some((x) => x.district)
            ? map.scenery.find(
                (l, i) =>
                  l.district &&
                  !sides.some((x) => x.index === i) &&
                  ['watch', 'gate', 'clock', 'mill', 'houses', 'flag'].includes(l.kind),
              )?.kind
            : undefined,
      }}
      moon={moon}
      light={1}
      visible={names.map((_, i) => i < count)}
      alt={false}
      eyes={1}
      scale={1}
      density={1}
      fire={hearth(heat, palette(hue, heat))}
      zoom={1}
      blink={!still}
      paused={paused || still}
      frame={frame}
      {...film}
    />
  );
}
const StartingCamp = memo(function StartingCamp({
  seed,
  id,
  still,
}: {
  seed: string;
  id: KingdomId;
  still: boolean;
}) {
  const { map } = departure(seed, 1, id);
  return (
    <Clearing
      map={map}
      id={id}
      sides={clearing(map, 1)}
      moon={1}
      count={0}
      heat={0}
      hue="orange"
      still={still}
      far
    />
  );
});
const options = { motion: 'full', opening: 'C', stagger: '100', flight: '600', top: '34' };
const stationary = { ...options, motion: 'reduced' };
export function CampaignTitle({
  seed,
  id,
  still,
  time,
}: {
  seed: string;
  id: KingdomId;
  still: boolean;
  time: number;
}) {
  const [width, height] = useViewport();
  return (
    <div
      className="first-title night-stage fire-title"
      {...fireIdentity()}
      style={{ ...fireIdentity().style, opacity: ramp(time, 0, 600) * (1 - ramp(time, 3200, 3500)) }}
    >
      <StartingCamp seed={seed} id={id} still={still} />
      <Opening p={still ? stationary : options} width={width} height={height} time={time} />
    </div>
  );
}
export function Opening({
  p,
  time,
  width,
  height,
}: {
  p: { motion: string; opening: string; stagger: string; flight: string; top: string; letters?: string };
  time: number;
  width: number;
  height: number;
}) {
  const title = useRef<HTMLDivElement>(null);
  const still = p.motion === 'reduced';
  useLayoutEffect(() => {
    const el = title.current;
    if (!el || p.opening !== 'C') return;
    const aspect = width / height;
    const core =
      campGround(aspect) * height -
      ((32 * width) / Math.min(960, Math.max(560, aspect * 525))) *
        Math.min(1, Math.min(960, Math.max(560, aspect * 525)) / aspect / 465);
    const letters = el.querySelectorAll<HTMLElement>('.landing-inferno span');
    const centers = Array.from(letters, (l) => [
      l.offsetLeft + l.offsetWidth / 2 + el.offsetLeft,
      l.offsetTop + l.offsetHeight / 2 + el.offsetTop - el.offsetHeight / 2,
    ]);
    letters.forEach((l, i) => {
      const u = Math.max(0, Math.min(1, (time - 900 - i * +p.stagger) / +p.flight));
      const d = (1 - u) ** 2;
      l.style.opacity = String(still ? ramp(time, 900, 1800) : Math.min(1, u * 6));
      l.style.transformOrigin = 'center';
      l.style.transform =
        (still
          ? ''
          : 'translate(' +
            d * (width * 0.65 - centers[i][0]) +
            'px,' +
            d * (core - centers[i][1]) +
            'px) scale(' +
            (1 - 0.84 * d) +
            ')') + (p.letters !== 'classic' ? ' scaleY(1.15)' : '');
    });
  }, [time, width, height, p, still]);
  if (p.opening === 'A')
    return (
      <div className="first-title" data-logo="B" data-quiet={still}>
        <OpeningMark x={time / 3500} still={still} />
      </div>
    );
  return (
    <div
      className="px-title"
      data-tall={p.letters !== 'classic'}
      ref={title}
      style={
        {
          top: +p.top + (width > height ? 4 : 0) + '%',
          '--ivory': ramp(time, 600, 1200),
          '--ignite': p.opening === 'B' ? ramp(time, 900, 1800) : 1,
        } as React.CSSProperties
      }
      data-logo="B"
      data-quiet={still}
    >
      <h1>
        <LandingMark />
      </h1>
    </div>
  );
}
