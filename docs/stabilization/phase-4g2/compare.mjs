// Run from the repository root. Reuse the Phase 4F agents, builds, seeds and action limit.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const output = resolve('artifacts/phase-4g2/simulations');
mkdirSync(output, { recursive: true });

function adapt(source, original, replacement) {
  if (!source.includes(original)) throw Error('Reference harness changed: ' + original);
  return source.replace(original, replacement);
}

function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

function summarize(csv, study) {
  const [header, ...lines] = readFileSync(csv, 'utf8').trim().split(/\r?\n/);
  const keys = header.split(',');
  const records = lines.map(line => Object.fromEntries(line.split(',').map((value, i) => [keys[i], value])));
  const clears = records.filter(row => row.outcome === 'roundSummary');
  const results = {
    attempts: records.length,
    clears: clears.length,
    busts: records.filter(row => row.outcome === 'shop').length,
    capped: records.filter(row => row.outcome === 'action-cap').length,
  };
  if (study === 'harvest') {
    const hands = records.map(row => Number(row.manual));
    return { ...results, medianHands: median(hands), longest: Math.max(...hands),
      longestClear: Math.max(...clears.map(row => Number(row.manual))) };
  }
  const paid = clears.map(row => Number(row.bonus));
  return { ...results, averageBonusOnClear: paid.reduce((a, b) => a + b, 0) / paid.length,
    medianBonusOnClear: median(paid), zeroOnClear: paid.filter(value => value === 0).length,
    maximumOnClear: paid.filter(value => value === 25).length };
}

for (const revision of [15, 16]) {
  for (const study of ['harvest', 'mint']) {
    const harvest = study === 'harvest';
    const harness = resolve('docs/kingdoms', harvest ? 'phase-4b2' : 'phase-4b3', 'simulate.ts');
    let source = readFileSync(harness, 'utf8');
    if (harvest) {
      source = adapt(source, '? 11 : 12', '? 11 : ' + revision);
      source = adapt(source, 'state.rulesRevision === 12', 'state.rulesRevision === ' + revision);
    } else {
      source = adapt(source, 'id ? 13 : 12', 'id ? ' + revision + ' : 12');
      source = adapt(source, "[['vault', 'tightrope', 'vault']]", "[['mint', 'juggler', 'mint']]");
    }

    const bundle = await build({ stdin: { contents: source, loader: 'ts', resolveDir: dirname(harness) },
      bundle: true, platform: 'node', format: 'cjs', write: false });
    const csv = join(output, study + revision + '.csv');
    execFileSync(process.execPath, ['--input-type=commonjs', '-', csv, '4'],
      { input: bundle.outputFiles[0].contents, stdio: ['pipe', 'inherit', 'inherit'] });
    console.log(study, revision, summarize(csv, study));
  }
}
