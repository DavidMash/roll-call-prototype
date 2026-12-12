// Run from the repository root with a clean checkout of the source revision as the argument.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const revision = '73cb5f6558cd14f65c9a2a596440866811d0bca2';
const historical = path.resolve(process.argv[2] ?? '.');
const git = (...args) => execFileSync('git', ['-C', historical, ...args], { encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), revision);
assert.equal(git('status', '--porcelain', '--', 'src/game'), '');
const source = 'tests/fixtures/time-travel/625a632d.json';
const journal = JSON.parse(readFileSync(source, 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const temporary = mkdtempSync(path.join(tmpdir(), 'roll-call-checkpoint-'));
try {
  const bundle = path.join(temporary, 'engine.cjs');
  await build({
    stdin: { resolveDir: historical, contents: `export { newRun, dispatch } from './src/game/engine';
      export { MemoryRunRepository } from './src/game/runRepository';` },
    bundle: true, platform: 'node', format: 'cjs', outfile: bundle,
    nodePaths: [path.resolve('node_modules')],
  });
  const { newRun, dispatch, MemoryRunRepository } = createRequire(import.meta.url)(bundle);
  let result = newRun(journal.seed);
  // The local save identity is the only nondeterministic field in this reproduction.
  result.session.ledger.runId = 'fixture:625a632d';
  const chunks = [{ ...result.ledgerChunk, runId: result.session.ledger.runId }];
  for (const action of journal.actions) {
    result = dispatch(result.state, action);
    assert.equal(result.error, undefined);
    chunks.push(result.ledgerChunk);
  }
  assert.equal(result.state.nextActionId, 667);
  assert.equal(result.state.specialOffer.offers.find(offer => offer.id === 106)?.type, 'timeTravel');
  const repository = new MemoryRunRepository();
  await repository.commit('normal', result.session, chunks);
  const snapshot = await repository.exportSnapshot('normal');
  const provenance = { source, revision, action: 667, offer: 106,
    journalSha256: sha256(JSON.stringify(journal)), snapshotSha256: sha256(JSON.stringify(snapshot)) };
  writeFileSync('tests/fixtures/time-travel/625a632d-667.json.gz',
    gzipSync(JSON.stringify({ provenance, snapshot }), { level: 9 }));
  console.log(provenance);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
