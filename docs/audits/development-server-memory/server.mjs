import { createServer } from 'vite';
import { getHeapSpaceStatistics } from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';

const [mode, log] = process.argv.slice(2);
writeFileSync(log + '.pid', String(process.pid));
const prior = [];
const tally = {
  starts: 0,
  requests: 0,
  pending: 0,
  api: 0,
  transforms: 0,
  changes: 0,
  generated: 0,
  gc: 0,
  ms: 0,
};
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) {
    tally.gc++;
    tally.ms += e.duration;
  }
}).observe({ entryTypes: ['gc'] });
const s = await createServer({
  logLevel: 'error',
  cacheDir: 'dist/probe-cache',
  server: {
    host: '127.0.0.1',
    port: 4194,
    strictPort: true,
    ...(!['B', 'C'].includes(mode) ? {} : { hmr: false }),
    ...(mode === 'C' ? { watch: null } : {}),
  },
  plugins: [
    {
      name: 'local-counts',
      configureServer(server) {
        tally.starts++;
        prior.push(new WeakRef(server.environments.client.moduleGraph));
        server.httpServer.on('request', (req) => {
          if (req.url.startsWith('/api/')) tally.api++;
        });
        const dependencies = server.config.configFileDependencies;
        tally.sources = dependencies.filter((f) => f.includes('/src/')).length;
        tally.hands = dependencies.some((f) => f.endsWith('/src/game/hands.ts'));
        server.watcher.on('all', (_, path) => {
          if (path.includes('e4-generated')) tally.generated++;
          tally.changes++;
        });
        server.middlewares.use((req, res, next) => {
          tally.requests++;
          tally.pending++;

          res.once('close', () => tally.pending--);
          next();
        });
      },
      transform() {
        tally.transforms++;
      },
    },
  ],
});
await s.listen();
function stats() {
  const graph = s.environments.client.moduleGraph;
  const nodes = Array.from(graph.idToModuleMap.values()),
    watched = Object.values(s.watcher.getWatched());
  const live = nodes.filter((m) => m.transformResult);
  return {
    ...tally,
    graphsAlive: prior.filter((ref) => ref.deref()).length,
    time: Date.now(),
    mem: process.memoryUsage(),
    spaces: Object.fromEntries(getHeapSpaceStatistics().map((x) => [x.space_name, x.space_used_size])),
    ids: nodes.length,
    urls: graph.urlToModuleMap.size,
    variants: nodes.filter((m) => m.id?.includes('?')).length,
    cached: live.length,
    code: live.reduce((n, m) => n + m.transformResult.code.length, 0),
    maps: live.reduce((n, m) => n + (m.transformResult.map?.mappings?.length || 0), 0),
    dirs: watched.length,
    entries: watched.reduce((n, a) => n + a.length, 0),
    handles: process.getActiveResourcesInfo().filter((x) => x === 'FSEventWrap').length,
    ws: s.ws.clients.size,
    listeners: s.httpServer.eventNames().map((k) => s.httpServer.listenerCount(k)),
    middleware: s.middlewares.stack.length,
    plugins: s.config.plugins.length,
    outstanding: s.environments.client._pendingRequests?.size,
  };
}
process.on('message', async (msg) => {
  if (msg === 'close') {
    await s.close();
    process.disconnect();
    return;
  }
  const pre = stats();
  global.gc();
  await delay(80);
  global.gc();
  await delay(80);
  process.send({ pre, post: stats() });
});
process.send({
  watch: s.config.server.watch !== null,
  hmr: s.config.server.hmr !== false,
  plugins: s.config.plugins.map((p) => p.name).filter((n) => /react|account/.test(n)),
});
