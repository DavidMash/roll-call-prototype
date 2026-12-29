import { useLayoutEffect } from 'react';
import { useGrid, useViewport } from './Grid';
import './art.css';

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
export function useArtScope(active: boolean) {
  useLayoutEffect(() => {
    if (!active || !available) return;
    // Dialogs and battle portraits may be portalled outside the application root.
    document.body.dataset.campaignArt = 'on';
    return () => {
      delete document.body.dataset.campaignArt;
    };
  }, [active]);
}
function Definitions() {
  const [w, h, dpr] = useViewport();
  const { style, defs } = useGrid(w, h, dpr, 'medium', 'medium', 'fine');
  return (
    <>
      {defs}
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
