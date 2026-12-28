// Local profiling only. Keep optimized React and expose only disposable fixture entry points.
import { build } from 'vite';
await build({
  build: { outDir: 'artifacts/phase-7d3e2/profile', copyPublicDir: false },
  plugins: [
    {
      name: 'local-camp-profile',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/App.tsx'))
          return code.replace('import.meta.env.DEV ? reviewRepository : undefined', 'reviewRepository');
        if (id.replaceAll('\\', '/').endsWith('/src/main.tsx'))
          return code.replaceAll(
            /import\.meta\.env\.DEV && route === '\/camp-(review|lab)'/g,
            "route === '/camp-$1'",
          );
      },
    },
  ],
});
