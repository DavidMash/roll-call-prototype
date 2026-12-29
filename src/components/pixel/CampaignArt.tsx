import { useLayoutEffect } from 'react';
import { useGrid, useViewport } from './Grid';
import './art.css';
import './hybrid.css';
import { finish } from './ink';

// Older checkpoints can opt in for visual review without changing their revision.
const review =
  import.meta.env.DEV &&
  typeof location !== 'undefined' &&
  location.pathname.replace(/\/$/, '') === '/camp-review'
    ? new URLSearchParams(location.search)
    : null;
const available =
  import.meta.env.DEV &&
  typeof SVGFEDisplacementMapElement !== 'undefined' &&
  typeof SVGFETileElement !== 'undefined' &&
  typeof SVGFEImageElement !== 'undefined' &&
  CSS.supports('filter', 'url(#sample)') &&
  !review?.has('pixelArt') &&
  review?.get('art') !== 'original';
export const campaignArt = (revision = 0) =>
  available && (revision >= 34 || review?.get('art') === 'integrated');
const hybrid = available && review?.get('renderer') !== 'baseline';
export function useArtScope(active: boolean) {
  useLayoutEffect(() => {
    if (!active || !available) return;
    // Dialogs and battle portraits may be portalled outside the application root.
    document.body.dataset.campaignArt = hybrid ? 'hybrid' : 'on';
    return () => {
      delete document.body.dataset.campaignArt;
    };
  }, [active]);
  return active && hybrid;
}
function Definitions() {
  const [w, h, dpr] = useViewport();
  const { style, defs } = useGrid(
    w,
    h,
    dpr,
    'medium',
    'medium',
    'fine',
    hybrid ? { integer: true, finish } : undefined,
  );
  return (
    <>
      {defs}
      {hybrid && (
        <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}>
          <defs>
            {/* Only the Dealer has this two-material palette. Select ink by red coverage,
          then restore the exact gold or black before compositing the separate halo. */}
            <filter id="native-edge" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncA type="discrete" tableValues="0 1" />
              </feComponentTransfer>
            </filter>
            <filter id="dealer-ink" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="discrete" tableValues="0 1" />
              </feComponentTransfer>
              <feColorMatrix values="1 0 0 0 0 .858824 0 0 0 0 .278431 0 0 0 0 0 0 0 1 0" />
            </filter>
          </defs>
        </svg>
      )}
      <style>
        {'body[data-campaign-art]{' +
          Object.entries(style)
            .map(([key, value]) => key + ':' + value)
            .join(';') +
          '}'}
      </style>
    </>
  );
}
export function CampaignArt() {
  return available ? <Definitions /> : null;
}
