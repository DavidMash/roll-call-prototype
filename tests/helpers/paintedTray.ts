import { expect, type Page } from '@playwright/test';

// Resize resets a Rive drawing buffer even if its bindings remain ready.
// Check ink on each physical target, not transparent attachment overscan.
export async function expectPaintedTray(p: Page) {
  await expect
    .poll(() =>
      p.locator('.die:visible').evaluateAll(
        (dice) =>
          dice.length > 0 &&
          dice.every((d) => {
            const c = d.querySelector('canvas');
            if (
              !c?.width ||
              !c.height ||
              !c.closest('[data-rive-initialized=true][data-rive-surface-ready=true]') ||
              +getComputedStyle(c).opacity === 0
            )
              return false;
            const bounds = c.getBoundingClientRect(),
              r = d.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return false;
            const w = c.width / bounds.width,
              h = c.height / bounds.height;
            const pixels = c
              .getContext('2d')!
              .getImageData(
                (r.x - bounds.x) * w,
                (r.y - bounds.y) * h,
                Math.ceil(r.width * w),
                Math.ceil(r.height * h),
              ).data;
            let ink = 0;
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 160) ink++;
            return ink > pixels.length * 0.02;
          }),
      ),
    )
    .toBe(true);
}
