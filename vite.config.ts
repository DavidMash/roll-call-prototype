import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { rollCallAccountPlugin } from './server/viteAccountPlugin.ts';

// Vite skips null overrides when merging nested config. Install the exclusions
// after that merge so an explicit createServer({ server: { watch: null } })
// still selects the no-op watcher used by browser verification.
const localOutputs: Plugin = {
  name: 'roll-call-local-outputs',
  apply: 'serve',
  config(config) {
    if (config.server?.watch === null) return;
    const ignored = ['artifacts', '.wrangler', '.roll-call', 'test-results', 'playwright-report',
      'coverage', 'dist', 'dist-worker', 'dist-server'].map(dir => `**/${dir}/**`);
    return { server: { watch: { ignored } } };
  },
};

export default defineConfig(({ mode }) => {
  const environment = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  const sha = environment.WORKERS_CI_COMMIT_SHA || environment.CF_PAGES_COMMIT_SHA || environment.ROLL_CALL_BUILD_SHA;
  const build = sha && /^[a-f0-9]{40}$/i.test(sha) ? sha.slice(0,12) : '7g1';
  return {
    define: { 'import.meta.env.VITE_RELEASE_ID': JSON.stringify(build) },
    plugins: [localOutputs, ...(mode === 'test' ? [] : [rollCallAccountPlugin(environment)]), react()],
    test: { include: ['src/game/**/*.test.ts', 'src/achievements/**/*.test.ts', 'src/tips/**/*.test.ts',
      'src/dev/**/*.test.ts', 'src/components/**/*.test.tsx', 'src/cloud/**/*.test.ts', 'server/**/*.test.ts'], environment: 'node' },
  };
});
