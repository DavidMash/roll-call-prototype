import { CampaignArt, useArtScope } from '../../components/pixel/CampaignArt';
import { Hybrid } from '../../components/pixel/ink';
import { atlas, damaged } from '../../components/pixel/sprites';
import { LandingMark } from '../../components/LandingScreen';
import { Eyes, Gear, Logs } from '../camp/Artwork';

// Flat proof of the actual material layers. No animated light or scene fades.
export function Proof() {
  const active = useArtScope(true);
  return (
    <Hybrid.Provider value={active}>
      <CampaignArt />
      <main id="proof" style={{ width: 390, height: 844, color: 'white', position: 'absolute', inset: 0 }}>
        <style>{`html,body,#root {background:transparent!important}
 #proof h1{margin:0;padding-top:16px;font:900 54px/1 monospace;text-align:center}
 #proof .landing-title-main{display:block}
 #proof .landing-inferno{font-size:44px;display:flex;justify-content:center;color:#ff7028}
 #proof .landing-inferno>span{color:#ff7028;filter:none}
 #proof .landing-title-word{display:inline-block;filter:var(--px-title);color:#fff}
 #proof .landing-inferno>span::before,#proof .landing-inferno>span::after{display:none}
 #proof *{animation:none!important;opacity:1!important}`}</style>
        <svg width="390" height="660" style={{ display: 'block' }}>
          <g data-rise="" transform="translate(195 58) scale(2)">
            <Eyes index={1} alt />
          </g>
          <g transform="translate(142 280) scale(1.25)">
            <Gear />
          </g>
          <g transform="translate(315 254)">
            <Logs />
          </g>
          {[
            'pine',
            'pines',
            'houses',
            'barn',
            'mill',
            'watch',
            'clock',
            'wall',
            'gate',
            'prison',
            'barracks',
            'castle',
          ].map((k, i) => (
            <g
              key={k}
              data-stamp=""
              shapeRendering="crispEdges"
              transform={
                'translate(' + (51 + (i % 4) * 96) + ' ' + (328 + Math.floor(i / 4) * 125) + ') scale(1.55)'
              }
            >
              <path d={atlas[k]} fill="#89caca" />
              <path
                d={damaged[k] ?? atlas.pennant}
                transform="translate(0 43)"
                fill={damaged[k] ? '#c29176' : '#ffe99a'}
              />
            </g>
          ))}
        </svg>
        <h1>
          <LandingMark />
        </h1>
      </main>
    </Hybrid.Provider>
  );
}
