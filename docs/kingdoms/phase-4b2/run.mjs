// Run from the project root. Only the temporary benchmark bundle uses the candidate Goal.
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const out = 'docs/kingdoms/phase-4b2';
const temp = mkdtempSync(join(tmpdir(), 'roll-call-trials-'));
for (const multiplier of [1.5, 2, 3]) {
  const bundle = join(temp, `trials-${multiplier}.cjs`);
  await build({entryPoints:[out + '/simulate.ts'],bundle:true,platform:'node',format:'cjs',outfile:bundle,
    plugins:[{name:'candidate-harvest-goal',setup(builder) {
      builder.onLoad({filter:/[\\/]game[\\/]kingdoms\.ts$/}, ({path}) => {
        const source = readFileSync(path,'utf8');
        const pattern = /export const HARVEST_GOAL_MULTIPLIER = [\d.]+;/;
        if (!pattern.test(source)) throw Error('Cannot locate Harvest Goal');
        return {contents:source.replace(pattern,`export const HARVEST_GOAL_MULTIPLIER = ${multiplier};`),loader:'ts'};
      });
    }}]});
  execFileSync(process.execPath,[bundle,`${out}/trial-${multiplier}.csv`,'4',multiplier===1.5?'all':'harvest'],{stdio:'inherit'});
  if(multiplier===1.5) writeFileSync(out+'/distribution.csv',execFileSync(process.execPath,[bundle,'distribution']));
}
