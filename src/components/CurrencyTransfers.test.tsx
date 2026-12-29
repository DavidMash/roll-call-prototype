import { afterEach, expect, it, vi } from 'vitest';
import { CurrencyTransferController, flightEndpoints } from './CurrencyTransfers';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('bounds an oversized settlement, preserves its remainder and cancels obsolete arrivals', () => {
  vi.useFakeTimers();
  class Surface {
    getBoundingClientRect() {
      return { left: 20, top: 25, width: 40, height: 50 };
    }
  }
  vi.stubGlobal('HTMLElement', Surface);
  vi.stubGlobal('SVGElement', Surface);
  vi.stubGlobal('document', { querySelector: () => new Surface() });
  vi.stubGlobal('window', { setTimeout, clearTimeout });
  const controller = new CurrencyTransferController(1017, 7);
  const amounts = new Set<number>();
  let peak = 0;
  const release = controller.subscribe(() => {
    const view = controller.getSnapshot();
    amounts.add(view.gold);
    peak = Math.max(peak, view.particles.length);
  });
  controller.presentSettlement(1001, 1);
  expect(vi.getTimerCount()).toBe(96);
  vi.runAllTimers();
  expect(peak).toBeGreaterThan(0);
  expect(peak).toBeLessThanOrEqual(96);
  expect(amounts.size).toBe(97);
  expect(controller.getSnapshot()).toMatchObject({ gold: 1017, temper: 7, active: false, particles: [] });
  controller.presentSettlement(1001, 1);
  vi.advanceTimersByTime(250);
  controller.cancelAndSnap(8, 2);
  vi.runAllTimers();
  expect(controller.getSnapshot()).toMatchObject({ gold: 8, temper: 2, active: false, particles: [] });
  release();
  expect(flightEndpoints({ point: { x: 3, y: 5 } }, { selector: '.temporary-counter' })).toEqual({
    from: { x: 3, y: 5 },
    to: { x: 40, y: 50 },
  });
});
