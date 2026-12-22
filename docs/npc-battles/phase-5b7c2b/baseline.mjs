// Optional regeneration when the ignored 2A sample isn't on this machine.
// Override the two changed engine modules in memory, never switch the checkout.
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {relative} from 'node:path';

const revision='d2a29f0e80da9df869bd9ab1f248a9cb29725de9';
await build({
 entryPoints:['docs/npc-battles/phase-5b7c2a/audit.ts'],
 outfile:'artifacts/phase-5b7c2b/prior.cjs',bundle:true,platform:'node',
 plugins:[{name:'previous-profiles',setup(builder){
   builder.onLoad({filter:/[\\/]game[\\/](combatProfiles|hands)\.ts$/},({path})=>({
     contents:execFileSync('git',['show',revision+':'+relative(process.cwd(),path).replaceAll('\\','/')],{encoding:'utf8'}),
     loader:'ts'
   }));
 }}]
});
