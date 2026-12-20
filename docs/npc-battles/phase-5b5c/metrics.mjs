export function measure() {
  let times = [],
    tasks = [],
    last = 0,
    renders = {},
    gl = 0;
  const get = HTMLCanvasElement.prototype.getContext;
  const seen = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const ctx = get.apply(this, args);
    if (ctx && String(args[0]).includes('webgl') && !seen.has(ctx)) {
      seen.add(ctx);
      gl++;
    }
    return ctx;
  };
  new PerformanceObserver((l) => tasks.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({
    type: 'longtask',
  });
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true,
    renderers: new Map(),
    inject: () => 1,
    onCommitFiberUnmount() {},
    onCommitFiberRoot(_, root) {
      function visit(f) {
        if (!f) return;
        const n = f.type?.name;
        if (f.flags & 1 && ['BattlePreview', 'HandScorecard', 'DiceRow', 'GameplayHeader'].includes(n))
          renders[n] = (renders[n] || 0) + 1;
        if (f.subtreeFlags & 1) visit(f.child);
        visit(f.sibling);
      }
      visit(root.current);
    },
  };
  function frame(t) {
    if (last && t > last) times.push(t - last);
    last = t;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.sample = () => {
    times.sort((a, b) => a - b);
    const data = {
      frames: times.length,
      p50: times[Math.floor(times.length * 0.5)],
      p95: times[Math.floor(times.length * 0.95)],
      longTasks: tasks.length,
      maxTask: Math.max(...tasks, 0),
      gl,
      renders,
      canvases: document.querySelectorAll('canvas').length,
      flights: document.querySelectorAll('.ap-flight,.score-flight,.currency-particle').length,
    };
    times = [];
    tasks = [];
    renders = {};
    return data;
  };
}
