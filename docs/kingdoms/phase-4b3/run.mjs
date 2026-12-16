// Only the temporary simulation bundles change candidate Goals.
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const out = 'docs/kingdoms/phase-4b3';
const temp = mkdtempSync(join(tmpdir(), 'roll-call-treasuries-'));
for (const [mode, bank, vault, file] of [
  ['all', 1, .75, 'trial-0.75'], ['vault', 1, .5, 'trial-0.5'],
  ['vault', 1, 1, 'trial-1'], ['bank', .75, .75, 'bank-0.75'], ['scenario', .75, .75, 'scenario-mine'],
]) {
  const bundle = join(temp, file + '.cjs');
  await build({entryPoints: [out + '/simulate.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: bundle,
    plugins: [{name: 'candidate-goals', setup(builder) {
      builder.onLoad({filter: /[\\/]game[\\/]treasuries\.ts$/}, ({path}) => {
        let source = readFileSync(path, 'utf8');
        for (const [name, value] of [['BANK_GOAL', bank], ['VAULT_GOAL', vault]]) {
          const pattern = new RegExp('export const ' + name + ' = [\\d.]+;');
          if (!pattern.test(source)) throw Error('Cannot locate ' + name);
          source = source.replace(pattern, 'export const ' + name + ' = ' + value + ';');
        }
        return {contents:source, loader:'ts'};
      });
    }}]});
  execFileSync(process.execPath, [bundle, out + '/' + file + '.csv', '4', mode], {stdio:'inherit'});
}
