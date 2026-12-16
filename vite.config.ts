import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { rollCallAccountPlugin } from './server/viteAccountPlugin.ts';

export default defineConfig(({ mode }) => {
  const environment = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  return {
    plugins: [...(mode === 'test' ? [] : [rollCallAccountPlugin(environment)]), react()],
    test: { include: ['src/game/**/*.test.ts', 'src/achievements/**/*.test.ts', 'src/tips/**/*.test.ts',
      'src/dev/**/*.test.ts', 'src/components/**/*.test.tsx', 'src/cloud/**/*.test.ts', 'server/**/*.test.ts'], environment: 'node' },
  };
});
