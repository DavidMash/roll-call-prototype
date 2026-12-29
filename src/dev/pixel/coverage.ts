// Isolated, small static paths only. The cache owns strings, never bitmaps.
// Four samples per axis in the object's own coordinates, then emit opaque runs.
const cache = new Map<string, string>();
export function coverage(d: string, stroke: number, pitch: number, bounds: DOMRect) {
  const key = JSON.stringify([d, stroke, pitch]);
  if (cache.has(key)) return cache.get(key)!;
  const x = Math.floor((bounds.x - stroke) / pitch) - 1,
    y = Math.floor((bounds.y - stroke) / pitch) - 1;
  const w = Math.ceil((bounds.x + bounds.width + stroke) / pitch) - x + 1,
    h = Math.ceil((bounds.y + bounds.height + stroke) / pitch) - y + 1;
  if (!(w > 0 && h > 0) || w * h > 30000) return '';
  const surface = document.createElement('canvas');
  surface.width = w * 4;
  surface.height = h * 4;
  const ctx = surface.getContext('2d');
  if (!ctx) return '';
  ctx.setTransform(4 / pitch, 0, 0, 4 / pitch, -4 * x, -4 * y);
  const shape = new Path2D(d);
  if (stroke) {
    ctx.lineWidth = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(shape);
  } else ctx.fill(shape, 'evenodd');
  const rgba = ctx.getImageData(0, 0, w * 4, h * 4).data;
  surface.width = surface.height = 0;
  const cutoff = stroke ? Math.min(0.42, (0.34 * stroke) / pitch) : 0.5;
  let path = '';
  for (let j = 0; j < h; j++) {
    let first = -1;
    for (let i = 0; i <= w; i++) {
      let sum = 0;
      if (i < w)
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 4; c++) sum += rgba[((j * 4 + r) * w * 4 + i * 4 + c) * 4 + 3];
      if (sum >= cutoff * 4080) {
        if (first < 0) first = i;
      } else if (first >= 0) {
        const left = (x + first) * pitch;
        path += 'M' + left + ' ' + (y + j) * pitch + 'H' + (x + i) * pitch + 'v' + pitch + 'H' + left + 'Z';
        first = -1;
      }
    }
  }
  if (cache.size >= 96) cache.delete(cache.keys().next().value!);
  cache.set(key, path);
  return path;
}
export function cacheStats() {
  return { entries: cache.size, chars: [...cache].reduce((sum, [k, v]) => sum + k.length + v.length, 0) };
}
