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
   Object.assign(window,{repo,api,load,snapshot,bind,commit,step,prepare,seed,calls,mount,makeStatus:status,owner})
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
async function faults(p,mode,c){
 await p.evaluate(()=>prepare())
 if(['tabs','replace','park'].includes(mode)){
   const peer=await page(c)
   await peer.evaluate(async ruleset=>{
     window.short={ruleset}
     await bind('a')
     window.next=step(await load())
   },await p.evaluate(()=>short.ruleset))
   await p.evaluate(async mode=>{
     if(mode==='tabs')await commit(step(await load()))
     if(mode==='replace')await repo.importSnapshot(long,{replaceExisting:true})
     if(mode==='park')await bind('b')
   },mode)
   assert.equal(await peer.evaluate(()=>commit(next).then(()=>false,()=>true)),true)
   assert.equal(await p.evaluate(async()=> (await snapshot())?.committedActionId),mode==='tabs'?25:mode==='park'?undefined:24)
   return
 }
 if(mode==='commit'){
   await p.evaluate(async()=>{
     const next=step(await load())
     const put=IDBObjectStore.prototype.put
     IDBObjectStore.prototype.put=function(v,...args){
       const result=put.call(this,v,...args)
       if(this.name==='sessions')this.transaction.abort()
       return result
     }
     try{await commit(next)}catch{}finally{IDBObjectStore.prototype.put=put}
   })
   assert.equal(await p.evaluate(async()=> (await snapshot()).committedActionId),24)
   return
 }
 await p.evaluate(mode=>{
   const write=api.putSave
   const wait=()=>new Promise(r=>window.release=r)
   if(mode==='compare'||mode==='signout'){
     const read=repo.exportSnapshot.bind(repo)
     repo.exportSnapshot=async (...args)=>{
       const s=await read(...args)
       repo.exportSnapshot=read
       await wait()
       return s
     }
   }
   if(mode==='compare')remote.snapshot=long
   window.count=0
   api.putSave=async w=>{
     if(++window.count>5)throw Error('unbounded')
     if(mode==='409')throw new fixture.CloudApiError(409,'revision_conflict')
     if(mode==='offline'&&count===1)throw Error('offline')
     if(mode==='ack'){
       const saved=await write(w)
       await wait()
       return saved
     }
     if(['newer','switch','suspend','reload'].includes(mode)&&count===1)await wait()
     return write(w)
   }
   mount('a')
 },mode)
 const until=fn=>p.waitForFunction(fn,undefined,{timeout:4500})
 if(mode==='409'||mode==='offline'){
   await until(()=>daily.phase==='error')
   if(mode==='409'){assert.equal(await p.evaluate(()=>count),3);return}
   await p.evaluate(()=>window.dispatchEvent(new Event('online')))
   await until(()=>daily.phase==='ready'&&calls.length===1)
   assert.deepEqual(await p.evaluate(()=>calls),[['a',24]])
   return
 }
 if(mode==='submission'){
   await until(()=>calls.length===1&&daily.phase==='ready')
   await p.evaluate(()=>{
     window.submits=[]
     api.submitResult=async w=>{
       submits.push(w.submissionId)
       if(submits.length===1)throw Error('lost response')
       const result=makeStatus('a')
       result.attempt.status='completed'
       return result
     }
   })
   await p.evaluate(()=>Promise.all([daily.finish(),daily.finish()]))
   await p.evaluate(()=>daily.finish())
   await until(()=>daily.phase==='completed')
   assert.deepEqual(await p.evaluate(()=>[submits.length,new Set(submits).size,daily.phase]),[2,1,'completed'])
   return
 }
 await until(()=>!!window.release)
 if(mode==='reload'||mode==='ack'){
   const remote=await p.evaluate(()=>window.remote)
   const restored=await c.storageState({indexedDB:true})
   await p.close()
   const next=await c.browser().newContext({storageState:restored})
   try{
     await next.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
     const q=await page(next)
     await q.evaluate(r=>{window.remote=r;window.short=r.snapshot;mount('a')},remote)
     await q.waitForFunction(()=>daily.phase==='ready')
     if(mode==='reload')await q.waitForFunction(()=>calls.length===1)
     assert.deepEqual(await q.evaluate(async()=>[(await snapshot()).committedActionId,calls.length]),[24,mode==='ack'?0:1])
   }finally{await next.close()}
   return
 }
 if(mode==='switch'||mode==='signout'){
   await p.evaluate(mode=>{window.remote=null;mount(mode==='switch'?'b':null)},mode)
   await until(()=>daily.phase==='signed-out'||daily.status?.attempt?.id==='b-attempt')
   await p.evaluate(()=>release())
   assert.equal(await p.evaluate(()=>calls.some(([owner])=>owner!=='a')),false)
   if(mode==='switch')assert.equal(await p.evaluate(()=>snapshot()),null)
   return
 }
 if(mode==='suspend'){
   const session=await c.newCDPSession(p)
   for(const state of ['frozen','active'])await session.send('Page.setWebLifecycleState',{state})
 }
 if(mode==='newer')await p.evaluate(async()=>{
   await commit(step(await load()))
   daily.notifyCommitted()
 })
 await p.evaluate(()=>release())
 await until(()=>daily.phase==='ready')
 if(mode==='newer')await until(()=>calls.length===2)
 assert.deepEqual(await p.evaluate(()=>calls),mode==='newer'?[['a',24],['a',25]]:mode==='compare'?[]:[['a',24]])
}

async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const cases=['local','cloud','equal','fork','anonymous','expired','abort']
  for(const mode of [...cases,'tabs','replace','park','commit','compare','signout','409','offline','newer','switch','suspend','reload','ack','submission']){
   const c=await browser.newContext()
   try{
    await c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
    const p=await page(c)
    if(cases.includes(mode))await recovery(p,mode)
    else await faults(p,mode,c)
    console.log('pass',mode)
   }finally{await c.close()}
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
