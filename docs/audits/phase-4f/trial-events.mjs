// Add read-only measurements to the previously published matched fixture.
import {build} from 'esbuild';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const path=resolve('docs/kingdoms/phase-4b2/simulate.ts'),out=resolve('docs/audits/phase-4f/trial-events.csv');
const source=readFileSync(path,'utf8').replace('? 11 : 12','? 11 : 15').replace('state.rulesRevision === 12','state.rulesRevision === 15')
.replace("freeOnOpening';","freeOnOpening,interactions,secondary';")
.replace("  const openingSettled=",`  let interactions=0,secondary=0;
  const observe=(b:typeof state.boss)=>{
   if(!b)return;
   if(b.type==='caller'){interactions=Math.max(interactions,b.callsCompleted??0);secondary=Math.max(secondary,b.callsMissed??0)}
   if(b.type==='warden'){interactions=Math.max(interactions,b.activeDieIds.length);secondary=b.encounterDieIds.length}
   if(b.type==='magician'){interactions=Math.max(interactions,b.completedHands.length);secondary=Math.max(secondary,Number(b.returned))}
   if(b.type==='pendulum')interactions=Math.max(interactions,b.switches);
   if(b.type==='infected')interactions=Math.max(interactions,b.infectedFaces.length);
   if(b.type==='snakeEyes')interactions=Math.max(interactions,b.mutatedFaces.length);
  };observe(state.boss);
  const openingSettled=`)
.replace("resolver().play(best.hand,best.ids,'manual');","resolver().play(best.hand,best.ids,'manual');observe(boss);observe(state.boss);")
.replace("length,openingFree];","length,openingFree,interactions,secondary];");
const bundle=join(mkdtempSync(join(tmpdir(),'rc4f-events-')),'main.cjs');
await build({stdin:{contents:source,loader:'ts',resolveDir:dirname(path)},bundle:true,platform:'node',outfile:bundle});
execFileSync(process.execPath,[bundle,out,'4','all']);
