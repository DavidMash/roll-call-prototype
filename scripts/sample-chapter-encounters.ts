/** Run locally with esbuild as described in docs/chapter-hexer/README.md. */
import { liveQuestRegistry, selectChapterCharacter } from '../src/game/quests';
import { newRun } from '../src/game/engine';
import { activateHexer, processHexerRound } from '../src/game/hexer';
import { addressedRng } from '../src/game/rng';

const n = 20_000;
const checkpoints = [5,10,15,20,30];
const milestones = checkpoints.map(chapter => ({chapter,seen:0,total:0}));
const bands = [1,4,9,14,20,30].map(end => ({end,chapters:0,none:0,caravan:0,hunter:0,collector:0,hexer:0}));
const s = newRun('sample').state;
const registry = liveQuestRegistry(11);
// Hold availability constant so the estimates describe the four eligible characters.
const pool = {...registry, collector:{...registry.collector!,eligible:()=>true}, hexer:{...registry.hexer!,eligible:()=>true}};
let observed=0, firstSum=0, gaps=0, gapSum=0;
for (let run=0;run<n;run++) {
  s.seed='hexer-frequency-'+run; s.presentedChapters=[]; s.quests=undefined;
  let hits=0, previous=0;
  for (let chapter=1;chapter<=180;chapter++) {
    const id=selectChapterCharacter(s,chapter,pool);
    const band=bands.find(b=>b.end>=chapter);
    if (band) {band.chapters++; band[(id ?? 'none') as 'caravan'|'hunter'|'collector'|'hexer'|'none']++;}
    if (id==='hexer') {
      if (!hits) {firstSum+=chapter; observed++;}
      if(previous && chapter<=30) {gaps++; gapSum+=chapter-previous;}
      hits++; previous=chapter;
    }
    const milestone=milestones.find(m=>m.chapter===chapter);
    if (milestone) {milestone.seen+=Number(hits>0); milestone.total+=hits;}
    if (chapter>=30 && hits) break;
  }
}
console.log(JSON.stringify({n,bands,milestones,first:firstSum/observed,observed,completedGap:gapSum/gaps},null,2));
for (const plays of [3,5]) {
  const samples=500, m=checkpoints.map(chapter=>({chapter,seen:0,total:0}));
  let first=0, seen=0;
  for(let i=0;i<samples;i++) {
    const state=newRun('hexer-frequency-'+i,undefined,{rulesRevision:10}).state;
    for(let round=1;round<=180;round++) {
      state.round=round;state.roundAttemptNumber=1;state.roundPlayCount=plays;
      const deal=round>=12 && (round-12)%18===0;
      if(round===12) activateHexer(state,addressedRng(state.seed,'hexer.activate',round,1,0,1));
      const {encounter}=processHexerRound(state,{
        check:addressedRng(state.seed,'hexer.check',round,1),
        bag:addressedRng(state.seed,'hexer.bag',state.hexer.encounterCount,state.hexer.nextEncounterId),
        target:addressedRng(state.seed,'hexer.target',round,1,state.hexer.encounterCount,state.hexer.nextEncounterId),
      },deal);
      if(encounter?.encounterCount===1) {first+=Math.ceil(round/6);seen++;}
      state.hexer.pendingEncounter=null;
      const checkpoint=m.find(x=>x.chapter*6===round);
      if(checkpoint){checkpoint.seen+=Number(state.hexer.encounterCount>0);checkpoint.total+=state.hexer.encounterCount;}
    }
  }
  console.log(JSON.stringify({previousRevision:10,plays,samples,first:first/seen,milestones:m}));
}
