import { useRef, useState } from 'react';
// A local screenshot is the only reliable readback of composited HTML/SVG.
// Never request display capture, retain a file or upload pixels.
export function Loupe() {
  const dialog = useRef<HTMLDialogElement>(null),
    out = useRef<HTMLCanvasElement>(null);
  const [scale, zoom] = useState(4),
    [lines, grid] = useState(true),
    [value, sample] = useState('Select a local PNG');
  const ratio = scale / devicePixelRatio;
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Inspect lossless PNG</button>
      <dialog
        className="px-loupe"
        ref={dialog}
        onClose={(e) => {
          if (out.current) out.current.width = out.current.height = 0;
          const file = e.currentTarget.querySelector('input');
          if (file) file.value = '';
          sample('Select a local PNG');
        }}
      >
        <button onClick={() => dialog.current?.close()}>Close</button>
        <input
          type="file"
          accept="image/png"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const img = await createImageBitmap(file);
            if (!dialog.current?.open || !out.current) {
              img.close();
              return;
            }
            const c = out.current;
            c.width = img.width;
            c.height = img.height;
            c.getContext('2d')!.drawImage(img, 0, 0);
            img.close();
            zoom(4);
            sample(file.name);
          }}
        />
        {[1, 4, 8].map((n) => (
          <button key={n} onClick={() => zoom(n)}>
            {n}×
          </button>
        ))}
        <button onClick={() => grid(!lines)}>Grid</button> <output>{value}</output>
        <section>
          <div style={{ width: 'max-content', position: 'relative' }}>
            <canvas
              ref={out}
              width={0}
              height={0}
              style={{
                width: (out.current?.width ?? 300) * ratio,
                imageRendering: 'pixelated',
                display: 'block',
              }}
              onPointerMove={(e) => {
                const c = e.currentTarget,
                  r = c.getBoundingClientRect(),
                  x = Math.floor(((e.clientX - r.left) * c.width) / r.width),
                  y = Math.floor(((e.clientY - r.top) * c.height) / r.height);
                const [a, b, d, alpha] = c.getContext('2d')!.getImageData(x, y, 1, 1).data;
                sample(
                  x +
                    ', ' +
                    y +
                    '  #' +
                    [a, b, d].map((n) => n.toString(16).padStart(2, '0')).join('') +
                    '  alpha ' +
                    alpha,
                );
              }}
            />
            {lines && scale > 1 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  background:
                    'linear-gradient(90deg,#87bcde55 1px,transparent 1px),linear-gradient(#87bcde55 1px,transparent 1px)',
                  backgroundSize: ratio + 'px ' + ratio + 'px',
                }}
              />
            )}
          </div>
        </section>
      </dialog>
    </>
  );
}
