// Run from the repository root. Only the bundled diagnostic entry points are adapted.
import {build} from 'esbuild';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const out=resolve('docs/audits/phase-4f');
const temp=mkdtempSync(join(tmpdir(),'rc4f-trials-'));

const path=resolve('docs/kingdoms/phase-4b2/simulate.ts');
const source=readFileSync(path,'utf8').replace('? 11 : 12','? 11 : 15').replace('state.rulesRevision === 12','state.rulesRevision === 15').replace('.finalGoal;', '.finalGoal * 5n / 6n;');
const bundle=join(temp,'harvest.cjs');
await build({stdin:{contents:source,loader:'ts',resolveDir:dirname(path)},bundle:true,platform:'node',outfile:bundle});
execFileSync(process.execPath,[bundle,join(out,'harvest125.csv'),'4']);
