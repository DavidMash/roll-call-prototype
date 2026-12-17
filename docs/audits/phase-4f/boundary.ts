import {newRun,dispatch} from '../../../src/game/engine';
import {MemoryRunRepository} from '../../../src/game/runRepository';
import {readFileSync} from 'node:fs';
async function main(){
 const trace=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const repo=new MemoryRunRepository();
 let r=newRun(trace.seed);await repo.commit('normal',r.session,[r.ledgerChunk]);
 for(const [i,action] of trace.trace.entries()){
   r=dispatch(r.state,action);if(r.error)throw Error(r.error);
   await repo.commit('normal',r.session,[r.ledgerChunk]);
   if(![0,50,99,100].includes(i))continue;
   const snapshot=await repo.exportSnapshot('normal'),wire=JSON.stringify(snapshot);
   const other=new MemoryRunRepository();let restored='',error='';
   try{await other.importSnapshot(JSON.parse(wire),{replaceExisting:false});restored=(await other.load('normal'))!.session.state.phase}catch(e){error=String(e)}
   console.log(JSON.stringify({actions:i+1,phase:r.state.phase,wireBytes:Buffer.byteLength(wire),restored,error}));
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
