import {newRun,dispatch} from '../../../src/game/engine';
import {savePersistedRun,loadPersistedRun} from '../../../src/game/persistence';
import {liveQuestRegistry, selectChapterCharacter} from '../../../src/game/quests';
import {ITEMS,ITEM_TYPES,itemSellValue,itemDescription,itemUseWindow} from '../../../src/game/items';
import {merchantRegularPrices,merchantSpecialPrices} from '../../../src/game/merchant';
import {stringifyExactJson} from '../../../src/game/scoreMath';
import {readFileSync} from 'node:fs';
const trace=JSON.parse(readFileSync(process.argv[2],'utf8'));
const results=[];let last='';
for(let run=0;run<5;run++){
 let s=newRun(trace.seed).state; const start=performance.now();
 for(const a of trace.trace){const r=dispatch(s,a);if(r.error)throw Error(r.error);s=r.state;}
 const ms=performance.now()-start;
 const storage={getItem:()=>last,setItem:(_k:string,v:string)=>{last=v}};
 let error='';try{savePersistedRun(storage,s)}catch(e){error=String(e)}
 const raw=stringifyExactJson({version:42,state:{...s,history:[],historyV2:[...s.historyV2],actionJournal:[...s.actionJournal]}});
 const restored=loadPersistedRun({getItem:()=>raw,setItem:()=>{}},null);
 results.push({ms,saveError:error,restorePhase:restored?.phase??null,round:s.round,quest:s.phase,records:s.historyV2.length,actions:s.actionJournal.length});
}
const s=newRun('characters').state,registry=liveQuestRegistry(15);
const pool={...registry,collector:{...registry.collector!,eligible:()=>true},hexer:{...registry.hexer!,eligible:()=>true}};
const bands:Record<string,Record<string,number>>={},first:Record<string,number[]>={},gaps:Record<string,number[]>={};let consecutiveNone=0,repeated=0,consecutiveCharacter=0;
for(let i=0;i<2000;i++){s.seed='4f-frequency-'+i;s.quests=undefined;s.presentedChapters=[];const seen:Record<string,number>={};let prev='';
 for(let c=1;c<=30;c++){const id=selectChapterCharacter(s,c,pool)??'none',band=c===1?'1':c<5?'2-4':c<10?'5-9':c<15?'10-14':c<=20?'15-20':'21-30';
 const b=bands[band]??={};b[id]=(b[id]??0)+1;
 if(id!=='none'){if(seen[id])(gaps[id]??=[]).push(c-seen[id]);else (first[id]??=[]).push(c);seen[id]=c;}
 if(c>=3 && prev==='none' && id==='none')consecutiveNone++;
 if(c>=3 && prev!=='none' && id!=='none'){consecutiveCharacter++;if(prev===id)repeated++}
 prev=id;}}
const stats=(r:Record<string,number[]>)=>Object.fromEntries(Object.entries(r).map(([k,v])=>{v.sort((a,b)=>a-b);return [k,{n:v.length,median:v[Math.floor(v.length/2)],mean:v.reduce((a,b)=>a+b)/v.length,max:v.at(-1)}]}));
console.log(JSON.stringify({results,bands,first:stats(first),gaps:stats(gaps),consecutiveNone,repeated,consecutiveCharacter,items:[...ITEM_TYPES,'pelt' as const].map(t=>{const d=ITEMS[t];return {...d,window:itemUseWindow(t),description:t==='silencer'?itemDescription(t,s):d.description,sell:itemSellValue(d),regular:merchantRegularPrices[d.rarity],special:merchantSpecialPrices[d.rarity]}})},null,2));
