// Run sequentially with monitor.py from the checkout. All requests stay in the disposable context.
const {chromium}=require('playwright'),{buildSync}=require('esbuild'),assert=require('node:assert/strict')
const bundle=buildSync({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {useDailyRun} from './src/cloud/useDailyRun'
import {IndexedDbRunRepository} from './src/game/runRepository'
import {placeFlameInstance,recalculateMaxCharge} from './src/game/flames'
import {newRun,dispatch} from './src/game/engine'
import {CloudApiError} from './src/cloud/cloudApi'
window.fixture={CloudApiError,IndexedDbRunRepository,newRun,dispatch,useDailyRun,createRoot,React,placeFlameInstance,recalculateMaxCharge}
window.setup=async mode=>{
 const repo=new IndexedDbRunRepository('isolated')
 const key='roll-call.daily-run-binding.v1'
 const binding={accountId:'a',challengeId:'c',attemptId:'t'}
 const run=newRun('demo',undefined,{rulesRevision:23})
 await repo.commit('daily',run.session,[run.ledgerChunk])
 let state=run.state,short
 placeFlameInstance(state,'momentum',100)
 recalculateMaxCharge(state)
 state.chargeXMult=2
 for(let action=1;action<=24;action++){
   const next=dispatch(state,{type:'TOGGLE_CHARGE'})
   await repo.commit('daily',next.session,[next.ledgerChunk])
   state=next.state
   if(action===11)short=await repo.exportSnapshot('daily')
 }
 const long=await repo.exportSnapshot('daily')
 if(mode==='ahead')await repo.importSnapshot(short,{replaceExisting:true})
 const cloud=mode==='ahead'||mode==='equal'?long:structuredClone(short)
 if(mode==='fork')cloud.runId='different'
 if(mode!=='missing'&&mode!=='abort')localStorage.setItem(key,mode==='malformed'?'{':JSON.stringify(binding))
 if(mode==='denied')Storage.prototype.getItem=()=>{throw Error()}
 if(mode==='blocked')Storage.prototype.setItem=()=>{throw Error()}
 if(mode==='abort')IDBObjectStore.prototype.add=function(){throw Error('quota')}
 const challenge={id:mode==='challenge'?'new':'c',seed:'demo',ruleset:short.ruleset,cutoffAt:Date.now()+(mode==='expired'?-1:60000)}
 const attempt={challengeId:challenge.id,seed:'demo',id:mode==='attempt'?'new':'t',status:mode==='completed'?'completed':'active',save:{revision:1,runId:cloud.runId,snapshot:cloud}}
 window.calls=[]
 const api={getStatus:async id=>{if(mode==='stale'&&id==='a')await new Promise(r=>window.release=r)
 return {attempt,challenge}},putSave:async w=>{window.calls.push([w.accountId,w.snapshot.committedActionId]);if(mode==='interrupt')throw Error('offline')
 return {...attempt.save,snapshot:w.snapshot,revision:2}}}
 const root=createRoot(document.body.appendChild(document.createElement('div')))
 function Test({account}){const d=useDailyRun(repo,true,account,async()=>true,false,api)
 return <div>{d.phase}</div>}
 window.mount=account=>root.render(<Test account={account}/>)
 window.inspect=async()=>{
 const another=new IndexedDbRunRepository('isolated')
 const active=await another.exportSnapshot('daily')
 const db=await another.open()
 const q=db.transaction('sessions').objectStore('sessions').getAll()
 const rows=await new Promise(r=>q.onsuccess=()=>r(q.result))
 return [active?.committedActionId,rows.filter(x=>Array.isArray(x.slot)).map(x=>x.chunks.length),window.calls]
 }
 if(mode==='race'){
 const old=repo.importSnapshot.bind(repo)
 let first=true
 repo.importSnapshot=async(s,o)=>{if(first){first=false;await old(long,{replaceExisting:true})}return old(s,o)}
 await old(short,{replaceExisting:true})
 attempt.save.snapshot=long
 }
 window.mount(mode==='switch'?'b':'a')
}
`},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"','import.meta.env.DEV':'false'}}).outputFiles[0].text
module.exports=bundle
if(require.main===module) (async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const mode of 'match missing malformed denied blocked switch challenge attempt ahead equal fork completed expired abort interrupt stale race'.split(' ')){
 const p=await browser.newPage()
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await p.goto('http://localhost:47998/')
 await p.addScriptTag({content:bundle})
 await p.evaluate(m=>window.setup(m),mode)
 if(mode==='stale'){await p.waitForFunction(()=>window.release);await p.evaluate(()=>mount('b'))}
 const expected=({fork:'conflict',abort:'error',completed:'completed',expired:'error',interrupt:'error'})[mode]||'ready'
 await p.waitForFunction(e=>document.body.innerText===e,expected,{timeout:4000})
 if(mode==='stale')await p.evaluate(()=>window.release())
 if(mode==='match'){
 await p.evaluate(()=>mount(null));await p.waitForFunction(()=>document.body.innerText==='signed-out')
 await p.evaluate(()=>mount('a'));await p.waitForFunction(()=>document.body.innerText==='ready')
 }
 const result=await p.evaluate(()=>window.inspect())
 console.log(mode,result)
 const protect='missing malformed denied switch challenge attempt completed stale'.split(' ').includes(mode)
 assert.equal(result[0],protect?11:24)
 assert.deepEqual(result[1],protect?[25]:[])
 if(['match','blocked','interrupt'].includes(mode))assert.deepEqual(result[2][0],['a',24])
 else assert.deepEqual(result[2],[])
 if(protect){await p.reload();assert.equal(await p.evaluate(async()=>{
 const req=indexedDB.open('isolated')
 const db=await new Promise(r=>req.onsuccess=()=>r(req.result))
 const q=db.transaction('sessions').objectStore('sessions').getAll()
 return new Promise(r=>q.onsuccess=()=>r(q.result.find(x=>Array.isArray(x.slot)).chunks.length))
 }),25)}
 await p.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
