import { useId, useLayoutEffect, type RefObject } from 'react';
import { coverage, cacheStats } from './coverage';
import { atlas, sprite } from '../../components/pixel/sprites';

import { words, finish as harden } from '../../components/pixel/ink';
export function finish(method: string, layer: string) {
  return method === 'A' ? null : harden(layer, method !== 'B');
}
export function useSprites(
  ref: RefObject<HTMLDivElement | null>,
  method: string,
  scene: string,
  leg: number,
  step: number,
) {
  const uid = useId().replace(/[^a-z0-9]/gi, '');
  useLayoutEffect(() => {
    if (method === 'A' || method === 'B') return;
    const root = ref.current!;
    const undo: (() => void)[] = [];
    function paint(node: SVGPathElement, d: string, color?: string) {
      if (!d || !CSS.supports('d', 'path("M0 0H1")')) return;
      const old = node.style.cssText;
      if (node.matches('[data-object] path') && node.getAttribute('fill') !== 'none') {
        const backing = node.cloneNode(false) as SVGPathElement;
        backing.style.stroke = 'none';
        node.before(backing);
        undo.push(() => backing.remove());
      }
      const ink = color ?? getComputedStyle(node).stroke;
      node.style.setProperty('d', 'path("' + d + '")', 'important');
      node.style.fill = ink;
      node.style.setProperty('stroke', 'none', 'important');
      node.style.shapeRendering = 'crispEdges';
      const owner = node.matches('.px-reference path')
        ? node.getAttribute('fill') === '#16d5ff'
          ? 'cyan'
          : 'gold'
        : 'edge';
      node.style.filter = 'url(#' + uid + owner + ')';
      undo.push(() => {
        node.style.cssText = old;
      });
    }
    root.querySelectorAll<SVGPathElement>('[data-feature] .terrain').forEach((n) => {
      const item = n.parentElement!.dataset;
      if (method === 'C') {
        const mat = getComputedStyle(n);
        const prefix = 'path("';
        const d = mat.d.slice(prefix.length, -2);
        const u = n.getScreenCTM()?.a || 1;
        if (mat.d.startsWith(prefix) && !n.hasAttribute('stroke-dasharray'))
          paint(n, coverage(d, parseFloat(mat.strokeWidth), Math.round((step / u) * 8) / 8, n.getBBox()));
      } else paint(n, sprite(item.feature!, Number(item.scar)));
    });
    root.querySelectorAll<SVGPathElement>('.px-reference path').forEach((n) => {
      const mat = getComputedStyle(n),
        line = mat.stroke !== 'none';
      paint(
        n,
        // The plate may be expanded by the stage. Step is measured in CSS pixels.
        coverage(
          n.getAttribute('d')!,
          line ? parseFloat(mat.strokeWidth) : 0,
          step / (n.getScreenCTM()?.a || 1),
          n.getBBox(),
        ),
        line ? mat.stroke : mat.fill,
      );
    });
    root.dataset.cache = JSON.stringify(cacheStats());
    root.dataset.atlas = String(Object.values(atlas).reduce((n, s) => n + s.length, 0));
    if (method === 'C') return () => undo.forEach((fn) => fn());
    const replace = (selector: string, key: string, color?: string) =>
      root.querySelectorAll<SVGPathElement>(selector).forEach((n) => paint(n, atlas[key], color));
    replace('[data-location="6"]>path', 'castle');
    replace('[data-site]>g:first-of-type path[fill="#867972"]', 'ash', '#867972');
    replace('[data-site] path[stroke-width="6"]', 'logs');
    replace('.pennant', 'pennant', '#ffe99a');
    if (method === 'D') {
      replace('[data-object=book] path:first-child', 'book');
      replace('[data-object=hammer] path:nth-child(3)', 'hammer');
      replace('.px-watcher path[stroke-width="3"]', 'brow');
    }
    root
      .querySelectorAll<HTMLElement>(
        method === 'D' ? '.landing-title-word,.landing-inferno>span' : '.landing-inferno>span',
      )
      .forEach((el) => {
        const key = el.textContent!.trim().toUpperCase();
        if (!words[key]) return;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 ' + (key.length * 9 - 2) + ' 10');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', words[key]);
        path.setAttribute('fill', 'currentColor');
        if (key.length > 1) path.setAttribute('filter', 'url(#' + uid + 'ivory)');
        svg.append(path);
        el.append(svg);
        undo.push(() => svg.remove());
      });
    return () => undo.forEach((fn) => fn());
  }, [ref, method, scene, leg, step, uid]);
  if (method === 'A' || method === 'B') return null;
  // Reassert ownership after the browser transforms local path coordinates.
  // Single-ink references get an exact flood, multicolor art keeps its paint.
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {Object.entries({ edge: '', gold: '#ffdb47', cyan: '#16d5ff', ivory: '#f8f9fa' }).map(
          ([id, color]) => (
            <filter id={uid + id} key={id} colorInterpolationFilters="sRGB">
              <feComponentTransfer result="solid">
                <feFuncA type="discrete" tableValues="0 1" />
              </feComponentTransfer>
              {color && (
                <>
                  <feFlood floodColor={color} />
                  <feComposite in2="solid" operator="in" />
                </>
              )}
            </filter>
          ),
        )}
      </defs>
    </svg>
  );
}
export function Reference() {
  return (
    <svg className="px-reference" viewBox="0 0 320 160" width="320" height="160">
      <g fill="#ffdb47">
        <path d="M10.4 12H68V72H10.4Z M25 28V53H51V28Z" fillRule="evenodd" />
        <path d="M78.7 42a30.3 30.3 0 1 0 60.6 0a30.3 30.3 0 1 0 -60.6 0" />
        <path d="M155 69L189 11L222 69ZM238 49Q269 8 308 34Q280 69 238 49" />
      </g>
      <path stroke="#ffdb47" strokeWidth="1.3" d="M11 125L104 91M16 145Q74 109 115 121" fill="none" />
      <path fill="#ffdb47" d="M132 90H198.4V139H132Z" />
      <path fill="#16d5ff" d="M198.4 90H223V139H198.4Z" />
      <path fill="#16d5ff" d="M238 112a26 26 0 1 0 52 0a26 26 0 1 0 -52 0" />
      <path fill="#ffdb47" d="M250 103L310 91L286 142Z" />
    </svg>
  );
}
