import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const directory = await mkdtemp(join(tmpdir(), 'roll-call-production-smoke-'));
const port = 4199;
const child = spawn(process.execPath, ['dist-server/start.js'], {
  env: {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: String(port),
    ROLL_CALL_BASE_URL: `http://127.0.0.1:${port}`,
    ROLL_CALL_ALLOW_INSECURE_HTTP: 'true',
    ROLL_CALL_BETTER_AUTH_SECRET: 'local-compiled-smoke-secret-at-least-32-characters',
    ROLL_CALL_GOOGLE_CLIENT_ID: 'local-smoke.apps.googleusercontent.com',
    ROLL_CALL_GOOGLE_CLIENT_SECRET: 'local-smoke-secret',
    ROLL_CALL_DATABASE_PATH: join(directory, 'roll-call.sqlite'),
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let stderr = '';
child.stderr.setEncoding('utf8');
child.stderr.on('data', chunk => { stderr += chunk; });

try {
  let health;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/healthz`);
      if (response.ok) { health = await response.json(); break; }
    } catch { /* The process is still starting. */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!health) throw new Error(`Compiled runtime did not become healthy. ${stderr}`);
  const sessionResponse = await fetch(`http://127.0.0.1:${port}/api/account/session`);
  const pageResponse = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: 'text/html' } });
  const session = await sessionResponse.json();
  const page = await pageResponse.text();
  if (!sessionResponse.ok || !session.configured || !pageResponse.ok || !page.includes('<div id="root">'))
    throw new Error('The compiled runtime did not serve the expected account API and game shell.');
  console.log(JSON.stringify({ health: health.status, accountsConfigured: session.configured,
    gameStatus: pageResponse.status }));
} finally {
  if (child.exitCode === null) child.kill('SIGTERM');
  await new Promise(resolve => child.once('exit', resolve));
  await rm(directory, { recursive: true, force: true });
}
