import type { Fire } from './clearing';

// Stateless phases keep a fixed pool reproducible on seek, resize and remount.
const noise = (i: number) => {
  const v = Math.sin(i * 37.37 + 5) * 43758.545;
  return v - Math.floor(v);
};
const pool = Array.from({ length: 260 }, (_, i) => ({
  phase: noise(i),
  drift: noise(i + 500) - 0.5,
  x: noise(i + 900) - 0.5,
  life: 0.56 + 0.76 * noise(i + 1300),
  size: 0.6 + 0.77 * noise(i + 1700),
  heat: noise(i + 2000),
}));
export function drawFire(ctx: CanvasRenderingContext2D, t: number, f: Fire & { sparkInk?: string; smokeInk?: string }, ceiling = 0) {
  ctx.clearRect(0, 0, 320, 480);
  const n = Math.min(230, f.particles);
  for (let i = 0; i < Math.min(pool.length, n + Math.round(7 * f.sparks) + 6); i++) {
    const p = pool[i],
      smoke = i < n + 6 && i >= n,
      spark = i >= n + 6;
    const u = (p.phase + (t * f.speed) / (p.life * (smoke ? 3 : spark ? 1.9 : 1))) % 1;
    const high = (1 - 1.38 * Math.abs(p.x)) * (0.62 + 0.55 * p.heat);
    let y = u * f.height * (smoke ? 1.14 : spark ? 1.63 : high) + (smoke ? 57 : 0);
    const x =
      p.x * f.width * (1 - u * 0.65) + p.drift * u * (smoke ? 54 : 24) + u * 10 * Math.sin(t * 4 - u * 5);
    // Compress only the high spark tails near the visitor. Keep flame, smoke and glow intact.
    if (spark && f.height >= 116) y -= Math.max(0, y - f.height * .75) * .82 * ceiling;
    const side = spark ? 2 + p.size : smoke ? 6 + 7 * u : f.size * p.size * (1 - 0.57 * u);
    ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * u) * (smoke ? 0.23 * f.smoke : 2.7));
    ctx.fillStyle = smoke
      ? f.smokeInk ?? '#ada4a1'
      : spark
        ? f.sparkInk ?? '#ffd761'
        : f.colors[Math.min(f.colors.length - 1, Math.floor((u * 0.72 + p.heat * 0.28) * f.colors.length))];
    ctx.fillRect(160 + 2 * x - side, 442 - 2 * y - side, side * 2, side * 2);
  }
}

import { fireDefaults } from './clearing';
export function roundFire(level: number): Fire {
  const h = [0, 1, 2, 3].includes(level) ? level : 0;
  if (!h) return fireDefaults;
  return {
    ...fireDefaults,
    particles: [118, 139, 173, 216][h],
    height: [87, 98, 116, 136][h],
    width: [62, 65, 71, 78][h],
    speed: [1, 1.04, 1.1, 1.19][h],
    sparks: [1, 1.45, 2, 3][h],
    smoke: 1 + 0.09 * h,
    radius: 255 + h * 24,
    glow: 1 + h * 0.13,
    flicker: 0.09 + h * 0.012,
    colors: h === 3 ? ['#b91232', '#f62917', '#ff6118', '#ffb122', '#ffe467'] : fireDefaults.colors,
  };
}
