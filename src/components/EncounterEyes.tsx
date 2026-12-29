import { useId } from 'react';
import infernoGaze from '../assets/encounters/inferno-gaze.webp';
import closedLids from '../assets/encounters/inferno-lids.webp';
import tier1 from '../assets/encounters/inferno-tier-1.webp';
import tier2 from '../assets/encounters/inferno-tier-2.webp';
import tier3 from '../assets/encounters/inferno-tier-3.webp';
import tier4 from '../assets/encounters/inferno-tier-4.webp';
import tier5 from '../assets/encounters/inferno-tier-5.webp';
import tier6 from '../assets/encounters/inferno-tier-6.webp';
import hexerGaze from '../assets/encounters/hexer-gaze.webp';
import './encounterEyes.css';

const offerFlares = [tier1, tier2, tier3, tier4, tier5, tier6];
export type InfernoEyePose = 'closed' | 'watching' | 'offer' | 'dormant';

export function InfernoEyes({ pose, tier, fire }: { pose: InfernoEyePose; tier?: number; fire?: string[] }) {
  const id = useId();
  // Remap the existing transparent tier artwork by luminance. Never tint the gaze or lids.
  const channel = (index:number) => fire?.map(c => parseInt(c.slice(index,index+2),16)/255).join(' ');
  const flare = tier === undefined ? undefined : offerFlares[tier - 1];
  return <div className="inferno-eyes" data-pose={pose} data-tier={tier} aria-hidden="true">
    <img className="inferno-lids" src={closedLids} alt="" />
    {pose !== 'dormant' && <>
      <div className="inferno-open">
        <svg className="inferno-gaze" viewBox="0 0 878 330">
          <image href={infernoGaze} width="878" height="330" />
          <g className="inferno-pupils" fill="#27221d">
            <ellipse cx="247" cy="255" rx="13" ry="38" transform="rotate(-9 247 255)" />
            <ellipse cx="647" cy="180" rx="13" ry="43" transform="rotate(-9 647 180)" />
          </g>
        </svg>
      </div>
      {flare && <div className="inferno-fire" style={fire ? {filter:'url(#'+id+')'} : undefined}>
        {fire && <svg width="0" height="0" style={{position:'absolute'}}>
          <filter id={id} colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0"/>
            <feComponentTransfer>
              <feFuncR type="table" tableValues={channel(1)}/>
              <feFuncG type="table" tableValues={channel(3)}/>
              <feFuncB type="table" tableValues={channel(5)}/>
            </feComponentTransfer>
          </filter>
        </svg>}
        <img className="inferno-fire-left" src={flare} alt="" />
        <img className="inferno-fire-right" src={flare} alt="" />
      </div>}
    </>}
  </div>;
}

export function HexerEyes() {
  return <div className="hexer-eyes" aria-hidden="true">
    <svg viewBox="0 0 1640 457">
      <image href={hexerGaze} width="1640" height="457" />
      <g className="hexer-pupils" fill="#030a06">
        <circle cx="395" cy="143" r="44" />
        <circle cx="1255" cy="148" r="44" />
      </g>
    </svg>
  </div>;
}
