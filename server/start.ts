import { createProductionRuntime, productionRuntimeConfig } from './runtime.ts';

const config = productionRuntimeConfig();
const runtime = createProductionRuntime(config);
await runtime.listen();
console.log(`[Roll Call] listening on ${config.host}:${config.port}; database ${config.databasePath}`);

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  await runtime.close();
};
process.once('SIGTERM', () => { void stop(); });
process.once('SIGINT', () => { void stop(); });
