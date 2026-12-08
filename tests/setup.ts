import { createServer } from 'vite';

// Keep Vite in the runner process so closing it does not require Windows taskkill.
export default async function setup() {
  const server = await createServer({ define: { 'import.meta.env.VITE_LOCAL_GUEST_PLAY': '"true"' },
    // Trace HTML and other test artifacts must not reload the game mid-run.
    server: { host: '127.0.0.1', port: 5174, strictPort: true, hmr: false, watch: null } });
  await server.listen();
  return async () => { await server.close(); };
}
