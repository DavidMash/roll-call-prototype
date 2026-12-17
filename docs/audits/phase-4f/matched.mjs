// Run from the repository root. Only the bundled diagnostic entry points are adapted.
import {build} from 'esbuild';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const out=resolve('docs/audits/phase-4f');
const temp=mkdtempSync(join(tmpdir(),'rc4f-trials-'));
for (const [study,phase] of [['trials','phase-4b2'],['treasuries','phase-4b3']]) {
  const path=resolve('docs/kingdoms',phase,'simulate.ts');
  let source=readFileSync(path,'utf8');
  function change(before,after) {
    if(!source.includes(before)) throw Error('Reference harness changed: '+before);
    source=source.replace(before,after);
  }
  if(study==='trials'){
    change("? 11 : 12","? 11 : 15"); change("state.rulesRevision === 12","state.rulesRevision === 15");
  } else change("id ? 13 : 12","id ? 15 : 12");
  const bundle=join(temp,study+'.cjs');
  await build({stdin:{contents:source,loader:'ts',resolveDir:dirname(path)},bundle:true,platform:'node',outfile:bundle});
  execFileSync(process.execPath,[bundle,join(out,study+'.csv'),'4','all'],{stdio:'inherit'});
}
