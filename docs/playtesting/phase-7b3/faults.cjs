// All network activity is intercepted. No application account or persistent profile.
const bundle=require('../phase-7b2/daily.cjs')
const {chromium}=require('playwright'),assert=require('node:assert/strict')
async function page(context){
 const p=await context.newPage()
 await p.goto('http://localhost:47998/')
 await p.addScriptTag({content:bundle})
 await p.evaluate(()=>{
   const {IndexedDbRunRepository,newRun,dispatch,useDailyRun,createRoot,React,placeFlameInstance,recalculateMaxCharge}=fixture
   const repo=new IndexedDbRunRepository('isolated')
   const initial=newRun('demo',undefined,{rulesRevision:23})
   placeFlameInstance(initial.state,'momentum',100)
   recalculateMaxCharge(initial.state)
   initial.state.chargeXMult=2
   const step=s=>dispatch(s,{type:'TOGGLE_CHARGE'})
   const commit=r=>repo.commit('daily',r.session,[r.ledgerChunk])
   const snapshot=()=>repo.exportSnapshot('daily')
   const load=async()=> (await repo.load('daily')).session.state
   const seed=async()=>{
     await commit(initial)
     let s=initial.state
     for(let i=1;i<=24;i++){
       const next=step(s)
       await commit(next)
       s=next.state
       if(i===11) window.short=await snapshot()
     }
     window.long=await snapshot()
   }
   const owner=id=>JSON.stringify([id,'c',id+'-attempt'])
   const bind=(id,expired=false)=>repo.bindDaily(owner(id),null,'demo',short.ruleset,()=>true,undefined,expired)
   const status=id=>({challenge:{id:'c',seed:'demo',ruleset:short.ruleset,cutoffAt:Date.now()+60000},
     attempt:{challengeId:'c',seed:'demo',id:id+'-attempt',status:'active',save:window.remote}})
   const calls=[]
   const api={getStatus:async id=>status(id),putSave:async w=>{
     calls.push([w.accountId,w.snapshot.committedActionId])
     return window.remote={snapshot:w.snapshot,runId:w.runId,revision:w.expectedRevision+1}
   }}
   const root=createRoot(document.body.appendChild(document.createElement('div')))
   function Hook({id}){
     window.daily=useDailyRun(repo,true,id,async()=>true,false,api)
     return React.createElement('div',null,daily.phase)
   }
   const mount=id=>root.render(React.createElement(Hook,{id}))
   const prepare=async()=>{
     await seed()
     await repo.bindDaily(owner('a'),owner('a'),'demo',short.ruleset,()=>true)
     window.remote={snapshot:short,runId:short.runId,revision:1}
   }
   Object.assign(window,{repo,api,load,snapshot,bind,commit,step,prepare,seed,calls,mount,status,owner})
 })
 return p
}
async function recovery(p,mode){
 await p.evaluate(async mode=>{
   if(mode==='anonymous')await seed()
   else await prepare()
   await bind('b')
   if(await snapshot())throw Error('cross-account access')
   if(mode==='expired'){
     await bind('a',true)
     return
   }
   if(mode==='cloud'){
     await bind('a')
     await commit(step(await load()))
     window.remote={snapshot:await snapshot(),revision:2,runId:long.runId}
     await repo.importSnapshot(long,{replaceExisting:true})
     await bind('b')
   }
   if(mode==='anonymous'){
     localStorage.setItem('roll-call.daily-run-binding.v1',JSON.stringify({accountId:'a',challengeId:'c',attemptId:'a-attempt'}))
     window.remote={snapshot:short,runId:short.runId,revision:1}
   }
   if(mode==='fork'||mode==='equal'){
     remote.snapshot=structuredClone(long)
     if(mode==='fork')remote.snapshot.chunks[12].action={type:'MANUAL_REROLL',dieIds:[0]}
   }
   if(mode==='abort'){
     const add=IDBObjectStore.prototype.add
     IDBObjectStore.prototype.add=function(){throw Error('interrupted')}
     try{await bind('a');throw Error('unexpected success')}catch(e){if(e.message!=='interrupted')throw e}
     finally{IDBObjectStore.prototype.add=add}
   }
   mount('a')
 },mode)
 if(mode==='expired'){assert.equal(await p.evaluate(()=>snapshot()),null);return}
 await p.waitForFunction(x=>daily.phase===x,mode==='fork'?'conflict':'ready',{timeout:4000})
 if(['local','abort'].includes(mode))await p.waitForFunction(()=>calls.length===1)
 assert.deepEqual(await p.evaluate(async()=>[(await snapshot()).committedActionId,calls]),
   [mode==='cloud'?25:mode==='anonymous'?11:24,['local','abort'].includes(mode)?[['a',24]]:[]])
}
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const mode of ['local','cloud','equal','fork','anonymous','expired','abort']){
   const c=await browser.newContext()
   try{
    await c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
    const p=await page(c)
    await recovery(p,mode)
    console.log('pass',mode)
   }finally{await c.close()}
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
