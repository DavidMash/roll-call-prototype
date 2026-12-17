// Alternate thresholds in the Phase 4D synthetic model only. No application edits.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
const source=resolve('docs/inferno/phase-4d/study.ts'), folder=mkdtempSync(join(tmpdir(),'rc4f-sensitivity-')),rows=[];
for(const threshold of [12,15,18]){
 const contents=readFileSync(source,'utf8').replace(/(base>=|base<|1\.65>=|perceived<)15/g,(_match,op)=>op+threshold).replace('flameInterest(perceived)','flameInterest(Math.max(15,perceived))').replace('const seeds = 3000','const seeds = 500');
 const out=join(folder,'study.cjs');
 await build({stdin:{contents,loader:'ts',resolveDir:dirname(source)},bundle:true,platform:'node',outfile:out});
 for(const line of execFileSync(process.execPath,[out],{encoding:'utf8'}).trim().split(/\r?\n/))rows.push({threshold,...JSON.parse(line)});
}
writeFileSync(resolve('docs/audits/phase-4f/inferno.json'),JSON.stringify(rows,null,2));
