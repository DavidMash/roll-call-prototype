// Clock counts movement only. Attention time is discarded once the decision opens.
export function frame(ms: number, stop: number, hold: number, pending: boolean, reduced: boolean) {
  const limit = 1200 * stop;
  const waiting = pending && ms >= limit;
  const pulse = waiting && !reduced ? Math.sin(2 * Math.PI * Math.min(1, (ms - limit) / hold)) ** 2 : 0;
  return {
    t: waiting ? stop : ms >= 1200 ? 1 : reduced ? (pending ? 0 : stop) : ms / 1200,
    pulse,
    waiting,
    decision: waiting && ms >= limit + hold,
  };
}
